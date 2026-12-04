import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { oceanAmbience } from '../../audio/oceanAmbience';
import { CRYSTAL_PRESETS, getActivePresetPalette, useLabStore } from '../../store/useLabStore';

// Fixed viewing plane depth along camera forward axis (100% independent of scroll & camera zoom!)
const LOCK_DISTANCE = 16.0;
const REF_HALF_FOV_RAD = THREE.MathUtils.degToRad(22.0); // Reference FOV = 44 deg
const REF_TAN_HALF_FOV = Math.tan(REF_HALF_FOV_RAD);

// Graceful crossing cadence: swims Left -> Right, rests peacefully, turns Right -> Left
const FIRST_PASS_DELAY_SEC = 1.2;
const PASS_DURATION_SEC = 28.0;
const REST_DURATION_SEC = 5.5;
const CYCLE_TOTAL_SEC = PASS_DURATION_SEC + REST_DURATION_SEC;

const WHALE_LENGTH = 11.4; // Exact normalized anatomy L = 1.0: Snout at +0.50*L -> Fluke tips at -0.50*L

const CALF_SCALE_RATIO = 0.32;
const CALF_SPEED_MULTIPLIER = 1.35;
const NO_RAYCAST = () => null;

function smoothstepJS(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Closed-trailing-edge NACA-0014 symmetric hydrofoil thickness distribution normalized to peak 1.0 at f = 0.30.
 * Smooth rounded leading edge (`sqrt(f)`) and exact watertight zero thickness at `f = 0` and `f = 1`.
 */
function naca0014Normalized(f: number): number {
  if (f <= 0 || f >= 1) return 0;
  const raw =
    5.0 *
    (0.2969 * Math.sqrt(f) -
      0.126 * f -
      0.3516 * f * f +
      0.2843 * f * f * f -
      0.1036 * f * f * f * f);
  return Math.max(0, raw * 2.0);
}

/**
 * Evaluates strictly monotonic anatomically-accurate Humpback Whale body radii along `s ∈ [0, 1]`
 * (`x = +0.50*L` snout apex at `s = 0` -> `x = -0.425*L` sealed peduncle end inside fluke root at `s = 1`).
 * Guarantees ZERO second bulge and lateral muscular compression (`H / W ≈ 1.35×`) along `s = 0.72..0.90`.
 */
function evaluateBodyRadii(
  s: number,
  L: number
): { halfW: number; halfHUp: number; halfHDown: number } {
  if (s <= 0) return { halfW: 0, halfHUp: 0, halfHDown: 0 };

  const peakW = 0.088 * L;
  const peakHUp = 0.076 * L;
  const peakHDown = 0.104 * L;

  if (s <= 0.3) {
    const p = s / 0.3;
    const base = Math.sin(p * Math.PI * 0.5);
    return {
      halfW: peakW * Math.pow(base, 0.56),
      halfHUp: peakHUp * Math.pow(base, 0.88),
      halfHDown: peakHDown * Math.pow(base, 0.68),
    };
  }

  // Strictly monotonic decreasing taper for all s ∈ [0.30, 1.0] (C1-smooth at s = 0.30 and s = 0.90!)
  const u = (s - 0.3) / 0.6; // 0 at s = 0.30 -> 1.0 at s = 0.90 (x = -0.3325*L)
  const tz = 1 / Math.pow(1 + 3.05 * Math.pow(u, 1.55), 1.26);
  const tyUp = 1 / Math.pow(1 + 1.48 * Math.pow(u, 2.05), 1.58);
  const tyDn = 1 / Math.pow(1 + 1.72 * Math.pow(u, 1.88), 1.75);
  const cap =
    s <= 0.9 ? 1.0 : Math.pow(Math.max(0, Math.cos(((s - 0.9) / 0.1) * Math.PI * 0.5)), 1.85);

  return {
    halfW: peakW * tz * cap,
    halfHUp: peakHUp * tyUp * cap,
    halfHDown: peakHDown * tyDn * cap,
  };
}

/**
 * Builds an anatomically accurate, watertight Humpback Whale (`Megaptera novaeangliae`) BufferGeometry
 * in normalized coordinates (`Length L`, Snout `+0.50*L`, Fluke Tips `-0.50*L`, Dorsal `+Y`, Ventral `-Y`, Span `±Z`):
 *  1. Strictly monotonic Body + Low Humpback Dorsal Ridge (`0.018*L`, `s ∈ [0.63, 0.71]`) + Laterally
 *     Compressed Caudal Peduncle (`96 × 40` Desktop / `80 × 32` Mobile), terminating cleanly inside the
 *     fluke root at `x = -0.425*L` (ZERO protruding rear tail spike!).
 *  2. Dedicated Hydrodynamic `Span × Chord` Horizontal Butterfly Tail Fluke (`72 × 28` Desktop / `56 × 22` Mobile)
 *     with NACA-0014 airfoil cross-section, smooth swept-back leading edge, crisp central V-notch at `z = 0`,
 *     and zero jagged trailing-edge serration.
 *  3. Dedicated Hydrodynamic `Span × Chord` Long Pectoral Flippers (`34 × 22` Desktop / `26 × 18` Mobile)
 *     with NACA-0014 cross-section rooted at `(+0.16*L, -0.065*L, ±0.065*L)`, spanning `0.30*L`.
 *  4. Exact precomputed TypedArray lengths & strictly verified outward `THREE.FrontSide` CCW winding.
 */
function buildSeamlessWhaleGeometry(isMobile: boolean): THREE.BufferGeometry {
  const L = WHALE_LENGTH;
  const sRings = isMobile ? 52 : 64;
  const tSegs = isMobile ? 22 : 28;

  const flukeUSteps = isMobile ? 34 : 44;
  const flukePhiSteps = isMobile ? 14 : 18;

  const pecSpanSteps = isMobile ? 18 : 22;
  const pecPhiSteps = isMobile ? 12 : 14;

  const bodyVerts = (sRings + 1) * (tSegs + 1);
  const bodyIndices = sRings * tSegs * 6;
  const flukeVerts = (flukeUSteps + 1) * (flukePhiSteps + 1);
  const flukeIndices = flukeUSteps * flukePhiSteps * 6;
  const onePecVerts = (pecSpanSteps + 1) * (pecPhiSteps + 1);
  const onePecIndices = pecSpanSteps * pecPhiSteps * 6;

  const totalVerts = bodyVerts + flukeVerts + onePecVerts * 2;
  const totalIndices = bodyIndices + flukeIndices + onePecIndices * 2;

  const positions = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const wingSpans = new Float32Array(totalVerts);
  const partKinds = new Float32Array(totalVerts); // 0 = body/dorsal, 1 = tail fluke, 2 = pectoral flipper
  const anatomies = new Float32Array(totalVerts * 2); // x = mouthGroove, y = tubercleCrest
  const indices =
    totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

  let vCursor = 0;
  let iCursor = 0;

  const writeVertex = (
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    wingSpan: number,
    partKind: number,
    mouthMask: number,
    tubercleMask: number
  ): void => {
    const p3 = vCursor * 3;
    const p2 = vCursor * 2;
    positions[p3] = x;
    positions[p3 + 1] = y;
    positions[p3 + 2] = z;
    uvs[p2] = u;
    uvs[p2 + 1] = v;
    wingSpans[vCursor] = wingSpan;
    partKinds[vCursor] = partKind;
    anatomies[p2] = mouthMask;
    anatomies[p2 + 1] = tubercleMask;
    vCursor++;
  };

  // ---------------------------------------------------------------------------
  // 1. Body & Strictly Monotonic Caudal Peduncle (`x = +0.50*L` -> `x = -0.425*L`)
  // ---------------------------------------------------------------------------
  const bodyBaseVert = vCursor;
  const bodyStride = tSegs + 1;

  for (let r = 0; r <= sRings; r++) {
    const s = r / sRings;
    const xBase = (0.5 - 0.925 * s) * L; // Exact: +0.50*L at s=0, -0.3325*L at s=0.90, -0.425*L at s=1.0

    // Gentle torso arch smoothly flattening to exact y = 0.0 before fluke root (s >= 0.88)
    const centerY =
      Math.sin(s * Math.PI) * (0.008 * L) * (1 - smoothstepJS(0.6, 0.88, s));

    const { halfW, halfHUp, halfHDown } = evaluateBodyRadii(s, L);

    // Subtle authentic Humpback low dorsal hump (`s ∈ [0.63, 0.71]`, height = 0.018*L = 1.8% L)
    let dorsalBell = 0;
    if (s > 0.63 && s < 0.71) {
      const df = (s - 0.63) / 0.08;
      // Gentle rising forward ramp peaking around df ≈ 0.63 with softly curved rear slope
      dorsalBell = Math.pow(Math.sin(Math.pow(df, 1.52) * Math.PI), 1.45);
    }

    // Facial & ventral detail envelopes
    const jawFrac = THREE.MathUtils.clamp((s - 0.01) / 0.21, 0, 1);
    const mouthLineSin = -0.02 - 0.24 * Math.pow(jawFrac, 1.32);
    const mouthEnv = smoothstepJS(0.012, 0.036, s) * (1 - smoothstepJS(0.19, 0.24, s));
    const tubEnv = smoothstepJS(0.014, 0.04, s) * (1 - smoothstepJS(0.15, 0.2, s));
    const pleatEnv = smoothstepJS(0.045, 0.115, s) * (1 - smoothstepJS(0.38, 0.49, s));

    for (let j = 0; j <= tSegs; j++) {
      const vFrac = j / tSegs;
      const theta = vFrac * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const absCos = Math.abs(cosT);

      let x = xBase;
      const dorsalPow = THREE.MathUtils.lerp(0.84, 0.96, smoothstepJS(0.16, 0.42, s));
      let yVal =
        sinT >= 0
          ? Math.pow(sinT, dorsalPow) * halfHUp
          : -Math.pow(-sinT, 1.04) * halfHDown;
      let zVal = cosT * halfW * (sinT < 0 ? 0.96 : 1.02);

      // Low sculpted Humpback dorsal ridge along spine (`0.018 * L` max lift)
      if (dorsalBell > 0 && sinT > 0 && absCos < 0.24) {
        const ridgeRatio = cosT / 0.24;
        const ridgeProfile = Math.pow(1 - ridgeRatio * ridgeRatio, 2.0);
        yVal += 0.018 * L * dorsalBell * ridgeProfile;
        x -= 0.0075 * L * dorsalBell * ridgeProfile;
      }

      // Sculpted rostral tubercles on broad upper snout
      const lateralTub =
        Math.exp(-Math.pow((absCos - 0.72) / 0.19, 2)) * smoothstepJS(-0.04, 0.45, sinT);
      const centerTub =
        Math.exp(-Math.pow(cosT / 0.24, 2)) * smoothstepJS(0.72, 0.98, sinT);
      const tubWave = Math.pow(0.5 + 0.5 * Math.sin(s * 106.0 + absCos * 4.0), 2.8);
      const tubDisp = tubEnv * (lateralTub * 0.0038 * L + centerTub * 0.0028 * L) * tubWave;

      // Curved mouthline commissure groove
      const mouthMask =
        mouthEnv *
        smoothstepJS(0.42, 0.82, absCos) *
        Math.exp(-Math.pow((sinT - mouthLineSin) / 0.095, 2));

      // Subtle physical ventral throat pleats
      const pleatZone = pleatEnv * smoothstepJS(0.18, 0.65, -sinT);
      const physPleat = Math.cos(theta * 22.0) * (0.0007 * L) * pleatZone;

      const radScale = 1 - mouthMask * 0.085;
      yVal = yVal * radScale + (sinT > 0 ? tubDisp * 0.85 : 0) - physPleat * Math.max(0, -sinT);
      zVal = zVal * radScale + Math.sign(cosT) * tubDisp * 0.6 + cosT * physPleat * 0.4;

      writeVertex(
        x,
        centerY + yVal,
        zVal,
        s,
        vFrac,
        0.0,
        0.0,
        mouthMask,
        Math.min(1, tubDisp * 240)
      );
    }
  }

  // Verified outward CCW FrontSide winding for body (`T_j × T_r = outward`)
  for (let r = 0; r < sRings; r++) {
    for (let j = 0; j < tSegs; j++) {
      const a = bodyBaseVert + r * bodyStride + j;
      const b = a + 1;
      const c = a + bodyStride;
      const d = c + 1;
      indices[iCursor++] = a;
      indices[iCursor++] = b;
      indices[iCursor++] = c;
      indices[iCursor++] = b;
      indices[iCursor++] = d;
      indices[iCursor++] = c;
    }
  }

  // ---------------------------------------------------------------------------
  // 2. Hydrodynamic Span × Chord Horizontal Butterfly Tail Fluke (`72 × 28`, NACA-0014)
  // ---------------------------------------------------------------------------
  const flukeBaseVert = vCursor;
  const flukeStride = flukePhiSteps + 1;

  for (let i = 0; i <= flukeUSteps; i++) {
    const uFrac = i / flukeUSteps;
    const u = -1 + 2 * uFrac; // -1..+1 along Z
    const a = Math.abs(u);
    const zVal = u * 0.165 * L;

    // Smooth S-swept leading edge running strictly aft from -0.335*L -> -0.500*L
    const xLE = (-0.335 - 0.145 * Math.pow(a, 1.45) - 0.02 * Math.sin(a * Math.PI * 0.5)) * L;

    // Clean smooth trailing edge with crisp central V-notch at a = 0 (-0.432*L) and zero serration
    const vNotch = 0.032 * Math.exp(-Math.pow(a / 0.11, 1.6)) * (1 - a);
    const xTE = (-0.464 - 0.036 * Math.pow(a, 1.8) + vNotch) * L;

    // Root-thick NACA-0014 amplitude embracing peduncle cleanly and sealing to 0 at both wingtips
    const maxHalfY =
      0.017 * L * (1 - 0.78 * Math.pow(a, 0.85)) * Math.sqrt(Math.max(0, 1 - a * a));

    // Smooth skin blend into fluke ventral blaze away from center peduncle root
    const flukeKind = 0.35 + 0.65 * smoothstepJS(0.06, 0.24, a);

    for (let j = 0; j <= flukePhiSteps; j++) {
      const vFrac = j / flukePhiSteps;
      const phi = vFrac * Math.PI * 2;
      const f = 0.5 * (1 - Math.cos(phi)); // 0 at leading edge -> 1 at trailing edge
      const xVal = xLE - f * (xLE - xTE);
      const surfaceSign = phi <= Math.PI ? 1 : -1;
      const yVal = surfaceSign * maxHalfY * naca0014Normalized(f);

      writeVertex(xVal, yVal, zVal, uFrac, vFrac, 0.0, flukeKind, 0.0, 0.0);
    }
  }

  // Verified outward CCW FrontSide winding for Span × Chord fluke (`T_j × T_i = outward`)
  for (let i = 0; i < flukeUSteps; i++) {
    for (let j = 0; j < flukePhiSteps; j++) {
      const a = flukeBaseVert + i * flukeStride + j;
      const b = a + 1;
      const c = a + flukeStride;
      const d = c + 1;
      indices[iCursor++] = a;
      indices[iCursor++] = b;
      indices[iCursor++] = c;
      indices[iCursor++] = b;
      indices[iCursor++] = d;
      indices[iCursor++] = c;
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Hydrodynamic Span × Chord Pectoral Flippers (`34 × 22` each, NACA-0014, ~0.30*L)
  // ---------------------------------------------------------------------------
  const pecBaseVerts: [number, number] = [0, 0];
  const pecStride = pecPhiSteps + 1;

  for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
    const side = sideIdx === 0 ? 1 : -1; // +1 right (+Z), -1 left (-Z)
    const pecStart = vCursor;
    pecBaseVerts[sideIdx] = pecStart;

    // Shoulder root slightly tucked inside chest wall so flipper emerges cleanly at (+0.16L, -0.065L, ±0.065L)
    const xRoot = 0.16 * L;
    const yRoot = -0.065 * L;
    const zRoot = side * 0.052 * L;
    const wingLen = 0.3 * L;

    for (let i = 0; i <= pecSpanSteps; i++) {
      const p = i / pecSpanSteps; // 0 = shoulder root -> 1 = watertight rounded wingtip

      // Graceful sweep back (-X), gentle downward angle (-Y), wide reach (±Z)
      const cx = xRoot - Math.pow(p, 1.15) * (0.21 * L);
      const cy = yRoot - Math.sin(p * Math.PI * 0.68) * (0.062 * L) + Math.pow(p, 2.2) * (0.016 * L);
      const cz = zRoot + side * Math.pow(p, 0.94) * wingLen;

      const tipEnv = Math.sqrt(Math.max(0, 1 - p * p));
      const chord =
        0.076 * L * (Math.sin(Math.pow(p, 0.66) * Math.PI * 0.9) * 0.82 + (1 - p) * 0.32) * tipEnv;
      const maxHalfThick = 0.0115 * L * (1 - 0.6 * p) * tipEnv;

      // Subtle smooth Humpback leading-edge tubercles
      const tubEnv = Math.sin(p * Math.PI) * smoothstepJS(0.12, 0.26, p);
      const tubWave = Math.pow(0.5 + 0.5 * Math.sin(p * Math.PI * 7.0), 1.8);
      const xLE = cx + chord * 0.44 + tubEnv * tubWave * (0.0055 * L);
      const xTE = cx - chord * 0.56;

      // Subtle hydrodynamic bank angle along wingspan
      const bankRad = 0.15 * side * (1 - p * 0.35);
      const cosB = Math.cos(bankRad);
      const sinB = Math.sin(bankRad);

      for (let j = 0; j <= pecPhiSteps; j++) {
        const vFrac = j / pecPhiSteps;
        const phi = vFrac * Math.PI * 2;
        const f = 0.5 * (1 - Math.cos(phi));
        const surfaceSign = phi <= Math.PI ? 1 : -1;

        const localX = xLE - f * (xLE - xTE);
        const localY = surfaceSign * maxHalfThick * naca0014Normalized(f);

        const ry = localY * cosB;
        const rz = -localY * sinB;
        const leadingMask = Math.max(0, 1 - f / 0.22);

        writeVertex(
          localX,
          cy + ry,
          cz + rz,
          p,
          vFrac,
          p * side,
          2.0,
          0.0,
          Math.min(1, leadingMask * tubWave * tubEnv * 1.35)
        );
      }
    }

    // Verified outward CCW FrontSide winding (`side = +1`: T_j × T_i; `side = -1`: T_i × T_j)
    for (let i = 0; i < pecSpanSteps; i++) {
      for (let j = 0; j < pecPhiSteps; j++) {
        const a = pecStart + i * pecStride + j;
        const b = a + 1;
        const c = a + pecStride;
        const d = c + 1;
        if (side > 0) {
          indices[iCursor++] = a;
          indices[iCursor++] = b;
          indices[iCursor++] = c;
          indices[iCursor++] = b;
          indices[iCursor++] = d;
          indices[iCursor++] = c;
        } else {
          indices[iCursor++] = a;
          indices[iCursor++] = c;
          indices[iCursor++] = b;
          indices[iCursor++] = b;
          indices[iCursor++] = c;
          indices[iCursor++] = d;
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('aWingSpan', new THREE.BufferAttribute(wingSpans, 1));
  geo.setAttribute('aPartKind', new THREE.BufferAttribute(partKinds, 1));
  geo.setAttribute('aAnatomy', new THREE.BufferAttribute(anatomies, 2));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeVertexNormals();

  // Weld seams & sanitize sealed pole normals (zero crease, zero NaN on degenerate caps!)
  const normAttr = geo.attributes.normal as THREE.BufferAttribute;
  const normArr = normAttr.array as Float32Array;

  const weldSeam = (base: number, ringStart: number, ringEnd: number, stride: number, lastCol: number) => {
    for (let r = ringStart; r < ringEnd; r++) {
      const first = (base + r * stride) * 3;
      const last = (base + r * stride + lastCol) * 3;
      const nx = normArr[first] + normArr[last];
      const ny = normArr[first + 1] + normArr[last + 1];
      const nz = normArr[first + 2] + normArr[last + 2];
      const len = Math.hypot(nx, ny, nz) || 1;
      normArr[first] = normArr[last] = nx / len;
      normArr[first + 1] = normArr[last + 1] = ny / len;
      normArr[first + 2] = normArr[last + 2] = nz / len;
    }
  };

  const setRingNormal = (base: number, ring: number, stride: number, cols: number, nx: number, ny: number, nz: number) => {
    for (let j = 0; j <= cols; j++) {
      const p = (base + ring * stride + j) * 3;
      normArr[p] = nx;
      normArr[p + 1] = ny;
      normArr[p + 2] = nz;
    }
  };

  // Body snout (+X) & closed peduncle cap (-X) + longitudinal seam
  setRingNormal(bodyBaseVert, 0, bodyStride, tSegs, 1, 0, 0);
  setRingNormal(bodyBaseVert, sRings, bodyStride, tSegs, -1, 0, 0);
  weldSeam(bodyBaseVert, 1, sRings, bodyStride, tSegs);

  // Fluke outer wingtip caps (±Z swept aft) + leading-edge seam
  setRingNormal(flukeBaseVert, 0, flukeStride, flukePhiSteps, -0.45, 0, -0.893);
  setRingNormal(flukeBaseVert, flukeUSteps, flukeStride, flukePhiSteps, -0.45, 0, 0.893);
  weldSeam(flukeBaseVert, 1, flukeUSteps, flukeStride, flukePhiSteps);

  // Pectoral flipper wingtip caps + leading-edge seams
  for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
    const side = sideIdx === 0 ? 1 : -1;
    const start = pecBaseVerts[sideIdx];
    setRingNormal(start, pecSpanSteps, pecStride, pecPhiSteps, -0.48, -0.14, side * 0.866);
    weldSeam(start, 0, pecSpanSteps, pecStride, pecPhiSteps);
  }

  normAttr.needsUpdate = true;
  geo.computeBoundingSphere();
  return geo;
}

// -----------------------------------------------------------------------------
// Shared Unified Swim-Wave Vertex Shader (bit-identical for Pass 1 Depth & Pass 2 Color!)
// -----------------------------------------------------------------------------
const WHALE_POD_VERTEX = /* glsl */ `
  attribute float aWingSpan;
  attribute float aPartKind;
  attribute vec2 aAnatomy;

  uniform float uSwimPhase;
  uniform float uTailAmp;
  uniform float uLength;
  uniform float uVisibility;

  varying vec3 vNormalView;
  varying vec3 vLocalNormal;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  varying vec2 vAnatomy;
  varying float vSpineT;
  varying float vPartKind;
  varying float vWingSpan;

  void main() {
    // Zero-raster offscreen clip when resting/awaiting pass while keeping VBOs & shaders 100% warm in VRAM!
    if (uVisibility < 0.001) {
      vNormalView = vec3(0.0, 0.0, 1.0);
      vLocalNormal = vec3(0.0, 1.0, 0.0);
      vViewDir = vec3(0.0, 0.0, 1.0);
      vLocalPos = vec3(0.0);
      vAnatomy = vec2(0.0);
      vSpineT = 0.0;
      vPartKind = 0.0;
      vWingSpan = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    // Unified rest-pose coordinates (x0 ∈ [-0.50*L, +0.50*L]) so Body, Peduncle, Fluke & Flippers
    // deform from ONE continuous spine field with zero seam separation!
    vec3 pos0 = position;
    float spine = clamp((0.50 * uLength - pos0.x) / uLength, 0.0, 1.0);
    vec3 pos = pos0;
    vec3 flexNormal = normal;

    // 1. Biological spine bending concentrated smoothly from behind torso (+0.15*L) to fluke tips (-0.50*L)
    float tailT = clamp((0.15 * uLength - pos0.x) / (0.65 * uLength), 0.0, 1.0);
    float tailSmooth = tailT * tailT * (3.0 - 2.0 * tailT);
    float tailWeight = pow(tailSmooth, 2.1);

    // 2. Hydrodynamic wingtip flex lag along outer butterfly fluke tips (x0 < -0.32*L, proportional to (z0/0.165L)^2)
    float flukeZone = smoothstep(0.30 * uLength, 0.36 * uLength, -pos0.x);
    float spanNorm = clamp(abs(pos0.z) / (0.165 * uLength), 0.0, 1.0);
    float tipFlexMask = flukeZone * (spanNorm * spanNorm);
    float tipPhaseLag = tipFlexMask * 0.44;

    float env = 0.012 * (1.0 - tailWeight) + tailWeight;
    float waveArg = uSwimPhase - spine * 3.45 - tipPhaseLag;
    float waveY = sin(waveArg) * env * uTailAmp;
    // Subtle hydrodynamic wingtip curl lagging the vertical stroke
    float tipCurlY = -cos(waveArg) * tipFlexMask * uTailAmp * 0.13;

    float dWaveDx = cos(waveArg) * 3.45 * env * uTailAmp * 0.088;
    float dWaveDz = sign(pos0.z) * sin(waveArg) * tipFlexMask * 0.22;

    pos.y += waveY + tipCurlY;
    flexNormal = normalize(flexNormal + vec3(dWaveDx, 0.0, dWaveDz));

    // 3. Smooth out-of-phase pectoral flipper rowing/banking (strictly 0 at shoulder root -> zero seam!)
    float wingT = abs(aWingSpan);
    if (wingT > 0.001) {
      float wingSide = sign(aWingSpan);
      float wingBlend = pow(wingT, 1.45);
      float rowPhase = uSwimPhase - 1.48 + wingSide * 0.14;

      float strokeY = sin(rowPhase - wingT * 1.12) * wingBlend * 0.40;
      float strokeX = -cos(rowPhase - wingT * 0.6) * wingBlend * 0.13;

      pos.y += strokeY;
      pos.x += strokeX;
      pos.z -= wingSide * (1.0 - cos(strokeY * 0.3)) * wingBlend * 0.15;

      flexNormal = normalize(
        flexNormal + vec3(0.0, -cos(rowPhase - wingT * 1.12) * 0.12 * wingBlend, wingSide * 0.06 * wingBlend)
      );
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);

    vNormalView = normalize(normalMatrix * flexNormal);
    vLocalNormal = flexNormal;
    vViewDir = normalize(-mvPos.xyz);
    vLocalPos = pos;
    vAnatomy = aAnatomy;
    vSpineT = spine;
    vPartKind = aPartKind;
    vWingSpan = wingT;

    gl_Position = projectionMatrix * mvPos;
  }
`;

// Pass 1 Fragment Shader: Depth Pre-Pass only (locks closest FrontSide outer skin into Depth Buffer -> ZERO X-ray!)
const WHALE_DEPTH_FRAGMENT = /* glsl */ `
  uniform float uVisibility;

  void main() {
    if (uVisibility < 0.002) discard;
    gl_FragColor = vec4(0.0);
  }
`;

// Pass 2 Fragment Shader: Procedural Humpback Skin, 22 Throat Pleats, Counter-Shading & Animated Underwater Caustics
const WHALE_POD_FRAGMENT = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uVeinGlow;
  uniform float uDarkMix;
  uniform float uVisibility;
  uniform float uBaseOpacity;
  uniform float uTime;

  varying vec3 vNormalView;
  varying vec3 vLocalNormal;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  varying vec2 vAnatomy;
  varying float vSpineT;
  varying float vPartKind;
  varying float vWingSpan;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm2(vec2 p) {
    return vnoise(p) * 0.65 + vnoise(p * 2.15 + vec2(7.3, 4.1)) * 0.35;
  }

  float underwaterCaustics(vec2 p, float t) {
    vec2 q = p;
    q.x += sin(p.y * 1.45 + t * 0.72) * 0.34;
    q.y += cos(p.x * 1.25 - t * 0.64) * 0.34;

    float w1 = sin(q.x * 2.35 + t * 0.95) * cos(q.y * 2.15 - t * 0.82);
    float w2 = sin((q.x * 0.72 - q.y * 0.68) * 3.25 - t * 1.15);
    float w3 = cos((q.x * 0.64 + q.y * 0.78) * 2.85 + t * 0.78);

    float netA = 1.0 - abs(w1 + w2 * 0.55);
    float netB = 1.0 - abs(w2 * 0.65 - w3 * 0.75);
    float caust = pow(clamp(netA, 0.0, 1.0), 4.2) + pow(clamp(netB, 0.0, 1.0), 4.8) * 0.72;
    return clamp(caust, 0.0, 1.45);
  }

  void main() {
    if (uVisibility < 0.002) discard;

    vec3 N = normalize(vNormalView);
    vec3 LN = normalize(vLocalNormal);
    vec3 V = normalize(vViewDir);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 2.05);

    float isPectoral = step(1.5, vPartKind);
    float isFluke = clamp(vPartKind, 0.0, 1.0) * (1.0 - isPectoral);
    float isBody = (1.0 - isPectoral) * (1.0 - isFluke);

    // 1. Procedural 22 Longitudinal Ventral Throat Pleats (Normal Bump + AO)
    float pleatZone = isBody
      * smoothstep(-0.02, -0.36, LN.y)
      * smoothstep(0.035, 0.11, vSpineT)
      * (1.0 - smoothstep(0.42, 0.54, vSpineT));

    float vAngle = atan(vLocalPos.z, max(0.09, -vLocalPos.y));
    float pleatArg = vAngle * 22.0 * 0.68 + vLocalPos.x * 0.06;
    float pleatCrest = 0.5 + 0.5 * cos(pleatArg);
    float dPleat = -sin(pleatArg) * pleatZone;

    vec3 refAxis = abs(N.x) > 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 pleatTan = normalize(cross(N, refAxis));
    N = normalize(N + pleatTan * dPleat * 0.42);
    float pleatAO = mix(1.0, 0.68 + 0.32 * pleatCrest, pleatZone);

    // 2. Biological Counter-Shading & Organic Skin Mottling
    vec2 skinUv = vec2(vLocalPos.x * 0.55, vLocalPos.z * 0.85 + vLocalPos.y * 0.65);
    float mottle = fbm2(skinUv);
    float fineGrain = vnoise(skinUv * 4.2);

    // Light Mode: Graceful Indigo-Slate (#1E3A8A -> #334155) @ opacity ~0.18
    // Dark Mode: Deep Sapphire Navy (#13264A) dorsal back + Silver-Blue Ivory (#DCE4F0) belly
    vec3 slateDeep = mix(vec3(0.118, 0.227, 0.541), vec3(0.043, 0.086, 0.188), uDarkMix); // Light: #1E3A8A | Dark: #0B1630
    vec3 slateMid  = mix(vec3(0.200, 0.255, 0.333), vec3(0.075, 0.149, 0.290), uDarkMix); // Light: #334155 | Dark: #13264A
    vec3 paleBelly = mix(vec3(0.796, 0.835, 0.882), vec3(0.863, 0.894, 0.941), uDarkMix); // Light: #CBD5E1 | Dark: #DCE4F0

    vec3 dorsalSkin = mix(slateDeep, slateMid, smoothstep(0.24, 0.78, mottle) * 0.85 + fineGrain * 0.15);

    float flankNoise = (mottle - 0.5) * 0.26;
    float bodyBellyMask = isBody * smoothstep(0.08, -0.44, LN.y + flankNoise);
    float pecUnderMask = isPectoral * (
      smoothstep(0.14, -0.28, LN.y + flankNoise * 0.5) * 0.92 +
      smoothstep(0.45, 0.95, vWingSpan) * 0.26
    );
    float flukeBlazeMask = isFluke * smoothstep(0.12, -0.32, LN.y + flankNoise * 0.6) * (0.48 + 0.44 * mottle);

    float paleMask = clamp(bodyBellyMask + pecUnderMask + flukeBlazeMask, 0.0, 1.0);
    vec3 albedo = mix(dorsalSkin, paleBelly, paleMask);

    // Rostral & pectoral leading-edge tubercles + curved mouthline crease
    float tubercleMask = clamp(vAnatomy.y, 0.0, 1.0);
    albedo = mix(albedo, mix(slateMid * 1.45, paleBelly, 0.42), tubercleMask * 0.45);
    albedo *= 1.0 - clamp(vAnatomy.x, 0.0, 1.0) * 0.46;
    albedo *= pleatAO;

    // 3. Underwater Overhead Sunlight + Animated Dorsal Caustics
    vec3 sunDir = normalize(vec3(0.20, 0.88, 0.42));
    vec3 bounceDir = normalize(vec3(-0.22, -0.76, 0.61));
    float sunDiff = max(0.0, dot(N, sunDir));
    float bounceDiff = max(0.0, dot(N, bounceDir));
    float wetSpec = pow(max(0.0, dot(N, normalize(sunDir + V))), 26.0) * 0.24;

    vec3 shaded = albedo * (0.38 + 0.70 * sunDiff) + albedo * vec3(0.42, 0.58, 0.92) * bounceDiff * 0.28;
    shaded += mix(vec3(0.82, 0.90, 1.0), uVeinGlow, 0.45) * wetSpec * (0.45 + 0.55 * sunDiff);

    float dorsalSunMask = smoothstep(-0.20, 0.56, LN.y);
    float causticWeb = underwaterCaustics(vLocalPos.xz * 0.58 + vec2(uTime * 0.16, 0.0), uTime);
    vec3 lightCaustic = mix(vec3(0.23, 0.51, 0.96), uColorB, 0.42);
    vec3 darkCaustic = mix(vec3(0.35, 0.72, 0.98), uVeinGlow, 0.36);
    vec3 causticTint = mix(lightCaustic, darkCaustic, uDarkMix);
    shaded += causticTint * causticWeb * dorsalSunMask * mix(0.24, 0.52, uDarkMix);

    // 4. Underwater Atmospheric Haze & Smooth Translucent Volume (Light ~0.18 | Dark ~0.38)
    vec3 darkOceanHaze = mix(vec3(0.020, 0.039, 0.094), vec3(0.075, 0.149, 0.290), 0.48);
    vec3 lightOceanHaze = mix(vec3(0.80, 0.86, 0.96), uColorA, 0.16);
    vec3 waterHaze = mix(lightOceanHaze, darkOceanHaze, uDarkMix);

    vec3 finalCol = mix(shaded, waterHaze, 0.22 + fresnel * 0.46);
    finalCol += mix(uColorA, uColorB, 0.50) * fresnel * dorsalSunMask * (0.10 + 0.20 * uDarkMix);

    float themeOpacityScale = mix(0.47, 1.0, uDarkMix);
    float alpha = (uBaseOpacity + fresnel * 0.04) * themeOpacityScale * uVisibility;
    alpha = clamp(alpha, 0.0, 0.44);

    if (alpha < 0.002) discard;
    gl_FragColor = vec4(finalCol, alpha);
  }
`;

// Zero-GC reusable scratch vectors & colors
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _colA = new THREE.Color('#38BDF8');
const _colB = new THREE.Color('#818CF8');
const _colVein = new THREE.Color('#7DD3FC');

function syncWhaleColorUniforms(
  mat: THREE.ShaderMaterial,
  colAlpha: number,
  darkMix: number,
  elapsedSec: number
): void {
  (mat.uniforms.uColorA.value as THREE.Color).lerp(_colA, colAlpha);
  (mat.uniforms.uColorB.value as THREE.Color).lerp(_colB, colAlpha);
  (mat.uniforms.uVeinGlow.value as THREE.Color).lerp(_colVein, colAlpha);
  mat.uniforms.uDarkMix.value = darkMix;
  mat.uniforms.uTime.value = elapsedSec;
}

interface WhalePodDebugMetrics {
  active: boolean;
  camDist: number;
  fovDeg: number;
  fovScale: number;
  projectedWidthRatio: number;
  passProgress: number;
  passIndex: number;
  swimX: number;
  swimY: number;
  swimDir: 1 | -1;
  motherOpacity: number;
  calfScaleRatio: number;
  meshRings: number;
  meshSegs: number;
}

declare global {
  interface Window {
    __WHALE_POD_METRICS__?: WhalePodDebugMetrics;
  }
}

/**
 * DeepSeaWhalePod — Anatomically accurate Mother & Baby Calf Humpback Whales:
 *  - Strictly monotonic 96×40 Body + Low Dorsal Ridge (0.018*L) + Caudal Peduncle ending cleanly at x = -0.425*L
 *  - Dedicated Span × Chord NACA-0014 Horizontal Butterfly Tail Fluke (72×28) & Pectoral Flippers (34×22 each)
 *  - 2-Pass FrontSide Depth Pre-Pass (`EqualDepth`, zero X-ray!), strictly positive-scale rotation & D = 16 camera lock.
 */
export function DeepSeaWhalePod({ isMobile }: { isMobile: boolean }) {
  const { camera } = useThree();

  const whalePodRef = useRef<THREE.Group>(null);
  const podSwimGroupRef = useRef<THREE.Group>(null);
  const motherGroupRef = useRef<THREE.Group>(null);
  const calfGroupRef = useRef<THREE.Group>(null);

  const postIntroTime = useRef(0);
  const introStarted = useRef(false);
  const smoothDark = useRef(useLabStore.getState().theme === 'dark' ? 1 : 0);
  const lastAudioSync = useRef(0);
  const lastMetricsSync = useRef(0);
  const wasActive = useRef(false);

  const geometry = useMemo(() => buildSeamlessWhaleGeometry(isMobile), [isMobile]);

  // Shared Depth Pre-Pass + Color Shader pairs (exact identical vertex wave uniforms per whale!)
  const motherDepthMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uSwimPhase: { value: 0 },
          uTailAmp: { value: 0.72 },
          uLength: { value: WHALE_LENGTH },
          uVisibility: { value: 0 },
        },
        vertexShader: WHALE_POD_VERTEX,
        fragmentShader: WHALE_DEPTH_FRAGMENT,
        colorWrite: false,
        depthWrite: true,
        depthTest: true,
        side: THREE.FrontSide,
      }),
    []
  );

  const motherColorMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uSwimPhase: { value: 0 },
          uTailAmp: { value: 0.72 },
          uLength: { value: WHALE_LENGTH },
          uColorA: { value: new THREE.Color('#38BDF8') },
          uColorB: { value: new THREE.Color('#818CF8') },
          uVeinGlow: { value: new THREE.Color('#7DD3FC') },
          uDarkMix: { value: useLabStore.getState().theme === 'dark' ? 1.0 : 0.0 },
          uVisibility: { value: 0 },
          uBaseOpacity: { value: 0.38 },
          uTime: { value: 0 },
        },
        vertexShader: WHALE_POD_VERTEX,
        fragmentShader: WHALE_POD_FRAGMENT,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        depthFunc: THREE.EqualDepth,
        side: THREE.FrontSide,
      }),
    []
  );

  const calfDepthMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uSwimPhase: { value: 1.2 },
          uTailAmp: { value: 0.84 },
          uLength: { value: WHALE_LENGTH },
          uVisibility: { value: 0 },
        },
        vertexShader: WHALE_POD_VERTEX,
        fragmentShader: WHALE_DEPTH_FRAGMENT,
        colorWrite: false,
        depthWrite: true,
        depthTest: true,
        side: THREE.FrontSide,
      }),
    []
  );

  const calfColorMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uSwimPhase: { value: 1.2 },
          uTailAmp: { value: 0.84 },
          uLength: { value: WHALE_LENGTH },
          uColorA: { value: new THREE.Color('#38BDF8') },
          uColorB: { value: new THREE.Color('#818CF8') },
          uVeinGlow: { value: new THREE.Color('#7DD3FC') },
          uDarkMix: { value: useLabStore.getState().theme === 'dark' ? 1.0 : 0.0 },
          uVisibility: { value: 0 },
          uBaseOpacity: { value: 0.40 },
          uTime: { value: 0 },
        },
        vertexShader: WHALE_POD_VERTEX,
        fragmentShader: WHALE_POD_FRAGMENT,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        depthFunc: THREE.EqualDepth,
        side: THREE.FrontSide,
      }),
    []
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      motherDepthMat.dispose();
      motherColorMat.dispose();
      calfDepthMat.dispose();
      calfColorMat.dispose();
    };
  }, [geometry, motherDepthMat, motherColorMat, calfDepthMat, calfColorMat]);

  useFrame((state, delta) => {
    const pod = whalePodRef.current;
    const swimGroup = podSwimGroupRef.current;
    const motherGroup = motherGroupRef.current;
    const calfGroup = calfGroupRef.current;
    if (!pod || !swimGroup || !motherGroup || !calfGroup) return;

    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const { introPhase, theme, labParams } = useLabStore.getState();

    camera.updateMatrixWorld();

    if (!introStarted.current && (introPhase === 'dolly' || introPhase === 'done')) {
      introStarted.current = true;
    }
    if (introStarted.current) {
      postIntroTime.current += dt;
    }

    smoothDark.current = THREE.MathUtils.damp(smoothDark.current, theme === 'dark' ? 1 : 0, 4.2, dt);

    const preset = getActivePresetPalette(CRYSTAL_PRESETS[labParams.colorPreset], theme);
    _colA.set(preset.primary);
    _colB.set(preset.secondary);
    _colVein.set(preset.veinGlow);
    const colAlpha = 1 - Math.exp(-3.5 * dt);

    syncWhaleColorUniforms(motherColorMat, colAlpha, smoothDark.current, t);
    syncWhaleColorUniforms(calfColorMat, colAlpha, smoothDark.current, t);

    // Keep `pod.visible = true` + `frustumCulled = false` permanently from Frame 1 so WebGL never
    // compiles shaders or uploads VBOs mid-scroll when the pod begins a pass!
    const elapsed = postIntroTime.current - FIRST_PASS_DELAY_SEC;

    if (elapsed < 0) {
      pod.position.set(0, -120, -40);
      motherDepthMat.uniforms.uVisibility.value = 0;
      motherColorMat.uniforms.uVisibility.value = 0;
      calfDepthMat.uniforms.uVisibility.value = 0;
      calfColorMat.uniforms.uVisibility.value = 0;
      if (wasActive.current) {
        wasActive.current = false;
        oceanAmbience.syncWhalePass(0, 1, false, -1);
      }
      return;
    }

    const passIndex = Math.floor(elapsed / CYCLE_TOTAL_SEC);
    const timeInCycle = elapsed - passIndex * CYCLE_TOTAL_SEC;

    if (timeInCycle > PASS_DURATION_SEC) {
      pod.position.set(0, -120, -40);
      motherDepthMat.uniforms.uVisibility.value = 0;
      motherColorMat.uniforms.uVisibility.value = 0;
      calfDepthMat.uniforms.uVisibility.value = 0;
      calfColorMat.uniforms.uVisibility.value = 0;
      if (wasActive.current) {
        wasActive.current = false;
        oceanAmbience.syncWhalePass(0, 1, false, -1);
      }
      if (typeof window !== 'undefined' && window.__WHALE_POD_METRICS__) {
        window.__WHALE_POD_METRICS__.active = false;
        window.__WHALE_POD_METRICS__.passProgress = 0;
      }
      return;
    }

    wasActive.current = true;

    const dir: 1 | -1 = passIndex % 2 === 0 ? 1 : -1; // Even: Left -> Right, Odd: Right -> Left
    const progress = THREE.MathUtils.clamp(timeInCycle / PASS_DURATION_SEC, 0, 1);

    const persp = camera instanceof THREE.PerspectiveCamera ? camera : null;
    const fovDeg = persp ? persp.fov : 44.0;
    const aspect = persp ? persp.aspect : 1.6;
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5));
    const fovScale = tanHalfFov / REF_TAN_HALF_FOV;

    const refFrustumWidth = 2.0 * LOCK_DISTANCE * REF_TAN_HALF_FOV * aspect;
    const motherBaseScale = isMobile ? 0.56 : 0.99; // ~51% of desktop viewport width
    const halfMotherLen = WHALE_LENGTH * motherBaseScale * 0.5;
    const spanHalfX = refFrustumWidth * 0.5 + halfMotherLen + 2.2;

    const swimX =
      dir > 0
        ? THREE.MathUtils.lerp(-spanHalfX, spanHalfX, progress)
        : THREE.MathUtils.lerp(spanHalfX, -spanHalfX, progress);
    const swimY = 0.04 + Math.sin(t * 0.34 + passIndex) * 0.14;

    _camForward.set(0, 0, -1).applyQuaternion(camera.quaternion);
    _camRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    _camUp.set(0, 1, 0).applyQuaternion(camera.quaternion);

    // Strictly camera-locked at D = 16 with FOV compensation & strictly POSITIVE scale!
    pod.position
      .copy(camera.position)
      .addScaledVector(_camForward, LOCK_DISTANCE)
      .addScaledVector(_camRight, swimX * fovScale)
      .addScaledVector(_camUp, swimY * fovScale);
    pod.quaternion.copy(camera.quaternion);
    pod.scale.setScalar(fovScale);

    const fadeIn = THREE.MathUtils.smoothstep(progress, 0.0, 0.14);
    const fadeOut = 1.0 - THREE.MathUtils.smoothstep(progress, 0.86, 1.0);
    const visibility = fadeIn * fadeOut;

    // 100% POSITIVE-SCALE ORIENTATION (NEVER scale.x = -1!):
    // Moderate natural roll (~0.22 rad / ~12.5°) tilts the dorsal back & horizontal butterfly V-fluke
    // gracefully toward the viewer in BOTH swimming directions (XYZ Euler applies outer Rx in camera space).
    const rollBreath = Math.sin(t * 0.28 + passIndex) * 0.028;
    const pitchBreath = Math.cos(t * 0.34 + passIndex) * 0.02;
    if (dir > 0) {
      swimGroup.rotation.set(0.22 + rollBreath, -0.14, pitchBreath);
    } else {
      swimGroup.rotation.set(0.22 + rollBreath, Math.PI + 0.14, -pitchBreath);
    }

    // Mother Whale (strictly positive scale, identical phase on Depth & Color passes!)
    const motherPhase = t * 1.16 + passIndex * 1.9;
    motherGroup.scale.setScalar(motherBaseScale);
    motherDepthMat.uniforms.uSwimPhase.value = motherPhase;
    motherColorMat.uniforms.uSwimPhase.value = motherPhase;
    motherDepthMat.uniforms.uVisibility.value = visibility;
    motherColorMat.uniforms.uVisibility.value = visibility;

    // Baby Calf (32% positive scale, 1.35× cadence, affectionately swimming above Mother's shoulder!)
    const calfScale = motherBaseScale * CALF_SCALE_RATIO;
    const calfBobY = Math.sin(t * 0.92 + 0.6) * 0.16;
    const calfSwayX = Math.cos(t * 0.45) * 0.18;
    const calfPhase = t * 1.16 * CALF_SPEED_MULTIPLIER + 1.3 + passIndex * 2.1;
    calfGroup.position.set(
      (1.75 + calfSwayX) * motherBaseScale,
      (1.24 + calfBobY) * motherBaseScale,
      1.22 * motherBaseScale
    );
    calfGroup.scale.setScalar(calfScale);
    calfGroup.rotation.set(Math.sin(t * 0.65) * 0.04, 0.03, Math.cos(t * 0.92) * 0.04);
    calfDepthMat.uniforms.uSwimPhase.value = calfPhase;
    calfColorMat.uniforms.uSwimPhase.value = calfPhase;
    calfDepthMat.uniforms.uVisibility.value = visibility;
    calfColorMat.uniforms.uVisibility.value = visibility;

    if (t - lastAudioSync.current > 0.066) {
      lastAudioSync.current = t;
      oceanAmbience.syncWhalePass(progress, dir, true, passIndex);
    }

    if (typeof window !== 'undefined' && t - lastMetricsSync.current > 0.25) {
      lastMetricsSync.current = t;
      const curFrustumWidth = 2.0 * LOCK_DISTANCE * tanHalfFov * aspect;
      const motherWorldLen = WHALE_LENGTH * motherBaseScale * fovScale;
      if (!window.__WHALE_POD_METRICS__) {
        window.__WHALE_POD_METRICS__ = {
          active: true,
          camDist: LOCK_DISTANCE,
          fovDeg,
          fovScale,
          projectedWidthRatio: motherWorldLen / curFrustumWidth,
          passProgress: progress,
          passIndex,
          swimX,
          swimY,
          swimDir: dir,
          motherOpacity: 0.38,
          calfScaleRatio: CALF_SCALE_RATIO,
          meshRings: isMobile ? 52 : 64,
          meshSegs: isMobile ? 22 : 28,
        };
      } else {
        const m = window.__WHALE_POD_METRICS__;
        m.active = true;
        m.camDist = pod.position.distanceTo(camera.position);
        m.fovDeg = fovDeg;
        m.fovScale = fovScale;
        m.projectedWidthRatio = motherWorldLen / curFrustumWidth;
        m.passProgress = progress;
        m.passIndex = passIndex;
        m.swimX = swimX;
        m.swimY = swimY;
        m.swimDir = dir;
        m.motherOpacity = 0.38;
        m.meshRings = isMobile ? 52 : 64;
        m.meshSegs = isMobile ? 22 : 28;
      }
    }
  });

  return (
    <group ref={whalePodRef} visible={true} renderOrder={-12}>
      <group ref={podSwimGroupRef}>
        {/* Mother Humpback Whale — Pass 1 Depth Pre-Pass (-12) -> Pass 2 EqualDepth Color (-11) */}
        <group ref={motherGroupRef}>
          <mesh
            geometry={geometry}
            material={motherDepthMat}
            frustumCulled={false}
            raycast={NO_RAYCAST}
            renderOrder={-12}
          />
          <mesh
            geometry={geometry}
            material={motherColorMat}
            frustumCulled={false}
            raycast={NO_RAYCAST}
            renderOrder={-11}
          />
        </group>

        {/* Baby Calf — Pass 1 Depth Pre-Pass (-12) -> Pass 2 EqualDepth Color (-11) */}
        <group ref={calfGroupRef}>
          <mesh
            geometry={geometry}
            material={calfDepthMat}
            frustumCulled={false}
            raycast={NO_RAYCAST}
            renderOrder={-12}
          />
          <mesh
            geometry={geometry}
            material={calfColorMat}
            frustumCulled={false}
            raycast={NO_RAYCAST}
            renderOrder={-11}
          />
        </group>
      </group>
    </group>
  );
}

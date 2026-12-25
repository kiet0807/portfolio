import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { oceanAmbience } from '../../audio/oceanAmbience';
import { CRYSTAL_PRESETS, getActivePresetPalette, useLabStore } from '../../store/useLabStore';
import { jellyfishLivePos } from './FlowCreature';

const DESKTOP_FISH_COUNT = 22;
const MOBILE_FISH_COUNT = 8;
const NO_RAYCAST = () => null;

interface FishSpec {
  bandRadius: number;
  studioRadius: number;
  angle0: number;
  bandY: number;
  bandZScale: number;
  orbitTiltX: number;
  orbitTiltZ: number;
  cruiseSpeed: number;
  scale: number;
  hueShift: number;
  phaseOffset: number;
  direction: 1 | -1;
}

// Pre-seeded diverse 3D shoal layers (spacious airy 3D ribbons around the jellyfish, zero fish overlap!)
const ALL_FISH_SPECS: FishSpec[] = Array.from({ length: DESKTOP_FISH_COUNT }, (_, i) => {
  const layer = i % 3; // 0 = inner glide, 1 = mid ribbon, 2 = outer halo
  const baseRadius = layer === 0 ? 1.38 : layer === 1 ? 1.92 : 2.52;
  const studioRadius = layer === 0 ? 1.24 : layer === 1 ? 1.78 : 2.32;
  const frac = i / DESKTOP_FISH_COUNT;

  return {
    bandRadius: baseRadius + ((i * 37) % 10) * 0.045,
    studioRadius: studioRadius + ((i * 29) % 10) * 0.04,
    angle0: frac * Math.PI * 2 + (layer * 0.55),
    bandY: ((i % 5) - 2) * 0.34 + (layer === 0 ? -0.1 : 0.08),
    bandZScale: 0.72 + (layer * 0.14),
    orbitTiltX: (layer === 1 ? -1 : 1) * (0.22 + (i % 4) * 0.07),
    orbitTiltZ: ((i % 2 === 0 ? 1 : -1) * (0.14 + (i % 3) * 0.08)),
    cruiseSpeed: 0.92 + ((i * 19) % 11) * 0.045,
    scale: 0.28 + ((i * 23) % 7) * 0.026,
    hueShift: ((i * 41) % 10) / 10,
    phaseOffset: i * 0.93,
    direction: i % 5 === 0 ? -1 : 1,
  };
});

/**
 * Builds a single merged aerodynamic reef/abyssal fish BufferGeometry (nose facing +Z, tail at -Z):
 *  - Streamlined fusiform body (smooth nose -> full torso -> slender caudal peduncle)
 *  - Sweeping forked crescent caudal (tail) fin
 *  - Arching dorsal crest fin + delicate ventral anal fin
 *  - Paired wing-like pectoral fins
 * Custom vertex attributes:
 *  - `aSpineT`     (0 = snout tip .. 1 = tail tip) for traveling swimming undulation
 *  - `aPartKind`   (0 = pearlescent body, 1 = gossamer translucent fin)
 *  - `aFinFlutter` (0 on body, 0..1 along pectoral fin wingspan)
 */
function createAerodynamicFishGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const spineTs: number[] = [];
  const partKinds: number[] = [];
  const finFlutters: number[] = [];
  const indices: number[] = [];

  const addVertex = (
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    spineT: number,
    partKind: number,
    finFlutter: number
  ): number => {
    const idx = positions.length / 3;
    positions.push(x, y, z);
    uvs.push(u, v);
    spineTs.push(spineT);
    partKinds.push(partKind);
    finFlutters.push(finFlutter);
    return idx;
  };

  // -------------------------------------------------------------------------
  // 1. Smooth Organic Fusiform Body (nose z = +0.54 -> peduncle z = -0.44)
  //    Optimized 20 × 14 mesh (~64% fewer tris across 22 instanced fish, silky curved silhouette!)
  // -------------------------------------------------------------------------
  const rings = 20;
  const segs = 14;
  const zNose = 0.54;
  const zPeduncle = -0.44;
  const bodyStartIdx = 0;

  for (let r = 0; r <= rings; r++) {
    const t = r / rings; // 0 = rounded snout apex, 1 = slender caudal peduncle
    // Subtle cosine spacing near nose for ultra-smooth rounded dome silhouette
    const tCurved = t < 0.25 ? t * (0.78 + 0.88 * t) : t;
    const z = THREE.MathUtils.lerp(zNose, zPeduncle, tCurved);
    const spineT = t * 0.66;

    // Continuous smooth analytic Beta-like fusiform envelope (peak at t ≈ 0.29, sleek taper to tail)
    const noseDome = Math.pow(Math.max(0.0, t), 0.44);
    const tailSweep = Math.pow(Math.max(0.0, 1 - t), 1.06);
    const rawProfile = Math.min(1.0, noseDome * tailSweep * 2.46);
    // Keep slender smooth peduncle at t -> 1 so caudal fin blends seamlessly
    const peduncleFloor = Math.pow(t, 2.2) * 0.11;
    const profile = t === 0 ? 0.002 : Math.max(peduncleFloor, rawProfile);

    const halfWidth = Math.max(0.002, profile * 0.092);
    const halfHeight = Math.max(0.002, profile * 0.165);
    // Flowing organic dorsal arch peaking around shoulder
    const centerY = Math.sin(Math.pow(t, 0.86) * Math.PI) * 0.022;

    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Sleek organic cross-section: rounded crown dorsal ridge, soft pearlescent belly
      const dorsalWeight = sinT >= 0 ? Math.pow(sinT, 0.94) : -Math.pow(-sinT, 1.04) * 0.94;
      const flankSoftness = 1.0 + 0.06 * Math.cos(theta * 2.0);
      const x = cosT * halfWidth * flankSoftness;
      const y = centerY + dorsalWeight * halfHeight;

      addVertex(x, y, z, t, u, spineT, 0.0, 0.0);
    }
  }

  const stride = segs + 1;
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      const a = bodyStartIdx + r * stride + s;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  // Helper for smooth high-resolution double-sided gossamer fin grids
  const addFinGrid = (
    cols: number,
    rows: number,
    evalPoint: (u: number, v: number) => {
      x: number;
      y: number;
      z: number;
      spineT: number;
      flutter: number;
      edgeU: number;
      edgeV: number;
    }
  ) => {
    const base = positions.length / 3;
    for (let r = 0; r <= rows; r++) {
      const v = r / rows;
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const p = evalPoint(u, v);
        addVertex(p.x, p.y, p.z, p.edgeU, p.edgeV, p.spineT, 1.0, p.flutter);
      }
    }
    const rowStride = cols + 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = base + r * rowStride + c;
        const b = a + 1;
        const d = a + rowStride;
        const e = d + 1;
        indices.push(a, d, b);
        indices.push(b, d, e);
        indices.push(a, b, d);
        indices.push(b, e, d);
      }
    }
  };

  // -------------------------------------------------------------------------
  // 2. Soft Crescent Forked Caudal (Tail) Fin (z = -0.40 -> -0.92, 8x10 smooth mesh)
  // -------------------------------------------------------------------------
  addFinGrid(8, 10, (u, v) => {
    const sy = (v - 0.5) * 2.0; // -1 .. +1
    const absSy = Math.abs(sy);

    // Graceful crescent moon tail fork with fluid swept outer tips
    const crescentCurve = 0.22 + 0.29 * Math.pow(absSy, 1.65) + 0.04 * Math.sin(absSy * Math.PI);
    const z = -0.40 - u * crescentCurve;
    const spreadEase = Math.pow(u, 0.85);
    const heightSpan = 0.022 + spreadEase * (0.275 * (0.76 + 0.24 * Math.sin(u * Math.PI * 0.65)));
    const y = sy * heightSpan;
    const x = Math.sin(u * Math.PI) * 0.0035 * (1 - absSy * 0.55);
    const spineT = 0.64 + u * 0.36;
    return { x, y, z, spineT, flutter: 0.0, edgeU: u, edgeV: absSy };
  });

  // -------------------------------------------------------------------------
  // 3. Flowing Swept Dorsal Crest Fin (y > 0, z = +0.18 -> -0.34, 6x4 smooth mesh)
  // -------------------------------------------------------------------------
  addFinGrid(6, 4, (u, v) => {
    const zRoot = THREE.MathUtils.lerp(0.18, -0.30, u);
    const sweepBack = Math.pow(v, 1.15) * (0.16 + u * 0.11);
    const z = zRoot - sweepBack;

    const spineBaseY = 0.148 * Math.pow(Math.max(0.14, 1 - u * 0.72), 1.12);
    const archH = Math.sin(Math.pow(u, 0.72) * Math.PI) * 0.168;
    const y = spineBaseY + v * archH;
    const spineT = THREE.MathUtils.clamp((0.54 - z) / 1.46, 0.2, 0.82);
    return { x: 0, y, z, spineT, flutter: 0.0, edgeU: v, edgeV: Math.abs(u - 0.5) * 2.0 };
  });

  // -------------------------------------------------------------------------
  // 4. Delicate Ventral / Anal Ribbon Fin (y < 0, z = -0.05 -> -0.38, 5x3 smooth mesh)
  // -------------------------------------------------------------------------
  addFinGrid(5, 3, (u, v) => {
    const zRoot = THREE.MathUtils.lerp(-0.05, -0.35, u);
    const z = zRoot - Math.pow(v, 1.15) * 0.095;
    const baseY = -0.102 * (1 - u * 0.62);
    const finDrop = Math.sin(Math.pow(u, 0.8) * Math.PI) * 0.098;
    const y = baseY - v * finDrop;
    const spineT = THREE.MathUtils.clamp((0.54 - z) / 1.46, 0.36, 0.82);
    return { x: 0, y, z, spineT, flutter: 0.0, edgeU: v, edgeV: Math.abs(u - 0.5) * 2.0 };
  });

  // -------------------------------------------------------------------------
  // 5. Thin Sweeping Hydrofoil Pectoral Fins (Left & Right, 6x4 smooth mesh)
  // -------------------------------------------------------------------------
  for (const side of [-1, 1] as const) {
    addFinGrid(6, 4, (u, v) => {
      const tipTaper = 1.0 - Math.pow(v, 1.2) * 0.34;
      const wingSpan = 0.29 * Math.sin(u * Math.PI * 0.5) * tipTaper;
      const x = side * (0.068 + wingSpan);
      const zLead = 0.19 - Math.pow(u, 1.15) * 0.25;
      const zTrail = 0.05 - u * 0.29;
      const z = THREE.MathUtils.lerp(zLead, zTrail, v);
      const y = -0.044 - u * 0.052 + Math.sin(u * Math.PI) * 0.018 - v * 0.022;
      const spineT = THREE.MathUtils.clamp((0.54 - z) / 1.46, 0.16, 0.58);
      return {
        x,
        y,
        z,
        spineT,
        flutter: u * (0.65 + v * 0.35) * side,
        edgeU: u,
        edgeV: v,
      };
    });
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aSpineT', new THREE.Float32BufferAttribute(spineTs, 1));
  geo.setAttribute('aPartKind', new THREE.Float32BufferAttribute(partKinds, 1));
  geo.setAttribute('aFinFlutter', new THREE.Float32BufferAttribute(finFlutters, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Weld body seam normals (s = 0 and s = segs) + smooth nose tip normal (+Z) for liquid-glass shading
  const normAttr = geo.attributes.normal as THREE.BufferAttribute;
  const normArr = normAttr.array as Float32Array;
  for (let s = 0; s <= segs; s++) {
    const p = s * 3;
    normArr[p] = 0;
    normArr[p + 1] = 0;
    normArr[p + 2] = 1;
  }
  for (let r = 1; r <= rings; r++) {
    const first = (r * stride) * 3;
    const last = (r * stride + segs) * 3;
    const nx = normArr[first] + normArr[last];
    const ny = normArr[first + 1] + normArr[last + 1];
    const nz = normArr[first + 2] + normArr[last + 2];
    const len = Math.hypot(nx, ny, nz) || 1;
    normArr[first] = normArr[last] = nx / len;
    normArr[first + 1] = normArr[last + 1] = ny / len;
    normArr[first + 2] = normArr[last + 2] = nz / len;
  }
  normAttr.needsUpdate = true;

  return geo;
}

const FISH_VERTEX_SHADER = /* glsl */ `
  attribute float aSpineT;
  attribute float aPartKind;
  attribute float aFinFlutter;
  attribute vec4 aFishState; // x: swimPhase, y: swimAmp, z: hueShift, w: speedGlow

  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  varying vec2 vUv;
  varying float vSpineT;
  varying float vPartKind;
  varying float vHueShift;
  varying float vSpeedGlow;

  void main() {
    float phase = aFishState.x;
    float amp = aFishState.y;
    float spine = clamp(aSpineT, 0.0, 1.0);

    // Authentic carangiform swimming wave: minimal head yaw, fluid S-wave sweep to crescent tail tips
    float env = 0.03 + 0.97 * pow(spine, 1.68);
    float waveArg = phase - spine * 4.75;
    float waveX = sin(waveArg) * env * amp;

    // Spatial slope along spine for realistic flexing normal highlight shimmer
    float dWaveDz = cos(waveArg) * 4.75 * env * amp * 0.38;

    vec3 pos = position;
    pos.x += waveX;

    // Gentle gliding flutter on paired pectoral fins
    if (abs(aFinFlutter) > 0.001) {
      float sideSign = sign(aFinFlutter);
      float wingT = abs(aFinFlutter);
      pos.y += sin(phase * 0.72 + sideSign * 0.45 - wingT * 1.45) * wingT * 0.04;
      pos.z -= wingT * 0.016 * cos(phase * 0.72);
    }

    vec3 norm = normalize(normal + vec3(0.0, 0.0, -dWaveDz));

    vec4 worldPos = modelMatrix * instanceMatrix * vec4(pos, 1.0);
    vec4 mvPos = viewMatrix * worldPos;

    mat3 instNormalMat = mat3(viewMatrix * modelMatrix * instanceMatrix);
    vNormalView = normalize(instNormalMat * norm);
    vViewDir = normalize(-mvPos.xyz);
    vLocalPos = pos;
    vUv = uv;
    vSpineT = spine;
    vPartKind = aPartKind;
    vHueShift = aFishState.z;
    vSpeedGlow = aFishState.w;

    gl_Position = projectionMatrix * mvPos;
  }
`;

const FISH_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform vec3 uVeinGlow;
  uniform float uDarkMix;
  uniform float uDiamondMix;
  uniform float uTime;

  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  varying vec2 vUv;
  varying float vSpineT;
  varying float vPartKind;
  varying float vHueShift;
  varying float vSpeedGlow;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewDir);
    float ndv = abs(dot(N, V));
    float fresnel = pow(1.0 - ndv, 2.05);

    // Studio key & rim directional lighting (soft organic highlights, zero harsh bars)
    vec3 keyDir = normalize(vec3(-0.35, 0.78, 0.52));
    vec3 fillDir = normalize(vec3(0.55, -0.22, 0.78));
    float diff = 0.46 + 0.54 * max(0.0, dot(N, keyDir));
    float spec = pow(max(0.0, dot(N, normalize(keyDir + V))), 52.0) * 0.78
               + pow(max(0.0, dot(N, normalize(fillDir + V))), 32.0) * 0.34;

    // Crisp bioluminescent lateral-line stripe curving gracefully along flank + traveling glow pulse!
    float bodyT = clamp(vSpineT / 0.66, 0.0, 1.0);
    float archCenterY = sin(pow(max(0.001, bodyT), 0.86) * 3.14159) * 0.022 + 0.012;
    float stripeDist = abs(vLocalPos.y - archCenterY);
    float lateralCore = exp(-pow(stripeDist * 42.0, 2.0));
    float lateralHalo = exp(-pow(stripeDist * 14.0, 2.0)) * 0.45;
    float stripeTravel = 0.68 + 0.32 * sin(vSpineT * 14.0 - uTime * 3.4 + vHueShift * 6.2831);
    float lateralLine = (lateralCore + lateralHalo) * stripeTravel * (1.0 - vPartKind)
                      * smoothstep(0.06, 0.22, vSpineT) * (1.0 - smoothstep(0.62, 0.88, vSpineT));

    float eyeSpot = exp(-dot(vLocalPos.yz - vec2(0.036, 0.37), vLocalPos.yz - vec2(0.036, 0.37)) * 1900.0) * (1.0 - vPartKind);
    float finRimSoft = smoothstep(0.48, 0.96, vUv.x);
    float dorsalMask = smoothstep(-0.08, 0.14, vLocalPos.y);

    // 1. LIGHT MODE: Pure Crystal Ice-Silver Body (#E0F2FE / #BAE6FD), Cerulean Dorsal (#0284C7) & Soft Ice Cyan Fins (#38BDF8 / #7DD3FC)
    vec3 iceSilverBelly = vec3(0.878, 0.949, 0.996); // #E0F2FE
    vec3 iceSkyFlank = vec3(0.729, 0.902, 0.992);    // #BAE6FD
    vec3 ceruleanBack = mix(vec3(0.008, 0.518, 0.780), uColorA, 0.32); // #0284C7 Cerulean spine
    vec3 periwinkleSheen = vec3(0.780, 0.824, 0.996); // #C7D2FE subtle nacre
    vec3 lightTorso = mix(iceSilverBelly, iceSkyFlank, 0.5 + 0.5 * sin(vSpineT * 4.2 + vHueShift * 6.2831));
    lightTorso = mix(lightTorso, ceruleanBack, smoothstep(0.02, 0.56, dorsalMask) * 0.74);
    lightTorso = mix(lightTorso, periwinkleSheen, (1.0 - dorsalMask) * fresnel * 0.28);
    lightTorso = lightTorso * (0.68 + 0.32 * diff);
    lightTorso = mix(lightTorso, vec3(0.008, 0.518, 0.780), fresnel * 0.48); // crisp #0284C7 crystal water contour

    vec3 softIceFin = mix(vec3(0.490, 0.827, 0.988), vec3(0.220, 0.741, 0.973), clamp(vUv.x * 0.82 + vHueShift * 0.16, 0.0, 1.0)); // #7DD3FC -> #38BDF8
    softIceFin = mix(iceSilverBelly, softIceFin, 0.68 + vUv.x * 0.32);
    vec3 lightCol = mix(lightTorso, softIceFin, vPartKind);
    lightCol = mix(lightCol, vec3(0.055, 0.647, 0.914), clamp(lateralLine * (0.46 + vSpeedGlow * 0.32), 0.0, 0.68));
    lightCol += vec3(1.0) * spec * (1.0 - vPartKind * 0.72) * 0.46;
    lightCol = mix(lightCol, vec3(0.012, 0.298, 0.506), eyeSpot * 0.82);

    // 2. DARK MODE: Translucent Ice-Sapphire Silver Body (#93C5FD) × Warm Champagne Gold Fins (#F5D491)
    float pearlPhase = fresnel * 1.35 + vSpineT * 0.65 + vHueShift * 0.85 + uTime * 0.08;
    vec3 darkNacre = mix(vec3(0.576, 0.773, 0.992), vec3(0.961, 0.831, 0.569), 0.42 + 0.38 * sin(6.283185 * pearlPhase));
    vec3 darkSilverSapphire = mix(vec3(0.576, 0.773, 0.992), vec3(0.86, 0.92, 0.99), 1.0 - dorsalMask * 0.62);
    darkSilverSapphire = mix(darkSilverSapphire, uColorA, 0.22 * dorsalMask);
    vec3 darkBody = darkSilverSapphire * (0.48 + 0.52 * diff) + darkNacre * fresnel * 0.78;

    vec3 champagneGoldFin = mix(vec3(0.75, 0.85, 0.98), vec3(0.961, 0.831, 0.569), clamp(0.36 + vUv.x * 0.64, 0.0, 1.0)); // -> #F5D491
    vec3 darkCol = mix(darkBody, mix(champagneGoldFin, uVeinGlow, 0.38), vPartKind);
    darkCol += mix(vec3(0.961, 0.831, 0.569), vec3(0.94, 0.98, 1.0), 0.38) * lateralLine * (0.88 + vSpeedGlow * 0.60);
    darkCol += vec3(0.961, 0.831, 0.569) * vPartKind * (fresnel * 0.42 + finRimSoft * 0.26) * (0.58 + vSpeedGlow * 0.24);
    darkCol += mix(vec3(1.0), uColorB, 0.25) * spec * (1.0 - vPartKind * 0.78) * 0.68;
    darkCol = mix(darkCol, vec3(0.88, 0.95, 1.0), eyeSpot * 0.58);

    vec3 col = mix(lightCol, darkCol, uDarkMix);

    // Translucent crystal ice-water alpha in Light Mode + pearlescent glass alpha in Dark Mode
    float bodyAlpha = mix(mix(0.76, 0.92, fresnel), mix(0.80, 0.94, fresnel), uDarkMix);
    float finFeather = 1.0 - smoothstep(0.54, 1.0, vUv.x) * mix(0.46, 0.58, uDarkMix);
    float lightFinAlpha = mix(0.38, 0.66, fresnel * 0.62 + finRimSoft * 0.24) * finFeather;
    float darkFinAlpha = mix(0.30, 0.58, fresnel * 0.65 + finRimSoft * 0.22) * finFeather;
    float alpha = mix(bodyAlpha, mix(lightFinAlpha, darkFinAlpha, uDarkMix), vPartKind);

    gl_FragColor = vec4(col, clamp(alpha, 0.16, 0.96));
  }
`;

// Zero-GC reusable scratch math objects (allocated once at module scope!)
const _zero = new THREE.Vector3(0, 0, 0);
const _worldUp = new THREE.Vector3(0, 1, 0);
const _altUp = new THREE.Vector3(0, 0, 1);
const _forward = new THREE.Vector3();
const _negForward = new THREE.Vector3();
const _prevForward = new THREE.Vector3();
const _turnCross = new THREE.Vector3();
const _posVec = new THREE.Vector3();
const _scaleVec = new THREE.Vector3();
const _lookMat = new THREE.Matrix4();
const _targetQuat = new THREE.Quaternion();
const _bankQuat = new THREE.Quaternion();
const _instMat = new THREE.Matrix4();

const _colA = new THREE.Color('#38BDF8');
const _colB = new THREE.Color('#818CF8');
const _colC = new THREE.Color('#FFFFFF');
const _colVein = new THREE.Color('#7DD3FC');

interface ShoalState {
  px: Float32Array;
  py: Float32Array;
  pz: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  vz: Float32Array;
  orbitAngle: Float32Array;
  swimPhase: Float32Array;
  bank: Float32Array;
  surge: Float32Array;
  quats: THREE.Quaternion[];
  stateAttrArray: Float32Array;
}

/**
 * MarineSchool — Pearlescent 3D Shoal of 20 Fish (Desktop) / 10 Fish (Mobile)
 * swimming in coordinated, velocity-locked ribbons around the live swimming jellyfish!
 * Single InstancedMesh draw call, GPU carangiform tail undulation, Zero-GC useFrame.
 */
export function MarineSchool({ isMobile }: { isMobile: boolean }) {
  const { camera } = useThree();
  const count = isMobile ? MOBILE_FISH_COUNT : DESKTOP_FISH_COUNT;

  const meshRef = useRef<THREE.InstancedMesh>(null);
  const smoothStudio = useRef(0);
  const smoothDark = useRef(useLabStore.getState().theme === 'dark' ? 1 : 0);
  const smoothScrollVel = useRef(0);
  const lastShockwave = useRef(0);
  const lastAudioSync = useRef(0);

  const geometry = useMemo(() => createAerodynamicFishGeometry(), []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColorA: { value: new THREE.Color('#38BDF8') },
          uColorB: { value: new THREE.Color('#818CF8') },
          uColorC: { value: new THREE.Color('#FFFFFF') },
          uVeinGlow: { value: new THREE.Color('#7DD3FC') },
          uDarkMix: { value: useLabStore.getState().theme === 'dark' ? 1.0 : 0.0 },
          uDiamondMix: { value: 0.0 },
          uTime: { value: 0.0 },
        },
        vertexShader: FISH_VERTEX_SHADER,
        fragmentShader: FISH_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: true,
        blending: THREE.NormalBlending,
        side: THREE.FrontSide,
      }),
    []
  );

  // Zero-GC Typed Buffers & Persistent Per-Fish Orientation Quaternions
  const shoal = useMemo<ShoalState>(() => {
    const px = new Float32Array(count);
    const py = new Float32Array(count);
    const pz = new Float32Array(count);
    const vx = new Float32Array(count);
    const vy = new Float32Array(count);
    const vz = new Float32Array(count);
    const orbitAngle = new Float32Array(count);
    const swimPhase = new Float32Array(count);
    const bank = new Float32Array(count);
    const surge = new Float32Array(count);
    const quats: THREE.Quaternion[] = [];
    const stateAttrArray = new Float32Array(count * 4);

    for (let i = 0; i < count; i++) {
      const spec = ALL_FISH_SPECS[i];
      const ang = spec.angle0;
      const r = spec.bandRadius * (isMobile ? 0.65 : 1.0);
      const x = jellyfishLivePos.x + Math.cos(ang) * r;
      const y = jellyfishLivePos.y + spec.bandY;
      const z = jellyfishLivePos.z + Math.sin(ang) * r * spec.bandZScale;

      px[i] = x;
      py[i] = y;
      pz[i] = z;

      // Initial velocity tangent to orbit
      vx[i] = -Math.sin(ang) * spec.direction * spec.cruiseSpeed;
      vy[i] = 0.04;
      vz[i] = Math.cos(ang) * spec.direction * spec.cruiseSpeed * spec.bandZScale;

      orbitAngle[i] = ang;
      swimPhase[i] = spec.phaseOffset;
      quats.push(new THREE.Quaternion());

      stateAttrArray[i * 4 + 0] = spec.phaseOffset;
      stateAttrArray[i * 4 + 1] = 0.09;
      stateAttrArray[i * 4 + 2] = spec.hueShift;
      stateAttrArray[i * 4 + 3] = 0.0;
    }

    return {
      px,
      py,
      pz,
      vx,
      vy,
      vz,
      orbitAngle,
      swimPhase,
      bank,
      surge,
      quats,
      stateAttrArray,
    };
  }, [count, isMobile]);

  const stateAttr = useMemo(
    () => new THREE.InstancedBufferAttribute(shoal.stateAttrArray, 4),
    [shoal.stateAttrArray]
  );

  useEffect(() => {
    geometry.setAttribute('aFishState', stateAttr);
    return () => {
      geometry.deleteAttribute('aFishState');
    };
  }, [geometry, stateAttr]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const dt = Math.min(delta, 0.045);
    const t = state.clock.elapsedTime;
    const {
      prismVortexActive,
      introPhase,
      mouse,
      scrollProgress,
      scrollVelocity,
      labParams,
      theme,
      shockwaveTick,
      isHolding,
    } = useLabStore.getState();

    // Detect hydrodynamic current surge impulse (click or Studio button)
    if (shockwaveTick !== lastShockwave.current) {
      lastShockwave.current = shockwaveTick;
      for (let i = 0; i < count; i++) {
        shoal.surge[i] = 1.0;
        // Boost forward glide velocity along current heading + subtle outward swirl
        const sp = Math.hypot(shoal.vx[i], shoal.vy[i], shoal.vz[i]) || 1;
        const boost = 2.4 + (i % 4) * 0.35;
        shoal.vx[i] += (shoal.vx[i] / sp) * boost;
        shoal.vy[i] += ((i % 3) - 1) * 0.45;
        shoal.vz[i] += (shoal.vz[i] / sp) * boost;
      }
    }

    const inShowcase = prismVortexActive || introPhase === 'dolly' || introPhase === 'shutter';
    smoothStudio.current = THREE.MathUtils.damp(smoothStudio.current, inShowcase ? 1 : 0, 2.6, dt);
    smoothDark.current = THREE.MathUtils.damp(smoothDark.current, theme === 'dark' ? 1 : 0, 4.5, dt);
    smoothScrollVel.current = THREE.MathUtils.damp(
      smoothScrollVel.current,
      THREE.MathUtils.clamp(scrollVelocity * 0.025, -2.0, 2.0),
      5.2,
      dt
    );

    const showcase = smoothStudio.current;
    const dark = smoothDark.current;
    const scrollCurrent = smoothScrollVel.current;

    // Update pearlescent glass shader palette smoothly from active Crystal Preset
    const preset = getActivePresetPalette(CRYSTAL_PRESETS[labParams.colorPreset], theme);
    _colA.set(preset.primary);
    _colB.set(preset.secondary);
    _colC.set(preset.tertiary);
    _colVein.set(preset.veinGlow);

    const colAlpha = 1 - Math.exp(-5.0 * dt);
    (material.uniforms.uColorA.value as THREE.Color).lerp(_colA, colAlpha);
    (material.uniforms.uColorB.value as THREE.Color).lerp(_colB, colAlpha);
    (material.uniforms.uColorC.value as THREE.Color).lerp(_colC, colAlpha);
    (material.uniforms.uVeinGlow.value as THREE.Color).lerp(_colVein, colAlpha);
    material.uniforms.uDarkMix.value = dark;
    material.uniforms.uDiamondMix.value = THREE.MathUtils.damp(
      material.uniforms.uDiamondMix.value as number,
      preset.diamondMix,
      5,
      dt
    );
    material.uniforms.uTime.value = t;

    // Zero-GC projection of cursor NDC into world space at z = 0 (avoids R3F getCurrentViewport object alloc!)
    const perspCam = camera instanceof THREE.PerspectiveCamera ? camera : null;
    const camFovRad = THREE.MathUtils.degToRad((perspCam ? perspCam.fov : 44) * 0.5);
    const camAspect = perspCam ? perspCam.aspect : 1.6;
    const camDistZ = Math.max(1.0, Math.abs(camera.position.z));
    const vpHalfH = camDistZ * Math.tan(camFovRad);
    const vpHalfW = vpHalfH * camAspect;
    const cursorX = camera.position.x + mouse.x * vpHalfW;
    const cursorY = camera.position.y + mouse.y * vpHalfH;

    // Smooth hero presence weight (1 on Hero, fades cleanly to 0 as user scrolls into Section 02+)
    const heroWeight = isMobile ? 0 : 1 - THREE.MathUtils.smoothstep(scrollProgress, 0.02, 0.11);
    // Tighten shoal orbit gently around the upper-right Hero jellyfish so all fish stay framed cleanly
    const heroTighten = 1 - heroWeight * 0.24;

    // Anchor shoal right around the LIVE upper-right Hero jellyfish -> smoothly tracks Sections 02–07 on scroll!
    const jx = THREE.MathUtils.lerp(jellyfishLivePos.x - heroWeight * 0.08, 0.06, showcase * 0.62);
    const jy = THREE.MathUtils.lerp(jellyfishLivePos.y - 0.18, isMobile ? -0.42 : -0.62, showcase);
    const jz = THREE.MathUtils.lerp(jellyfishLivePos.z, 0.12, showcase * 0.5);

    const flowSpeedCtrl = THREE.MathUtils.clamp(labParams.vortexSpeed, 0.35, 2.4);
    const mobileSpread = isMobile ? 0.64 : 1.0;
    // +35% wider separation radius so fish glide in an airy spacious shoal without crowding or overlapping!
    const sepDist = isMobile ? 0.57 : 0.76;
    const sepDistSq = sepDist * sepDist;
    const alignDistSq = 1.55 * 1.55;
    const jellyAvoidR = isMobile ? 0.68 : 0.92;
    const jellyAvoidRSq = jellyAvoidR * jellyAvoidR;
    const cursorRadius = isMobile ? 0.95 : 1.55;
    const cursorRadiusSq = cursorRadius * cursorRadius;

    // Safe camera Z ceiling (`z <= 2.6`), right-edge cushion on Hero & top/bottom Y envelope (zero clipped fish!)
    const maxSafeZ = Math.min(2.6, camera.position.z - 2.05);
    const minSafeZ = -3.1;
    const maxSafeY = Math.min(jellyfishLivePos.y + 1.04, camera.position.y + (isMobile ? 2.52 : 1.84));
    const minSafeY = Math.max(jellyfishLivePos.y - 1.55, camera.position.y - 1.72);
    const maxSafeHeroX = vpHalfW - 0.48;

    // Hero Left Typography + CTA Row Soft Repulsion Ellipse (`Kiet Nguyen` + Tagline + CTA Buttons)
    const heroSafeCx = -1.68;
    const heroSafeCy = 0.18;
    const heroSafeRx = 1.92;
    const heroSafeRy = 1.32;

    const { px, py, pz, vx, vy, vz, orbitAngle, swimPhase, bank, surge, quats, stateAttrArray } =
      shoal;

    let sumSpeed = 0;
    let sumPanX = 0;
    let peakExcite = 0;

    for (let i = 0; i < count; i++) {
      const spec = ALL_FISH_SPECS[i];
      surge[i] = THREE.MathUtils.damp(surge[i], 0, 1.85, dt);

      // Advance target orbital point gently circling around the jellyfish
      const angRate =
        (0.36 + (i % 3) * 0.06) *
        spec.direction *
        flowSpeedCtrl *
        (1 + showcase * 0.28 + surge[i] * 0.75 + (isHolding ? 0.35 : 0));
      orbitAngle[i] += angRate * dt;

      const ang = orbitAngle[i];
      const radius =
        THREE.MathUtils.lerp(spec.bandRadius, spec.studioRadius, showcase) *
        mobileSpread *
        heroTighten;

      const rawX = Math.cos(ang) * radius;
      const rawY =
        spec.bandY * THREE.MathUtils.lerp(1.0, 0.72, showcase) * heroTighten +
        Math.sin(ang * 2.0 + spec.phaseOffset) * 0.22;
      const rawZ = Math.sin(ang) * radius * spec.bandZScale;

      const cosT = Math.cos(spec.orbitTiltZ);
      const sinT = Math.sin(spec.orbitTiltZ);

      const goalX = jx + rawX * cosT - rawY * sinT;
      const goalY = jy + rawX * sinT + rawY * cosT + Math.sin(t * 0.55 + spec.phaseOffset) * 0.1;
      const goalZ = jz + rawZ;

      // 1. Orbital ribbon homing + smooth tangential glide around jellyfish
      let ax = (goalX - px[i]) * 2.25;
      let ay = (goalY - py[i]) * 2.45;
      let az = (goalZ - pz[i]) * 2.15;

      // 2. Boids Separation (no rigid overlap) + Gentle Shoal Alignment
      let alignX = 0;
      let alignY = 0;
      let alignZ = 0;
      let alignCount = 0;

      for (let j = 0; j < count; j++) {
        if (i === j) continue;
        const dx = px[i] - px[j];
        const dy = py[i] - py[j];
        const dz = pz[i] - pz[j];
        const dSq = dx * dx + dy * dy + dz * dz;

        if (dSq > 0.0001 && dSq < sepDistSq) {
          const invD = 1 / Math.sqrt(dSq);
          const push = (1 - Math.sqrt(dSq) / sepDist) * 4.6;
          ax += dx * invD * push;
          ay += dy * invD * push;
          az += dz * invD * push;
        }

        if (dSq < alignDistSq) {
          alignX += vx[j];
          alignY += vy[j];
          alignZ += vz[j];
          alignCount++;
        }
      }

      if (alignCount > 0) {
        const invN = 1 / alignCount;
        ax += (alignX * invN - vx[i]) * 0.65;
        ay += (alignY * invN - vy[i]) * 0.65;
        az += (alignZ * invN - vz[i]) * 0.65;
      }

      // 3. Soft Clearance Around Jellyfish Bell Core (weave gracefully around bell, never through center)
      const jdx = px[i] - jellyfishLivePos.x;
      const jdy = py[i] - (jellyfishLivePos.y + 0.06);
      const jdz = pz[i] - jellyfishLivePos.z;
      const jdSq = jdx * jdx + jdy * jdy + jdz * jdz;
      if (jdSq > 0.0001 && jdSq < jellyAvoidRSq) {
        const jd = Math.sqrt(jdSq);
        const rep = (1 - jd / jellyAvoidR) * 5.2;
        ax += (jdx / jd) * rep;
        ay += (jdy / jd) * rep * 0.7;
        az += (jdz / jd) * rep;
      }

      // 4. Cursor Flow Parting & Swirl Wake
      const cdx = px[i] - cursorX;
      const cdy = py[i] - cursorY;
      const cDistSq = cdx * cdx + cdy * cdy;
      let cursorExcite = 0;
      if (cDistSq > 0.0001 && cDistSq < cursorRadiusSq) {
        const cDist = Math.sqrt(cDistSq);
        const w = 1 - cDist / cursorRadius;
        cursorExcite = w;
        const invC = 1 / cDist;
        // Graceful parting + tangential swirl around cursor
        ax += (cdx * invC * 2.2 - cdy * invC * 1.45) * w;
        ay += (cdy * invC * 2.2 + cdx * invC * 1.45) * w;
        az += (spec.direction * 0.85) * w;
      }

      // 5. Scroll Velocity Vertical Current
      ay -= scrollCurrent * 1.25;

      // 6. Hero Left Typography & CTA Row Soft Repulsion Zone (keeps white Hero text & buttons 100% clear!)
      if (heroWeight > 0.01) {
        const hdx = (px[i] - heroSafeCx) / heroSafeRx;
        const hdy = (py[i] - heroSafeCy) / heroSafeRy;
        const hDistSq = hdx * hdx + hdy * hdy;
        if (hDistSq < 1.15) {
          const hDist = Math.sqrt(Math.max(0.0001, hDistSq));
          const repulse = (1.08 - Math.min(1.08, hDist)) * heroWeight;
          // Push fluidly rightward & gently outward around the text/CTA ellipse (and tuck slightly back in Z)
          ax += (1.15 + Math.max(0, hdx) * 0.95) * repulse * 5.8;
          ay += (hdy >= 0 ? 0.65 : -0.95) * repulse * 2.6;
          az -= repulse * 2.2;
        }
      }

      // 7. Soft Depth (`z <= 2.6`), Top/Bottom Ceiling & Hero Right-Margin Cushion (zero clipped fish!)
      if (pz[i] > maxSafeZ - 0.45) {
        az -= (pz[i] - (maxSafeZ - 0.45)) * 7.5;
      } else if (pz[i] < minSafeZ + 0.45) {
        az += ((minSafeZ + 0.45) - pz[i]) * 5.5;
      }
      if (py[i] > maxSafeY - 0.35) {
        ay -= (py[i] - (maxSafeY - 0.35)) * 8.2;
      } else if (py[i] < minSafeY + 0.35) {
        ay += ((minSafeY + 0.35) - py[i]) * 6.0;
      }
      if (heroWeight > 0.05 && px[i] > maxSafeHeroX - 0.45) {
        ax -= (px[i] - (maxSafeHeroX - 0.45)) * 6.5 * heroWeight;
      }

      // Capture previous heading for realistic turning curvature & natural banking
      const prevSpeed = Math.hypot(vx[i], vy[i], vz[i]) || 0.001;
      _prevForward.set(vx[i] / prevSpeed, vy[i] / prevSpeed, vz[i] / prevSpeed);

      // Integrate velocity with smooth fluid drag
      vx[i] += ax * dt;
      vy[i] += ay * dt;
      vz[i] += az * dt;

      const drag = Math.exp(-1.55 * dt);
      vx[i] *= drag;
      vy[i] *= drag;
      vz[i] *= drag;

      // Keep each fish cruising above stall speed and below burst ceiling
      const speed = Math.hypot(vx[i], vy[i], vz[i]);
      const minSpeed = 0.58 * flowSpeedCtrl;
      const maxSpeed = (1.65 + surge[i] * 2.2 + cursorExcite * 0.9 + Math.abs(scrollCurrent) * 0.55) * flowSpeedCtrl;
      if (speed > 0.0001) {
        if (speed < minSpeed) {
          const s = minSpeed / speed;
          vx[i] *= s;
          vy[i] *= s;
          vz[i] *= s;
        } else if (speed > maxSpeed) {
          const s = maxSpeed / speed;
          vx[i] *= s;
          vy[i] *= s;
          vz[i] *= s;
        }
      }

      px[i] += vx[i] * dt;
      py[i] += vy[i] * dt;
      pz[i] += vz[i] * dt;

      // Hard safety envelope so no fish ever breaches camera near-plane (`z <= 2.6`) or gets sliced at top bezel
      if (pz[i] > maxSafeZ) {
        pz[i] = maxSafeZ;
        if (vz[i] > 0) vz[i] *= -0.35;
      } else if (pz[i] < minSafeZ) {
        pz[i] = minSafeZ;
        if (vz[i] < 0) vz[i] *= -0.35;
      }
      if (py[i] > maxSafeY) {
        py[i] = maxSafeY;
        if (vy[i] > 0) vy[i] *= -0.35;
      } else if (py[i] < minSafeY) {
        py[i] = minSafeY;
        if (vy[i] < 0) vy[i] *= -0.35;
      }
      if (heroWeight > 0.1 && px[i] > maxSafeHeroX) {
        px[i] = maxSafeHeroX;
        if (vx[i] > 0) vx[i] *= -0.35;
      }

      // Velocity-Locked Smooth Quaternion Orientation + Natural Turning Bank!
      const finalSpeed = Math.hypot(vx[i], vy[i], vz[i]) || 0.001;
      _forward.set(vx[i] / finalSpeed, vy[i] / finalSpeed, vz[i] / finalSpeed);

      // Cross product Y component captures yaw rate -> smooth natural lean into turns!
      _turnCross.crossVectors(_prevForward, _forward);
      const turnRate = Math.min(1, _turnCross.length() / Math.max(dt, 0.004) * 0.35);
      const targetBank = THREE.MathUtils.clamp(-_turnCross.y * 18.0, -0.52, 0.52);
      bank[i] = THREE.MathUtils.damp(bank[i], targetBank, 5.2, dt);

      // Zero-GC velocity-locked orientation: local +Z (fish nose) aligns strictly with `_forward`
      _negForward.copy(_forward).negate();
      _lookMat.lookAt(_zero, _negForward, Math.abs(_forward.y) > 0.96 ? _altUp : _worldUp);
      _targetQuat.setFromRotationMatrix(_lookMat);
      _bankQuat.setFromAxisAngle(_forward, bank[i]);
      _targetQuat.premultiply(_bankQuat);

      quats[i].slerp(_targetQuat, 1 - Math.exp(-7.8 * dt));

      // Swimming undulation cadence scales dynamically with instantaneous speed, turning & surge!
      const speedRatio = THREE.MathUtils.clamp(finalSpeed / Math.max(0.4, spec.cruiseSpeed), 0.7, 2.8);
      const tailFreq = 6.2 + speedRatio * 3.8 + turnRate * 4.5 + surge[i] * 7.5 + cursorExcite * 3.2;
      swimPhase[i] += tailFreq * dt;

      const tailAmp = THREE.MathUtils.clamp(
        0.075 + speedRatio * 0.032 + turnRate * 0.035 + surge[i] * 0.06,
        0.065,
        0.19
      );
      const speedGlow = THREE.MathUtils.clamp(
        surge[i] * 0.95 + cursorExcite * 0.65 + (speedRatio - 1.0) * 0.35,
        0,
        1.2
      );

      // Update per-instance GPU shader attributes (Zero-GC)
      stateAttrArray[i * 4 + 0] = swimPhase[i];
      stateAttrArray[i * 4 + 1] = tailAmp;
      stateAttrArray[i * 4 + 2] = spec.hueShift;
      stateAttrArray[i * 4 + 3] = speedGlow;

      // Update per-instance world transform matrix (Zero-GC)
      const fishScale = spec.scale * (isMobile ? 0.78 : 1.0) * THREE.MathUtils.lerp(1.0, 1.24, showcase);
      _posVec.set(px[i], py[i], pz[i]);
      _scaleVec.setScalar(fishScale);
      _instMat.compose(_posVec, quats[i], _scaleVec);
      mesh.setMatrixAt(i, _instMat);

      sumSpeed += finalSpeed;
      sumPanX += px[i] - camera.position.x;
      if (speedGlow > peakExcite) peakExcite = speedGlow;
    }

    mesh.instanceMatrix.needsUpdate = true;
    stateAttr.needsUpdate = true;

    // Feed live shoal glide energy, stereo pan X, & scatter spike to Bio-Reactive Audio (~9 Hz)
    if (t - lastAudioSync.current > 0.11) {
      lastAudioSync.current = t;
      const meanSpeed = sumSpeed / Math.max(1, count);
      const shoalEnergy = THREE.MathUtils.clamp((meanSpeed - 0.65) / 1.85 + Math.abs(scrollCurrent) * 0.25, 0, 1);
      const meanPanX = THREE.MathUtils.clamp((sumPanX / Math.max(1, count)) / 3.2, -0.78, 0.78);
      oceanAmbience.updateShoalMotion(shoalEnergy, meanPanX, THREE.MathUtils.clamp(peakExcite, 0, 1));
    }
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, count]}
      frustumCulled={false}
      raycast={NO_RAYCAST}
      renderOrder={3}
    />
  );
}

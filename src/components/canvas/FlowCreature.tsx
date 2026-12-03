import { useEffect, useMemo, useRef } from 'react';
import { MeshTransmissionMaterial } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { oceanAmbience } from '../../audio/oceanAmbience';
import { scrollChoreography } from '../../lib/scrollChoreography';
import { CRYSTAL_PRESETS, useLabStore } from '../../store/useLabStore';

export interface FlowCreatureProps {
  isMobile: boolean;
}

/**
 * Zero-GC live world position of the swimming crystal jellyfish,
 * read directly by `MarineSchool.tsx` inside useFrame so the fish shoal swims around it smoothly.
 */
export const jellyfishLivePos = new THREE.Vector3(1.78, 0.82, 0.0);

interface TransmissionMaterialHandle extends THREE.MeshPhysicalMaterial {
  chromaticAberration: number;
  distortion: number;
  temporalDistortion: number;
  anisotropicBlur: number;
}

interface MeridianRowSpec {
  readonly s: number;
  readonly wallSign: number;
  readonly lipAngle: number;
  readonly isPole: boolean;
}

interface CanopyGeometryData {
  geometry: THREE.BufferGeometry;
  radialSegments: number;
  heightSegments: number;
  meridianTable: MeridianRowSpec[];
}

interface ElasticaState {
  count: number;
  arcLength: number;
  ds: number;
  theta: Float64Array;
  omega: Float64Array;
  thetaRest: Float64Array;
  r: Float64Array;
  y: Float64Array;
  prevR: Float64Array;
  prevY: Float64Array;
  mouthRadius: number;
  openMouthRadius: number;
  mouthY: number;
  closureRate: number;
}

interface ChainSpec {
  attachAngle: number;
  attachS: number;
  radialRatio: number;
  length: number;
  baseWidth: number;
  nodeCount: number;
  phaseOffset: number;
  freqScale: number;
  colorShift: number;
  curlSign: number;
  isOralArm: boolean;
}

interface BatchedChainSim {
  specs: ChainSpec[];
  nodes: Float32Array;
  prevNodes: Float32Array;
  nodeOffsets: Int32Array;
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
  colsPerNode: number;
  initialized: boolean;
}

// ---------------------------------------------------------------------------
// Pure Bioluminescent Radial Vein & Crystal Flute Atlas (ZERO dark speckles!)
// ---------------------------------------------------------------------------

function smoothstepJS(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Generates a pure 1024x1024 seamless polar bioluminescent vein & crystal relief atlas:
 * - R channel: 16 primary + 16 secondary luminous glowing radial veins (crown -> scalloped rim)
 * - G channel: delicate crystalline rim aura band + fine glass fluting
 * - Paired bumpMap for silky refractive lens ripples — ZERO dark smudges or spots!
 */
function createBioluminescentVeinAtlas(isMobile: boolean): {
  veinTex: THREE.CanvasTexture;
  bumpTex: THREE.CanvasTexture;
  dispose: () => void;
} {
  const size = isMobile ? 512 : 1024;
  const half = size * 0.5;
  const maxR = half * 0.95;

  const vCanvas = document.createElement('canvas');
  vCanvas.width = size;
  vCanvas.height = size;
  const vCtx = vCanvas.getContext('2d')!;
  const vImg = vCtx.createImageData(size, size);
  const vArr = vImg.data;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;
  const bImg = bCtx.createImageData(size, size);
  const bArr = bImg.data;

  for (let py = 0; py < size; py++) {
    const dy = py - half;
    for (let px = 0; px < size; px++) {
      const dx = px - half;
      const idx = (py * size + px) * 4;

      const dist = Math.hypot(dx, dy);
      const u = Math.min(1.15, dist / maxR);
      const phi = Math.atan2(dy, dx);

      // Gentle sinusoidal organic sway along radial bioluminescent canals
      const organicPhi = phi + Math.sin(u * 8.5 + phi * 3.0) * 0.016 * u;

      // 16 distinct bioluminescent radial canals (crisp core + soft gelatinous scattering halo)
      const canalWave = Math.abs(Math.cos(organicPhi * 8));
      const canalCore = Math.pow(canalWave, 22);
      const canalHalo = Math.pow(canalWave, 6.5) * 0.36;

      // Delicate marginal branchlets splitting near the scalloped rim (u > 0.68)
      const branchMask = smoothstepJS(0.66, 0.88, u);
      const secondaryCanals =
        Math.pow(Math.abs(Math.cos(organicPhi * 16 + Math.PI / 16)), 32) * (0.28 + 0.42 * branchMask);

      const canalEnvelope = smoothstepJS(0.05, 0.19, u) * (1 - smoothstepJS(0.96, 1.03, u));
      const veinGlow = Math.min(1, (canalCore + canalHalo + secondaryCanals) * canalEnvelope);

      // Luminous scalloped rim halo hugging the 22 crystal lappets + thin circular ring canal
      const ringCanal = Math.exp(-Math.pow((u - 0.89) * 26.0, 2)) * 0.68;
      const lappetGlow =
        (0.55 + 0.45 * Math.cos(phi * 22)) * smoothstepJS(0.76, 0.96, u) + ringCanal;

      // Delicate concentric pearl ripples + anatomical 4-fold inner gonad-clover crown aura
      const flute = 0.5 + 0.5 * Math.cos(phi * 64);
      const cloverSym = 0.55 + 0.45 * Math.cos(phi * 4 + u * 2.2);
      const crownRing = Math.exp(-Math.pow((u - 0.27) * 8.2, 2)) * 0.62 * cloverSym;

      vArr[idx] = Math.round(Math.min(1, veinGlow + crownRing * 0.55) * 255);
      vArr[idx + 1] = Math.round(Math.min(1, lappetGlow) * 255);
      vArr[idx + 2] = Math.round(flute * 255);
      vArr[idx + 3] = 255;

      const bumpH =
        128 +
        (Math.cos(phi * 22) * 18 + (flute - 0.5) * 14 + veinGlow * 32) *
          Math.min(1, u * 1.4);
      const bByte = Math.max(0, Math.min(255, Math.round(bumpH)));
      bArr[idx] = bByte;
      bArr[idx + 1] = bByte;
      bArr[idx + 2] = bByte;
      bArr[idx + 3] = 255;
    }
  }

  vCtx.putImageData(vImg, 0, 0);
  const veinTex = new THREE.CanvasTexture(vCanvas);
  veinTex.wrapS = THREE.ClampToEdgeWrapping;
  veinTex.wrapT = THREE.ClampToEdgeWrapping;
  veinTex.anisotropy = isMobile ? 2 : 8;
  veinTex.needsUpdate = true;

  bCtx.putImageData(bImg, 0, 0);
  const bumpTex = new THREE.CanvasTexture(bCanvas);
  bumpTex.wrapS = THREE.ClampToEdgeWrapping;
  bumpTex.wrapT = THREE.ClampToEdgeWrapping;
  bumpTex.needsUpdate = true;

  return {
    veinTex,
    bumpTex,
    dispose: () => {
      veinTex.dispose();
      bumpTex.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// Luminous Translucent 3-Tier Subumbrella Shaders (Crystal Pearl × Aurora)
// ---------------------------------------------------------------------------

const MANUBRIUM_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const MANUBRIUM_FRAGMENT = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uVeinGlow;
  uniform float uDarkMix;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    float faceSign = gl_FrontFacing ? 1.0 : -1.0;
    vec3 N = normalize(vNormalView) * faceSign;
    vec3 V = normalize(vViewDir);
    float ndv = abs(dot(N, V));
    float fresnel = pow(1.0 - ndv, 1.45);

    float pleats = 0.5 + 0.5 * cos(vUv.x * 6.2831853 * 22.0);
    float shimmer = 0.5 + 0.5 * sin(vUv.y * 16.0 - uTime * 1.6);

    vec3 violetPearl = mix(vec3(0.76, 0.52, 0.99), vec3(0.96, 0.94, 1.0), 0.35 + pleats * 0.35);
    vec3 tint = mix(uColorA, mix(uColorB, violetPearl, 0.55), vUv.y * 0.65 + (1.0 - pleats) * 0.25);
    vec3 core = mix(tint, vec3(0.98, 0.99, 1.0), mix(0.42 + pleats * 0.32, 0.24 + pleats * 0.26, uDarkMix));
    vec3 glass = mix(core, uVeinGlow, fresnel * 0.48 + shimmer * 0.14);
    glass += mix(violetPearl, uVeinGlow, 0.45) * (0.28 + fresnel * 0.42) * uDarkMix;

    float topFade = smoothstep(0.0, 0.1, vUv.y);
    float botScallop = 1.0 - smoothstep(0.84 + 0.08 * sin(vUv.x * 6.2831853 * 12.0), 1.0, vUv.y);
    float alpha = topFade * botScallop * (0.58 + fresnel * 0.30 + pleats * 0.14);

    gl_FragColor = vec4(glass, clamp(alpha, 0.0, 0.92));
  }
`;

// ---------------------------------------------------------------------------
// Dedicated Sculpted 22-Pleat Sub-Umbrella Ribbed Vault Shader (Underside View!)
// Recreates deep violet-indigo-pearlescent sculpted radial muscle folds & dark scalloped rim
// ---------------------------------------------------------------------------

const SUB_UMBRELLA_VERTEX = /* glsl */ `
  attribute float aRadialS;
  attribute float aRibCrest;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vRadialS;
  varying float vRibCrest;

  void main() {
    vUv = uv;
    vRadialS = aRadialS;
    vRibCrest = aRibCrest;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SUB_UMBRELLA_FRAGMENT = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uVeinGlow;
  uniform float uDarkMix;
  uniform float uPulse;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vRadialS;
  varying float vRibCrest;

  void main() {
    float faceSign = gl_FrontFacing ? 1.0 : -1.0;
    vec3 N = normalize(vNormalView) * faceSign;
    vec3 V = normalize(vViewDir);
    float ndv = abs(dot(N, V));
    float fresnel = pow(1.0 - ndv, 1.75);

    // 22 sculpted radial muscle folds radiating from transparent collar to scalloped outer lappets
    float phi = vUv.x * 6.2831853;
    float s = clamp(vRadialS, 0.0, 1.0);

    // Dual-frequency organic muscle pleating (22 primary sculpted ribs + fine radial striation)
    float primaryRib = 0.5 + 0.5 * cos(phi * 22.0 + sin(s * 6.5 + uTime * 0.5) * 0.08);
    float sharpCrest = pow(primaryRib, 2.2);
    float fineStriation = 0.5 + 0.5 * cos(phi * 66.0);
    float ridgeMask = clamp(vRibCrest * 0.55 + sharpCrest * 0.45, 0.0, 1.0);

    // Studio underside lighting so every sculpted radial rib catches 3D relief highlights & valley shadow!
    vec3 keyDir = normalize(vec3(-0.28, -0.52, 0.80));
    vec3 rimDir = normalize(vec3(0.45, 0.35, 0.82));
    float diff = 0.36 + 0.64 * max(0.0, dot(N, keyDir));
    float spec = pow(max(0.0, dot(N, normalize(keyDir + V))), 34.0) * 0.68
               + pow(max(0.0, dot(N, normalize(rimDir + V))), 24.0) * 0.32;

    // Signature Reference Palette: Pearl-White Center -> Violet / Orchid / Indigo Ribs -> Deep Velvet Rim!
    vec3 pearlWhite = vec3(0.95, 0.94, 1.0);
    vec3 violetMid = mix(vec3(0.72, 0.36, 0.98), uColorB, 0.34);
    vec3 indigoFold = mix(vec3(0.28, 0.20, 0.72), uColorA * 0.72, 0.30);
    vec3 deepPlumRim = vec3(0.11, 0.04, 0.22);

    // Rich shading contrast between glowing raised pleat crests and deeper translucent indigo valleys
    vec3 valleyCol = mix(indigoFold * 0.82, violetMid * 0.78, smoothstep(0.22, 0.75, s));
    vec3 crestCol = mix(pearlWhite, violetMid, smoothstep(0.18, 0.84, s));
    vec3 vaultCol = mix(valleyCol, crestCol, ridgeMask) * diff;

    // Traveling bioluminescent pulse along radial muscle ribs
    float bioTravel = 0.62 + 0.38 * sin(s * 9.0 - uTime * 2.8);
    vec3 ribGlowCol = mix(vec3(0.88, 0.70, 1.0), uVeinGlow, 0.42);
    vaultCol += ribGlowCol * pow(primaryRib, 6.0) * (0.24 + uPulse * 0.52 + uDarkMix * 0.32) * bioTravel * smoothstep(0.16, 0.88, s);

    // Subtle concentric silk rings + iridescent pearl sheen
    float ringMuscle = 0.5 + 0.5 * sin(s * 28.0);
    vaultCol += pearlWhite * (spec * (0.65 + ridgeMask * 0.45) + fineStriation * 0.04 + ringMuscle * 0.03);

    // Deep velvety dark-plum scalloped margin ring around the outer lappet rim (matching reference photo!)
    float lappetArch = 0.5 + 0.5 * cos(phi * 22.0);
    float darkRimBand = smoothstep(0.81 - lappetArch * 0.06, 0.97, s);
    vaultCol = mix(vaultCol, mix(deepPlumRim, indigoFold * 0.45, fresnel * 0.5), darkRimBand * 0.84);
    // Crisp luminous violet-cyan hairline accent tracing the very edge of the dark scalloped lappets
    vaultCol += mix(vec3(0.84, 0.56, 1.0), uVeinGlow, 0.45) * smoothstep(0.92, 0.99, s) * (0.35 + fresnel * 0.55);

    // Smooth collar root opening (reveals central manubrium collar cleanly!) & crisp outer edge
    float innerHole = smoothstep(0.14, 0.25, s);
    float outerClip = 1.0 - smoothstep(0.985, 1.0, s);
    float alpha = innerHole * outerClip * (0.58 + ridgeMask * 0.26 + darkRimBand * 0.24 + fresnel * 0.14);

    gl_FragColor = vec4(vaultCol, clamp(alpha, 0.0, 0.93));
  }
`;

const SILK_VERTEX_SHADER = /* glsl */ `
  attribute float aShift;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vShift;

  void main() {
    vUv = uv;
    vShift = aShift;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const ORAL_ARM_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform vec3 uVeinGlow;
  uniform float uDarkMix;
  uniform float uPulse;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vShift;

  void main() {
    float t = vUv.y;
    float centeredX = (vUv.x - 0.5) * 2.0;
    float edgeDist = abs(centeredX);

    // Smooth, organic undulating gossamer ruffle boundary (zero harsh polygonal edge!)
    float frillWave = 0.80 + 0.16 * sin(t * 28.0 - uTime * 1.75 + vShift * 6.2831 + centeredX * 1.9)
                           + 0.06 * cos(t * 54.0 - uTime * 0.9 + vShift * 9.5);
    float normEdge = edgeDist / max(0.08, frillWave);
    if (normEdge > 1.0) discard;

    float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    float fresnel = pow(1.0 - ndv, 1.65);
    float travel = 0.5 + 0.5 * sin(t * 8.0 - uTime * 2.1 + vShift * 6.2831);

    // Soft silk pleats transitioning from pearlescent core to translucent indigo-iris veil
    float pleats = 0.5 + 0.5 * cos(normEdge * 7.8 + sin(t * 20.0 - uTime * 1.25) * 1.15);
    vec3 pearlWhite = vec3(0.95, 0.97, 1.0);
    vec3 indigoSilk = mix(uColorB, vec3(0.49, 0.42, 0.96), 0.42);

    vec3 tint = mix(uColorA, indigoSilk, smoothstep(0.06, 0.76, t));
    tint = mix(tint, uColorC, travel * 0.24 + pleats * 0.22);

    vec3 ribbonBody = mix(
      mix(tint * 0.82, pearlWhite, mix(0.46, 0.22, uDarkMix)),
      pearlWhite,
      (1.0 - normEdge) * mix(0.32, 0.16, uDarkMix) + fresnel * 0.26
    );

    float marginGlow = smoothstep(0.46, 0.94, normEdge);
    vec3 edgeLume = mix(indigoSilk, uVeinGlow, 0.65);
    vec3 finalCol = mix(ribbonBody, edgeLume, marginGlow * 0.58 + uPulse * 0.18);
    finalCol += mix(indigoSilk, uVeinGlow, 0.58) * (0.24 + marginGlow * 0.48 + travel * 0.18 + uPulse * 0.24) * uDarkMix;

    float rootFade = smoothstep(0.0, 0.06, t);
    float tipFade = pow(max(0.0, 1.0 - t), 0.92);
    float edgeFeather = 1.0 - smoothstep(0.56, 1.0, normEdge);

    // Dreamy gossamer transparency: airy center, silky translucent edge rim
    float alpha = rootFade * tipFade * edgeFeather * (0.42 + fresnel * 0.26 + marginGlow * 0.20 + uPulse * 0.06);
    gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 0.82));
  }
`;

const FILAMENT_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform vec3 uVeinGlow;
  uniform float uDarkMix;
  uniform float uPulse;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vShift;

  void main() {
    float t = vUv.y;
    float edgeDist = abs(vUv.x - 0.5) * 2.0;

    float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    float fresnel = pow(1.0 - ndv, 1.55);
    float shimmer = 0.5 + 0.5 * sin(t * 14.0 - uTime * 2.6 + vShift * 6.2831);
    float bioNodes = pow(0.5 + 0.5 * sin(t * 36.0 - uTime * 3.1 + vShift * 12.0), 4.0);

    // Optical-fiber marginal filament with pronounced Fresnel rim glow & traveling bioluminescent pearls
    vec3 coreTint = mix(uColorA, uColorB, smoothstep(0.0, 0.78, t));
    vec3 rimHalo = mix(coreTint, uVeinGlow, 0.62 + shimmer * 0.25);
    float edgeRim = smoothstep(0.24, 0.92, edgeDist);

    vec3 finalCol = mix(mix(coreTint, vec3(0.98, 0.99, 1.0), 0.34), rimHalo, edgeRim);
    finalCol += uVeinGlow * (0.34 + fresnel * 0.62 + edgeRim * 0.42 + bioNodes * 0.36 + uPulse * 0.32) * (0.42 + 0.58 * uDarkMix);

    float rootFade = smoothstep(0.0, 0.03, t);
    float tipFade = pow(max(0.0, 1.0 - t), 0.76);
    float edgeFeather = 1.0 - smoothstep(0.62, 1.0, edgeDist);

    float alpha = rootFade * tipFade * edgeFeather * (0.58 + fresnel * 0.28 + bioNodes * 0.1 + uPulse * 0.1);
    gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 0.92));
  }
`;

// ---------------------------------------------------------------------------
// 28-Node Viscoelastic Elastica Umbrella Solver (Wide Scalloped Crystal Bell)
// ---------------------------------------------------------------------------

const BIO_PERIOD = 4.2;
const ELASTICA_NODES = 28;
const MERIDIAN_ARC_LENGTH = 1.54;
const REF_RADIUS = 1.24;

function smootherstep01(x: number): number {
  const t = x <= 0 ? 0 : x >= 1 ? 1 : x;
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function evalMuscleActivation(phase: number): number {
  const angle = phase * Math.PI * 2;
  const skewed = angle + 0.74 * Math.sin(angle);
  const wave = 0.5 * (1.0 - Math.cos(skewed));
  return Math.pow(Math.max(0, wave), 1.38);
}

function integrateElasticaKinematics(el: ElasticaState): void {
  const { count, ds, theta, r, y } = el;
  r[0] = 0;
  y[0] = 0;

  for (let i = 1; i < count; i++) {
    const midTheta = 0.5 * (theta[i - 1] + theta[i]);
    const nextR = r[i - 1] + ds * Math.cos(midTheta) * 1.08;
    const nextY = y[i - 1] - ds * Math.sin(midTheta) * 0.88;
    r[i] = i >= 2 ? Math.max(0.09, nextR) : Math.max(0.0001, nextR);
    y[i] = nextY;
  }

  const yShift = -y[Math.floor(count * 0.45)] * 0.6;
  for (let i = 0; i < count; i++) {
    y[i] += yShift;
  }
}

function createElasticaState(): ElasticaState {
  const count = ELASTICA_NODES;
  const arcLength = MERIDIAN_ARC_LENGTH;
  const ds = arcLength / (count - 1);

  const theta = new Float64Array(count);
  const omega = new Float64Array(count);
  const thetaRest = new Float64Array(count);
  const r = new Float64Array(count);
  const y = new Float64Array(count);
  const prevR = new Float64Array(count);
  const prevY = new Float64Array(count);

  for (let i = 0; i < count; i++) {
    const s = i / (count - 1);
    thetaRest[i] = 0.24 * Math.sin(s * Math.PI * 0.5) + 1.56 * Math.pow(s, 3.85);
    theta[i] = thetaRest[i];
    omega[i] = 0;
  }

  const state: ElasticaState = {
    count,
    arcLength,
    ds,
    theta,
    omega,
    thetaRest,
    r,
    y,
    prevR,
    prevY,
    mouthRadius: 1.25,
    openMouthRadius: 1.25,
    mouthY: -0.35,
    closureRate: 0,
  };

  integrateElasticaKinematics(state);
  state.openMouthRadius = state.r[count - 1];
  state.mouthRadius = state.openMouthRadius;
  state.mouthY = state.y[count - 1];
  prevR.set(r);
  prevY.set(y);

  return state;
}

function stepElasticaSolver(
  el: ElasticaState,
  dt: number,
  activation: number,
  swimSpeed: number,
  contractionBlend: number
): void {
  const subSteps = 4;
  const subDt = dt / subSteps;
  const { count, theta, omega, thetaRest, r, y, prevR, prevY } = el;
  const invCountMinus1 = 1 / (count - 1);
  const prevMouthR = r[count - 1];

  for (let step = 0; step < subSteps; step++) {
    for (let i = 0; i < count; i++) {
      prevR[i] = r[i];
      prevY[i] = y[i];
    }

    for (let i = 1; i < count; i++) {
      const s = i * invCountMinus1;
      const th = theta[i];
      const om = omega[i];

      const thPrev = theta[i - 1];
      const thNext = i < count - 1 ? theta[i + 1] : th;
      const laplacian = thPrev - 2 * th + thNext;

      const omPrev = omega[i - 1];
      const omNext = i < count - 1 ? omega[i + 1] : om;
      const omLaplacian = omPrev - 2 * om + omNext;

      let kBend: number;
      if (s < 0.34) {
        kBend = 560;
      } else if (s <= 0.8) {
        const u = (s - 0.34) / 0.46;
        kBend = THREE.MathUtils.lerp(440, 350, u);
      } else {
        const u = (s - 0.8) / 0.2;
        kBend = THREE.MathUtils.lerp(350, 240, u);
      }

      const muscleEnter = smootherstep01((s - 0.38) / 0.18);
      const muscleExit = 1.0 - smootherstep01((s - 0.78) / 0.1);
      const muscleMask = muscleEnter * muscleExit;

      const targetTheta = thetaRest[i] + muscleMask * activation * 0.38;

      let kTarget: number;
      if (s < 0.34) {
        kTarget = 270;
      } else if (s <= 0.82) {
        const bellySpring = THREE.MathUtils.lerp(84, 134, contractionBlend);
        kTarget = bellySpring * (1.0 - smootherstep01((s - 0.76) / 0.08));
      } else {
        kTarget = 24;
      }

      const vR = (r[i] - prevR[i]) / Math.max(subDt, 0.0001);
      const vY = (y[i] - prevY[i]) / Math.max(subDt, 0.0001);
      const nR = Math.sin(th);
      const nY = Math.cos(th);
      const vNormal = vR * nR + (vY + swimSpeed * 0.38) * nY;

      const dragExposure = smootherstep01((s - 0.7) / 0.3);
      const dragTorque =
        dragExposure * 38.0 * vNormal * (1.0 + Math.min(1.8, Math.abs(vNormal)));

      const kViscoBend = s > 0.78 ? 5.5 : 7.4;
      const linearDamp = s > 0.78 ? 5.6 : 10.0;

      const alpha =
        kBend * laplacian +
        kViscoBend * omLaplacian +
        kTarget * (targetTheta - th) +
        dragTorque -
        linearDamp * om;

      const nextOm = THREE.MathUtils.clamp(om + alpha * subDt, -13, 13);
      const nextTh = THREE.MathUtils.clamp(th + nextOm * subDt, -0.1, 2.22);

      omega[i] = nextOm;
      theta[i] = nextTh;
    }

    integrateElasticaKinematics(el);
  }

  const newMouthR = r[count - 1];
  const rawClosureRate = Math.max(0, (prevMouthR - newMouthR) / Math.max(dt, 0.001));
  el.closureRate = THREE.MathUtils.damp(el.closureRate, rawClosureRate, 10, dt);
  el.mouthRadius = newMouthR;
  el.mouthY = y[count - 1];
}

// ---------------------------------------------------------------------------
// Watertight Crystal Canopy with Polar UVs & 22 Scalloped Rim Lobes
// ---------------------------------------------------------------------------

function meridianFromRow(iy: number, heightSegments: number): {
  s: number;
  wallSign: number;
  lipAngle: number;
  isPole: boolean;
} {
  const v = iy / heightSegments;
  if (iy === 0) return { s: 0, wallSign: 1, lipAngle: 0, isPole: true };
  if (iy === heightSegments) return { s: 0, wallSign: -1, lipAngle: 0, isPole: true };
  if (v <= 0.56) {
    return { s: THREE.MathUtils.clamp(v / 0.56, 0, 1), wallSign: 1, lipAngle: 0, isPole: false };
  }
  if (v <= 0.64) {
    return {
      s: 1,
      wallSign: 0,
      lipAngle: THREE.MathUtils.clamp((v - 0.56) / 0.08, 0, 1) * Math.PI,
      isPole: false,
    };
  }
  const uIn = THREE.MathUtils.clamp((v - 0.64) / 0.36, 0, 1);
  return { s: THREE.MathUtils.clamp(1 - uIn, 0, 1), wallSign: -1, lipAngle: 0, isPole: false };
}

function createCanopyGeometry(isMobile: boolean): CanopyGeometryData {
  const radialSegments = isMobile ? 88 : 154;
  const heightSegments = isMobile ? 36 : 62;
  const vertexCount = (radialSegments + 1) * (heightSegments + 1);

  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const outerMask = new Float32Array(vertexCount);

  const meridianTable: MeridianRowSpec[] = [];
  for (let iy = 0; iy <= heightSegments; iy++) {
    meridianTable.push(meridianFromRow(iy, heightSegments));
  }

  let uvPtr = 0;
  let maskPtr = 0;
  for (let iy = 0; iy <= heightSegments; iy++) {
    const { s, wallSign } = meridianTable[iy];
    const polarR = s * 0.475;
    const isOuter = wallSign >= 0 ? 1.0 : 0.0;
    for (let ix = 0; ix <= radialSegments; ix++) {
      const phi = (ix / radialSegments) * Math.PI * 2;
      uvs[uvPtr++] = 0.5 + Math.cos(phi) * polarR;
      uvs[uvPtr++] = 0.5 + Math.sin(phi) * polarR;
      outerMask[maskPtr++] = isOuter;
    }
  }

  const indices: number[] = [];
  const rowStride = radialSegments + 1;
  for (let iy = 0; iy < heightSegments; iy++) {
    for (let ix = 0; ix < radialSegments; ix++) {
      const a = iy * rowStride + ix;
      const b = a + 1;
      const c = (iy + 1) * rowStride + ix;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute('aOuterMask', new THREE.BufferAttribute(outerMask, 1));
  geometry.setIndex(indices);

  return { geometry, radialSegments, heightSegments, meridianTable };
}

function buildCanopyFromElastica(
  data: CanopyGeometryData,
  el: ElasticaState,
  time: number,
  bendX: number,
  bendZ: number,
  distortion: number
): void {
  const { geometry, radialSegments, heightSegments, meridianTable } = data;
  const posAttr = geometry.attributes.position as THREE.BufferAttribute;
  const positions = posAttr.array as Float32Array;
  const rowStride = radialSegments + 1;

  const lastIdx = el.count - 1;
  const rimFullThick = 0.018 * REF_RADIUS;
  const rimHalfThick = rimFullThick * 0.5;

  for (let iy = 0; iy <= heightSegments; iy++) {
    const row = meridianTable[iy];
    const s = row.s;
    const wallSign = row.wallSign;
    const lipAngle = row.lipAngle;
    const isPole = row.isPole;

    const fIdx = s * lastIdx;
    const i0 = Math.min(lastIdx - 1, Math.floor(fIdx));
    const i1 = i0 + 1;
    const frac = fIdx - i0;

    const baseR = el.r[i0] + (el.r[i1] - el.r[i0]) * frac;
    const baseY = el.y[i0] + (el.y[i1] - el.y[i0]) * frac;
    const segTheta = el.theta[i0] + (el.theta[i1] - el.theta[i0]) * frac;

    const tanR = Math.cos(segTheta);
    const tanY = -Math.sin(segTheta);
    const normR = Math.sin(segTheta);
    const normY = Math.cos(segTheta);

    const fullThick = (0.105 * Math.pow(Math.max(0, 1 - s * s), 1.5) + 0.018) * REF_RADIUS;
    const halfThick = fullThick * 0.5;

    let offsetR: number;
    let offsetY: number;
    if (isPole) {
      offsetR = 0;
      offsetY = wallSign * halfThick;
    } else if (wallSign === 0) {
      const cosL = Math.cos(lipAngle);
      const sinL = Math.sin(lipAngle);
      offsetR = (normR * cosL + tanR * sinL) * rimHalfThick;
      offsetY = (normY * cosL + tanY * sinL) * rimHalfThick;
    } else {
      offsetR = normR * wallSign * halfThick;
      offsetY = normY * wallSign * halfThick;
    }

    const flexWeight = s * s;
    const flexX = bendX * flexWeight * 0.2;
    const flexZ = bendZ * flexWeight * 0.2;

    const lappetMask = smootherstep01((s - 0.76) / 0.24);
    const furrowMask = wallSign >= 0 ? Math.sin(s * Math.PI) * smootherstep01(s / 0.2) : 0;
    const microWeight = Math.pow(Math.max(0, s), 1.65);

    for (let ix = 0; ix <= radialSegments; ix++) {
      const u = ix / radialSegments;
      const phi = u * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      const halfAngle = 11 * phi + Math.sin(3 * phi + time * 0.35) * 0.14;
      const sSin = Math.sin(halfAngle);
      const roundedArch = Math.sqrt(sSin * sSin + 0.035) - 0.55;
      const organicVar = Math.sin(7 * phi + 0.8) * 0.008 + Math.cos(15 * phi) * 0.004;

      const crenulation = (roundedArch * 0.042 + organicVar) * lappetMask;
      const lappetPuff = roundedArch * 0.018 * lappetMask;
      const radialFurrow = -Math.pow(Math.abs(Math.cos(8 * phi)), 12.0) * 0.008 * furrowMask;
      // Sculpt crisp 22-pleat radial muscle folds directly into the inner sub-umbrella ceiling too!
      const innerPleatMask = wallSign < 0 ? smootherstep01((s - 0.18) / 0.14) * Math.sin(s * Math.PI) : 0;
      const innerRadialPleats = Math.cos(22 * phi) * 0.026 * innerPleatMask;

      const organicRipple =
        Math.sin(cosP * 2.1 + time * 0.8) *
        Math.cos(sinP * 2.1 - time * 0.68) *
        (0.005 + distortion * 0.009) *
        microWeight;

      const normalDisp = lappetPuff + radialFurrow + innerRadialPleats + organicRipple;
      const centerR = baseR + tanR * crenulation + normR * normalDisp;
      const centerY = baseY + tanY * crenulation + normY * normalDisp;

      const rFinal = isPole ? 0.0001 : Math.max(0.0001, centerR + offsetR);
      const yFinal = centerY + offsetY;

      const ptr = (iy * rowStride + ix) * 3;
      positions[ptr] = cosP * rFinal + flexX;
      positions[ptr + 1] = yFinal;
      positions[ptr + 2] = sinP * rFinal + flexZ;
    }
  }

  posAttr.needsUpdate = true;
  geometry.computeVertexNormals();

  const normAttr = geometry.attributes.normal as THREE.BufferAttribute;
  const normals = normAttr.array as Float32Array;

  for (let ix = 0; ix <= radialSegments; ix++) {
    const topPtr = ix * 3;
    normals[topPtr] = 0;
    normals[topPtr + 1] = 1;
    normals[topPtr + 2] = 0;

    const botPtr = (heightSegments * rowStride + ix) * 3;
    normals[botPtr] = 0;
    normals[botPtr + 1] = -1;
    normals[botPtr + 2] = 0;
  }

  for (let iy = 1; iy < heightSegments; iy++) {
    const first = iy * rowStride * 3;
    const last = (iy * rowStride + radialSegments) * 3;
    const nx = normals[first] + normals[last];
    const ny = normals[first + 1] + normals[last + 1];
    const nz = normals[first + 2] + normals[last + 2];
    const len = Math.hypot(nx, ny, nz) || 1;
    normals[first] = normals[last] = nx / len;
    normals[first + 1] = normals[last + 1] = ny / len;
    normals[first + 2] = normals[last + 2] = nz / len;
  }

  normAttr.needsUpdate = true;
}

// ---------------------------------------------------------------------------
// Tier 1 Anatomy: Fluted Translucent Crystal Manubrium Collar
// ---------------------------------------------------------------------------

function createManubriumGeometry(): THREE.BufferGeometry {
  const segX = 48;
  const segY = 18;
  const geo = new THREE.CylinderGeometry(0.46, 0.52, 0.42, segX, segY, true);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i);
    const v = 1 - uv.getY(i);
    const phi = u * Math.PI * 2;

    const flute = 1.0 + 0.08 * Math.cos(phi * 18) + 0.03 * Math.sin(phi * 9 + v * 3.0);
    const waist = 1.0 - 0.08 * Math.sin(v * Math.PI) + 0.1 * Math.pow(v, 2.0);
    const lipScallop = -0.024 * Math.cos(phi * 12) * Math.pow(v, 2.0);

    pos.setX(i, pos.getX(i) * flute * waist);
    pos.setZ(i, pos.getZ(i) * flute * waist);
    pos.setY(i, pos.getY(i) + lipScallop);
  }

  geo.computeVertexNormals();
  return geo;
}

// ---------------------------------------------------------------------------
// Tier 1B Anatomy: Sculpted 22-Pleat Sub-Umbrella Ribbed Vault (Underside Cavity)
// ---------------------------------------------------------------------------

interface SubUmbrellaVaultData {
  geometry: THREE.BufferGeometry;
  radialSegments: number;
  ringSegments: number;
}

function createSubUmbrellaVaultGeometry(isMobile: boolean): SubUmbrellaVaultData {
  const radialSegments = isMobile ? 96 : 154; // 7 vertices per pleat across 22 sculpted ribs!
  const ringSegments = isMobile ? 20 : 30;
  const vertexCount = (radialSegments + 1) * (ringSegments + 1);

  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const radialS = new Float32Array(vertexCount);
  const ribCrest = new Float32Array(vertexCount);

  let ptr2 = 0;
  let ptr1 = 0;
  for (let iy = 0; iy <= ringSegments; iy++) {
    const v = iy / ringSegments;
    const s = 0.15 + v * 0.84; // collar edge -> scalloped outer rim
    for (let ix = 0; ix <= radialSegments; ix++) {
      const u = ix / radialSegments;
      const phi = u * Math.PI * 2;
      uvs[ptr2++] = u;
      uvs[ptr2++] = v;
      radialS[ptr1] = s;
      ribCrest[ptr1] = 0.5 + 0.5 * Math.cos(phi * 22);
      ptr1++;
    }
  }

  const indices: number[] = [];
  const stride = radialSegments + 1;
  for (let iy = 0; iy < ringSegments; iy++) {
    for (let ix = 0; ix < radialSegments; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      // Underside facing winding (normal pointing down into the bell cavity!)
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute('aRadialS', new THREE.BufferAttribute(radialS, 1));
  geometry.setAttribute('aRibCrest', new THREE.BufferAttribute(ribCrest, 1));
  geometry.setIndex(indices);

  return { geometry, radialSegments, ringSegments };
}

function updateSubUmbrellaVaultFromElastica(
  data: SubUmbrellaVaultData,
  el: ElasticaState,
  time: number,
  bendX: number,
  bendZ: number
): void {
  const { geometry, radialSegments, ringSegments } = data;
  const posAttr = geometry.attributes.position as THREE.BufferAttribute;
  const positions = posAttr.array as Float32Array;
  const stride = radialSegments + 1;
  const lastIdx = el.count - 1;

  for (let iy = 0; iy <= ringSegments; iy++) {
    const v = iy / ringSegments;
    const s = 0.15 + v * 0.84;
    const fIdx = s * lastIdx;
    const i0 = Math.min(lastIdx - 1, Math.floor(fIdx));
    const i1 = i0 + 1;
    const frac = fIdx - i0;

    const baseR = el.r[i0] + (el.r[i1] - el.r[i0]) * frac;
    const baseY = el.y[i0] + (el.y[i1] - el.y[i0]) * frac;
    const segTheta = el.theta[i0] + (el.theta[i1] - el.theta[i0]) * frac;

    const tanR = Math.cos(segTheta);
    const tanY = -Math.sin(segTheta);
    const normR = Math.sin(segTheta);
    const normY = Math.cos(segTheta);

    // Hug cleanly just inside the inner canopy wall so sculpted ribs catch full underside light
    const fullThick = (0.105 * Math.pow(Math.max(0, 1 - s * s), 1.5) + 0.018) * REF_RADIUS;
    const innerOffset = -(fullThick * 0.5 + 0.014);
    const flexW = s * s;
    const flexX = bendX * flexW * 0.2;
    const flexZ = bendZ * flexW * 0.2;

    const pleatEnv = smootherstep01((s - 0.16) / 0.16) * (0.35 + 0.65 * Math.sin(s * Math.PI));
    const lappetMask = smootherstep01((s - 0.74) / 0.26);

    for (let ix = 0; ix <= radialSegments; ix++) {
      const u = ix / radialSegments;
      const phi = u * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      // 22 deep sculpted radial pleats + matching 22 scalloped rim arches!
      const ribWave = Math.cos(22 * phi + Math.sin(s * 5.0 + time * 0.45) * 0.06);
      const ribSculpt = ribWave * 0.044 * pleatEnv;

      const halfAngle = 11 * phi + Math.sin(3 * phi + time * 0.35) * 0.14;
      const sSin = Math.sin(halfAngle);
      const roundedArch = Math.sqrt(sSin * sSin + 0.035) - 0.55;
      const crenulation = roundedArch * 0.04 * lappetMask;

      const dispNormal = innerOffset - ribSculpt;
      const rFinal = Math.max(0.05, baseR + tanR * crenulation + normR * dispNormal);
      const yFinal = baseY + tanY * crenulation + normY * dispNormal;

      const ptr = (iy * stride + ix) * 3;
      positions[ptr] = cosP * rFinal + flexX;
      positions[ptr + 1] = yFinal;
      positions[ptr + 2] = sinP * rFinal + flexZ;
    }
  }

  posAttr.needsUpdate = true;
  geometry.computeVertexNormals();

  // Weld radial seam normals (ix = 0 & ix = radialSegments)
  const normAttr = geometry.attributes.normal as THREE.BufferAttribute;
  const normals = normAttr.array as Float32Array;
  for (let iy = 0; iy <= ringSegments; iy++) {
    const first = iy * stride * 3;
    const last = (iy * stride + radialSegments) * 3;
    const nx = normals[first] + normals[last];
    const ny = normals[first + 1] + normals[last + 1];
    const nz = normals[first + 2] + normals[last + 2];
    const len = Math.hypot(nx, ny, nz) || 1;
    normals[first] = normals[last] = nx / len;
    normals[first + 1] = normals[last + 1] = ny / len;
    normals[first + 2] = normals[last + 2] = nz / len;
  }
  normAttr.needsUpdate = true;
}

// ---------------------------------------------------------------------------
// Tiers 2 & 3 Anatomy: 5 Frilled Oral Arms + 22 S/J-Curved Crystal Filaments
// ---------------------------------------------------------------------------

function createBatchedChainSim(
  specs: ChainSpec[],
  colsPerNode: number,
  fragmentShader: string,
  el: ElasticaState,
  initialY: number
): BatchedChainSim {
  let totalNodes = 0;
  const nodeOffsets = new Int32Array(specs.length);

  for (let c = 0; c < specs.length; c++) {
    nodeOffsets[c] = totalNodes;
    totalNodes += specs[c].nodeCount;
  }

  const nodes = new Float32Array(totalNodes * 3);
  const prevNodes = new Float32Array(totalNodes * 3);

  const totalVerts = totalNodes * colsPerNode;
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const shifts = new Float32Array(totalVerts);
  const indices: number[] = [];

  const lastElIdx = el.count - 1;

  for (let c = 0; c < specs.length; c++) {
    const spec = specs[c];
    const baseNode = nodeOffsets[c];
    const segLen = spec.length / (spec.nodeCount - 1);

    const sampleIdx = Math.min(lastElIdx, Math.round(spec.attachS * lastElIdx));
    const initR = spec.isOralArm ? el.mouthRadius * spec.radialRatio : el.r[sampleIdx] * 0.96;
    const initLocalY = spec.isOralArm ? el.mouthY * 0.95 : el.y[sampleIdx];
    const cosA = Math.cos(spec.attachAngle);
    const sinA = Math.sin(spec.attachAngle);
    const ax = cosA * initR;
    const az = sinA * initR;

    for (let k = 0; k < spec.nodeCount; k++) {
      const nodeIdx = baseNode + k;
      const frac = k / (spec.nodeCount - 1);

      const sWave = spec.isOralArm
        ? Math.sin(frac * 4.5 + spec.phaseOffset) * 0.06 * frac
        : Math.sin(frac * Math.PI * 1.7 + spec.phaseOffset * 0.4) * 0.25 * frac +
          Math.pow(Math.max(0, frac - 0.55), 2.0) * 0.42 * spec.curlSign;
      const jLift = spec.isOralArm ? 0 : Math.pow(Math.max(0, frac - 0.7), 2.1) * 0.45;

      const px = ax + cosA * sWave - sinA * (sWave * 0.45 * spec.curlSign);
      const py = initialY + initLocalY - k * segLen * (spec.isOralArm ? 1.0 : 0.85) + jLift;
      const pz = az + sinA * sWave + cosA * (sWave * 0.45 * spec.curlSign);

      nodes[nodeIdx * 3] = px;
      nodes[nodeIdx * 3 + 1] = py;
      nodes[nodeIdx * 3 + 2] = pz;

      prevNodes[nodeIdx * 3] = px;
      prevNodes[nodeIdx * 3 + 1] = py;
      prevNodes[nodeIdx * 3 + 2] = pz;

      const vBase = nodeIdx * colsPerNode;
      for (let col = 0; col < colsPerNode; col++) {
        const u = colsPerNode === 1 ? 0.5 : col / (colsPerNode - 1);
        const vIdx = vBase + col;
        uvs[vIdx * 2] = u;
        uvs[vIdx * 2 + 1] = frac;
        shifts[vIdx] = spec.colorShift;
      }

      if (k < spec.nodeCount - 1) {
        const r0 = vBase;
        const r1 = (nodeIdx + 1) * colsPerNode;
        for (let col = 0; col < colsPerNode - 1; col++) {
          indices.push(r0 + col, r1 + col, r0 + col + 1);
          indices.push(r0 + col + 1, r1 + col, r1 + col + 1);
        }
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute('aShift', new THREE.BufferAttribute(shifts, 1));
  geometry.setIndex(indices);

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uColorA: { value: new THREE.Color('#38BDF8') },
      uColorB: { value: new THREE.Color('#818CF8') },
      uColorC: { value: new THREE.Color('#FFFFFF') },
      uVeinGlow: { value: new THREE.Color('#7DD3FC') },
      uDarkMix: { value: 1.0 },
      uPulse: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: SILK_VERTEX_SHADER,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  return {
    specs,
    nodes,
    prevNodes,
    nodeOffsets,
    geometry,
    material,
    colsPerNode,
    initialized: false,
  };
}

function buildOralArmsBatch(isMobile: boolean, el: ElasticaState): BatchedChainSim {
  const specs: ChainSpec[] = [];
  const count = 5;
  for (let i = 0; i < count; i++) {
    specs.push({
      attachAngle: (i / count) * Math.PI * 2 + 0.28,
      attachS: 0.9,
      radialRatio: 0.18,
      length: 2.75 + (i % 3) * 0.24,
      baseWidth: 0.19,
      nodeCount: isMobile ? 16 : 24,
      phaseOffset: i * 1.26,
      freqScale: 0.9 + (i % 3) * 0.1,
      colorShift: i / count,
      curlSign: i % 2 === 0 ? 1 : -1,
      isOralArm: true,
    });
  }
  return createBatchedChainSim(specs, 5, ORAL_ARM_FRAGMENT_SHADER, el, 0.5);
}

function buildMarginalFilamentsBatch(isMobile: boolean, el: ElasticaState): BatchedChainSim {
  const specs: ChainSpec[] = [];
  const count = isMobile ? 16 : 22;
  for (let i = 0; i < count; i++) {
    specs.push({
      attachAngle: (i / count) * Math.PI * 2 + Math.PI / count,
      attachS: 0.96,
      radialRatio: 0.97,
      length: 1.56 + ((i * 37) % 9) * 0.1,
      baseWidth: 0.02 + (i % 3) * 0.004,
      nodeCount: isMobile ? 14 : 18,
      phaseOffset: i * 0.91 + 0.35,
      freqScale: 0.95 + (i % 4) * 0.14,
      colorShift: i / count,
      curlSign: i % 2 === 0 ? 1 : -1,
      isOralArm: false,
    });
  }
  return createBatchedChainSim(specs, 2, FILAMENT_FRAGMENT_SHADER, el, 0.5);
}

// ---------------------------------------------------------------------------
// Zero-GC Scratch Objects
// ---------------------------------------------------------------------------

const _localAnchor = new THREE.Vector3();
const _worldAnchor = new THREE.Vector3();
const _worldRadial = new THREE.Vector3();
const _worldTangential = new THREE.Vector3();
const _headQuat = new THREE.Quaternion();
const _swimBack = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _toTarget = new THREE.Vector3();
const _desiredHeading = new THREE.Vector3();
const _turnAxis = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _lookQuat = new THREE.Quaternion();
const _bankQuat = new THREE.Quaternion();

const _prevTan = new THREE.Vector3();
const _currTan = new THREE.Vector3();
const _ptNormal = new THREE.Vector3();
const _ptBinormal = new THREE.Vector3();
const _ptRot = new THREE.Quaternion();

function stepAndBuildBatchedChains(
  sim: BatchedChainSim,
  el: ElasticaState,
  headMatrix: THREE.Matrix4,
  headQuat: THREE.Quaternion,
  swimBack: THREE.Vector3,
  dt: number,
  time: number,
  thrust: number,
  recoverySlack: number,
  jetBurst: number,
  scrollSlipY: number,
  scaleFactor: number,
  bendX: number,
  bendZ: number
): void {
  const { specs, nodes, prevNodes, nodeOffsets, geometry, colsPerNode } = sim;
  const posAttr = geometry.attributes.position as THREE.BufferAttribute;
  const normAttr = geometry.attributes.normal as THREE.BufferAttribute;
  const posArr = posAttr.array as Float32Array;
  const normArr = normAttr.array as Float32Array;

  const tanDamp = Math.exp(-1.7 * dt);
  const normDamp = Math.exp(-9.2 * dt);
  const dtSq = dt * dt;
  const lastElIdx = el.count - 1;

  if (!sim.initialized) {
    for (let c = 0; c < specs.length; c++) {
      const spec = specs[c];
      const baseNode = nodeOffsets[c];
      const nCount = spec.nodeCount;
      const segLen = (spec.length * scaleFactor) / (nCount - 1);
      const cosA = Math.cos(spec.attachAngle);
      const sinA = Math.sin(spec.attachAngle);

      if (spec.isOralArm) {
        _localAnchor.set(
          cosA * el.mouthRadius * spec.radialRatio,
          el.mouthY * 0.95,
          sinA * el.mouthRadius * spec.radialRatio
        );
      } else {
        const sampleIdx = Math.min(lastElIdx, Math.round(spec.attachS * lastElIdx));
        _localAnchor.set(
          cosA * el.r[sampleIdx] * spec.radialRatio,
          el.y[sampleIdx],
          sinA * el.r[sampleIdx] * spec.radialRatio
        );
      }
      _worldAnchor.copy(_localAnchor).applyMatrix4(headMatrix);
      _worldRadial.set(cosA, 0, sinA).applyQuaternion(headQuat).normalize();
      _worldTangential.set(-sinA, 0, cosA).applyQuaternion(headQuat).normalize();

      for (let k = 0; k < nCount; k++) {
        const ptr = (baseNode + k) * 3;
        const frac = k / (nCount - 1);
        const sWave = spec.isOralArm
          ? Math.sin(frac * 4.2 + spec.phaseOffset) * 0.05 * frac
          : Math.sin(frac * Math.PI * 1.65 + spec.phaseOffset * 0.4) * 0.24 * frac * scaleFactor +
            Math.pow(Math.max(0, frac - 0.58), 2.0) * 0.36 * spec.curlSign * scaleFactor;
        const jLift = spec.isOralArm
          ? 0
          : Math.pow(Math.max(0, frac - 0.72), 2.1) * 0.38 * scaleFactor;

        const px =
          _worldAnchor.x + _worldRadial.x * sWave + _worldTangential.x * (sWave * 0.4 * spec.curlSign);
        const py = _worldAnchor.y - k * segLen * (spec.isOralArm ? 1.0 : 0.86) + jLift;
        const pz =
          _worldAnchor.z + _worldRadial.z * sWave + _worldTangential.z * (sWave * 0.4 * spec.curlSign);

        nodes[ptr] = prevNodes[ptr] = px;
        nodes[ptr + 1] = prevNodes[ptr + 1] = py;
        nodes[ptr + 2] = prevNodes[ptr + 2] = pz;
      }
    }
    sim.initialized = true;
  }

  for (let c = 0; c < specs.length; c++) {
    const spec = specs[c];
    const baseNode = nodeOffsets[c];
    const nCount = spec.nodeCount;
    const segLen = (spec.length * scaleFactor) / (nCount - 1);

    const cosA = Math.cos(spec.attachAngle);
    const sinA = Math.sin(spec.attachAngle);

    if (spec.isOralArm) {
      const rAttach = el.mouthRadius * spec.radialRatio;
      const yAttach = el.mouthY * 0.95;
      _localAnchor.set(cosA * rAttach + bendX * 0.08, yAttach, sinA * rAttach + bendZ * 0.08);
    } else {
      const fIdx = spec.attachS * lastElIdx;
      const i0 = Math.min(lastElIdx - 1, Math.floor(fIdx));
      const fracEl = fIdx - i0;
      const rRim = (el.r[i0] + (el.r[i0 + 1] - el.r[i0]) * fracEl) * spec.radialRatio;
      const yRim = el.y[i0] + (el.y[i0 + 1] - el.y[i0]) * fracEl;
      const flexW = spec.attachS * spec.attachS;
      _localAnchor.set(cosA * rRim + bendX * flexW * 0.2, yRim, sinA * rRim + bendZ * flexW * 0.2);
    }

    _worldAnchor.copy(_localAnchor).applyMatrix4(headMatrix);
    const rootPtr = baseNode * 3;
    nodes[rootPtr] = _worldAnchor.x;
    nodes[rootPtr + 1] = _worldAnchor.y;
    nodes[rootPtr + 2] = _worldAnchor.z;
    prevNodes[rootPtr] = _worldAnchor.x;
    prevNodes[rootPtr + 1] = _worldAnchor.y;
    prevNodes[rootPtr + 2] = _worldAnchor.z;

    _worldRadial.set(cosA, 0, sinA).applyQuaternion(headQuat).normalize();
    _worldTangential.set(-sinA, 0, cosA).applyQuaternion(headQuat).normalize();

    for (let k = 1; k < nCount; k++) {
      const idx = (baseNode + k) * 3;
      const pIdx = (baseNode + k - 1) * 3;
      const frac = k / (nCount - 1);

      const cx = nodes[idx];
      const cy = nodes[idx + 1];
      const cz = nodes[idx + 2];

      let tx = cx - nodes[pIdx];
      let ty = cy - nodes[pIdx + 1];
      let tz = cz - nodes[pIdx + 2];
      const tLen = Math.hypot(tx, ty, tz) || 1;
      tx /= tLen;
      ty /= tLen;
      tz /= tLen;

      const dx = cx - prevNodes[idx];
      const dy = cy - prevNodes[idx + 1];
      const dz = cz - prevNodes[idx + 2];

      prevNodes[idx] = cx;
      prevNodes[idx + 1] = cy;
      prevNodes[idx + 2] = cz;

      const vDotT = dx * tx + dy * ty + dz * tz;
      const vTanX = tx * vDotT;
      const vTanY = ty * vDotT;
      const vTanZ = tz * vDotT;

      const dampedDx = vTanX * tanDamp + (dx - vTanX) * normDamp;
      const dampedDy = vTanY * tanDamp + (dy - vTanY) * normDamp;
      const dampedDz = vTanZ * tanDamp + (dz - vTanZ) * normDamp;

      const turbPhase = time * (1.25 * spec.freqScale) - frac * 5.6 + spec.phaseOffset;

      let ax: number;
      let ay: number;
      let az: number;

      if (spec.isOralArm) {
        const armSway = Math.sin(turbPhase) * (0.14 + frac * 0.26);
        const armCross = Math.cos(turbPhase * 0.82) * (0.12 + frac * 0.24);
        const jetStream = (0.55 + thrust * 0.95 + jetBurst * 1.4) * (0.5 + 0.5 * frac);

        ax = swimBack.x * jetStream + _worldRadial.x * armSway * 0.45 + _worldTangential.x * armCross;
        ay = swimBack.y * jetStream - 1.35 + scrollSlipY * 0.55 + recoverySlack * 0.12 * (1 - frac);
        az = swimBack.z * jetStream + _worldRadial.z * armSway * 0.45 + _worldTangential.z * armCross;
      } else {
        const outwardArch = Math.max(0, 1.0 - frac * 2.0) * 1.45 + 0.42 * Math.sin(frac * Math.PI);
        const sCurveRad = Math.sin(frac * 6.5 - time * 1.15 + spec.phaseOffset) * (0.62 + frac * 1.0);
        const sCurveTan =
          Math.cos(frac * 5.4 - time * 0.95 + spec.phaseOffset) * 0.74 * spec.curlSign;
        const jHookTipLift = frac > 0.65 ? Math.pow((frac - 0.65) / 0.35, 1.55) * 2.45 : 0.0;
        const jHookTipCurl =
          frac > 0.65 ? Math.pow((frac - 0.65) / 0.35, 1.35) * 1.55 * spec.curlSign : 0.0;

        const radForce = outwardArch + sCurveRad - thrust * 0.5 * frac;
        const tanForce = sCurveTan + jHookTipCurl;
        const downGravity = (0.58 + thrust * 0.88 + jetBurst * 1.35) * (1.0 - frac * 0.42);

        ax = swimBack.x * downGravity + _worldRadial.x * radForce + _worldTangential.x * tanForce;
        ay =
          swimBack.y * downGravity -
          0.26 +
          jHookTipLift +
          scrollSlipY +
          recoverySlack * 0.2 * (1 - frac);
        az = swimBack.z * downGravity + _worldRadial.z * radForce + _worldTangential.z * tanForce;
      }

      nodes[idx] = cx + dampedDx + ax * dtSq;
      nodes[idx + 1] = cy + dampedDy + ay * dtSq;
      nodes[idx + 2] = cz + dampedDz + az * dtSq;
    }

    for (let iter = 0; iter < 3; iter++) {
      for (let k = 1; k < nCount; k++) {
        const idx = (baseNode + k) * 3;
        const pIdx = (baseNode + k - 1) * 3;

        const rx = nodes[idx] - nodes[pIdx];
        const ry = nodes[idx + 1] - nodes[pIdx + 1];
        const rz = nodes[idx + 2] - nodes[pIdx + 2];
        const dist = Math.hypot(rx, ry, rz);

        if (dist > 0.00001) {
          const corr = (dist - segLen) / dist;
          if (k === 1) {
            nodes[idx] -= rx * corr;
            nodes[idx + 1] -= ry * corr;
            nodes[idx + 2] -= rz * corr;
          } else {
            nodes[pIdx] += rx * corr * 0.22;
            nodes[pIdx + 1] += ry * corr * 0.22;
            nodes[pIdx + 2] += rz * corr * 0.22;
            nodes[idx] -= rx * corr * 0.78;
            nodes[idx + 1] -= ry * corr * 0.78;
            nodes[idx + 2] -= rz * corr * 0.78;
          }
        }
      }
    }

    const n0 = baseNode * 3;
    const n1 = (baseNode + 1) * 3;
    _prevTan.set(
      nodes[n1] - nodes[n0],
      nodes[n1 + 1] - nodes[n0 + 1],
      nodes[n1 + 2] - nodes[n0 + 2]
    );
    if (_prevTan.lengthSq() < 1e-8) _prevTan.set(0, -1, 0);
    else _prevTan.normalize();

    const dotRN = _worldRadial.dot(_prevTan);
    _ptNormal.copy(_worldRadial).addScaledVector(_prevTan, -dotRN);
    if (_ptNormal.lengthSq() < 0.0001) {
      _ptNormal.set(1, 0, 0).cross(_prevTan);
    }
    _ptNormal.normalize();

    for (let k = 0; k < nCount; k++) {
      const nodeIdx = baseNode + k;
      const ptr = nodeIdx * 3;
      const frac = k / (nCount - 1);

      const px = nodes[ptr];
      const py = nodes[ptr + 1];
      const pz = nodes[ptr + 2];

      if (k === 0) {
        _currTan.copy(_prevTan);
      } else if (k < nCount - 1) {
        const nextPtr = (nodeIdx + 1) * 3;
        const prevPtr = (nodeIdx - 1) * 3;
        _currTan.set(
          nodes[nextPtr] - nodes[prevPtr],
          nodes[nextPtr + 1] - nodes[prevPtr + 1],
          nodes[nextPtr + 2] - nodes[prevPtr + 2]
        );
        if (_currTan.lengthSq() < 1e-8) _currTan.copy(_prevTan);
        else _currTan.normalize();
      } else {
        const prevPtr = (nodeIdx - 1) * 3;
        _currTan.set(px - nodes[prevPtr], py - nodes[prevPtr + 1], pz - nodes[prevPtr + 2]);
        if (_currTan.lengthSq() < 1e-8) _currTan.copy(_prevTan);
        else _currTan.normalize();
      }

      if (k > 0) {
        const dotTT = THREE.MathUtils.clamp(_prevTan.dot(_currTan), -1, 1);
        if (dotTT < 0.99999 && dotTT > -0.99999) {
          _ptRot.setFromUnitVectors(_prevTan, _currTan);
          _ptNormal.applyQuaternion(_ptRot);
        }
        const orthoDot = _ptNormal.dot(_currTan);
        _ptNormal.addScaledVector(_currTan, -orthoDot).normalize();
        _prevTan.copy(_currTan);
      }

      _ptBinormal.crossVectors(_currTan, _ptNormal).normalize();

      const twist = spec.isOralArm
        ? frac * 5.4 + Math.sin(time * 0.7 + spec.phaseOffset + frac * 3.2) * 0.62
        : frac * 1.2 + spec.phaseOffset;
      const cosTw = Math.cos(twist);
      const sinTw = Math.sin(twist);

      const sx = _ptNormal.x * cosTw + _ptBinormal.x * sinTw;
      const sy = _ptNormal.y * cosTw + _ptBinormal.y * sinTw;
      const sz = _ptNormal.z * cosTw + _ptBinormal.z * sinTw;

      const bx = -_ptNormal.x * sinTw + _ptBinormal.x * cosTw;
      const by = -_ptNormal.y * sinTw + _ptBinormal.y * cosTw;
      const bz = -_ptNormal.z * sinTw + _ptBinormal.z * cosTw;

      const ruffle = spec.isOralArm
        ? 0.86 +
          0.26 * Math.sin(frac * 25.0 - time * 1.9 + spec.phaseOffset) +
          0.12 * Math.cos(frac * 43.0 + spec.phaseOffset)
        : 1.0;
      const taper = Math.pow(Math.max(0, 1 - frac), spec.isOralArm ? 0.84 : 1.15);
      const halfW = Math.max(0.0022, spec.baseWidth * scaleFactor * taper * ruffle);

      const vPtr = nodeIdx * colsPerNode * 3;

      if (colsPerNode === 5) {
        const frillCurl = Math.sin(frac * 32.0 - time * 2.1 + spec.phaseOffset) * halfW * 0.36;
        const midCamber = halfW * 0.34;
        for (let col = 0; col < 5; col++) {
          const u = (col / 4) * 2 - 1;
          const absU = Math.abs(u);
          const zArch =
            (1 - absU) * midCamber + (absU > 0.6 ? frillCurl * Math.sign(u) : -midCamber * 0.25);
          const cPtr = vPtr + col * 3;
          posArr[cPtr] = px + sx * (u * halfW) + bx * zArch;
          posArr[cPtr + 1] = py + sy * (u * halfW) + by * zArch;
          posArr[cPtr + 2] = pz + sz * (u * halfW) + bz * zArch;

          normArr[cPtr] = bx + sx * (u * 0.42);
          normArr[cPtr + 1] = by + sy * (u * 0.42);
          normArr[cPtr + 2] = bz + sz * (u * 0.42);
        }
      } else {
        posArr[vPtr] = px - sx * halfW;
        posArr[vPtr + 1] = py - sy * halfW;
        posArr[vPtr + 2] = pz - sz * halfW;

        posArr[vPtr + 3] = px + sx * halfW;
        posArr[vPtr + 4] = py + sy * halfW;
        posArr[vPtr + 5] = pz + sz * halfW;

        normArr[vPtr] = bx;
        normArr[vPtr + 1] = by;
        normArr[vPtr + 2] = bz;

        normArr[vPtr + 3] = bx;
        normArr[vPtr + 4] = by;
        normArr[vPtr + 5] = bz;
      }
    }
  }

  posAttr.needsUpdate = true;
  normAttr.needsUpdate = true;
}

// ---------------------------------------------------------------------------
// Main Crystal Bioluminescent FlowCreature Component (ZERO dark spots!)
// ---------------------------------------------------------------------------

export function FlowCreature({ isMobile }: FlowCreatureProps) {
  const headGroupRef = useRef<THREE.Group>(null);
  const canopyMatRef = useRef<TransmissionMaterialHandle | null>(null);
  const manubriumMeshRef = useRef<THREE.Mesh>(null);

  const elastica = useMemo(() => createElasticaState(), []);
  const veinAtlas = useMemo(() => createBioluminescentVeinAtlas(isMobile), [isMobile]);
  const manubriumGeo = useMemo(() => createManubriumGeometry(), []);

  const crystalUniforms = useMemo(
    () => ({
      uVeinMap: { value: veinAtlas.veinTex },
      uColorA: { value: new THREE.Color('#38BDF8') },
      uColorB: { value: new THREE.Color('#818CF8') },
      uColorC: { value: new THREE.Color('#FFFFFF') },
      uVeinGlow: { value: new THREE.Color('#7DD3FC') },
      uDiamondMix: { value: 0.0 },
      uDarkMix: { value: useLabStore.getState().theme === 'dark' ? 1.0 : 0.0 },
      uPulse: { value: 0.0 },
      uTime: { value: 0.0 },
    }),
    [veinAtlas.veinTex]
  );

  const handleCanopyBeforeCompile = useMemo(
    () => (shader: THREE.WebGLProgramParametersWithUniforms) => {
      shader.uniforms.uVeinMap = crystalUniforms.uVeinMap;
      shader.uniforms.uColorA = crystalUniforms.uColorA;
      shader.uniforms.uColorB = crystalUniforms.uColorB;
      shader.uniforms.uColorC = crystalUniforms.uColorC;
      shader.uniforms.uVeinGlow = crystalUniforms.uVeinGlow;
      shader.uniforms.uDiamondMix = crystalUniforms.uDiamondMix;
      shader.uniforms.uDarkMix = crystalUniforms.uDarkMix;
      shader.uniforms.uPulse = crystalUniforms.uPulse;
      shader.uniforms.uTime = crystalUniforms.uTime;

      shader.vertexShader =
        `attribute float aOuterMask;\nvarying vec2 vBioUv;\nvarying float vOuterMask;\nvarying vec3 vBioNormalView;\nvarying vec3 vBioViewDir;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vBioUv = uv;
           vOuterMask = aOuterMask;
           vec4 bioMv = modelViewMatrix * vec4(position, 1.0);
           vBioNormalView = normalize(normalMatrix * normal);
           vBioViewDir = normalize(-bioMv.xyz);`
        );

      shader.fragmentShader =
        `uniform sampler2D uVeinMap;
         uniform vec3 uColorA;
         uniform vec3 uColorB;
         uniform vec3 uColorC;
         uniform vec3 uVeinGlow;
         uniform float uDiamondMix;
         uniform float uDarkMix;
         uniform float uPulse;
         uniform float uTime;
         varying vec2 vBioUv;
         varying float vOuterMask;
         varying vec3 vBioNormalView;
         varying vec3 vBioViewDir;\n` +
        shader.fragmentShader.replace(
          '#include <dithering_fragment>',
          `#include <dithering_fragment>
           {
             vec4 vMap = texture2D(uVeinMap, vBioUv);
             float veinGlow = vMap.r;
             float rimHalo = vMap.g;
             float flute = vMap.b;

             vec2 centered = (vBioUv - 0.5) / 0.475;
             float radialU = clamp(length(centered), 0.0, 1.05);

             vec3 bN = normalize(vBioNormalView);
             vec3 bV = normalize(vBioViewDir);
             float ndv = abs(dot(bN, bV));
             float fresnel = pow(1.0 - ndv, 2.0);

             // Pure crystal 2-tone internal luminescence + prismatic rainbow dispersion at curved rims!
             float domeGrad = clamp(radialU * 0.78 + (1.0 - ndv) * 0.28, 0.0, 1.0);
             vec3 crystalTint = mix(uColorA, uColorB, smoothstep(0.18, 0.9, domeGrad));
             crystalTint = mix(crystalTint, uColorC, fresnel * 0.36);

             // Subtle rainbow spectral dispersion shimmer along high-curvature edges (extra vivid in Diamond preset!)
             vec3 rainbow = 0.56 + 0.44 * cos(6.28318 * (fresnel * 1.15 + radialU * 0.45 + vec3(0.0, 0.33, 0.67)));
             float dispersionWeight = mix(0.24, 0.62, uDiamondMix) * fresnel;

             // Pure translucent crystal refraction filter
             float tintDepth = mix(0.62, 0.22, uDiamondMix);
             vec3 crystalCol = gl_FragColor.rgb * mix(vec3(1.0), mix(vec3(0.95), crystalTint * 1.14, 0.85), tintDepth);

             // Luminous inner core scattering — significantly richer bioluminescence in Obsidian Aurora Dark Mode!
             float transLuma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
             float lightCore = 0.12 * smoothstep(0.1, 0.9, transLuma);
             float darkBioCore = (0.28 + fresnel * 0.42 + (1.0 - radialU) * 0.16) * uDarkMix;
             crystalCol += crystalTint * (lightCore * (1.0 - uDarkMix * 0.5) + darkBioCore) * (1.0 - uDiamondMix * 0.45);

             // Glowing 16 bioluminescent radial canals — brighten sharply on contraction pulse, soften on glide!
             // Also softly visible from underside subumbrella for Low-Angle Upward Tilt shots.
             float canalSurfaceMask = mix(0.46, 1.0, vOuterMask);
             float canalTravel = 0.54 + 0.46 * sin(radialU * 8.2 - uTime * 3.15);
             float pulseSurge = smoothstep(0.05, 0.95, uPulse);
             vec3 veinColor = mix(uVeinGlow, vec3(0.94, 0.99, 1.0), mix(0.40, 0.26, uDarkMix) + pulseSurge * 0.22);
             float canalGain = (0.24 + uDarkMix * 0.44 + pulseSurge * (0.48 + uDarkMix * 0.46)) * canalTravel;
             crystalCol += veinColor * veinGlow * canalGain * canalSurfaceMask;

             // Scalloped luminous rim halo + prismatic rainbow edge dispersion
             crystalCol = mix(crystalCol, mix(crystalTint, rainbow, 0.52), rimHalo * (0.28 + uDarkMix * 0.26 + pulseSurge * 0.16) * canalSurfaceMask);
             crystalCol += veinColor * rimHalo * (0.14 + pulseSurge * 0.34) * uDarkMix * canalSurfaceMask;
             crystalCol += rainbow * dispersionWeight * vOuterMask * (0.58 + uDarkMix * 0.36);
             crystalCol += vec3(0.96, 0.98, 1.0) * (flute - 0.5) * 0.04 * vOuterMask;

             // Soft curved liquid-diamond specular highlights (attenuated in Dark Mode to prevent harsh white glare bars!)
             vec3 lDir1 = normalize(vec3(-0.32, 0.82, 0.48));
             vec3 lDir2 = normalize(vec3(0.48, 0.62, 0.62));
             float specArc = pow(max(0.0, dot(bN, normalize(lDir1 + bV))), 48.0) * 0.52
                           + pow(max(0.0, dot(bN, normalize(lDir2 + bV))), 64.0) * 0.32;
             crystalCol += mix(vec3(1.0), uVeinGlow, uDarkMix * 0.45) * specArc * (1.0 - uDarkMix * 0.42) * vOuterMask;

             gl_FragColor.rgb = crystalCol;
           }`
        );
    },
    [crystalUniforms]
  );

  const manubriumMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColorA: { value: new THREE.Color('#38BDF8') },
          uColorB: { value: new THREE.Color('#818CF8') },
          uVeinGlow: { value: new THREE.Color('#7DD3FC') },
          uDarkMix: { value: useLabStore.getState().theme === 'dark' ? 1.0 : 0.0 },
          uTime: { value: 0 },
        },
        vertexShader: MANUBRIUM_VERTEX,
        fragmentShader: MANUBRIUM_FRAGMENT,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    []
  );

  const subUmbrellaMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColorA: { value: new THREE.Color('#38BDF8') },
          uColorB: { value: new THREE.Color('#818CF8') },
          uVeinGlow: { value: new THREE.Color('#7DD3FC') },
          uDarkMix: { value: useLabStore.getState().theme === 'dark' ? 1.0 : 0.0 },
          uPulse: { value: 0 },
          uTime: { value: 0 },
        },
        vertexShader: SUB_UMBRELLA_VERTEX,
        fragmentShader: SUB_UMBRELLA_FRAGMENT,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    []
  );

  const canopyData = useMemo(() => {
    const data = createCanopyGeometry(isMobile);
    buildCanopyFromElastica(data, elastica, 0, 0, 0, 0.34);
    data.geometry.computeBoundingSphere();
    return data;
  }, [isMobile, elastica]);

  const subUmbrellaData = useMemo(() => {
    const data = createSubUmbrellaVaultGeometry(isMobile);
    updateSubUmbrellaVaultFromElastica(data, elastica, 0, 0, 0);
    data.geometry.computeBoundingSphere();
    return data;
  }, [isMobile, elastica]);

  const oralArms = useMemo(() => buildOralArmsBatch(isMobile, elastica), [isMobile, elastica]);
  const filaments = useMemo(
    () => buildMarginalFilamentsBatch(isMobile, elastica),
    [isMobile, elastica]
  );

  useEffect(() => {
    return () => {
      veinAtlas.dispose();
      manubriumGeo.dispose();
      manubriumMat.dispose();
      subUmbrellaData.geometry.dispose();
      subUmbrellaMat.dispose();
      canopyData.geometry.dispose();
      oralArms.geometry.dispose();
      oralArms.material.dispose();
      filaments.geometry.dispose();
      filaments.material.dispose();
    };
  }, [veinAtlas, manubriumGeo, manubriumMat, subUmbrellaData, subUmbrellaMat, canopyData, oralArms, filaments]);

  const creaturePos = useRef(new THREE.Vector3(1.78, 0.82, 0.0));
  const creatureVel = useRef(new THREE.Vector3(0.01, 0.03, 0));
  const currentHeading = useRef(new THREE.Vector3(-0.14, 0.99, 0.04).normalize());
  const currentQuat = useRef(new THREE.Quaternion());
  const bankAngle = useRef(0);
  const smoothBendX = useRef(0);
  const smoothBendZ = useRef(0);

  const bioPhase = useRef(0.02);
  const prevBioAct = useRef(0);
  const smoothMouseX = useRef(0);
  const smoothMouseY = useRef(0);
  const lastMouseX = useRef(0);
  const lastMouseY = useRef(0);
  const mouseActivity = useRef(0);

  const smoothHold = useRef(0);
  const wasHolding = useRef(false);
  const jetBurst = useRef(0);
  const prevIntroPhase = useRef(useLabStore.getState().introPhase);
  const smoothDark = useRef(useLabStore.getState().theme === 'dark' ? 1 : 0);
  const lastAudioSyncRef = useRef(0);

  const smoothIor = useRef(1.42);
  const smoothDispersion = useRef(0.34);
  const smoothDistortion = useRef(0.34);
  const smoothRoughness = useRef(0.05);
  const smoothChoreoScale = useRef(0.96);

  const cPrimary = useRef(new THREE.Color('#38BDF8'));
  const cSecondary = useRef(new THREE.Color('#818CF8'));
  const cTertiary = useRef(new THREE.Color('#FFFFFF'));
  const cAttenuation = useRef(new THREE.Color('#BAE6FD'));
  const cVeinGlow = useRef(new THREE.Color('#7DD3FC'));

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const { mouse, isHolding, scrollVelocity, labParams, theme, introPhase } = useLabStore.getState();
    const preset = CRYSTAL_PRESETS[labParams.colorPreset];

    smoothDark.current = THREE.MathUtils.damp(smoothDark.current, theme === 'dark' ? 1 : 0, 4.8, dt);

    // Fire a powerful, graceful bell expansion surge right as Cinematic Intro transitions into Hyper-Dolly Pullback!
    if (prevIntroPhase.current !== 'dolly' && introPhase === 'dolly') {
      jetBurst.current = 1.15;
      bioPhase.current = 0.16;
      creatureVel.current.addScaledVector(currentHeading.current, isMobile ? 0.42 : 0.62);
    }
    prevIntroPhase.current = introPhase;

    const mouseDelta = Math.hypot(mouse.x - lastMouseX.current, mouse.y - lastMouseY.current);
    lastMouseX.current = mouse.x;
    lastMouseY.current = mouse.y;
    if (mouseDelta > 0.002 || isHolding) {
      mouseActivity.current = THREE.MathUtils.damp(mouseActivity.current, 1, 4.2, dt);
    } else {
      mouseActivity.current = THREE.MathUtils.damp(mouseActivity.current, 0.14, 0.35, dt);
    }

    smoothMouseX.current = THREE.MathUtils.damp(smoothMouseX.current, mouse.x, 1.85, dt);
    smoothMouseY.current = THREE.MathUtils.damp(smoothMouseY.current, mouse.y, 1.85, dt);
    smoothHold.current = THREE.MathUtils.damp(smoothHold.current, isHolding ? 1 : 0, 5.5, dt);

    if (wasHolding.current && !isHolding) {
      jetBurst.current = 1.0;
      creatureVel.current.addScaledVector(currentHeading.current, isMobile ? 0.45 : 0.58);
      bioPhase.current = 0.24;
    }
    wasHolding.current = isHolding;
    jetBurst.current = THREE.MathUtils.damp(jetBurst.current, 0, 2.0, dt);

    const hold = smoothHold.current;
    const jet = jetBurst.current;

    // Live `Jellyfish Pulse` slider scales both stroke cadence and contraction vibrancy!
    const pulseControl = THREE.MathUtils.clamp(labParams.pulseSpeed, 0.4, 2.2);
    const baseFreq = (1 / BIO_PERIOD) * pulseControl;
    const cycleRate = isHolding ? baseFreq * 0.16 : baseFreq * (1 + jet * 0.22);
    bioPhase.current = (bioPhase.current + dt * cycleRate) % 1;

    const bioAct = evalMuscleActivation(bioPhase.current) * (0.75 + 0.35 * pulseControl);
    const actSlope = (bioAct - prevBioAct.current) / Math.max(dt, 0.001);
    prevBioAct.current = bioAct;

    const contractionBlend = THREE.MathUtils.clamp(actSlope * 0.65 + 0.45 + hold * 0.5, 0, 1);
    const effectiveActivation = Math.max(bioAct, hold * 1.15);
    const recoverySlack = THREE.MathUtils.clamp(-actSlope * 0.85, 0, 1);

    const currentSpeed = creatureVel.current.length();
    stepElasticaSolver(elastica, dt, effectiveActivation, currentSpeed, contractionBlend);

    const activeClosureThrust = THREE.MathUtils.clamp(elastica.closureRate * 1.35, 0, 1.35);

    const stageX = scrollChoreography.anchorX * (isMobile ? 0.35 : 1.0);
    const stageY = scrollChoreography.anchorY;
    const stageZ = scrollChoreography.anchorZ;

    const calmAnchorX = stageX + Math.sin(t * 0.24) * (isMobile ? 0.14 : 0.22);
    const calmAnchorY = stageY + Math.sin(t * 0.46) * 0.09 + Math.cos(t * 0.25) * 0.05;
    const calmAnchorZ = THREE.MathUtils.clamp(stageZ + Math.sin(t * 0.18) * 0.18, -0.8, 0.6);

    const cursorTargetX = THREE.MathUtils.clamp(
      stageX + smoothMouseX.current * (isMobile ? 0.3 : 0.36),
      stageX - 0.42,
      stageX + 0.42
    );
    const cursorTargetY = THREE.MathUtils.clamp(
      stageY + smoothMouseY.current * 0.16,
      stageY - 0.16,
      stageY + 0.2
    );
    const cursorTargetZ = THREE.MathUtils.clamp(
      stageZ + smoothMouseY.current * 0.14,
      -0.75,
      0.55
    );

    const steerBlend = Math.min(1, mouseActivity.current * 0.52 + hold * 0.42);
    _targetPos.set(
      THREE.MathUtils.lerp(calmAnchorX, cursorTargetX, steerBlend),
      THREE.MathUtils.lerp(calmAnchorY, cursorTargetY, steerBlend),
      THREE.MathUtils.lerp(calmAnchorZ, cursorTargetZ, steerBlend)
    );

    const spanX = isMobile ? 0.44 : 0.56;
    const minX = stageX - spanX;
    const maxX = stageX + spanX;
    const minY = stageY - 0.16;
    const maxY = stageY + 0.22;

    _toTarget.subVectors(_targetPos, creaturePos.current);
    const distToTarget = _toTarget.length();
    if (distToTarget > 0.001) _toTarget.divideScalar(distToTarget);
    else _toTarget.set(0, 1, 0);

    const uprightWeight = 0.94 - hold * 0.22;
    const targetWeight = Math.min(0.2, distToTarget * 0.24) + hold * 0.38;
    // Expressive tilt choreography (e.g. Section 02 leans crown back `tiltX = -0.46` so ribbed underside faces upward lens!)
    _desiredHeading
      .set(scrollChoreography.tiltZ, uprightWeight, scrollChoreography.tiltX)
      .addScaledVector(_toTarget, targetWeight)
      .normalize();

    const maxTurnRate = (0.78 + hold * 0.42) * dt;
    const angleBetween = Math.acos(
      THREE.MathUtils.clamp(currentHeading.current.dot(_desiredHeading), -1, 1)
    );
    const slerpStep = angleBetween > 0.0001 ? Math.min(1, maxTurnRate / angleBetween) : 1;

    _turnAxis.crossVectors(currentHeading.current, _desiredHeading);
    const targetBank = THREE.MathUtils.clamp(_turnAxis.z * 0.85, -0.16, 0.16);
    bankAngle.current = THREE.MathUtils.damp(bankAngle.current, targetBank, 1.8, dt);

    smoothBendX.current = THREE.MathUtils.damp(
      smoothBendX.current,
      THREE.MathUtils.clamp(-_turnAxis.z * 0.55, -0.26, 0.26),
      2.8,
      dt
    );
    smoothBendZ.current = THREE.MathUtils.damp(
      smoothBendZ.current,
      THREE.MathUtils.clamp(_turnAxis.x * 0.55, -0.26, 0.26),
      2.8,
      dt
    );

    currentHeading.current.lerp(_desiredHeading, slerpStep).normalize();
    _lookQuat.setFromUnitVectors(_upAxis, currentHeading.current);
    _bankQuat.setFromAxisAngle(
      currentHeading.current,
      bankAngle.current + Math.sin(t * 0.22) * 0.025
    );
    _lookQuat.premultiply(_bankQuat);
    currentQuat.current.slerp(_lookQuat, 1 - Math.exp(-3.0 * dt));

    const forwardImpulseAccel = activeClosureThrust * (isMobile ? 0.32 : 0.42) * (1 - hold * 0.85);
    creatureVel.current.addScaledVector(currentHeading.current, forwardImpulseAccel * dt);
    creatureVel.current.y -= 0.04 * (1 - activeClosureThrust * 0.78) * (1 - hold * 0.75) * dt;

    creatureVel.current.x += (_targetPos.x - creaturePos.current.x) * 2.1 * dt;
    creatureVel.current.y += (_targetPos.y - creaturePos.current.y) * 2.2 * dt;
    creatureVel.current.z += (_targetPos.z - creaturePos.current.z) * 2.0 * dt;

    const waterDrag = 2.5 + hold * 2.2 - jet * 0.4;
    creatureVel.current.multiplyScalar(Math.exp(-Math.max(1.3, waterDrag) * dt));

    const maxGlideSpeed = 0.42 + jet * 0.36;
    if (creatureVel.current.length() > maxGlideSpeed) {
      creatureVel.current.setLength(maxGlideSpeed);
    }

    creaturePos.current.x += creatureVel.current.x * dt;
    creaturePos.current.y += creatureVel.current.y * dt;
    creaturePos.current.z += creatureVel.current.z * dt;

    creaturePos.current.x = THREE.MathUtils.damp(
      creaturePos.current.x,
      THREE.MathUtils.clamp(creaturePos.current.x, minX, maxX),
      4.2,
      dt
    );
    creaturePos.current.y = THREE.MathUtils.damp(
      creaturePos.current.y,
      THREE.MathUtils.clamp(creaturePos.current.y, minY, maxY),
      4.4,
      dt
    );
    creaturePos.current.z = THREE.MathUtils.damp(
      creaturePos.current.z,
      THREE.MathUtils.clamp(creaturePos.current.z, -0.85, 0.65),
      3.6,
      dt
    );

    smoothChoreoScale.current = THREE.MathUtils.damp(
      smoothChoreoScale.current,
      scrollChoreography.scale,
      4.5,
      dt
    );
    const activeScale = (isMobile ? 0.62 : 0.78) * smoothChoreoScale.current;
    jellyfishLivePos.copy(creaturePos.current);
    if (headGroupRef.current) {
      headGroupRef.current.position.copy(creaturePos.current);
      headGroupRef.current.quaternion.copy(currentQuat.current);
      headGroupRef.current.scale.setScalar(activeScale);
      headGroupRef.current.updateMatrixWorld(true);
    }

    const targetIor = labParams.ior + hold * 0.24 + jet * 0.12;
    const targetDispersion =
      labParams.chromaticAberration + preset.dispersionBoost * 0.45 + hold * 0.65 + jet * 0.28;
    const targetDistortion = labParams.distortion + hold * 0.42 + jet * 0.22;
    const targetRoughness = Math.max(0.02, labParams.roughness - hold * 0.02);

    smoothIor.current = THREE.MathUtils.damp(smoothIor.current, targetIor, 5.5, dt);
    smoothDispersion.current = THREE.MathUtils.damp(
      smoothDispersion.current,
      targetDispersion,
      6,
      dt
    );
    smoothDistortion.current = THREE.MathUtils.damp(
      smoothDistortion.current,
      targetDistortion,
      5.5,
      dt
    );
    smoothRoughness.current = THREE.MathUtils.damp(
      smoothRoughness.current,
      targetRoughness,
      5.5,
      dt
    );

    buildCanopyFromElastica(
      canopyData,
      elastica,
      t,
      smoothBendX.current,
      smoothBendZ.current,
      smoothDistortion.current
    );

    updateSubUmbrellaVaultFromElastica(
      subUmbrellaData,
      elastica,
      t,
      smoothBendX.current,
      smoothBendZ.current
    );

    const colorAlpha = 1 - Math.exp(-5.0 * dt);
    cPrimary.current.set(preset.primary);
    cSecondary.current.set(preset.secondary);
    cTertiary.current.set(preset.tertiary);
    cAttenuation.current.set(preset.attenuation);
    cVeinGlow.current.set(preset.veinGlow);

    const mouthRatio = THREE.MathUtils.clamp(
      elastica.mouthRadius / Math.max(0.01, elastica.openMouthRadius),
      0.6,
      1.06
    );
    const pulseNorm = THREE.MathUtils.clamp(
      (1 - mouthRatio) * 0.85 + activeClosureThrust * 0.5 + hold * 0.8,
      0,
      1.3
    );

    if (canopyMatRef.current) {
      const mat = canopyMatRef.current;
      mat.ior = smoothIor.current;
      mat.roughness = smoothRoughness.current;
      if ('chromaticAberration' in mat) {
        mat.chromaticAberration = smoothDispersion.current;
      }
      if ('distortion' in mat) {
        mat.distortion = smoothDistortion.current;
      }
      if ('temporalDistortion' in mat) {
        mat.temporalDistortion = 0.12 + hold * 0.25 + jet * 0.16;
      }
      if (mat.attenuationColor) {
        mat.attenuationColor.lerp(cAttenuation.current, colorAlpha);
      }
    }

    crystalUniforms.uColorA.value.lerp(cPrimary.current, colorAlpha);
    crystalUniforms.uColorB.value.lerp(cSecondary.current, colorAlpha);
    crystalUniforms.uColorC.value.lerp(cTertiary.current, colorAlpha);
    crystalUniforms.uVeinGlow.value.lerp(cVeinGlow.current, colorAlpha);
    crystalUniforms.uDiamondMix.value = THREE.MathUtils.damp(
      crystalUniforms.uDiamondMix.value,
      preset.diamondMix,
      5,
      dt
    );
    crystalUniforms.uDarkMix.value = smoothDark.current;
    crystalUniforms.uPulse.value = pulseNorm;
    crystalUniforms.uTime.value = t;

    // Bio-reactive acoustic coupling: feed jellyfish contraction pulse, hold state, & jet thrust (~12 Hz throttle)
    if (t - lastAudioSyncRef.current > 0.085) {
      lastAudioSyncRef.current = t;
      oceanAmbience.updateJellyfishPulse(
        Math.min(1, pulseNorm * 0.82),
        Math.min(1, hold),
        Math.min(1, jet)
      );
    }

    if (manubriumMeshRef.current) {
      manubriumMeshRef.current.position.y = elastica.mouthY - 0.12;
      manubriumMeshRef.current.scale.set(mouthRatio, 1.0 + (1 - mouthRatio) * 0.2, mouthRatio);
    }
    (manubriumMat.uniforms.uColorA.value as THREE.Color).lerp(cPrimary.current, colorAlpha);
    (manubriumMat.uniforms.uColorB.value as THREE.Color).lerp(cSecondary.current, colorAlpha);
    (manubriumMat.uniforms.uVeinGlow.value as THREE.Color).lerp(cVeinGlow.current, colorAlpha);
    manubriumMat.uniforms.uDarkMix.value = smoothDark.current;
    manubriumMat.uniforms.uTime.value = t;

    (subUmbrellaMat.uniforms.uColorA.value as THREE.Color).lerp(cPrimary.current, colorAlpha);
    (subUmbrellaMat.uniforms.uColorB.value as THREE.Color).lerp(cSecondary.current, colorAlpha);
    (subUmbrellaMat.uniforms.uVeinGlow.value as THREE.Color).lerp(cVeinGlow.current, colorAlpha);
    subUmbrellaMat.uniforms.uDarkMix.value = smoothDark.current;
    subUmbrellaMat.uniforms.uPulse.value = pulseNorm;
    subUmbrellaMat.uniforms.uTime.value = t;

    if (!headGroupRef.current) return;
    const headMatrix = headGroupRef.current.matrixWorld;
    _headQuat.copy(currentQuat.current);
    _swimBack.copy(currentHeading.current).negate();
    const scrollSlipY = THREE.MathUtils.clamp(scrollVelocity * 0.012, -0.45, 0.45);

    (oralArms.material.uniforms.uColorA.value as THREE.Color).lerp(cPrimary.current, colorAlpha);
    (oralArms.material.uniforms.uColorB.value as THREE.Color).lerp(cSecondary.current, colorAlpha);
    (oralArms.material.uniforms.uColorC.value as THREE.Color).lerp(cTertiary.current, colorAlpha);
    (oralArms.material.uniforms.uVeinGlow.value as THREE.Color).lerp(cVeinGlow.current, colorAlpha);
    oralArms.material.uniforms.uDarkMix.value = smoothDark.current;
    oralArms.material.uniforms.uTime.value = t;
    oralArms.material.uniforms.uPulse.value = pulseNorm;

    (filaments.material.uniforms.uColorA.value as THREE.Color).lerp(cPrimary.current, colorAlpha);
    (filaments.material.uniforms.uColorB.value as THREE.Color).lerp(cSecondary.current, colorAlpha);
    (filaments.material.uniforms.uColorC.value as THREE.Color).lerp(cTertiary.current, colorAlpha);
    (filaments.material.uniforms.uVeinGlow.value as THREE.Color).lerp(cVeinGlow.current, colorAlpha);
    filaments.material.uniforms.uDarkMix.value = smoothDark.current;
    filaments.material.uniforms.uTime.value = t;
    filaments.material.uniforms.uPulse.value = pulseNorm;

    stepAndBuildBatchedChains(
      oralArms,
      elastica,
      headMatrix,
      _headQuat,
      _swimBack,
      dt,
      t,
      activeClosureThrust,
      recoverySlack,
      jet,
      scrollSlipY,
      activeScale,
      smoothBendX.current,
      smoothBendZ.current
    );

    stepAndBuildBatchedChains(
      filaments,
      elastica,
      headMatrix,
      _headQuat,
      _swimBack,
      dt,
      t,
      activeClosureThrust,
      recoverySlack,
      jet,
      scrollSlipY,
      activeScale,
      smoothBendX.current,
      smoothBendZ.current
    );
  });

  return (
    <group>
      <group ref={headGroupRef} position={[1.78, 0.82, 0.0]}>
        {/* Tier 1: Luminous Crystal Fluted Manubrium Collar */}
        <mesh
          ref={manubriumMeshRef}
          geometry={manubriumGeo}
          material={manubriumMat}
          position={[0, -0.46, 0]}
          frustumCulled={false}
          renderOrder={4}
        />

        {/* Tier 1B: Sculpted 22-Pleat Ribbed Sub-Umbrella Vault (Visible Upward Underside View!) */}
        <mesh
          geometry={subUmbrellaData.geometry}
          material={subUmbrellaMat}
          frustumCulled={false}
          renderOrder={5}
        />

        {/* Pure Prismatic Crystal Bell — Desktop MeshTransmissionMaterial; Mobile Zero-FBO Bioluminescent Physical Glass (prevents iOS Safari WebKit FBO OOM!) */}
        <mesh geometry={canopyData.geometry} frustumCulled={false} renderOrder={6}>
          {isMobile ? (
            <meshPhysicalMaterial
              ref={(instance) => {
                canopyMatRef.current = instance as unknown as TransmissionMaterialHandle | null;
              }}
              onBeforeCompile={handleCanopyBeforeCompile}
              customProgramCacheKey={() => 'prismatic-crystal-jellyfish-v4-bio-mobile'}
              bumpMap={veinAtlas.bumpTex}
              bumpScale={0.012}
              transparent
              opacity={0.62}
              depthWrite={false}
              ior={1.38}
              roughness={0.05}
              metalness={0.04}
              clearcoat={0.85}
              clearcoatRoughness={0.06}
              iridescence={1}
              iridescenceIOR={1.4}
              iridescenceThicknessRange={[160, 560]}
              color="#BAE6FD"
              envMapIntensity={0.72}
            />
          ) : (
            <MeshTransmissionMaterial
              ref={(instance) => {
                canopyMatRef.current = instance as unknown as TransmissionMaterialHandle | null;
              }}
              onBeforeCompile={handleCanopyBeforeCompile}
              customProgramCacheKey={() => 'prismatic-crystal-jellyfish-v4-bio'}
              bumpMap={veinAtlas.bumpTex}
              bumpScale={0.012}
              transmission={1}
              thickness={1.08}
              backside={true}
              backsideThickness={0.48}
              backsideEnvMapIntensity={0.45}
              samples={4}
              resolution={512}
              backsideResolution={256}
              ior={1.38}
              chromaticAberration={0.32}
              anisotropy={0.22}
              distortion={0.34}
              distortionScale={0.42}
              temporalDistortion={0.12}
              roughness={0.04}
              clearcoat={0.75}
              clearcoatRoughness={0.06}
              iridescence={1}
              iridescenceIOR={1.4}
              iridescenceThicknessRange={[160, 560]}
              attenuationDistance={1.6}
              attenuationColor="#BAE6FD"
              color="#FFFFFF"
              envMapIntensity={0.58}
            />
          )}
        </mesh>
      </group>

      {/* Tier 2: 5 Luminous Frilled Oral Arms + Tier 3: 22 Crystal Filaments */}
      <mesh geometry={oralArms.geometry} material={oralArms.material} frustumCulled={false} />
      <mesh geometry={filaments.geometry} material={filaments.material} frustumCulled={false} />
    </group>
  );
}

import { useEffect, useMemo, useRef } from 'react';
import { MeshTransmissionMaterial } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { oceanAmbience } from '../../audio/oceanAmbience';
import { scrollChoreography } from '../../lib/scrollChoreography';
import { CRYSTAL_PRESETS, getActivePresetPalette, useLabStore } from '../../store/useLabStore';

export interface FlowCreatureProps {
  isMobile: boolean;
  lowQuality?: boolean;
}

/** Disable R3F pointer raycasting on all procedural jellyfish meshes (0ms pointermove overhead). */
const NO_RAYCAST = () => null;

/**
 * Zero-GC live world position of the swimming crystal jellyfish,
 * read directly by `MarineSchool.tsx` inside useFrame so the fish shoal swims around it smoothly.
 */
// eslint-disable-next-line react-refresh/only-export-components -- MarineSchool reads the same live vector during each frame.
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

interface RestElasticaProfile {
  count: number;
  theta: Float64Array;
  r: Float64Array;
  y: Float64Array;
  mouthRadius: number;
  mouthY: number;
}

interface ChainSpec {
  attachAngle: number;
  attachS: number;
  radialRatio: number;
  length: number;
  baseWidth: number;
  nodeCount: number;
  phaseOffset: number;
  colorShift: number;
  curlSign: number;
  isOralArm: boolean;
}

interface StaticChainBatch {
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
}

// ---------------------------------------------------------------------------
// Pure Bioluminescent Radial Vein & Crystal Flute Atlas (ZERO dark speckles!)
// ---------------------------------------------------------------------------

function smoothstepJS(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function smootherstep01(x: number): number {
  const t = x <= 0 ? 0 : x >= 1 ? 1 : x;
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Generates a pure seamless polar bioluminescent vein & crystal relief atlas ONCE at init:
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

      const organicPhi = phi + Math.sin(u * 8.5 + phi * 3.0) * 0.016 * u;

      const canalWave = Math.abs(Math.cos(organicPhi * 8));
      const canalCore = Math.pow(canalWave, 22);
      const canalHalo = Math.pow(canalWave, 6.5) * 0.36;

      const branchMask = smoothstepJS(0.66, 0.88, u);
      const secondaryCanals =
        Math.pow(Math.abs(Math.cos(organicPhi * 16 + Math.PI / 16)), 32) * (0.28 + 0.42 * branchMask);

      const canalEnvelope = smoothstepJS(0.05, 0.19, u) * (1 - smoothstepJS(0.96, 1.03, u));
      const veinGlow = Math.min(1, (canalCore + canalHalo + secondaryCanals) * canalEnvelope);

      const ringCanal = Math.exp(-Math.pow((u - 0.89) * 26.0, 2)) * 0.68;
      const lappetGlow =
        (0.55 + 0.45 * Math.cos(phi * 22)) * smoothstepJS(0.76, 0.96, u) + ringCanal;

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
  veinTex.anisotropy = isMobile ? 2 : 4;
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
// Static Rest Meridian Profile (Computed ONCE at init — ZERO per-frame CPU mesh writes!)
// ---------------------------------------------------------------------------

const BIO_PERIOD = 4.2;
const ELASTICA_NODES = 28;
const MERIDIAN_ARC_LENGTH = 1.54;
const REF_RADIUS = 1.24;

function evalMuscleActivation(phase: number): number {
  const angle = phase * Math.PI * 2;
  const skewed = angle + 0.74 * Math.sin(angle);
  const wave = 0.5 * (1.0 - Math.cos(skewed));
  return Math.pow(Math.max(0, wave), 1.38);
}

function createRestElasticaProfile(): RestElasticaProfile {
  const count = ELASTICA_NODES;
  const ds = MERIDIAN_ARC_LENGTH / (count - 1);
  const theta = new Float64Array(count);
  const r = new Float64Array(count);
  const y = new Float64Array(count);

  for (let i = 0; i < count; i++) {
    const s = i / (count - 1);
    theta[i] = 0.24 * Math.sin(s * Math.PI * 0.5) + 1.56 * Math.pow(s, 3.85);
  }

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

  return {
    count,
    theta,
    r,
    y,
    mouthRadius: r[count - 1],
    mouthY: y[count - 1],
  };
}

// ---------------------------------------------------------------------------
// 100% GPU Vertex Shaders (Bell Canopy, 22-Pleat Sub-Umbrella, Oral Arms & Filaments)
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
  uniform vec3 uColorC;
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

    // Light Mode: Semi-translucent Glacier Aqua -> Soft Periwinkle Silk (#0EA5E9 -> #60A5FA -> #818CF8)
    vec3 glacierAqua = vec3(0.055, 0.647, 0.914); // #0EA5E9
    vec3 skySilk = vec3(0.376, 0.647, 0.980);     // #60A5FA
    vec3 periwinkleSoft = vec3(0.506, 0.549, 0.973); // #818CF8
    vec3 lightCore = mix(glacierAqua, skySilk, smoothstep(0.08, 0.68, vUv.y));
    lightCore = mix(lightCore, periwinkleSoft, vUv.y * 0.46 + (1.0 - pleats) * 0.24);
    lightCore = mix(lightCore, vec3(0.878, 0.949, 0.996), pleats * 0.34 + shimmer * 0.12);
    lightCore = mix(lightCore, vec3(0.008, 0.518, 0.780), fresnel * 0.32);

    // Dark Mode: Luminous Warm Champagne Beige (#F7E4C1 -> #E6C384)
    vec3 darkTint = mix(uColorC, uVeinGlow, vUv.y * 0.58 + (1.0 - pleats) * 0.30);
    vec3 darkGlass = mix(darkTint, vec3(1.0, 0.98, 0.93), 0.30 + pleats * 0.32);
    darkGlass = mix(darkGlass, uVeinGlow, fresnel * 0.46 + shimmer * 0.15);
    darkGlass += mix(uColorC, uVeinGlow, 0.52) * (0.30 + fresnel * 0.48);

    vec3 glass = mix(lightCore, darkGlass, uDarkMix);

    float topFade = smoothstep(0.0, 0.1, vUv.y);
    float botScallop = 1.0 - smoothstep(0.84 + 0.08 * sin(vUv.x * 6.2831853 * 12.0), 1.0, vUv.y);
    float baseAlpha = mix(0.54, 0.60, uDarkMix);
    float alpha = topFade * botScallop * (baseAlpha + fresnel * 0.24 + pleats * 0.12);

    gl_FragColor = vec4(glass, clamp(alpha, 0.0, 0.94));
  }
`;

/**
 * GPU-Deformed 22-Pleat Sub-Umbrella Vault Vertex Shader:
 * Shares the EXACT bell contraction, traveling wave lag, lappet flutter & lateral bend
 * with the outer Crystal Canopy shader so both layers move in sub-millimeter lockstep on VRAM!
 */
const SUB_UMBRELLA_VERTEX = /* glsl */ `
  attribute float aRadialS;
  attribute float aRibCrest;

  uniform float uTime;
  uniform float uContract;
  uniform float uRimLag;
  uniform float uBioPhaseRad;
  uniform vec2 uBioBend;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vRadialS;
  varying float vRibCrest;

  void main() {
    vUv = uv;
    vRadialS = aRadialS;
    vRibCrest = aRibCrest;

    float bS = clamp(aRadialS, 0.0, 1.0);
    float bPhi = uv.x * 6.2831853;
    float bMuscle = smoothstep(0.18, 0.78, bS);
    float bRim = smoothstep(0.62, 1.0, bS);
    float bWaveLag = 0.5 + 0.5 * sin(uBioPhaseRad - bS * 1.45);
    float bSqueeze = uContract * (0.68 + 0.32 * bWaveLag) * bMuscle + uRimLag * 0.14 * bRim;
    float bRadScale = clamp(1.0 - bSqueeze * 0.195, 0.74, 1.09);
    float bVertLift = uContract * (0.092 * (1.0 - bS * 1.42) - 0.062 * bRim) + uRimLag * 0.042 * bRim;

    float bCosP = cos(bPhi);
    float bSinP = sin(bPhi);
    float bFlutter = sin(bPhi * 11.0 + sin(bPhi * 3.0 + uTime * 0.35) * 0.14)
                   * (0.007 + uContract * 0.006) * bRim;

    vec3 pos = position;
    pos.x = pos.x * bRadScale + bCosP * bFlutter + uBioBend.x * (bS * bS) * 0.2;
    pos.z = pos.z * bRadScale + bSinP * bFlutter + uBioBend.y * (bS * bS) * 0.2;
    pos.y = pos.y + bVertLift + bFlutter * 0.35;

    vec3 norm = normal;
    norm.x /= bRadScale;
    norm.z /= bRadScale;
    norm.y += bSqueeze * 0.14 * bRim;
    norm = normalize(norm);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vNormalView = normalize(normalMatrix * norm);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SUB_UMBRELLA_FRAGMENT = /* glsl */ `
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
  varying float vRadialS;
  varying float vRibCrest;

  void main() {
    float faceSign = gl_FrontFacing ? 1.0 : -1.0;
    vec3 N = normalize(vNormalView) * faceSign;
    vec3 V = normalize(vViewDir);
    float ndv = abs(dot(N, V));
    float fresnel = pow(1.0 - ndv, 1.75);

    float phi = vUv.x * 6.2831853;
    float s = clamp(vRadialS, 0.0, 1.0);

    float primaryRib = 0.5 + 0.5 * cos(phi * 22.0 + sin(s * 6.5 + uTime * 0.5) * 0.08);
    float sharpCrest = pow(primaryRib, 2.2);
    float fineStriation = 0.5 + 0.5 * cos(phi * 66.0);
    float ridgeMask = clamp(vRibCrest * 0.55 + sharpCrest * 0.45, 0.0, 1.0);

    vec3 keyDir = normalize(vec3(-0.28, -0.52, 0.80));
    vec3 rimDir = normalize(vec3(0.45, 0.35, 0.82));
    float diff = 0.42 + 0.58 * max(0.0, dot(N, keyDir));
    float spec = pow(max(0.0, dot(N, normalize(keyDir + V))), 38.0) * 0.58
               + pow(max(0.0, dot(N, normalize(rimDir + V))), 26.0) * 0.26;

    float bioTravel = 0.62 + 0.38 * sin(s * 9.0 - uTime * 2.8);
    float lappetArch = 0.5 + 0.5 * cos(phi * 22.0);
    float rimBand = smoothstep(0.80 - lappetArch * 0.06, 0.97, s);

    // 1. Light Mode: Semi-Translucent Glacier Aqua -> Soft Periwinkle Silk (#0EA5E9 -> #60A5FA -> #818CF8) + Cerulean Rim (#0284C7)
    vec3 glacierAqua = vec3(0.055, 0.647, 0.914);     // #0EA5E9
    vec3 skySilk = vec3(0.376, 0.647, 0.980);         // #60A5FA
    vec3 softPeriwinkle = vec3(0.506, 0.549, 0.973);  // #818CF8
    vec3 ceruleanRimCol = vec3(0.008, 0.518, 0.780);  // #0284C7

    vec3 lightCrest = mix(vec3(0.878, 0.949, 0.996), mix(skySilk, uColorC, 0.42), smoothstep(0.16, 0.80, s));
    vec3 lightValley = mix(glacierAqua, softPeriwinkle, smoothstep(0.20, 0.82, s));
    vec3 lightVault = mix(lightValley, lightCrest, ridgeMask) * (0.76 + 0.24 * diff);
    lightVault = mix(lightVault, glacierAqua, pow(primaryRib, 5.0) * (0.24 + uPulse * 0.24) * bioTravel * smoothstep(0.16, 0.84, s));
    lightVault += vec3(0.94, 0.98, 1.0) * spec * 0.34;
    lightVault = mix(lightVault, mix(ceruleanRimCol, skySilk, 0.38), rimBand * 0.74);

    // 2. Dark Mode: Luminous Warm Champagne Beige (#F7E4C1 -> #E6C384) inside Royal Sapphire Bell
    vec3 pearlChampagne = vec3(1.0, 0.97, 0.91);
    vec3 darkMid = mix(uColorC, uVeinGlow, 0.48);
    vec3 darkFold = mix(vec3(0.08, 0.15, 0.32), uVeinGlow * 0.76, 0.58);
    vec3 darkRim = vec3(0.05, 0.11, 0.26);

    vec3 darkValley = mix(darkFold * 0.86, darkMid * 0.84, smoothstep(0.22, 0.75, s));
    vec3 darkCrest = mix(pearlChampagne, darkMid, smoothstep(0.18, 0.84, s));
    vec3 darkVault = mix(darkValley, darkCrest, ridgeMask) * diff;
    darkVault += mix(uColorC, uVeinGlow, 0.54) * pow(primaryRib, 6.0) * (0.42 + uPulse * 0.54) * bioTravel * smoothstep(0.16, 0.88, s);
    darkVault += pearlChampagne * (spec * (0.62 + ridgeMask * 0.42) + fineStriation * 0.04);
    darkVault = mix(darkVault, mix(darkRim, darkFold * 0.52, fresnel * 0.55), rimBand * 0.76);
    darkVault += mix(uColorB, uColorC, 0.45) * smoothstep(0.92, 0.99, s) * (0.34 + fresnel * 0.52);

    vec3 vaultCol = mix(lightVault, darkVault, uDarkMix);

    float innerHole = smoothstep(0.14, 0.25, s);
    float outerClip = 1.0 - smoothstep(0.985, 1.0, s);
    float baseAlpha = mix(0.52, 0.58, uDarkMix);
    float alpha = innerHole * outerClip * (baseAlpha + ridgeMask * 0.22 + rimBand * 0.20 + fresnel * 0.14);

    gl_FragColor = vec4(vaultCol, clamp(alpha, 0.0, 0.94));
  }
`;

/**
 * 100% GPU Vertex Shader for 5 Frilled Oral Arms & 22 Optical-Fiber Marginal Filaments:
 * Computes synchronized bell-rim anchor, local-space inertial fluid drag (`uTrailDrag`),
 * multi-harmonic traveling S-waves, J-hook curled trailing tips, finite-difference ribbon tangent,
 * twisted parallel frame, and 3D frill ruffle camber — ZERO CPU vertex loop, ZERO PCIe uploads!
 */
const TENTACLE_GPU_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aRootPos;
  attribute vec4 aChainMeta;  // x: frac, y: attachAngle, z: phaseOffset, w: curlSign
  attribute vec4 aRibbonSpec; // x: length, y: baseWidth, z: colU (-1..1), w: isOralArm (1 or 0)
  attribute float aShift;

  uniform float uTime;
  uniform float uContract;
  uniform float uRimLag;
  uniform float uBioPhaseRad;
  uniform float uPulse;
  uniform float uJet;
  uniform vec2 uBioBend;
  uniform vec3 uTrailDrag;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vShift;

  vec3 evalChainCenter(
    float frac,
    vec3 rootPos,
    float attachAngle,
    float phase,
    float curlSign,
    float len,
    float isOral
  ) {
    float anchorS = mix(0.96, 0.86, isOral);
    float bMuscle = smoothstep(0.18, 0.78, anchorS);
    float bRim = smoothstep(0.62, 1.0, anchorS);
    float bWaveLag = 0.5 + 0.5 * sin(uBioPhaseRad - anchorS * 1.45);
    float bSqueeze = uContract * (0.68 + 0.32 * bWaveLag) * bMuscle + uRimLag * 0.14 * bRim;
    float bRadScale = clamp(1.0 - bSqueeze * 0.195, 0.74, 1.09);
    float bVertLift = uContract * (0.092 * (1.0 - anchorS * 1.42) - 0.062 * bRim) + uRimLag * 0.042 * bRim;
    float bendMult = isOral > 0.5 ? 0.08 : 0.2;

    vec3 root = vec3(
      rootPos.x * bRadScale + uBioBend.x * (anchorS * anchorS) * bendMult,
      rootPos.y + bVertLift,
      rootPos.z * bRadScale + uBioBend.y * (anchorS * anchorS) * bendMult
    );

    float cosA = cos(attachAngle);
    float sinA = sin(attachAngle);
    vec3 radDir = vec3(cosA, 0.0, sinA);
    vec3 tanDir = vec3(-sinA, 0.0, cosA);

    float dragCurve = pow(max(0.0001, frac), 1.32);
    float jetStretch = 1.0 + uPulse * 0.055 + uJet * 0.14;
    vec3 dragOffset = uTrailDrag * dragCurve * (isOral > 0.5 ? 0.78 : 1.08);

    float downY;
    float radWave;
    float tanWave;

    if (isOral > 0.5) {
      float w1 = uTime * 1.35 - frac * 5.2 + phase;
      float w2 = uTime * 0.92 - frac * 3.1 + phase * 1.3;
      radWave = (sin(w1) * 0.14 + sin(w2) * 0.065) * pow(max(0.0001, frac), 0.85) - uPulse * 0.045 * frac;
      tanWave = (cos(w1 * 0.84) * 0.13 + sin(w2 * 1.15) * 0.055 * curlSign) * pow(max(0.0001, frac), 0.9);
      downY = -frac * len * 0.96 * jetStretch;
    } else {
      float outwardArch = sin(frac * 3.1415926) * 0.22 + smoothstep(0.0, 0.35, frac) * (1.0 - frac) * 0.16;
      float w1 = frac * 6.0 - uTime * 1.28 + phase;
      float w2 = frac * 4.4 - uTime * 0.95 + phase * 0.7;
      float tipT = max(0.0, (frac - 0.62) / 0.38);
      float jHookLift = pow(tipT, 1.85) * 0.36;
      float jHookCurl = pow(tipT, 1.55) * 0.28 * curlSign;

      radWave = outwardArch + sin(w1) * (0.08 + frac * 0.17) - uPulse * 0.075 * frac;
      tanWave = cos(w2) * (0.09 + frac * 0.13) * curlSign + jHookCurl;
      downY = -frac * len * 0.86 * jetStretch + jHookLift;
    }

    return root + vec3(0.0, downY, 0.0) + radDir * radWave + tanDir * tanWave + dragOffset;
  }

  void main() {
    float frac = aChainMeta.x;
    float attachAngle = aChainMeta.y;
    float phase = aChainMeta.z;
    float curlSign = aChainMeta.w;
    float len = aRibbonSpec.x;
    float baseWidth = aRibbonSpec.y;
    float colU = aRibbonSpec.z;
    float isOral = aRibbonSpec.w;

    vec3 center = evalChainCenter(frac, aRootPos, attachAngle, phase, curlSign, len, isOral);
    vec3 prevP = evalChainCenter(max(0.0, frac - 0.025), aRootPos, attachAngle, phase, curlSign, len, isOral);
    vec3 nextP = evalChainCenter(min(1.0, frac + 0.025), aRootPos, attachAngle, phase, curlSign, len, isOral);

    vec3 tangent = nextP - prevP;
    float tLen = length(tangent);
    tangent = tLen > 0.0001 ? tangent / tLen : vec3(0.0, -1.0, 0.0);

    vec3 refRad = vec3(cos(attachAngle), 0.0, sin(attachAngle));
    vec3 frameN = refRad - tangent * dot(refRad, tangent);
    if (dot(frameN, frameN) < 0.0004) {
      frameN = cross(vec3(1.0, 0.0, 0.0), tangent);
    }
    frameN = normalize(frameN);
    vec3 frameB = normalize(cross(tangent, frameN));

    float twist = isOral > 0.5
      ? frac * 5.4 + sin(uTime * 0.7 + phase + frac * 3.2) * 0.62
      : frac * 1.2 + phase;
    float cosTw = cos(twist);
    float sinTw = sin(twist);

    vec3 sideDir = frameN * cosTw + frameB * sinTw;
    vec3 binormDir = -frameN * sinTw + frameB * cosTw;

    float ruffle = isOral > 0.5
      ? 0.86 + 0.26 * sin(frac * 25.0 - uTime * 1.9 + phase) + 0.12 * cos(frac * 43.0 + phase)
      : 1.0;
    float taper = pow(max(0.0, 1.0 - frac), isOral > 0.5 ? 0.84 : 1.15);
    float halfW = max(0.0022, baseWidth * taper * ruffle);

    vec3 localPos;
    vec3 localNorm;

    if (isOral > 0.5) {
      float absU = abs(colU);
      float frillCurl = sin(frac * 32.0 - uTime * 2.1 + phase) * halfW * 0.36;
      float midCamber = halfW * 0.34;
      float zArch = (1.0 - absU) * midCamber + (absU > 0.6 ? frillCurl * sign(colU) : -midCamber * 0.25);
      localPos = center + sideDir * (colU * halfW) + binormDir * zArch;
      localNorm = normalize(binormDir + sideDir * (colU * 0.42));
    } else {
      localPos = center + sideDir * (colU * halfW);
      localNorm = binormDir;
    }

    vUv = uv;
    vShift = aShift;
    vec4 mvPos = modelViewMatrix * vec4(localPos, 1.0);
    vNormalView = normalize(normalMatrix * localNorm);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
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

    float frillWave = 0.80 + 0.16 * sin(t * 28.0 - uTime * 1.75 + vShift * 6.2831 + centeredX * 1.9)
                           + 0.06 * cos(t * 54.0 - uTime * 0.9 + vShift * 9.5);
    float normEdge = edgeDist / max(0.08, frillWave);
    if (normEdge > 1.0) discard;

    float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
    float fresnel = pow(1.0 - ndv, 1.65);
    float travel = 0.5 + 0.5 * sin(t * 8.0 - uTime * 2.1 + vShift * 6.2831);

    float pleats = 0.5 + 0.5 * cos(normEdge * 7.8 + sin(t * 20.0 - uTime * 1.25) * 1.15);
    float marginGlow = smoothstep(0.46, 0.94, normEdge);

    // 1. Light Mode: Semi-Translucent Glacier Aqua -> Soft Periwinkle Silk Ribbons (#0EA5E9 -> #60A5FA -> #818CF8)
    vec3 glacierAqua = vec3(0.055, 0.647, 0.914);    // #0EA5E9
    vec3 skySilk = vec3(0.376, 0.647, 0.980);        // #60A5FA
    vec3 softPeriwinkle = vec3(0.506, 0.549, 0.973); // #818CF8
    vec3 ceruleanRuffle = vec3(0.008, 0.518, 0.780); // #0284C7
    vec3 lightSilk = mix(glacierAqua, skySilk, smoothstep(0.06, 0.55, t));
    lightSilk = mix(lightSilk, softPeriwinkle, smoothstep(0.42, 0.96, t) * 0.72 + (1.0 - pleats) * 0.16);
    lightSilk = mix(lightSilk, vec3(0.878, 0.949, 0.996), (1.0 - normEdge) * 0.34 + travel * 0.14);
    vec3 lightCol = mix(lightSilk, mix(ceruleanRuffle, softPeriwinkle, t * 0.55), marginGlow * 0.42 + fresnel * 0.20);

    // 2. Dark Mode: Luminous Warm Champagne Beige (#F7E4C1 -> #E6C384) Silk Ribbons
    vec3 pearlChampagne = vec3(1.0, 0.97, 0.92);
    vec3 darkSilk = mix(uColorC, uVeinGlow, smoothstep(0.06, 0.78, t) * 0.68 + (1.0 - pleats) * 0.20);
    vec3 darkBody = mix(mix(darkSilk * 0.86, pearlChampagne, 0.26), pearlChampagne, (1.0 - normEdge) * 0.22 + fresnel * 0.26);
    vec3 darkCol = mix(darkBody, uVeinGlow, marginGlow * 0.56 + uPulse * 0.18);
    darkCol += mix(uColorC, uVeinGlow, 0.56) * (0.28 + marginGlow * 0.50 + travel * 0.20 + uPulse * 0.26);

    vec3 finalCol = mix(lightCol, darkCol, uDarkMix);

    float rootFade = smoothstep(0.0, 0.06, t);
    float tipFade = pow(max(0.0, 1.0 - t), 0.90);
    float edgeFeather = 1.0 - smoothstep(0.58, 1.0, normEdge);
    float baseAlpha = mix(0.48, 0.44, uDarkMix);

    float alpha = rootFade * tipFade * edgeFeather * (baseAlpha + fresnel * 0.24 + marginGlow * 0.20 + uPulse * 0.06);
    gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 0.88));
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
    float edgeRim = smoothstep(0.24, 0.92, edgeDist);

    // 1. Light Mode: Crystal Glacier Aqua (#0EA5E9) -> Sky (#60A5FA) -> Soft Periwinkle (#818CF8) Filaments
    vec3 glacierRoot = vec3(0.055, 0.647, 0.914);    // #0EA5E9
    vec3 skyMid = vec3(0.376, 0.647, 0.980);         // #60A5FA
    vec3 periwinkleTip = vec3(0.506, 0.549, 0.973);  // #818CF8
    vec3 lightFilament = mix(glacierRoot, skyMid, smoothstep(0.04, 0.46, t));
    lightFilament = mix(lightFilament, periwinkleTip, smoothstep(0.44, 0.95, t) * 0.78);
    lightFilament = mix(lightFilament, vec3(0.780, 0.824, 0.996), bioNodes * 0.34 + shimmer * 0.14);

    // 2. Dark Mode: Royal Sapphire Root -> Warm Champagne Bioluminescent Filaments (#F7E4C1 -> #E6C384)
    vec3 darkCore = mix(uColorB, uColorC, smoothstep(0.0, 0.42, t));
    darkCore = mix(darkCore, uVeinGlow, smoothstep(0.35, 0.92, t));
    vec3 darkFilament = mix(mix(darkCore, vec3(1.0, 0.98, 0.93), 0.28), uVeinGlow, edgeRim * 0.65);
    darkFilament += mix(uColorC, uVeinGlow, 0.55) * (0.34 + fresnel * 0.58 + edgeRim * 0.38 + bioNodes * 0.36 + uPulse * 0.30);

    vec3 finalCol = mix(lightFilament, darkFilament, uDarkMix);

    float rootFade = smoothstep(0.0, 0.03, t);
    float tipFade = pow(max(0.0, 1.0 - t), 0.74);
    float edgeFeather = 1.0 - smoothstep(0.62, 1.0, edgeDist);
    float baseAlpha = mix(0.58, 0.58, uDarkMix);

    float alpha = rootFade * tipFade * edgeFeather * (baseAlpha + fresnel * 0.24 + bioNodes * 0.10 + uPulse * 0.08);
    gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 0.94));
  }
`;

// ---------------------------------------------------------------------------
// Static VRAM BufferGeometry Builders (Built ONCE at init — 0 runtime mutations!)
// ---------------------------------------------------------------------------

function meridianFromRow(iy: number, heightSegments: number): MeridianRowSpec {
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

/**
 * Static Watertight Crystal Canopy BufferGeometry (`88 × 36` Desktop / `66 × 26` Mobile).
 * 88 = 4 × 22 aligns every scalloped rim lappet cleanly on integer peaks & troughs!
 */
function createStaticCanopyGeometry(isMobile: boolean, el: RestElasticaProfile): THREE.BufferGeometry {
  const radialSegments = isMobile ? 66 : 88;
  const heightSegments = isMobile ? 26 : 36;
  const rowStride = radialSegments + 1;
  const vertexCount = rowStride * (heightSegments + 1);

  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const outerMask = new Float32Array(vertexCount);
  const bellMeta = new Float32Array(vertexCount * 3); // x: s, y: phi, z: wallSign

  const lastIdx = el.count - 1;
  const rimFullThick = 0.018 * REF_RADIUS;
  const rimHalfThick = rimFullThick * 0.5;

  for (let iy = 0; iy <= heightSegments; iy++) {
    const row = meridianFromRow(iy, heightSegments);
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

    const polarR = s * 0.475;
    const isOuter = wallSign >= 0 ? 1.0 : 0.0;
    const lappetMask = smootherstep01((s - 0.76) / 0.24);
    const furrowMask = wallSign >= 0 ? Math.sin(s * Math.PI) * smootherstep01(s / 0.2) : 0;
    const innerPleatMask = wallSign < 0 ? smootherstep01((s - 0.18) / 0.14) * Math.sin(s * Math.PI) : 0;

    for (let ix = 0; ix <= radialSegments; ix++) {
      const u = ix / radialSegments;
      const phi = u * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      const halfAngle = 11 * phi + Math.sin(3 * phi) * 0.14;
      const sSin = Math.sin(halfAngle);
      const roundedArch = Math.sqrt(sSin * sSin + 0.035) - 0.55;
      const organicVar = Math.sin(7 * phi + 0.8) * 0.008 + Math.cos(15 * phi) * 0.004;

      const crenulation = (roundedArch * 0.042 + organicVar) * lappetMask;
      const lappetPuff = roundedArch * 0.018 * lappetMask;
      const radialFurrow = -Math.pow(Math.abs(Math.cos(8 * phi)), 12.0) * 0.008 * furrowMask;
      const innerRadialPleats = Math.cos(22 * phi) * 0.026 * innerPleatMask;

      const normalDisp = lappetPuff + radialFurrow + innerRadialPleats;
      const centerR = baseR + tanR * crenulation + normR * normalDisp;
      const centerY = baseY + tanY * crenulation + normY * normalDisp;

      const rFinal = isPole ? 0.0001 : Math.max(0.0001, centerR + offsetR);
      const yFinal = centerY + offsetY;

      const vIdx = iy * rowStride + ix;
      const p3 = vIdx * 3;
      const p2 = vIdx * 2;

      positions[p3] = cosP * rFinal;
      positions[p3 + 1] = yFinal;
      positions[p3 + 2] = sinP * rFinal;

      uvs[p2] = 0.5 + cosP * polarR;
      uvs[p2 + 1] = 0.5 + sinP * polarR;

      outerMask[vIdx] = isOuter;
      bellMeta[p3] = s;
      bellMeta[p3 + 1] = phi;
      bellMeta[p3 + 2] = wallSign === 0 ? 1.0 : wallSign;
    }
  }

  const indices: number[] = [];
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
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute('aOuterMask', new THREE.BufferAttribute(outerMask, 1));
  geometry.setAttribute('aBellMeta', new THREE.BufferAttribute(bellMeta, 3));
  geometry.setIndex(indices);

  // Compute & weld smooth seam normals EXACTLY ONCE at initialization (0 runtime normal rebuilds!)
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
  geometry.computeBoundingSphere();

  return geometry;
}

function createManubriumGeometry(): THREE.BufferGeometry {
  const segX = 40;
  const segY = 14;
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

/**
 * Static Sculpted 22-Pleat Sub-Umbrella Vault (`88 × 18` Desktop / `66 × 14` Mobile).
 * Normals baked & welded ONCE at init; animated 100% in `SUB_UMBRELLA_VERTEX`.
 */
function createStaticSubUmbrellaVaultGeometry(
  isMobile: boolean,
  el: RestElasticaProfile
): THREE.BufferGeometry {
  const radialSegments = isMobile ? 66 : 88;
  const ringSegments = isMobile ? 14 : 18;
  const stride = radialSegments + 1;
  const vertexCount = stride * (ringSegments + 1);

  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const radialS = new Float32Array(vertexCount);
  const ribCrest = new Float32Array(vertexCount);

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

    const fullThick = (0.105 * Math.pow(Math.max(0, 1 - s * s), 1.5) + 0.018) * REF_RADIUS;
    const innerOffset = -(fullThick * 0.5 + 0.014);
    const pleatEnv = smootherstep01((s - 0.16) / 0.16) * (0.35 + 0.65 * Math.sin(s * Math.PI));
    const lappetMask = smootherstep01((s - 0.74) / 0.26);

    for (let ix = 0; ix <= radialSegments; ix++) {
      const u = ix / radialSegments;
      const phi = u * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      const ribWave = Math.cos(22 * phi + Math.sin(s * 5.0) * 0.06);
      const ribSculpt = ribWave * 0.044 * pleatEnv;

      const halfAngle = 11 * phi + Math.sin(3 * phi) * 0.14;
      const sSin = Math.sin(halfAngle);
      const roundedArch = Math.sqrt(sSin * sSin + 0.035) - 0.55;
      const crenulation = roundedArch * 0.04 * lappetMask;

      const dispNormal = innerOffset - ribSculpt;
      const rFinal = Math.max(0.05, baseR + tanR * crenulation + normR * dispNormal);
      const yFinal = baseY + tanY * crenulation + normY * dispNormal;

      const vIdx = iy * stride + ix;
      const p3 = vIdx * 3;
      const p2 = vIdx * 2;

      positions[p3] = cosP * rFinal;
      positions[p3 + 1] = yFinal;
      positions[p3 + 2] = sinP * rFinal;

      uvs[p2] = u;
      uvs[p2 + 1] = v;
      radialS[vIdx] = s;
      ribCrest[vIdx] = 0.5 + 0.5 * Math.cos(phi * 22);
    }
  }

  const indices: number[] = [];
  for (let iy = 0; iy < ringSegments; iy++) {
    for (let ix = 0; ix < radialSegments; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute('aRadialS', new THREE.BufferAttribute(radialS, 1));
  geometry.setAttribute('aRibCrest', new THREE.BufferAttribute(ribCrest, 1));
  geometry.setIndex(indices);

  geometry.computeVertexNormals();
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
  geometry.computeBoundingSphere();

  return geometry;
}

/**
 * Static VRAM Tentacle Ribbon Batch (5 Frilled Oral Arms OR 22 Marginal Filaments):
 * Zero runtime CPU vertex loops — entire undulating fluid trail runs inside `TENTACLE_GPU_VERTEX_SHADER`.
 */
function createStaticChainBatch(
  specs: ChainSpec[],
  colsPerNode: number,
  fragmentShader: string,
  el: RestElasticaProfile
): StaticChainBatch {
  let totalNodes = 0;
  for (let c = 0; c < specs.length; c++) {
    totalNodes += specs[c].nodeCount;
  }

  const totalVerts = totalNodes * colsPerNode;
  const positions = new Float32Array(totalVerts * 3);
  const rootPositions = new Float32Array(totalVerts * 3);
  const chainMeta = new Float32Array(totalVerts * 4);
  const ribbonSpec = new Float32Array(totalVerts * 4);
  const uvs = new Float32Array(totalVerts * 2);
  const shifts = new Float32Array(totalVerts);
  const indices: number[] = [];

  const lastElIdx = el.count - 1;
  let nodeOffset = 0;

  for (let c = 0; c < specs.length; c++) {
    const spec = specs[c];
    const cosA = Math.cos(spec.attachAngle);
    const sinA = Math.sin(spec.attachAngle);

    let rootX: number;
    let rootY: number;
    let rootZ: number;

    if (spec.isOralArm) {
      const rAttach = el.mouthRadius * spec.radialRatio;
      rootX = cosA * rAttach;
      rootY = el.mouthY * 0.95;
      rootZ = sinA * rAttach;
    } else {
      const fIdx = spec.attachS * lastElIdx;
      const i0 = Math.min(lastElIdx - 1, Math.floor(fIdx));
      const fracEl = fIdx - i0;
      const rRim = (el.r[i0] + (el.r[i0 + 1] - el.r[i0]) * fracEl) * spec.radialRatio;
      const yRim = el.y[i0] + (el.y[i0 + 1] - el.y[i0]) * fracEl;
      rootX = cosA * rRim;
      rootY = yRim;
      rootZ = sinA * rRim;
    }

    for (let k = 0; k < spec.nodeCount; k++) {
      const nodeIdx = nodeOffset + k;
      const frac = k / (spec.nodeCount - 1);
      const vBase = nodeIdx * colsPerNode;

      for (let col = 0; col < colsPerNode; col++) {
        const u = colsPerNode === 1 ? 0.5 : col / (colsPerNode - 1);
        const colU = u * 2 - 1;
        const vIdx = vBase + col;
        const p3 = vIdx * 3;
        const p4 = vIdx * 4;
        const p2 = vIdx * 2;

        // Rest bounding position (actual animated vertex is computed in vertex shader!)
        positions[p3] = rootX;
        positions[p3 + 1] = rootY - frac * spec.length;
        positions[p3 + 2] = rootZ;

        rootPositions[p3] = rootX;
        rootPositions[p3 + 1] = rootY;
        rootPositions[p3 + 2] = rootZ;

        chainMeta[p4] = frac;
        chainMeta[p4 + 1] = spec.attachAngle;
        chainMeta[p4 + 2] = spec.phaseOffset;
        chainMeta[p4 + 3] = spec.curlSign;

        ribbonSpec[p4] = spec.length;
        ribbonSpec[p4 + 1] = spec.baseWidth;
        ribbonSpec[p4 + 2] = colU;
        ribbonSpec[p4 + 3] = spec.isOralArm ? 1.0 : 0.0;

        uvs[p2] = u;
        uvs[p2 + 1] = frac;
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

    nodeOffset += spec.nodeCount;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aRootPos', new THREE.BufferAttribute(rootPositions, 3));
  geometry.setAttribute('aChainMeta', new THREE.BufferAttribute(chainMeta, 4));
  geometry.setAttribute('aRibbonSpec', new THREE.BufferAttribute(ribbonSpec, 4));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute('aShift', new THREE.BufferAttribute(shifts, 1));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uColorA: { value: new THREE.Color('#38BDF8') },
      uColorB: { value: new THREE.Color('#818CF8') },
      uColorC: { value: new THREE.Color('#FFFFFF') },
      uVeinGlow: { value: new THREE.Color('#7DD3FC') },
      uDarkMix: { value: useLabStore.getState().theme === 'dark' ? 1.0 : 0.0 },
      uPulse: { value: 0 },
      uTime: { value: 0 },
      uContract: { value: 0 },
      uRimLag: { value: 0 },
      uBioPhaseRad: { value: 0 },
      uJet: { value: 0 },
      uBioBend: { value: new THREE.Vector2(0, 0) },
      uTrailDrag: { value: new THREE.Vector3(0, 0, 0) },
    },
    vertexShader: TENTACLE_GPU_VERTEX_SHADER,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
  });

  return { geometry, material };
}

function buildStaticOralArmsBatch(isMobile: boolean, el: RestElasticaProfile): StaticChainBatch {
  const specs: ChainSpec[] = [];
  const count = 5;
  for (let i = 0; i < count; i++) {
    specs.push({
      attachAngle: (i / count) * Math.PI * 2 + 0.28,
      attachS: 0.86,
      radialRatio: 0.18,
      length: 2.75 + (i % 3) * 0.24,
      baseWidth: 0.19,
      nodeCount: isMobile ? 16 : 22,
      phaseOffset: i * 1.26,
      colorShift: i / count,
      curlSign: i % 2 === 0 ? 1 : -1,
      isOralArm: true,
    });
  }
  return createStaticChainBatch(specs, 5, ORAL_ARM_FRAGMENT_SHADER, el);
}

function buildStaticMarginalFilamentsBatch(
  isMobile: boolean,
  el: RestElasticaProfile
): StaticChainBatch {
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
      colorShift: i / count,
      curlSign: i % 2 === 0 ? 1 : -1,
      isOralArm: false,
    });
  }
  return createStaticChainBatch(specs, 2, FILAMENT_FRAGMENT_SHADER, el);
}

// ---------------------------------------------------------------------------
// Zero-GC Scratch Objects (Lightweight Steering + Local Fluid Wake Vector Only)
// ---------------------------------------------------------------------------

const _targetPos = new THREE.Vector3();
const _toTarget = new THREE.Vector3();
const _desiredHeading = new THREE.Vector3();
const _turnAxis = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _lookQuat = new THREE.Quaternion();
const _bankQuat = new THREE.Quaternion();
const _invHeadQuat = new THREE.Quaternion();
const _localDragTarget = new THREE.Vector3();

// ---------------------------------------------------------------------------
// Main 100% GPU-Deformed Crystal Bioluminescent FlowCreature Component
// ---------------------------------------------------------------------------

export function FlowCreature({ isMobile, lowQuality = false }: FlowCreatureProps) {
  const headGroupRef = useRef<THREE.Group>(null);
  const canopyMatRef = useRef<TransmissionMaterialHandle | null>(null);
  const manubriumMeshRef = useRef<THREE.Mesh>(null);

  const restElastica = useMemo(() => createRestElasticaProfile(), []);
  const veinAtlas = useMemo(() => createBioluminescentVeinAtlas(isMobile), [isMobile]);
  const manubriumGeo = useMemo(() => createManubriumGeometry(), []);
  const canopyGeo = useMemo(
    () => createStaticCanopyGeometry(isMobile, restElastica),
    [isMobile, restElastica]
  );
  const subUmbrellaGeo = useMemo(
    () => createStaticSubUmbrellaVaultGeometry(isMobile, restElastica),
    [isMobile, restElastica]
  );
  const oralArms = useMemo(
    () => buildStaticOralArmsBatch(isMobile, restElastica),
    [isMobile, restElastica]
  );
  const filaments = useMemo(
    () => buildStaticMarginalFilamentsBatch(isMobile, restElastica),
    [isMobile, restElastica]
  );

  // Shared GPU Uniforms driven by ultra-lightweight scalars (< 0.08ms/frame JS!)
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
      uContract: { value: 0.0 },
      uRimLag: { value: 0.0 },
      uBioPhaseRad: { value: 0.0 },
      uBioDistortion: { value: 0.34 },
      uBioBend: { value: new THREE.Vector2(0, 0) },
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
      shader.uniforms.uContract = crystalUniforms.uContract;
      shader.uniforms.uRimLag = crystalUniforms.uRimLag;
      shader.uniforms.uBioPhaseRad = crystalUniforms.uBioPhaseRad;
      shader.uniforms.uBioDistortion = crystalUniforms.uBioDistortion;
      shader.uniforms.uBioBend = crystalUniforms.uBioBend;

      shader.vertexShader =
        `attribute float aOuterMask;
         attribute vec3 aBellMeta;
         uniform float uTime;
         uniform float uContract;
         uniform float uRimLag;
         uniform float uBioPhaseRad;
         uniform float uBioDistortion;
         uniform vec2 uBioBend;
         varying vec2 vBioUv;
         varying float vOuterMask;
         varying vec3 vBioNormalView;
         varying vec3 vBioViewDir;\n` +
        shader.vertexShader
          .replace(
            '#include <beginnormal_vertex>',
            `#include <beginnormal_vertex>
             {
               float bS = clamp(aBellMeta.x, 0.0, 1.0);
               float bMuscle = smoothstep(0.18, 0.78, bS);
               float bRim = smoothstep(0.62, 1.0, bS);
               float bWaveLag = 0.5 + 0.5 * sin(uBioPhaseRad - bS * 1.45);
               float bSqueeze = uContract * (0.68 + 0.32 * bWaveLag) * bMuscle + uRimLag * 0.14 * bRim;
               float bRadScale = clamp(1.0 - bSqueeze * 0.195, 0.74, 1.09);
               objectNormal.x /= bRadScale;
               objectNormal.z /= bRadScale;
               objectNormal.y -= bSqueeze * 0.14 * bRim * aBellMeta.z;
               objectNormal = normalize(objectNormal);
             }`
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
             {
               float bS = clamp(aBellMeta.x, 0.0, 1.0);
               float bPhi = aBellMeta.y;
               float bMuscle = smoothstep(0.18, 0.78, bS);
               float bRim = smoothstep(0.62, 1.0, bS);
               float bWaveLag = 0.5 + 0.5 * sin(uBioPhaseRad - bS * 1.45);
               float bSqueeze = uContract * (0.68 + 0.32 * bWaveLag) * bMuscle + uRimLag * 0.14 * bRim;
               float bRadScale = clamp(1.0 - bSqueeze * 0.195, 0.74, 1.09);
               float bVertLift = uContract * (0.092 * (1.0 - bS * 1.42) - 0.062 * bRim) + uRimLag * 0.042 * bRim;

               float bCosP = cos(bPhi);
               float bSinP = sin(bPhi);
               float bMicroW = pow(max(0.0001, bS), 1.65);
               float bRipple = sin(bCosP * 2.1 + uTime * 0.8) * cos(bSinP * 2.1 - uTime * 0.68)
                             * (0.005 + uBioDistortion * 0.009) * bMicroW;
               float bFlutter = sin(bPhi * 11.0 + sin(bPhi * 3.0 + uTime * 0.35) * 0.14)
                              * (0.007 + uContract * 0.006) * bRim;

               transformed.x = transformed.x * bRadScale + bCosP * (bRipple + bFlutter) + uBioBend.x * (bS * bS) * 0.2;
               transformed.z = transformed.z * bRadScale + bSinP * (bRipple + bFlutter) + uBioBend.y * (bS * bS) * 0.2;
               transformed.y = transformed.y + bVertLift + bFlutter * 0.35;

               vBioUv = uv;
               vOuterMask = aOuterMask;
               vec4 bioMv = modelViewMatrix * vec4(transformed, 1.0);
               vBioNormalView = normalize(normalMatrix * objectNormal);
               vBioViewDir = normalize(-bioMv.xyz);
             }`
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

             float domeGrad = clamp(radialU * 0.78 + (1.0 - ndv) * 0.28, 0.0, 1.0);
             float canalSurfaceMask = mix(0.54, 1.0, vOuterMask);
             float canalTravel = 0.54 + 0.46 * sin(radialU * 8.2 - uTime * 3.15);
             float pulseSurge = smoothstep(0.05, 0.95, uPulse);

             vec3 lDir1 = normalize(vec3(-0.32, 0.82, 0.48));
             vec3 lDir2 = normalize(vec3(0.48, 0.62, 0.62));
             float specArc = pow(max(0.0, dot(bN, normalize(lDir1 + bV))), 54.0) * 0.52
                           + pow(max(0.0, dot(bN, normalize(lDir2 + bV))), 72.0) * 0.34;

             // 1. LIGHT MODE: Crystal-Clear Sky Sapphire & Cerulean Water Droplet (#38BDF8 -> #2563EB)
             //    + Crisp Turquoise-Cerulean Fresnel Rim (#0284C7) + Soft Periwinkle Nacre (#C7D2FE)
             vec3 skySapphire = mix(vec3(0.220, 0.741, 0.973), uColorA, 0.45); // #38BDF8
             vec3 ceruleanDeep = mix(vec3(0.145, 0.388, 0.922), uColorB, 0.45); // #2563EB
             vec3 fresnelCerulean = vec3(0.008, 0.518, 0.780); // #0284C7
             vec3 nacrePeriwinkle = vec3(0.780, 0.824, 0.996); // #C7D2FE
             vec3 lightBellTint = mix(skySapphire, ceruleanDeep, smoothstep(0.14, 0.88, domeGrad));

             vec3 lightGlass = gl_FragColor.rgb * mix(vec3(0.96, 0.99, 1.0), mix(vec3(0.84, 0.94, 1.0), lightBellTint * 1.12, 0.68), 0.36 + radialU * 0.24);
             lightGlass = mix(lightGlass, lightBellTint, 0.18 + fresnel * 0.22);
             lightGlass = mix(lightGlass, nacrePeriwinkle, (0.5 + 0.5 * sin(6.28318 * (fresnel * 1.05 + radialU * 0.38))) * fresnel * 0.32 * vOuterMask);
             lightGlass = mix(lightGlass, fresnelCerulean, clamp(fresnel * 0.58 + rimHalo * 0.22, 0.0, 0.72) * vOuterMask);
             // Delicate Glacier Aqua -> Soft Periwinkle inner sub-canals
             vec3 lightAquaVein = mix(vec3(0.055, 0.647, 0.914), vec3(0.506, 0.549, 0.973), radialU);
             lightGlass = mix(lightGlass, mix(lightAquaVein, nacrePeriwinkle, 0.35), (1.0 - vOuterMask) * (0.20 + pulseSurge * 0.12));
             lightGlass = mix(lightGlass, mix(fresnelCerulean, lightAquaVein, 0.58), veinGlow * (0.28 + pulseSurge * 0.22) * canalTravel * canalSurfaceMask);
             lightGlass += vec3(1.0) * specArc * 0.46 * vOuterMask;

             // 2. DARK MODE: Royal Sapphire (#3B82F6) & Ice Cyan (#38BDF8) Dome + Warm Champagne (#F7E4C1 -> #E6C384) Veins
             vec3 darkBellTint = mix(uColorA, uColorB, smoothstep(0.14, 0.88, domeGrad));
             darkBellTint = mix(darkBellTint, uColorC, (1.0 - vOuterMask) * 0.32);
             vec3 darkDichroic = mix(uColorB, uColorC, 0.5 + 0.5 * sin(6.28318 * (fresnel * 1.05 + radialU * 0.42)));
             float dispersionWeight = mix(0.24, 0.62, uDiamondMix) * fresnel;
             float tintDepth = mix(0.62, 0.22, uDiamondMix);

             vec3 darkGlass = gl_FragColor.rgb * mix(vec3(1.0), mix(vec3(0.95), darkBellTint * 1.16, 0.86), tintDepth);
             darkGlass += darkBellTint * (0.30 + fresnel * 0.46 + (1.0 - radialU) * 0.16) * (1.0 - uDiamondMix * 0.42);
             vec3 darkChampagneVein = mix(uColorC, uVeinGlow, 0.50);
             vec3 darkVeinCol = mix(darkChampagneVein, vec3(1.0, 0.98, 0.92), 0.24 + pulseSurge * 0.24);
             float canalGain = (0.68 + pulseSurge * 0.92) * canalTravel;
             darkGlass += darkVeinCol * veinGlow * canalGain * canalSurfaceMask;
             darkGlass = mix(darkGlass, mix(darkBellTint, darkDichroic, 0.48), rimHalo * (0.48 + pulseSurge * 0.16) * canalSurfaceMask);
             darkGlass += darkVeinCol * rimHalo * (0.16 + pulseSurge * 0.30) * canalSurfaceMask;
             darkGlass += darkDichroic * dispersionWeight * vOuterMask * 0.88;
             darkGlass += vec3(0.94, 0.98, 1.0) * (flute - 0.5) * 0.04 * vOuterMask;
             darkGlass += mix(vec3(1.0), uColorB, 0.32) * specArc * 0.62 * vOuterMask;

             gl_FragColor.rgb = mix(lightGlass, darkGlass, uDarkMix);
           }`
        );
    },
    [crystalUniforms]
  );

  const manubriumMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColorA: { value: new THREE.Color('#3B82F6') },
          uColorB: { value: new THREE.Color('#38BDF8') },
          uColorC: { value: new THREE.Color('#F7E4C1') },
          uVeinGlow: { value: new THREE.Color('#E6C384') },
          uDarkMix: { value: useLabStore.getState().theme === 'dark' ? 1.0 : 0.0 },
          uTime: { value: 0 },
        },
        vertexShader: MANUBRIUM_VERTEX,
        fragmentShader: MANUBRIUM_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        side: THREE.DoubleSide,
      }),
    []
  );

  const subUmbrellaMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColorA: { value: new THREE.Color('#3B82F6') },
          uColorB: { value: new THREE.Color('#38BDF8') },
          uColorC: { value: new THREE.Color('#F7E4C1') },
          uVeinGlow: { value: new THREE.Color('#E6C384') },
          uDarkMix: { value: useLabStore.getState().theme === 'dark' ? 1.0 : 0.0 },
          uPulse: { value: 0 },
          uTime: { value: 0 },
          uContract: { value: 0 },
          uRimLag: { value: 0 },
          uBioPhaseRad: { value: 0 },
          uBioBend: { value: new THREE.Vector2(0, 0) },
        },
        vertexShader: SUB_UMBRELLA_VERTEX,
        fragmentShader: SUB_UMBRELLA_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        side: THREE.DoubleSide,
      }),
    []
  );

  useEffect(() => {
    return () => {
      veinAtlas.dispose();
      manubriumGeo.dispose();
      manubriumMat.dispose();
      subUmbrellaGeo.dispose();
      subUmbrellaMat.dispose();
      canopyGeo.dispose();
      oralArms.geometry.dispose();
      oralArms.material.dispose();
      filaments.geometry.dispose();
      filaments.material.dispose();
    };
  }, [veinAtlas, manubriumGeo, manubriumMat, subUmbrellaGeo, subUmbrellaMat, canopyGeo, oralArms, filaments]);

  const creaturePos = useRef(
    new THREE.Vector3(
      scrollChoreography.anchorX,
      scrollChoreography.anchorY,
      scrollChoreography.anchorZ
    )
  );
  const creatureVel = useRef(new THREE.Vector3(0.01, 0.03, 0));
  const currentHeading = useRef(new THREE.Vector3(-0.14, 0.99, 0.04).normalize());
  const currentQuat = useRef(new THREE.Quaternion());
  const bankAngle = useRef(0);
  const smoothBendX = useRef(0);
  const smoothBendZ = useRef(0);
  const smoothTrailDrag = useRef(new THREE.Vector3(0, 0, 0));

  const bioPhase = useRef(0.02);
  const smoothContract = useRef(0);
  const smoothRimLag = useRef(0);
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
  const smoothChoreoScale = useRef(scrollChoreography.scale);

  const cPrimary = useRef(new THREE.Color('#38BDF8'));
  const cSecondary = useRef(new THREE.Color('#818CF8'));
  const cTertiary = useRef(new THREE.Color('#FFFFFF'));
  const cAttenuation = useRef(new THREE.Color('#BAE6FD'));
  const cVeinGlow = useRef(new THREE.Color('#7DD3FC'));

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const { mouse, isHolding, scrollVelocity, labParams, theme, introPhase } = useLabStore.getState();
    const preset = getActivePresetPalette(CRYSTAL_PRESETS[labParams.colorPreset], theme);

    smoothDark.current = THREE.MathUtils.damp(smoothDark.current, theme === 'dark' ? 1 : 0, 4.8, dt);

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

    // 1D Bio-Pulsation Oscillator (< 0.002ms CPU; drives 100% GPU Vertex Shaders!)
    const pulseControl = THREE.MathUtils.clamp(labParams.pulseSpeed, 0.4, 2.2);
    const baseFreq = (1 / BIO_PERIOD) * pulseControl;
    const cycleRate = isHolding ? baseFreq * 0.16 : baseFreq * (1 + jet * 0.22);
    bioPhase.current = (bioPhase.current + dt * cycleRate) % 1;

    const bioAct = evalMuscleActivation(bioPhase.current) * (0.75 + 0.35 * pulseControl);
    const targetContract = Math.min(1.25, Math.max(bioAct, hold * 1.15) + jet * 0.24);
    const prevContract = smoothContract.current;
    smoothContract.current = THREE.MathUtils.damp(
      smoothContract.current,
      targetContract,
      targetContract > prevContract ? 8.2 : 3.2,
      dt
    );
    const contractRate = (smoothContract.current - prevContract) / Math.max(dt, 0.004);
    smoothRimLag.current = THREE.MathUtils.damp(
      smoothRimLag.current,
      THREE.MathUtils.clamp(-contractRate * 0.36, -0.75, 0.75),
      4.8,
      dt
    );
    const activeClosureThrust = THREE.MathUtils.clamp(Math.max(0, contractRate) * 0.72, 0, 1.35);

    const stageX = scrollChoreography.anchorX;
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
    }

    // Transform world velocity + scroll slip into jellyfish local space for GPU tentacle inertia!
    const scrollSlipY = THREE.MathUtils.clamp(scrollVelocity * 0.014, -0.55, 0.55);
    _invHeadQuat.copy(currentQuat.current).invert();
    _localDragTarget
      .set(
        -creatureVel.current.x * 1.45 - smoothBendX.current * 0.65,
        -creatureVel.current.y * 0.85 + scrollSlipY,
        -creatureVel.current.z * 1.45 - smoothBendZ.current * 0.65
      )
      .applyQuaternion(_invHeadQuat);
    smoothTrailDrag.current.x = THREE.MathUtils.damp(smoothTrailDrag.current.x, _localDragTarget.x, 3.8, dt);
    smoothTrailDrag.current.y = THREE.MathUtils.damp(smoothTrailDrag.current.y, _localDragTarget.y, 4.2, dt);
    smoothTrailDrag.current.z = THREE.MathUtils.damp(smoothTrailDrag.current.z, _localDragTarget.z, 3.8, dt);

    const targetIor = labParams.ior + hold * 0.24 + jet * 0.12;
    const targetDispersion =
      labParams.chromaticAberration + preset.dispersionBoost * 0.45 + hold * 0.65 + jet * 0.28;
    const targetDistortion = labParams.distortion + hold * 0.42 + jet * 0.22;
    const targetRoughness = Math.max(0.02, labParams.roughness - hold * 0.02);

    smoothIor.current = THREE.MathUtils.damp(smoothIor.current, targetIor, 5.5, dt);
    smoothDispersion.current = THREE.MathUtils.damp(smoothDispersion.current, targetDispersion, 6, dt);
    smoothDistortion.current = THREE.MathUtils.damp(smoothDistortion.current, targetDistortion, 5.5, dt);
    smoothRoughness.current = THREE.MathUtils.damp(smoothRoughness.current, targetRoughness, 5.5, dt);

    const colorAlpha = 1 - Math.exp(-5.0 * dt);
    cPrimary.current.set(preset.primary);
    cSecondary.current.set(preset.secondary);
    cTertiary.current.set(preset.tertiary);
    cAttenuation.current.set(preset.attenuation);
    cVeinGlow.current.set(preset.veinGlow);

    const contract = smoothContract.current;
    const rimLag = smoothRimLag.current;
    const bioPhaseRad = bioPhase.current * Math.PI * 2;
    const mouthRatio = THREE.MathUtils.clamp(1.0 - contract * 0.175, 0.74, 1.06);
    const pulseNorm = THREE.MathUtils.clamp(
      contract * 0.55 + activeClosureThrust * 0.45 + hold * 0.65,
      0,
      1.3
    );

    if (canopyMatRef.current) {
      const mat = canopyMatRef.current;
      mat.ior = smoothIor.current;
      mat.roughness = smoothRoughness.current;
      if (isMobile) {
        mat.opacity = THREE.MathUtils.lerp(0.78, 0.78, smoothDark.current);
      } else {
        mat.attenuationDistance = THREE.MathUtils.lerp(1.48, 1.55, smoothDark.current);
      }
      if ('chromaticAberration' in mat) {
        mat.chromaticAberration = smoothDispersion.current;
      }
      if ('distortion' in mat) {
        mat.distortion = smoothDistortion.current;
      }
      if ('temporalDistortion' in mat) {
        mat.temporalDistortion = lowQuality ? 0.0 : 0.12 + hold * 0.25 + jet * 0.16;
      }
      if ('anisotropicBlur' in mat) {
        mat.anisotropicBlur = lowQuality ? 0.0 : 0.16;
      }
      if (mat.attenuationColor) {
        mat.attenuationColor.lerp(cAttenuation.current, colorAlpha);
      }
    }

    // Push ONLY lightweight uniforms to GPU shaders (ZERO vertex buffer updates!)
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
    crystalUniforms.uContract.value = contract;
    crystalUniforms.uRimLag.value = rimLag;
    crystalUniforms.uBioPhaseRad.value = bioPhaseRad;
    crystalUniforms.uBioDistortion.value = smoothDistortion.current;
    crystalUniforms.uBioBend.value.set(smoothBendX.current, smoothBendZ.current);

    if (t - lastAudioSyncRef.current > 0.085) {
      lastAudioSyncRef.current = t;
      oceanAmbience.updateJellyfishPulse(
        Math.min(1, pulseNorm * 0.82),
        Math.min(1, hold),
        Math.min(1, jet)
      );
    }

    if (manubriumMeshRef.current) {
      manubriumMeshRef.current.position.y = restElastica.mouthY - 0.12 - contract * 0.05;
      manubriumMeshRef.current.scale.set(mouthRatio, 1.0 + (1 - mouthRatio) * 0.2, mouthRatio);
    }
    (manubriumMat.uniforms.uColorA.value as THREE.Color).lerp(cPrimary.current, colorAlpha);
    (manubriumMat.uniforms.uColorB.value as THREE.Color).lerp(cSecondary.current, colorAlpha);
    (manubriumMat.uniforms.uColorC.value as THREE.Color).lerp(cTertiary.current, colorAlpha);
    (manubriumMat.uniforms.uVeinGlow.value as THREE.Color).lerp(cVeinGlow.current, colorAlpha);
    manubriumMat.uniforms.uDarkMix.value = smoothDark.current;
    manubriumMat.uniforms.uTime.value = t;

    (subUmbrellaMat.uniforms.uColorA.value as THREE.Color).lerp(cPrimary.current, colorAlpha);
    (subUmbrellaMat.uniforms.uColorB.value as THREE.Color).lerp(cSecondary.current, colorAlpha);
    (subUmbrellaMat.uniforms.uColorC.value as THREE.Color).lerp(cTertiary.current, colorAlpha);
    (subUmbrellaMat.uniforms.uVeinGlow.value as THREE.Color).lerp(cVeinGlow.current, colorAlpha);
    subUmbrellaMat.uniforms.uDarkMix.value = smoothDark.current;
    subUmbrellaMat.uniforms.uPulse.value = pulseNorm;
    subUmbrellaMat.uniforms.uTime.value = t;
    subUmbrellaMat.uniforms.uContract.value = contract;
    subUmbrellaMat.uniforms.uRimLag.value = rimLag;
    subUmbrellaMat.uniforms.uBioPhaseRad.value = bioPhaseRad;
    (subUmbrellaMat.uniforms.uBioBend.value as THREE.Vector2).set(
      smoothBendX.current,
      smoothBendZ.current
    );

    const syncTentacleUniforms = (u: Record<string, THREE.IUniform>) => {
      (u.uColorA.value as THREE.Color).lerp(cPrimary.current, colorAlpha);
      (u.uColorB.value as THREE.Color).lerp(cSecondary.current, colorAlpha);
      (u.uColorC.value as THREE.Color).lerp(cTertiary.current, colorAlpha);
      (u.uVeinGlow.value as THREE.Color).lerp(cVeinGlow.current, colorAlpha);
      u.uDarkMix.value = smoothDark.current;
      u.uTime.value = t;
      u.uPulse.value = pulseNorm;
      u.uContract.value = contract;
      u.uRimLag.value = rimLag;
      u.uBioPhaseRad.value = bioPhaseRad;
      u.uJet.value = jet;
      (u.uBioBend.value as THREE.Vector2).set(smoothBendX.current, smoothBendZ.current);
      (u.uTrailDrag.value as THREE.Vector3).copy(smoothTrailDrag.current);
    };

    syncTentacleUniforms(oralArms.material.uniforms);
    syncTentacleUniforms(filaments.material.uniforms);
  });

  // Static compiled transmission FBO (256px + 2 samples, backside=false):
  // NEVER mutates GLSL #define SAMPLES or reallocates FBO at runtime -> 0ms stall on PerformanceMonitor changes!
  return (
    <group ref={headGroupRef} position={[1.78, 0.82, 0.0]}>
      {/* Tier 1: Luminous Crystal Fluted Manubrium Collar */}
      <mesh
        ref={manubriumMeshRef}
        geometry={manubriumGeo}
        material={manubriumMat}
        position={[0, -0.46, 0]}
        frustumCulled={false}
        raycast={NO_RAYCAST}
        renderOrder={4}
      />

      {/* Tier 1B: Sculpted 22-Pleat Ribbed Sub-Umbrella Vault (100% GPU Vertex Shader) */}
      <mesh
        geometry={subUmbrellaGeo}
        material={subUmbrellaMat}
        frustumCulled={false}
        raycast={NO_RAYCAST}
        renderOrder={5}
      />

      {/* Tier 2 & Tier 3: 5 Luminous Frilled Oral Arms + 22 Crystal Filaments (100% GPU Vertex Shader!) */}
      <mesh
        geometry={oralArms.geometry}
        material={oralArms.material}
        frustumCulled={false}
        raycast={NO_RAYCAST}
        renderOrder={5}
      />
      <mesh
        geometry={filaments.geometry}
        material={filaments.material}
        frustumCulled={false}
        raycast={NO_RAYCAST}
        renderOrder={5}
      />

      {/* Pure Prismatic Crystal Bell — Static VRAM Geometry + GPU Vertex Shader + Light Transmission */}
      <mesh geometry={canopyGeo} frustumCulled={false} raycast={NO_RAYCAST} renderOrder={6}>
        {isMobile ? (
          <meshPhysicalMaterial
            ref={(instance) => {
              canopyMatRef.current = instance as unknown as TransmissionMaterialHandle | null;
            }}
            onBeforeCompile={handleCanopyBeforeCompile}
            customProgramCacheKey={() => 'prismatic-crystal-jellyfish-v8-aqua-periwinkle-mobile'}
            bumpMap={veinAtlas.bumpTex}
            bumpScale={0.012}
            transparent
            opacity={0.78}
            depthWrite={false}
            ior={1.38}
            roughness={0.12}
            metalness={0.04}
            clearcoat={1.0}
            clearcoatRoughness={0.08}
            iridescence={1.0}
            iridescenceIOR={1.4}
            iridescenceThicknessRange={[160, 560]}
            color="#DBEAFE"
            envMapIntensity={0.78}
          />
        ) : (
          <MeshTransmissionMaterial
            ref={(instance) => {
              canopyMatRef.current = instance as unknown as TransmissionMaterialHandle | null;
            }}
            onBeforeCompile={handleCanopyBeforeCompile}
            customProgramCacheKey={() => 'prismatic-crystal-jellyfish-v8-aqua-periwinkle'}
            bumpMap={veinAtlas.bumpTex}
            bumpScale={0.012}
            transmission={1}
            thickness={1.08}
            backside={false}
            samples={2}
            resolution={256}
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
            attenuationColor="#60A5FA"
            color="#FFFFFF"
            envMapIntensity={0.58}
          />
        )}
      </mesh>
    </group>
  );
}

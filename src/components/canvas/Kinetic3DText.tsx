import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useLabStore, type Language } from '../../store/useLabStore';
import { jellyfishLivePos } from './FlowCreature';

const TEX_WIDTH = 3072;
const TEX_HEIGHT = 768;
const NO_RAYCAST = () => null;

interface BandAtlas {
  primaryTex: THREE.CanvasTexture;
  secondaryTex: THREE.CanvasTexture;
}

function drawCenteredKineticBand(
  text: string,
  fontPx: number,
  fontWeight: number,
  maxAnisotropy: number,
  isMobile: boolean
): THREE.CanvasTexture {
  const width = isMobile ? 1024 : TEX_WIDTH;
  const height = isMobile ? 256 : TEX_HEIGHT;
  const scaleFactor = width / TEX_WIDTH;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${fontWeight} ${Math.round(fontPx * scaleFactor)}px "Unbounded", "Space Grotesk", "Be Vietnam Pro", sans-serif`;

    // Fit safely inside texture width with generous left/right margin so zero letters clip on screen
    const measured = ctx.measureText(text).width;
    const maxAllowed = width - Math.round(220 * scaleFactor);
    const scale = measured > maxAllowed ? maxAllowed / measured : 1;

    ctx.save();
    ctx.translate(width * 0.5, height * 0.52);
    if (scale < 1) {
      ctx.scale(scale, scale);
    }
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(isMobile ? 2 : 16, maxAnisotropy);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function getBandCopy(lang: Language): { primary: string; secondary: string } {
  if (lang === 'vi') {
    return {
      primary: 'KIỆT NGUYỄN',
      secondary: 'FRONTEND  ·  KIẾN TRÚC 3D',
    };
  }
  return {
    primary: 'KIET NGUYEN',
    secondary: 'FRONTEND  ·  SPATIAL SYSTEMS',
  };
}

const KINETIC_VERTEX = /* glsl */ `
  uniform float uBaseOpacity;
  uniform float uRefractBoost;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    if (uBaseOpacity + uRefractBoost < 0.001) {
      vWorldPos = vec3(0.0);
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

/**
 * Atmospheric 3D Typography Shader:
 * Keeps ambient text subtle (`~0.18`) behind foreground Hero copy so white UI reads 100% clearly,
 * while boosting contrast cleanly inside the refractive zone directly behind the jellyfish dome!
 */
const KINETIC_FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uColor;
  uniform vec3 uHighlightColor;
  uniform vec2 uJellyXY;
  uniform float uBaseOpacity;
  uniform float uRefractBoost;
  uniform float uHeroCtaCalm;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    if (tex.a < 0.01) discard;

    // Smooth radial boost directly behind the jellyfish bell so letters refract crisply through the glass dome
    float dJelly = length((vWorldPos.xy - uJellyXY) * vec2(0.75, 0.92));
    float refractZone = exp(-dJelly * dJelly * 0.65);

    // Softly calm 3D backdrop intensity specifically behind the left Hero CTA row ("Explore Selected Works")
    // and the "Press & hold..." caption so foreground buttons & text stay razor-crisp!
    vec2 ctaDelta = (vWorldPos.xy - vec2(-2.05, -0.58)) / vec2(2.45, 0.78);
    float ctaCalmMask = exp(-dot(ctaDelta, ctaDelta) * 1.15) * uHeroCtaCalm;

    vec3 col = mix(uColor, uHighlightColor, refractZone * 0.72);
    float alpha = tex.a * (uBaseOpacity + refractZone * uRefractBoost) * (1.0 - ctaCalmMask * 0.42);

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.78));
  }
`;

// Light Mode: Architectural Soft Ice-Cobalt (`#B8CBE6` visual appearance over #F8FAFF at opacity ~0.26)
const _lightUpperCol = new THREE.Color('#6D93CE');
const _lightLowerCol = new THREE.Color('#7FA2D7');
const _lightHiCol = new THREE.Color('#2563EB');
// Dark Mode: Deep Sapphire Steel (`#3B5582` @ opacity ~0.11, refracting `#93C5FD` inside jellyfish dome!)
const _darkUpperCol = new THREE.Color('#3B5582');
const _darkLowerCol = new THREE.Color('#324A73');
const _darkHiCol = new THREE.Color('#93C5FD');
const _targetUpperCol = new THREE.Color();
const _targetLowerCol = new THREE.Color();
const _targetHiCol = new THREE.Color();

// Persistent 1x1 transparent placeholder so WebGL programs compile during CinematicIntro before fonts resolve
const _EMPTY_TEX_DATA = new Uint8Array([0, 0, 0, 0]);
const _EMPTY_PLACEHOLDER_TEX = new THREE.DataTexture(_EMPTY_TEX_DATA, 1, 1, THREE.RGBAFormat);
_EMPTY_PLACEHOLDER_TEX.needsUpdate = true;

/**
 * Centered Monumental 3D Typography (`z = -2.4`) in `Unbounded` (700/800):
 * - At `scroll = 0`, `KIET NGUYEN` (`KIỆT NGUYỄN` in VI) sits symmetrically centered (`x = 0`)
 *   framing the full Hero viewport with zero edge clipping.
 * - As soon as the user scrolls (`scroll > 0`), the two 3D planes glide smoothly in opposite
 *   horizontal directions with subtle 3D perspective yaw/tilt and fade out gracefully.
 */
export function Kinetic3DText({ isMobile }: { isMobile: boolean }) {
  const { gl } = useThree();
  const lang = useLabStore((s) => s.lang);
  const [fontsLoaded, setFontsLoaded] = useState(false);

  const upperMeshRef = useRef<THREE.Mesh>(null);
  const lowerMeshRef = useRef<THREE.Mesh>(null);

  const smoothScrollRef = useRef(0);
  const smoothMouseXRef = useRef(0);
  const smoothMouseYRef = useRef(0);
  const smoothDarkRef = useRef(useLabStore.getState().theme === 'dark' ? 1 : 0);

  useEffect(() => {
    let active = true;
    if (typeof document !== 'undefined' && document.fonts) {
      void document.fonts.ready
        .then(() =>
          Promise.all([
            document.fonts.load('800 120px "Unbounded"').catch(() => undefined),
            document.fonts.load('700 80px "Space Grotesk"').catch(() => undefined),
          ])
        )
        .then(() => {
          if (active) setFontsLoaded(true);
        });
    } else {
      setFontsLoaded(true);
    }
    return () => {
      active = false;
    };
  }, []);

  const maxAnisotropy = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);

  const atlas = useMemo<BandAtlas | null>(() => {
    if (!fontsLoaded || typeof document === 'undefined') return null;
    const copy = getBandCopy(lang);
    return {
      primaryTex: drawCenteredKineticBand(copy.primary, 332, 800, maxAnisotropy, isMobile),
      secondaryTex: drawCenteredKineticBand(copy.secondary, 152, 700, maxAnisotropy, isMobile),
    };
  }, [fontsLoaded, lang, maxAnisotropy, isMobile]);

  const upperMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: _EMPTY_PLACEHOLDER_TEX },
          uColor: { value: new THREE.Color('#7DD3FC') },
          uHighlightColor: { value: new THREE.Color('#E0F2FE') },
          uJellyXY: { value: new THREE.Vector2(1.74, 0.78) },
          uBaseOpacity: { value: 0.18 },
          uRefractBoost: { value: 0.26 },
          uHeroCtaCalm: { value: 1.0 },
        },
        vertexShader: KINETIC_VERTEX,
        fragmentShader: KINETIC_FRAGMENT,
        transparent: true,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    []
  );

  const lowerMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: _EMPTY_PLACEHOLDER_TEX },
          uColor: { value: new THREE.Color('#818CF8') },
          uHighlightColor: { value: new THREE.Color('#E0F2FE') },
          uJellyXY: { value: new THREE.Vector2(1.74, 0.78) },
          uBaseOpacity: { value: 0.11 },
          uRefractBoost: { value: 0.16 },
          uHeroCtaCalm: { value: 1.0 },
        },
        vertexShader: KINETIC_VERTEX,
        fragmentShader: KINETIC_FRAGMENT,
        transparent: true,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    []
  );

  useEffect(() => {
    if (atlas) {
      // Eagerly upload both CanvasTextures + mipmaps to GPU VRAM right during Intro before scrolling
      gl.initTexture(atlas.primaryTex);
      gl.initTexture(atlas.secondaryTex);
      upperMat.uniforms.uMap.value = atlas.primaryTex;
      lowerMat.uniforms.uMap.value = atlas.secondaryTex;
    }
    return () => {
      if (atlas) {
        atlas.primaryTex.dispose();
        atlas.secondaryTex.dispose();
      }
    };
  }, [atlas, gl, upperMat, lowerMat]);

  useEffect(() => {
    return () => {
      upperMat.dispose();
      lowerMat.dispose();
    };
  }, [upperMat, lowerMat]);

  // Sized to span cleanly inside the centered 16:10 / 16:9 viewport at z = -2.4 with balanced margins!
  const planeHeight = isMobile ? 1.35 : 2.28;
  const planeWidth = planeHeight * (TEX_WIDTH / TEX_HEIGHT);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { scrollProgress, mouse, theme } = useLabStore.getState();

    smoothScrollRef.current = THREE.MathUtils.damp(smoothScrollRef.current, scrollProgress, 7.2, dt);
    smoothMouseXRef.current = THREE.MathUtils.damp(smoothMouseXRef.current, mouse.x, 4.0, dt);
    smoothMouseYRef.current = THREE.MathUtils.damp(smoothMouseYRef.current, mouse.y, 4.0, dt);
    smoothDarkRef.current = THREE.MathUtils.damp(
      smoothDarkRef.current,
      theme === 'dark' ? 1 : 0,
      4.8,
      dt
    );

    const dark = smoothDarkRef.current;
    const p = smoothScrollRef.current;
    const fadeOut = atlas ? 1 - THREE.MathUtils.smoothstep(p, 0.055, 0.14) : 0;
    const heroT = THREE.MathUtils.clamp(p / 0.14, 0, 1);

    _targetUpperCol.copy(_lightUpperCol).lerp(_darkUpperCol, dark);
    _targetLowerCol.copy(_lightLowerCol).lerp(_darkLowerCol, dark);
    _targetHiCol.copy(_lightHiCol).lerp(_darkHiCol, dark);

    // At scroll = 0: centered cleanly at x = 0! On scroll > 0: split smoothly in opposite horizontal directions
    const splitDist = heroT * heroT * (isMobile ? 4.8 : 8.4);

    if (upperMeshRef.current) {
      upperMeshRef.current.position.set(
        splitDist - smoothMouseXRef.current * 0.16,
        (isMobile ? 1.2 : 0.28) - smoothMouseYRef.current * 0.08,
        -2.4
      );
      upperMeshRef.current.rotation.set(0, heroT * 0.18, heroT * 0.025);
    }

    if (lowerMeshRef.current) {
      lowerMeshRef.current.position.set(
        -splitDist - smoothMouseXRef.current * 0.2,
        (isMobile ? 0.35 : -0.82) - smoothMouseYRef.current * 0.08,
        -2.75
      );
      lowerMeshRef.current.rotation.set(0, -heroT * 0.18, -heroT * 0.022);
    }

    const ctaCalm = isMobile ? 0.45 : 1 - heroT;
    const mobileWatermarkDim = isMobile ? 0.58 : 1.0;
    (upperMat.uniforms.uColor.value as THREE.Color).copy(_targetUpperCol);
    (upperMat.uniforms.uHighlightColor.value as THREE.Color).copy(_targetHiCol);
    (upperMat.uniforms.uJellyXY.value as THREE.Vector2).set(jellyfishLivePos.x, jellyfishLivePos.y);
    upperMat.uniforms.uBaseOpacity.value =
      THREE.MathUtils.lerp(0.26, 0.11, dark) * fadeOut * mobileWatermarkDim;
    upperMat.uniforms.uRefractBoost.value =
      THREE.MathUtils.lerp(0.24, 0.34, dark) * fadeOut * mobileWatermarkDim;
    upperMat.uniforms.uHeroCtaCalm.value = ctaCalm;

    (lowerMat.uniforms.uColor.value as THREE.Color).copy(_targetLowerCol);
    (lowerMat.uniforms.uHighlightColor.value as THREE.Color).copy(_targetHiCol);
    (lowerMat.uniforms.uJellyXY.value as THREE.Vector2).set(jellyfishLivePos.x, jellyfishLivePos.y);
    lowerMat.uniforms.uBaseOpacity.value =
      THREE.MathUtils.lerp(0.18, 0.08, dark) * fadeOut * mobileWatermarkDim;
    lowerMat.uniforms.uRefractBoost.value =
      THREE.MathUtils.lerp(0.14, 0.24, dark) * fadeOut * mobileWatermarkDim;
    lowerMat.uniforms.uHeroCtaCalm.value = ctaCalm;
  });

  return (
    <group>
      <mesh
        ref={upperMeshRef}
        position={[0, 0.28, -2.4]}
        material={upperMat}
        frustumCulled={false}
        raycast={NO_RAYCAST}
      >
        <planeGeometry args={[planeWidth, planeHeight]} />
      </mesh>

      <mesh
        ref={lowerMeshRef}
        position={[0, -0.82, -2.75]}
        material={lowerMat}
        frustumCulled={false}
        raycast={NO_RAYCAST}
      >
        <planeGeometry args={[planeWidth * 0.92, planeHeight * 0.85]} />
      </mesh>
    </group>
  );
}

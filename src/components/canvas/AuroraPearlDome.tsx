import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useLabStore } from '../../store/useLabStore';

const NO_RAYCAST = () => null;

const AURORA_VERTEX = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

const AURORA_FRAGMENT = /* glsl */ `
  uniform vec3 uPearlBase;
  uniform vec3 uIceSky;
  uniform vec3 uSoftIris;
  uniform vec3 uBlushMist;
  uniform vec3 uLightDot;

  uniform vec3 uObsidianBase;
  uniform vec3 uMidnightIndigo;
  uniform vec3 uDeepCyan;
  uniform vec3 uDarkOrchid;
  uniform vec3 uDarkDot;

  uniform float uDarkMix;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uScroll;
  uniform float uTime;

  varying vec2 vUv;

  void main() {
    vec2 ndc = (vUv - 0.5) * 2.0;
    float aspect = uResolution.x / max(1.0, uResolution.y);
    vec2 p = vec2(ndc.x * aspect, ndc.y);

    // 3-Layer Atmospheric Aurora Field Centers (slow organic cosmic drift)
    vec2 c1 = vec2(-0.78 * aspect + sin(uTime * 0.14) * 0.18, 0.56 + cos(uTime * 0.11) * 0.14 - uScroll * 0.42);
    vec2 c2 = vec2(0.74 * aspect + cos(uTime * 0.12) * 0.20, 0.22 + sin(uTime * 0.15) * 0.15 + uScroll * 0.26);
    vec2 c3 = vec2(0.10 * aspect + sin(uTime * 0.10 + 1.8) * 0.24, -0.66 + cos(uTime * 0.13) * 0.14 + uScroll * 0.34);

    float w1 = exp(-dot(p - c1, p - c1) * 0.56);
    float w2 = exp(-dot(p - c2, p - c2) * 0.54);
    float w3 = exp(-dot(p - c3, p - c3) * 0.62);

    // Subtle organic aurora curtain ribbon modulation in dark cosmos (no hard bands or grids!)
    float curtain = 0.5 + 0.5 * sin(p.x * 1.45 - p.y * 0.9 + uTime * 0.16);
    float darkRibbon = exp(-pow(p.y + 0.18 * sin(p.x * 1.2 + uTime * 0.12) - 0.12, 2.0) * 1.85) * curtain;

    // 1. Light Mode — Luminous Pearl & Soft Aurora Wash (#F8FAFF)
    vec3 lightCol = uPearlBase;
    lightCol = mix(lightCol, uIceSky, clamp(w1 * 0.85, 0.0, 0.78));
    lightCol = mix(lightCol, uSoftIris, clamp(w2 * 0.82, 0.0, 0.74));
    lightCol = mix(lightCol, uBlushMist, clamp(w3 * 0.72, 0.0, 0.62));

    // 2. Dark Mode — Obsidian Aurora (#050814 + Midnight Indigo + Deep Cyan + Dark Orchid)
    vec3 darkCol = uObsidianBase;
    darkCol = mix(darkCol, uDeepCyan, clamp(w1 * 0.66 + darkRibbon * 0.22, 0.0, 0.72));
    darkCol = mix(darkCol, uMidnightIndigo, clamp(w2 * 0.78 + darkRibbon * 0.26, 0.0, 0.76));
    darkCol = mix(darkCol, uDarkOrchid, clamp(w3 * 0.64, 0.0, 0.62));
    // Soft abyssal vignette around outer frame for studio cinema depth
    float abyssVig = smoothstep(0.65, 1.85, length(ndc * vec2(0.95, 1.05)));
    darkCol = mix(darkCol, vec3(0.012, 0.02, 0.05), abyssVig * 0.48);

    vec3 col = mix(lightCol, darkCol, uDarkMix);

    // Micro-dot atmosphere: crisp indigo pinpoints in Light, faint cosmic stardust in Dark (ZERO green grids)
    vec2 shifted = p + uMouse * vec2(0.026, 0.018);
    float r2 = dot(shifted, shifted);
    vec2 domeCoord = shifted * (1.0 + 0.042 * r2);
    domeCoord.y += uScroll * 0.52;

    float cellsPerHalfHeight = max(24.0, (uResolution.y * 0.5) / 19.0);
    vec2 grid = domeCoord * cellsPerHalfHeight;
    vec2 cell = fract(grid) - 0.5;
    float dist = length(cell);

    float aa = clamp(fwidth(grid.x), 0.04, 0.25);
    float dotMask = 1.0 - smoothstep(0.08 - aa * 0.5, 0.08 + aa * 0.5, dist);
    float radialFade = 1.0 - smoothstep(0.35, 1.48, length(ndc * vec2(0.85, 0.92)));

    vec3 dotTint = mix(uLightDot, uDarkDot, uDarkMix);
    float dotAlpha = mix(0.062, 0.036, uDarkMix);
    col = mix(col, dotTint, dotMask * dotAlpha * (0.36 + 0.64 * radialFade));

    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Dual-Theme WebGL Atmospheric Aurora Dome:
 * Smoothly interpolates via `THREE.MathUtils.damp` between:
 *  - Dark (`Obsidian Aurora`: #050814 + Midnight Indigo #1E1B4B + Deep Cyan #083344 + Dark Orchid #3B0764)
 *  - Light (`Luminous Pearl`: #F8FAFF + Ice Sky #E0F2FE + Soft Iris #EDE9FE + Blush Mist #FCE7F3)
 */
export function AuroraPearlDome() {
  const { size } = useThree();
  const smoothDark = useRef(useLabStore.getState().theme === 'dark' ? 1 : 0);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uPearlBase: { value: new THREE.Color('#F8FAFF') },
          uIceSky: { value: new THREE.Color('#E0F2FE') },
          uSoftIris: { value: new THREE.Color('#EDE9FE') },
          uBlushMist: { value: new THREE.Color('#FCE7F3') },
          uLightDot: { value: new THREE.Color('#4F46E5') },

          uObsidianBase: { value: new THREE.Color('#050814') },
          uMidnightIndigo: { value: new THREE.Color('#1E1B4B') },
          uDeepCyan: { value: new THREE.Color('#083344') },
          uDarkOrchid: { value: new THREE.Color('#3B0764') },
          uDarkDot: { value: new THREE.Color('#38BDF8') },

          uDarkMix: { value: useLabStore.getState().theme === 'dark' ? 1 : 0 },
          uResolution: { value: new THREE.Vector2(1440, 900) },
          uMouse: { value: new THREE.Vector2(0, 0) },
          uScroll: { value: 0 },
          uTime: { value: 0 },
        },
        vertexShader: AURORA_VERTEX,
        fragmentShader: AURORA_FRAGMENT,
        depthWrite: false,
        depthTest: false,
        fog: false,
      }),
    []
  );

  useEffect(() => {
    material.uniforms.uResolution.value.set(size.width, size.height);
  }, [material, size.width, size.height]);

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const { mouse, scrollProgress, theme } = useLabStore.getState();

    smoothDark.current = THREE.MathUtils.damp(smoothDark.current, theme === 'dark' ? 1 : 0, 4.8, dt);
    material.uniforms.uDarkMix.value = smoothDark.current;

    const m = material.uniforms.uMouse.value as THREE.Vector2;
    m.x = THREE.MathUtils.damp(m.x, mouse.x, 3.8, dt);
    m.y = THREE.MathUtils.damp(m.y, mouse.y, 3.8, dt);
    material.uniforms.uScroll.value = THREE.MathUtils.damp(
      material.uniforms.uScroll.value as number,
      scrollProgress,
      5.0,
      dt
    );
    material.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <mesh material={material} frustumCulled={false} raycast={NO_RAYCAST} renderOrder={-100}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

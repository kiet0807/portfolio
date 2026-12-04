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

  uniform float uDarkMix;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uScroll;
  uniform float uTime;

  varying vec2 vUv;

  vec3 srgbToLinearExact(vec3 srgb) {
    vec3 lo = srgb / 12.92;
    vec3 hi = pow((srgb + 0.055) / 1.055, vec3(2.4));
    return mix(lo, hi, step(vec3(0.04045), srgb));
  }

  void main() {
    vec2 ndc = (vUv - 0.5) * 2.0;
    float aspect = uResolution.x / max(1.0, uResolution.y);
    vec2 p = vec2(ndc.x * aspect, ndc.y);

    // Subtle spatial dot-grid coordinates
    vec2 shifted = p + uMouse * vec2(0.022, 0.015);
    float r2 = dot(shifted, shifted);
    vec2 domeCoord = shifted * (1.0 + 0.036 * r2);
    domeCoord.y += uScroll * 0.48;

    float cellsPerHalfHeight = max(24.0, (uResolution.y * 0.5) / 19.0);
    vec2 grid = domeCoord * cellsPerHalfHeight;
    vec2 cell = fract(grid) - 0.5;
    float dist = length(cell);

    float aa = clamp(fwidth(grid.x), 0.04, 0.25);
    float dotMask = 1.0 - smoothstep(0.08 - aa * 0.5, 0.08 + aa * 0.5, dist);

    // 1. Light Mode — 100% Untouched Luminous Pearl & Soft Aurora Wash (#F8FAFF)
    vec2 c1 = vec2(-0.78 * aspect + sin(uTime * 0.14) * 0.18, 0.56 + cos(uTime * 0.11) * 0.14 - uScroll * 0.42);
    vec2 c2 = vec2(0.74 * aspect + cos(uTime * 0.12) * 0.20, 0.22 + sin(uTime * 0.15) * 0.15 + uScroll * 0.26);
    vec2 c3 = vec2(0.10 * aspect + sin(uTime * 0.10 + 1.8) * 0.24, -0.66 + cos(uTime * 0.13) * 0.14 + uScroll * 0.34);

    float w1 = exp(-dot(p - c1, p - c1) * 0.56);
    float w2 = exp(-dot(p - c2, p - c2) * 0.54);
    float w3 = exp(-dot(p - c3, p - c3) * 0.62);

    vec3 lightCol = uPearlBase;
    lightCol = mix(lightCol, uIceSky, clamp(w1 * 0.85, 0.0, 0.78));
    lightCol = mix(lightCol, uSoftIris, clamp(w2 * 0.82, 0.0, 0.74));
    lightCol = mix(lightCol, uBlushMist, clamp(w3 * 0.72, 0.0, 0.62));

    float lightMask = 0.36 + 0.64 * (1.0 - smoothstep(0.35, 1.48, length(ndc * vec2(0.85, 0.92))));
    lightCol = mix(lightCol, uLightDot, dotMask * 0.062 * lightMask);

    // 2. Dark Mode — Exact sRGB-Calibrated Royal Sapphire Navy (#050A18 — ZERO green/teal moss!)
    //    Top-right behind jellyfish: Royal Sapphire rgba(37, 99, 235, 0.16) + Ice Cyan rgba(56, 189, 248, 0.09)
    //    Bottom-left: Deep Midnight Sapphire rgba(12, 25, 58, 0.24)
    //    Dot grid: Ice Sapphire rgba(147, 197, 253, 0.03)
    vec2 sapphireCenter = vec2(0.60 * aspect + cos(uTime * 0.09) * 0.09, 0.42 + sin(uTime * 0.08) * 0.07 - uScroll * 0.18);
    vec2 iceCyanCenter = vec2(0.50 * aspect + sin(uTime * 0.07) * 0.08, 0.28 + cos(uTime * 0.09) * 0.07 - uScroll * 0.14);
    vec2 indigoBottomLeft = vec2(-0.56 * aspect + sin(uTime * 0.07) * 0.10, -0.62 + cos(uTime * 0.09) * 0.08 + uScroll * 0.16);

    float sapphireGlow = exp(-dot(p - sapphireCenter, p - sapphireCenter) * 0.60);
    float iceCyanGlow = exp(-dot(p - iceCyanCenter, p - iceCyanCenter) * 0.78);
    float indigoGlow = exp(-dot(p - indigoBottomLeft, p - indigoBottomLeft) * 0.62);

    vec3 darkSrgb = vec3(5.0, 10.0, 24.0) / 255.0;
    darkSrgb = mix(darkSrgb, vec3(12.0, 25.0, 58.0) / 255.0, 0.24 * indigoGlow);
    darkSrgb = mix(darkSrgb, vec3(37.0, 99.0, 235.0) / 255.0, 0.16 * sapphireGlow);
    darkSrgb = mix(darkSrgb, vec3(56.0, 189.0, 248.0) / 255.0, 0.09 * iceCyanGlow);

    float darkMask = 1.0 - smoothstep(0.18, 1.28, length(ndc * vec2(0.88, 0.96)));
    darkSrgb = mix(darkSrgb, vec3(147.0, 197.0, 253.0) / 255.0, dotMask * 0.03 * darkMask);

    vec3 darkCol = srgbToLinearExact(clamp(darkSrgb, 0.0, 1.0));
    vec3 col = mix(lightCol, darkCol, uDarkMix);

    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Dual-Theme WebGL Atmospheric Dome:
 *  - Dark (`Abyssal Dark Navy`: #060B19 + Royal Sapphire 0.14 + Warm Champagne 0.06 + Midnight Indigo 0.18 + 0.035 slate dot grid)
 *  - Light (`Luminous Pearl`: 100% preserved #F8FAFF + Ice Sky + Soft Iris + Blush Mist)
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

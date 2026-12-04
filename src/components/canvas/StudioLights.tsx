import { useEffect, useMemo, useRef } from 'react';
import { Environment } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CRYSTAL_PRESETS, getActivePresetPalette, useLabStore } from '../../store/useLabStore';

interface StudioLightsProps {
  isMobile: boolean;
}

const NO_RAYCAST = () => null;

const ENV_DOME_VERTEX = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Pure Organic Prismatic HDR Environment Dome (zero hard rectangular light bars!).
 * Soft broad zenith-to-horizon luminance plus wide Cyan, Violet-Indigo & Rose aurora rims
 * so both Dark Mode (Obsidian Aurora) and Light Mode (Luminous Pearl) refract smoothly
 * without ever stamping harsh white glare strips onto the jellyfish canopy.
 */
const ENV_DOME_FRAGMENT = /* glsl */ `
  varying vec3 vWorldDir;

  void main() {
    vec3 d = normalize(vWorldDir);
    float up = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);

    vec3 nadir = vec3(0.42, 0.52, 0.80);
    vec3 horizon = vec3(0.70, 0.78, 0.96);
    vec3 zenith = vec3(0.97, 0.98, 1.08);

    vec3 col = mix(nadir, horizon, smoothstep(0.12, 0.52, up));
    col = mix(col, zenith, smoothstep(0.52, 0.96, up));

    // Wide organic rim reflections (Sapphire left, Royal Iris right, Warm Champagne underside)
    float sapphireRim = pow(max(0.0, dot(d, normalize(vec3(-0.78, 0.42, 0.46)))), 3.6) * 0.76;
    float irisRim = pow(max(0.0, dot(d, normalize(vec3(0.76, 0.36, 0.52)))), 3.8) * 0.72;
    float champagneRim = pow(max(0.0, dot(d, normalize(vec3(0.28, -0.58, 0.68)))), 4.2) * 0.56;
    float softCrown = pow(max(0.0, dot(d, normalize(vec3(-0.18, 0.92, 0.34)))), 6.0) * 0.42;

    col += vec3(0.38, 0.65, 1.0) * sapphireRim;
    col += vec3(0.56, 0.64, 1.0) * irisRim;
    col += vec3(0.97, 0.89, 0.75) * champagneRim;
    col += vec3(0.94, 0.96, 1.0) * softCrown;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function StudioLights({ isMobile }: StudioLightsProps) {
  const { scene } = useThree();
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const dirKeyRef = useRef<THREE.DirectionalLight>(null);
  const dirFillRef = useRef<THREE.DirectionalLight>(null);
  const keyLight1Ref = useRef<THREE.PointLight>(null);
  const keyLight2Ref = useRef<THREE.PointLight>(null);
  const rimLightRef = useRef<THREE.PointLight>(null);

  const cPrimary = useRef(new THREE.Color('#38BDF8'));
  const cSecondary = useRef(new THREE.Color('#818CF8'));
  const cTertiary = useRef(new THREE.Color('#E879F9'));
  const smoothHold = useRef(0);
  const smoothDark = useRef(useLabStore.getState().theme === 'dark' ? 1 : 0);

  const domeMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: ENV_DOME_VERTEX,
        fragmentShader: ENV_DOME_FRAGMENT,
        side: THREE.BackSide,
        toneMapped: false,
      }),
    []
  );

  useEffect(() => {
    return () => {
      domeMaterial.dispose();
    };
  }, [domeMaterial]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { isHolding, labParams, theme } = useLabStore.getState();
    const preset = getActivePresetPalette(CRYSTAL_PRESETS[labParams.colorPreset], theme);

    smoothHold.current = THREE.MathUtils.damp(smoothHold.current, isHolding ? 1 : 0, 6, dt);
    smoothDark.current = THREE.MathUtils.damp(smoothDark.current, theme === 'dark' ? 1 : 0, 4.8, dt);
    const dark = smoothDark.current;
    const alpha = 1 - Math.exp(-5.0 * dt);

    cPrimary.current.set(preset.primary);
    cSecondary.current.set(preset.secondary);
    cTertiary.current.set(dark > 0.5 ? preset.veinGlow : preset.tertiary);

    const boost = 1 + smoothHold.current * 0.35;

    // Smoothly tune global HDR reflection intensity so Dark Mode never washes out with white glare
    scene.environmentIntensity = THREE.MathUtils.lerp(1.12, 0.56, dark);

    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.lerp(1.35, 0.48, dark);
    }
    if (dirKeyRef.current) {
      dirKeyRef.current.intensity = THREE.MathUtils.lerp(1.3, 0.85, dark);
    }
    if (dirFillRef.current) {
      dirFillRef.current.intensity = THREE.MathUtils.lerp(0.85, 0.72, dark);
    }

    if (keyLight1Ref.current) {
      keyLight1Ref.current.color.lerp(cPrimary.current, alpha);
      keyLight1Ref.current.intensity = THREE.MathUtils.lerp(3.6, 5.4, dark) * boost;
    }
    if (keyLight2Ref.current) {
      keyLight2Ref.current.color.lerp(cSecondary.current, alpha);
      keyLight2Ref.current.intensity = THREE.MathUtils.lerp(3.4, 5.2, dark) * boost;
    }
    if (rimLightRef.current) {
      rimLightRef.current.color.lerp(cTertiary.current, alpha);
      rimLightRef.current.intensity = THREE.MathUtils.lerp(2.8, 4.2, dark) * boost;
    }
  });

  return (
    <>
      <ambientLight ref={ambientRef} intensity={0.48} color="#DCE8FF" />
      <directionalLight ref={dirKeyRef} position={[4.5, 8.0, 5.8]} intensity={0.85} color="#FAF7F2" />
      <directionalLight ref={dirFillRef} position={[-5.5, -2.0, 4.8]} intensity={0.72} color="#60A5FA" />

      <pointLight
        ref={keyLight1Ref}
        position={[-4.2, 2.8, 3.6]}
        intensity={5.4}
        distance={22}
        color="#60A5FA"
      />
      <pointLight
        ref={keyLight2Ref}
        position={[4.2, -1.0, 3.6]}
        intensity={5.2}
        distance={22}
        color="#F7E4C1"
      />
      <pointLight
        ref={rimLightRef}
        position={[0, -3.2, -2.2]}
        intensity={4.2}
        distance={20}
        color="#E5C185"
      />

      <Environment resolution={isMobile ? 64 : 128} frames={1}>
        <mesh scale={40} material={domeMaterial} raycast={NO_RAYCAST}>
          <sphereGeometry args={[1, 32, 24]} />
        </mesh>
      </Environment>
    </>
  );
}

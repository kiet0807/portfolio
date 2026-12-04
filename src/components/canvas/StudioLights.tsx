import { useEffect, useMemo, useRef } from 'react';
import { Environment } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CRYSTAL_PRESETS, useLabStore } from '../../store/useLabStore';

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

    vec3 nadir = vec3(0.45, 0.55, 0.78);
    vec3 horizon = vec3(0.72, 0.80, 0.96);
    vec3 zenith = vec3(0.96, 1.00, 1.12);

    vec3 col = mix(nadir, horizon, smoothstep(0.12, 0.52, up));
    col = mix(col, zenith, smoothstep(0.52, 0.96, up));

    // Wide organic aurora rim reflections (Cyan left, Indigo-Violet right, Orchid underside)
    float skyRim = pow(max(0.0, dot(d, normalize(vec3(-0.78, 0.42, 0.46)))), 3.6) * 0.78;
    float irisRim = pow(max(0.0, dot(d, normalize(vec3(0.76, 0.36, 0.52)))), 3.8) * 0.74;
    float roseRim = pow(max(0.0, dot(d, normalize(vec3(0.28, -0.58, 0.68)))), 4.2) * 0.54;
    float softCrown = pow(max(0.0, dot(d, normalize(vec3(-0.18, 0.92, 0.34)))), 6.0) * 0.42;

    col += vec3(0.32, 0.82, 1.0) * skyRim;
    col += vec3(0.58, 0.52, 1.0) * irisRim;
    col += vec3(0.95, 0.52, 0.92) * roseRim;
    col += vec3(0.88, 0.94, 1.0) * softCrown;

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
    const preset = CRYSTAL_PRESETS[labParams.colorPreset];

    smoothHold.current = THREE.MathUtils.damp(smoothHold.current, isHolding ? 1 : 0, 6, dt);
    smoothDark.current = THREE.MathUtils.damp(smoothDark.current, theme === 'dark' ? 1 : 0, 4.8, dt);
    const dark = smoothDark.current;
    const alpha = 1 - Math.exp(-5.0 * dt);

    cPrimary.current.set(preset.primary);
    cSecondary.current.set(preset.secondary);
    cTertiary.current.set(dark > 0.5 ? '#E879F9' : preset.tertiary);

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
      <ambientLight ref={ambientRef} intensity={0.48} color="#DCEBFF" />
      <directionalLight ref={dirKeyRef} position={[4.5, 8.0, 5.8]} intensity={0.85} color="#EEF6FF" />
      <directionalLight ref={dirFillRef} position={[-5.5, -2.0, 4.8]} intensity={0.72} color="#38BDF8" />

      <pointLight
        ref={keyLight1Ref}
        position={[-4.2, 2.8, 3.6]}
        intensity={5.4}
        distance={22}
        color="#38BDF8"
      />
      <pointLight
        ref={keyLight2Ref}
        position={[4.2, -1.0, 3.6]}
        intensity={5.2}
        distance={22}
        color="#818CF8"
      />
      <pointLight
        ref={rimLightRef}
        position={[0, -3.2, -2.2]}
        intensity={4.2}
        distance={20}
        color="#E879F9"
      />

      <Environment resolution={isMobile ? 64 : 128} frames={1}>
        <mesh scale={40} material={domeMaterial} raycast={NO_RAYCAST}>
          <sphereGeometry args={[1, 32, 24]} />
        </mesh>
      </Environment>
    </>
  );
}

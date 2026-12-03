import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  ToneMapping,
} from '@react-three/postprocessing';
import {
  ToneMappingMode,
  type BloomEffect,
  type ChromaticAberrationEffect,
} from 'postprocessing';
import * as THREE from 'three';
import { useLabStore } from '../../store/useLabStore';

interface PostEffectsProps {
  isMobile: boolean;
}

const INITIAL_CA_OFFSET = new THREE.Vector2(0.00024, 0.00024);

export function PostEffects({ isMobile }: PostEffectsProps) {
  const caRef = useRef<ChromaticAberrationEffect | null>(null);
  const bloomRef = useRef<BloomEffect | null>(null);

  const smoothOffset = useRef(0.00024);
  const smoothDark = useRef(useLabStore.getState().theme === 'dark' ? 1 : 0);
  const lastShockwaveRef = useRef(0);
  const shockFlashRef = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { isHolding, labParams, theme, shockwaveTick, introPhase } = useLabStore.getState();

    if (shockwaveTick !== lastShockwaveRef.current) {
      lastShockwaveRef.current = shockwaveTick;
      shockFlashRef.current = 1.0;
    }
    shockFlashRef.current = THREE.MathUtils.damp(shockFlashRef.current, 0, 3.2, dt);

    smoothDark.current = THREE.MathUtils.damp(smoothDark.current, theme === 'dark' ? 1 : 0, 4.5, dt);
    const dark = smoothDark.current;
    const dollyBoost = introPhase === 'dolly' ? 0.0014 : 0;

    const targetShift =
      0.00018 +
      labParams.chromaticAberration * 0.00072 +
      (isHolding ? 0.0014 : 0) +
      shockFlashRef.current * 0.0028 +
      dollyBoost;

    smoothOffset.current = THREE.MathUtils.damp(smoothOffset.current, targetShift, 6.5, dt);

    if (caRef.current) {
      caRef.current.offset.set(smoothOffset.current, smoothOffset.current * 0.85);
    }

    if (bloomRef.current) {
      // Smoothly elevate glowing crystal & jellyfish bioluminescence in Obsidian Aurora Dark Mode
      // without ever blowing out into muddy white clipping!
      bloomRef.current.intensity =
        THREE.MathUtils.lerp(0.22, 0.56, dark) + shockFlashRef.current * 0.35;
      bloomRef.current.luminanceMaterial.threshold = THREE.MathUtils.lerp(0.95, 0.68, dark);
    }
  });

  return (
    <EffectComposer multisampling={isMobile ? 0 : 2} enableNormalPass={false}>
      <Bloom
        ref={(instance) => {
          bloomRef.current = instance as unknown as BloomEffect | null;
        }}
        mipmapBlur
        luminanceThreshold={0.68}
        luminanceSmoothing={0.32}
        intensity={0.56}
      />
      <ChromaticAberration
        ref={(instance) => {
          caRef.current = instance as unknown as ChromaticAberrationEffect | null;
        }}
        offset={INITIAL_CA_OFFSET}
        radialModulation
        modulationOffset={0.42}
      />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    </EffectComposer>
  );
}

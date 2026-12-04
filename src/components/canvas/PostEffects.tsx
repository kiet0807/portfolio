import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Bloom, EffectComposer, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode, type BloomEffect } from 'postprocessing';
import * as THREE from 'three';
import { useLabStore } from '../../store/useLabStore';

interface PostEffectsProps {
  isMobile: boolean;
  lowQuality?: boolean;
}

export function PostEffects({ isMobile: _isMobile, lowQuality = false }: PostEffectsProps) {
  const bloomRef = useRef<BloomEffect | null>(null);
  const smoothDark = useRef(useLabStore.getState().theme === 'dark' ? 1 : 0);
  const lastShockwaveRef = useRef(0);
  const shockFlashRef = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { theme, shockwaveTick } = useLabStore.getState();

    if (shockwaveTick !== lastShockwaveRef.current) {
      lastShockwaveRef.current = shockwaveTick;
      shockFlashRef.current = 1.0;
    }
    shockFlashRef.current = THREE.MathUtils.damp(shockFlashRef.current, 0, 3.2, dt);
    smoothDark.current = THREE.MathUtils.damp(smoothDark.current, theme === 'dark' ? 1 : 0, 4.5, dt);

    if (bloomRef.current) {
      const dark = smoothDark.current;
      const qualityScale = lowQuality ? 0.65 : 1.0;
      bloomRef.current.intensity =
        (THREE.MathUtils.lerp(0.08, 0.52, dark) + shockFlashRef.current * 0.28) * qualityScale;
      bloomRef.current.luminanceMaterial.threshold = THREE.MathUtils.lerp(1.08, 0.68, dark);
    }
  });

  // Zero-MSAA, half-res 3-level mipmapBlur Bloom + Neutral ToneMapping (statically mounted: 0 shader recompiles!)
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom
        ref={(instance) => {
          bloomRef.current = instance as unknown as BloomEffect | null;
        }}
        mipmapBlur
        levels={3}
        resolutionScale={0.5}
        luminanceThreshold={0.68}
        luminanceSmoothing={0.32}
        intensity={0.52}
      />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    </EffectComposer>
  );
}

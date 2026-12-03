import { Component, Suspense, type ReactNode, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useLabStore } from '../../store/useLabStore';
import { AuroraPearlDome } from './AuroraPearlDome';
import { CameraRig } from './CameraRig';
import { DeepSeaWhalePod } from './DeepSeaWhalePod';
import { HeroModel } from './HeroModel';
import { Kinetic3DText } from './Kinetic3DText';
import { MarineSchool } from './MarineSchool';
import { PostEffects } from './PostEffects';
import { StudioLights } from './StudioLights';

const _darkBgColor = new THREE.Color('#050814');
const _lightBgColor = new THREE.Color('#F8FAFF');
const _blendedBg = new THREE.Color('#050814');

/**
 * Smoothly interpolates scene background & atmospheric fog between Obsidian Aurora (Dark)
 * and Luminous Pearl (Light) via THREE.MathUtils.damp inside useFrame.
 */
function ThemeAtmosphereController() {
  const { scene } = useThree();
  const smoothDark = useRef(useLabStore.getState().theme === 'dark' ? 1 : 0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { theme } = useLabStore.getState();
    smoothDark.current = THREE.MathUtils.damp(smoothDark.current, theme === 'dark' ? 1 : 0, 4.8, dt);

    _blendedBg.copy(_lightBgColor).lerp(_darkBgColor, smoothDark.current);

    if (scene.background instanceof THREE.Color) {
      scene.background.copy(_blendedBg);
    } else {
      scene.background = _blendedBg.clone();
    }

    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(_blendedBg);
    }
  });

  return <fog attach="fog" args={['#050814', 11, 30]} />;
}

function SceneWarmupSignal({ isMobile }: { isMobile: boolean }) {
  const { gl, scene, camera } = useThree();
  const framesRef = useRef(0);
  const compiledRef = useRef(false);
  const signaledRef = useRef(false);

  useFrame(() => {
    if (signaledRef.current) return;
    framesRef.current += 1;
    // Precompile mounted WebGL shaders once on Desktop during CinematicIntro;
    // skip synchronous full-scene gl.compile on iOS/mobile to avoid WebKit GPU watchdog spikes!
    if (!isMobile && !compiledRef.current && framesRef.current >= 2) {
      compiledRef.current = true;
      try {
        gl.compile(scene, camera);
      } catch {
        // Fallback safely if driver rejects ahead-of-time compile
      }
    }
    if (framesRef.current >= (isMobile ? 2 : 4)) {
      signaledRef.current = true;
      useLabStore.getState().setSceneReady(true);
    }
  });

  return null;
}

function DualThemeFallback() {
  const theme = useLabStore((s) => s.theme);

  useEffect(() => {
    useLabStore.getState().setSceneReady(true);
  }, []);

  const background =
    theme === 'dark'
      ? 'radial-gradient(circle at 20% 20%, #083344 0%, transparent 55%), radial-gradient(circle at 82% 28%, #1E1B4B 0%, transparent 52%), radial-gradient(circle at 52% 85%, #3B0764 0%, transparent 52%), #050814'
      : 'radial-gradient(circle at 20% 20%, #E0F2FE 0%, transparent 55%), radial-gradient(circle at 82% 28%, #EDE9FE 0%, transparent 52%), radial-gradient(circle at 52% 85%, #FCE7F3 0%, transparent 52%), #F8FAFF';

  return (
    <div
      className="fixed inset-0 z-0 h-screen w-screen overflow-hidden"
      style={{ background }}
      aria-hidden="true"
    />
  );
}

interface BoundaryProps {
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    useLabStore.getState().setSceneReady(true);
  }

  render() {
    if (this.state.hasError) {
      return <DualThemeFallback />;
    }
    return this.props.children;
  }
}

function detectMobileDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  return isIOS || isAndroid || window.innerWidth < 768;
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('experimental-webgl');
    if (gl && 'getExtension' in gl) {
      (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
    }
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function Scene() {
  // Detect mobile/iOS synchronously on first render so iPhone NEVER mounts Desktop FBOs then double-allocates!
  const [isMobile, setIsMobile] = useState(() => detectMobileDevice());
  const [webglSupported] = useState(() => detectWebGLSupport());
  const [contextLost, setContextLost] = useState(false);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const updateViewport = () => setIsMobile(detectMobileDevice());
    window.addEventListener('resize', updateViewport);
    return () => {
      window.removeEventListener('resize', updateViewport);
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  // Safe graceful fallback for In-App WebViews (Zalo / Messenger / LinkedIn) where WebGL is disabled
  if (!webglSupported) {
    return <DualThemeFallback />;
  }

  return (
    <WebGLErrorBoundary>
      {contextLost && <DualThemeFallback />}
      <div
        className={`fixed inset-0 z-0 h-screen w-screen overflow-hidden ${
          contextLost ? 'invisible' : ''
        }`}
        aria-hidden="true"
      >
        <Canvas
          dpr={isMobile ? [1, 1.25] : [1, 1.5]}
          performance={{ min: isMobile ? 0.65 : 0.75 }}
          camera={{ position: [1.32, 0.82, 1.5], fov: 68, near: 0.1, far: 60 }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const onLost = (event: Event) => {
              event.preventDefault();
              setContextLost(true);
            };
            const onRestored = () => {
              setContextLost(false);
            };
            canvas.addEventListener('webglcontextlost', onLost, false);
            canvas.addEventListener('webglcontextrestored', onRestored, false);
            cleanupRef.current = () => {
              canvas.removeEventListener('webglcontextlost', onLost, false);
              canvas.removeEventListener('webglcontextrestored', onRestored, false);
            };
          }}
          gl={{
            antialias: isMobile,
            powerPreference: isMobile ? 'default' : 'high-performance',
            alpha: false,
            toneMapping: isMobile ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping,
            toneMappingExposure: isMobile ? 1.05 : 1.0,
          }}
        >
          <color attach="background" args={['#050814']} />
          <ThemeAtmosphereController />
          <CameraRig isMobile={isMobile} />
          <AuroraPearlDome />
          <Suspense fallback={null}>
            <StudioLights isMobile={isMobile} />
            <DeepSeaWhalePod isMobile={isMobile} />
            <Kinetic3DText isMobile={isMobile} />
            <MarineSchool isMobile={isMobile} />
            <HeroModel isMobile={isMobile} />
            {!isMobile && <PostEffects isMobile={false} />}
            <SceneWarmupSignal isMobile={isMobile} />
          </Suspense>
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}

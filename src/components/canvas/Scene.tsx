import { Component, Suspense, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { PerformanceMonitor } from '@react-three/drei';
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

interface PerfDiagSnapshot {
  calls: number;
  triangles: number;
  dpr: number;
  lowQuality: boolean;
  fpsEstimate: number;
  useFrameAvgMs: number;
  useFrameMaxMs: number;
}

const _frameTimer = {
  t0: 0,
  sumMs: 0,
  maxMs: 0,
  samples: 0,
  lastAvgMs: 0,
  lastMaxMs: 0,
};

function UseFrameTimerStart() {
  useFrame(() => {
    _frameTimer.t0 = performance.now();
  });
  return null;
}

function UseFrameTimerEnd() {
  useFrame(() => {
    if (_frameTimer.t0 > 0) {
      const dtMs = performance.now() - _frameTimer.t0;
      _frameTimer.sumMs += dtMs;
      if (dtMs > _frameTimer.maxMs) _frameTimer.maxMs = dtMs;
      _frameTimer.samples += 1;
    }
  });
  return null;
}

declare global {
  interface Window {
    __PERF_DIAG__?: PerfDiagSnapshot;
  }
}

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

/**
 * Syncs native renderer toneMapping whenever PostEffects toggles dynamically in adaptive lowQuality mode,
 * publishes lightweight `window.__PERF_DIAG__` snapshots every 500ms, and enforces the <52 FPS adaptive guard.
 */
function AdaptivePerfGuard({
  lowQuality,
  onLowFps,
}: {
  lowQuality: boolean;
  onLowFps: () => void;
}) {
  const { gl } = useThree();
  const accumTime = useRef(0);
  const accumFrames = useRef(0);
  const below52Streak = useRef(0);

  useFrame((_, delta) => {
    accumTime.current += delta;
    accumFrames.current += 1;

    if (accumTime.current >= 0.5) {
      const fps = accumFrames.current / Math.max(0.001, accumTime.current);
      if (_frameTimer.samples > 0) {
        _frameTimer.lastAvgMs = _frameTimer.sumMs / _frameTimer.samples;
        _frameTimer.lastMaxMs = _frameTimer.maxMs;
        _frameTimer.sumMs = 0;
        _frameTimer.maxMs = 0;
        _frameTimer.samples = 0;
      }
      if (typeof window !== 'undefined') {
        window.__PERF_DIAG__ = {
          calls: gl.info.render.calls,
          triangles: gl.info.render.triangles,
          dpr: Number(gl.getPixelRatio().toFixed(2)),
          lowQuality,
          fpsEstimate: Number(fps.toFixed(1)),
          useFrameAvgMs: Number(_frameTimer.lastAvgMs.toFixed(3)),
          useFrameMaxMs: Number(_frameTimer.lastMaxMs.toFixed(3)),
        };
      }

      if (!lowQuality && fps < 52 && useLabStore.getState().introPhase === 'done') {
        below52Streak.current += 1;
        if (below52Streak.current >= 4) {
          below52Streak.current = 0;
          onLowFps();
        }
      } else {
        below52Streak.current = 0;
      }

      accumTime.current = 0;
      accumFrames.current = 0;
    }
  });

  return null;
}

function SceneWarmupSignal({ isMobile }: { isMobile: boolean }) {
  const { gl, scene, camera } = useThree();
  const framesRef = useRef(0);
  const compiledRef = useRef(false);
  const signaledRef = useRef(false);

  useFrame(() => {
    if (signaledRef.current) return;
    framesRef.current += 1;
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
  const [isMobile, setIsMobile] = useState(() => detectMobileDevice());
  const [webglSupported] = useState(() => detectWebGLSupport());
  const [contextLost, setContextLost] = useState(false);
  const [adaptiveDpr, setAdaptiveDpr] = useState<[number, number] | number>(() =>
    detectMobileDevice() ? [1, 1.2] : [1, 1.35]
  );
  const [lowQuality, setLowQuality] = useState(false);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const updateViewport = () => {
      const mob = detectMobileDevice();
      setIsMobile(mob);
      setAdaptiveDpr(mob ? [1, 1.2] : [1, 1.35]);
    };
    window.addEventListener('resize', updateViewport);
    return () => {
      window.removeEventListener('resize', updateViewport);
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  const handleDecline = useCallback(() => {
    setAdaptiveDpr(1);
    setLowQuality(true);
  }, []);

  const handleIncline = useCallback(() => {
    setAdaptiveDpr(isMobile ? [1, 1.2] : [1, 1.35]);
    setLowQuality(false);
  }, [isMobile]);

  if (!webglSupported) {
    return <DualThemeFallback />;
  }

  return (
    <WebGLErrorBoundary>
      {contextLost && <DualThemeFallback />}
      <div
        className={`pointer-events-none fixed inset-0 z-0 h-screen w-screen overflow-hidden ${
          contextLost ? 'invisible' : ''
        }`}
        aria-hidden="true"
      >
        <Canvas
          dpr={adaptiveDpr}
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
            antialias: true,
            stencil: false,
            powerPreference: isMobile ? 'default' : 'high-performance',
            alpha: false,
            toneMapping: isMobile ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping,
            toneMappingExposure: isMobile ? 1.05 : 1.0,
          }}
        >
          <color attach="background" args={['#050814']} />
          <UseFrameTimerStart />
          <PerformanceMonitor
            flipflops={2}
            bounds={(refreshrate) => [
              Math.min(52, refreshrate * 0.86),
              Math.min(58, refreshrate * 0.96),
            ]}
            onDecline={handleDecline}
            onIncline={handleIncline}
          />
          <AdaptivePerfGuard
            lowQuality={lowQuality}
            onLowFps={handleDecline}
          />
          <ThemeAtmosphereController />
          <CameraRig isMobile={isMobile} />
          <AuroraPearlDome />
          <Suspense fallback={null}>
            <StudioLights isMobile={isMobile} />
            <DeepSeaWhalePod isMobile={isMobile} />
            <Kinetic3DText isMobile={isMobile} />
            <MarineSchool isMobile={isMobile} />
            <HeroModel isMobile={isMobile} lowQuality={lowQuality} />
            {!isMobile && <PostEffects isMobile={false} lowQuality={lowQuality} />}
            <SceneWarmupSignal isMobile={isMobile} />
            <UseFrameTimerEnd />
          </Suspense>
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}

import { Component, Suspense, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useMotionPaused } from '../../lib/motion';
import { useLabStore } from '../../store/useLabStore';
import { AuroraPearlDome } from './AuroraPearlDome';
import { CameraRig } from './CameraRig';
import { DeepSeaWhalePod } from './DeepSeaWhalePod';
import { HeroModel } from './HeroModel';
import { Kinetic3DText } from './Kinetic3DText';
import { MarineSchool } from './MarineSchool';
import { PostEffects } from './PostEffects';
import { SceneFallback } from './SceneFallback';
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

declare global {
  interface Window {
    __PERF_DIAG__?: PerfDiagSnapshot;
  }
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

// Royal Sapphire Dark (#050A18) <-> Untouched Luminous Pearl Light (#F8FAFF)
const _darkBgColor = new THREE.Color('#050A18');
const _lightBgColor = new THREE.Color('#F8FAFF');
const _blendedBg = new THREE.Color('#050A18');

/**
 * Smoothly interpolates scene background & exponential `THREE.FogExp2` between
 * Royal Sapphire Dark (`#050A18`) and Untouched Luminous Pearl (`#F8FAFF`) via THREE.MathUtils.damp.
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

    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(_blendedBg);
      scene.fog.density = THREE.MathUtils.lerp(0.019, 0.025, smoothDark.current);
    }
  });

  return <fogExp2 attach="fog" args={['#050A18', 0.025]} />;
}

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
  const compileStartedRef = useRef(false);
  const compileFinishedRef = useRef(false);
  const signaledRef = useRef(false);

  useEffect(() => {
    if (compileStartedRef.current) return;
    compileStartedRef.current = true;

    // Pre-compile 100% of WebGL shaders & pipeline states upfront on BOTH Mobile & Desktop!
    const rendererWithAsync = gl as THREE.WebGLRenderer & {
      compileAsync?: (s: THREE.Object3D, c: THREE.Camera) => Promise<unknown>;
    };

    if (typeof rendererWithAsync.compileAsync === 'function') {
      void rendererWithAsync
        .compileAsync(scene, camera)
        .catch(() => {
          try {
            gl.compile(scene, camera);
          } catch {
            // Fallback safely if driver rejects ahead-of-time compile
          }
        })
        .finally(() => {
          compileFinishedRef.current = true;
        });
    } else {
      try {
        gl.compile(scene, camera);
      } catch {
        // Fallback safely if driver rejects ahead-of-time compile
      }
      compileFinishedRef.current = true;
    }
  }, [gl, scene, camera]);

  useFrame(() => {
    if (signaledRef.current) return;
    framesRef.current += 1;
    const minWarmFrames = isMobile ? 3 : 4;
    if ((compileFinishedRef.current && framesRef.current >= minWarmFrames) || framesRef.current >= 12) {
      signaledRef.current = true;
      useLabStore.getState().setSceneReady(true);
    }
  });

  return null;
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
      return <SceneFallback />;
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
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  return isIOS || isAndroid || coarsePointer || window.innerWidth <= 768;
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

const SETTLE_MS = 2200;

/**
 * While motion is paused the scene is a still picture. It may run briefly to reach that picture:
 * when it loads, and when the theme or the language changes what it shows.
 */
function useSettling(paused: boolean): boolean {
  const theme = useLabStore((s) => s.theme);
  const lang = useLabStore((s) => s.lang);
  const sceneReady = useLabStore((s) => s.sceneReady);
  const [settling, setSettling] = useState(true);
  const pausedRef = useRef(paused);

  useEffect(() => {
    const pressedPause = paused && !pausedRef.current;
    pausedRef.current = paused;
    // Pressing pause stops the scene at once, not after the settle time
    if (pressedPause) setSettling(false);
  }, [paused]);

  useEffect(() => {
    if (!sceneReady) return;
    setSettling(true);
    const id = window.setTimeout(() => setSettling(false), SETTLE_MS);
    return () => window.clearTimeout(id);
  }, [theme, lang, sceneReady]);

  return settling;
}

export function Scene() {
  const [isMobile, setIsMobile] = useState(() => detectMobileDevice());
  const [webglSupported] = useState(() => detectWebGLSupport());
  const [contextLost, setContextLost] = useState(false);
  const [adaptiveDpr, setAdaptiveDpr] = useState<[number, number] | number>(() =>
    detectMobileDevice() ? [1, 1.2] : [1, 1.35]
  );
  const [lowQuality, setLowQuality] = useState(false);
  const motionPaused = useMotionPaused();
  const settling = useSettling(motionPaused);
  const still = motionPaused && !settling;
  const stillRef = useRef(still);
  stillRef.current = still;
  const cleanupRef = useRef<(() => void) | null>(null);
  const lastWidthRef = useRef<number>(typeof window !== 'undefined' ? window.innerWidth : 1440);

  useEffect(() => {
    const updateViewport = () => {
      // Ignore mobile URL-bar height-only resize oscillations!
      if (window.innerWidth <= 768 && Math.abs(window.innerWidth - lastWidthRef.current) < 2) {
        return;
      }
      lastWidthRef.current = window.innerWidth;
      const mob = detectMobileDevice();
      setIsMobile(mob);
      setAdaptiveDpr(mob ? [1, 1.2] : [1, 1.35]);
    };
    window.addEventListener('resize', updateViewport, { passive: true });
    return () => {
      window.removeEventListener('resize', updateViewport);
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  const handleDecline = useCallback(() => {
    // Never trigger FBO resize during CinematicIntro shader warm-up; step down cleanly once if needed
    if (useLabStore.getState().introPhase !== 'done') return;
    // A paused scene draws no frames on purpose; that is not a slow machine
    if (stillRef.current) return;
    setAdaptiveDpr(1);
    setLowQuality(true);
  }, []);

  if (!webglSupported) {
    return <SceneFallback />;
  }

  return (
    <WebGLErrorBoundary>
      {contextLost && <SceneFallback />}
      <div
        className={`canvas-viewport-fixed pointer-events-none fixed inset-x-0 top-0 z-0 w-screen overflow-hidden ${
          contextLost ? 'invisible' : ''
        }`}
        aria-hidden="true"
      >
        <Canvas
          dpr={adaptiveDpr}
          frameloop={still ? 'demand' : 'always'}
          resize={{ scroll: false, debounce: { scroll: 0, resize: 300 } }}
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
            antialias: !isMobile,
            stencil: false,
            powerPreference: 'high-performance',
            alpha: false,
            toneMapping: isMobile ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping,
            toneMappingExposure: isMobile ? 1.05 : 1.0,
          }}
        >
          <color attach="background" args={['#050A18']} />
          <UseFrameTimerStart />
          <PerformanceMonitor
            flipflops={1}
            ms={500}
            iterations={8}
            bounds={() => [48, 60]}
            onDecline={handleDecline}
          />
          <AdaptivePerfGuard lowQuality={lowQuality} onLowFps={handleDecline} />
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

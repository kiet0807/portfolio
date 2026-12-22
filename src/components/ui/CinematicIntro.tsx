import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { oceanAmbience } from '../../audio/oceanAmbience';
import { setSmoothScrollLocked } from '../../lib/smoothScroll';
import { useLabStore } from '../../store/useLabStore';
import { KaiLogo } from './KaiLogo';

const RING_RADIUS = 136;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function getStatusLine(pct: number): string {
  if (pct < 38) return 'CALIBRATING SHADERS';
  if (pct < 78) return 'AWAKENING MARINE SHOAL';
  return 'KAI / LABS READY';
}

/**
 * 3-Phase Cinematic Spatial Intro (~3.0s):
 *  - Phase 1 (0.0s – 1.45s): Deep obsidian #03050C + counter-rotating concentric SVG precision reticles
 *    + nonlinear kinetic counter 00 -> 100 with chromatic RGB velocity split + status ticker.
 *  - Phase 2 (1.45s – 2.25s): Reticle optical lock + prismatic light flare sweep + GSAP expo.inOut
 *    geometric two-leaf shutter split revealing the luminous 3D cosmos.
 *  - Phase 3 (1.58s – 3.05s): Coupled directly with CameraRig Hyper-Dolly Pullback (z: 1.5 -> 5.4,
 *    fov: 68 -> 44), FlowCreature bell burst, masked Hero reveal, and LeftSpatialNav cascade.
 */
export function CinematicIntro() {
  const introPhase = useLabStore((s) => s.introPhase);
  const introReplayTick = useLabStore((s) => s.introReplayTick);
  const setIntroPhase = useLabStore((s) => s.setIntroPhase);
  const skipIntro = useLabStore((s) => s.skipIntro);

  const [count, setCount] = useState(0);
  const [rgbShift, setRgbShift] = useState(0);
  const [locked, setLocked] = useState(false);

  const topShutterRef = useRef<HTMLDivElement>(null);
  const bottomShutterRef = useRef<HTMLDivElement>(null);
  const flareRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (introPhase === 'done') return;

    // Respect reduced motion cleanly
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setSmoothScrollLocked(false);
      skipIntro();
      return;
    }

    setSmoothScrollLocked(true);
    setCount(0);
    setRgbShift(0);
    setLocked(false);

    // Reset pure-transform shutter & flare states on replay
    if (topShutterRef.current) {
      gsap.set(topShutterRef.current, { yPercent: 0, force3D: true });
    }
    if (bottomShutterRef.current) {
      gsap.set(bottomShutterRef.current, { yPercent: 0, force3D: true });
    }
    if (flareRef.current) {
      gsap.set(flareRef.current, { scaleX: 0, opacity: 0 });
    }
    if (hudRef.current) {
      gsap.set(hudRef.current, { opacity: 1, scale: 1 });
    }

    let cancelled = false;
    let rafId = 0;
    let shutterTl: gsap.core.Timeline | null = null;
    const startAt = performance.now();
    const PHASE1_MS = 1420;
    let prevValue = 0;

    const triggerShutterSplit = () => {
      if (cancelled) return;
      setLocked(true);
      setRgbShift(0);
      setIntroPhase('shutter');

      shutterTl = gsap.timeline({
        onComplete: () => {
          if (cancelled) return;
          setSmoothScrollLocked(false);
          setIntroPhase('done');
        },
      });

      // Prismatic light flare sweep along the horizontal shutter seam
      if (flareRef.current) {
        shutterTl.to(
          flareRef.current,
          {
            scaleX: 1.15,
            opacity: 1,
            duration: 0.24,
            ease: 'power3.out',
          },
          0
        );
        shutterTl.to(
          flareRef.current,
          {
            scaleX: 1.4,
            opacity: 0,
            duration: 0.42,
            ease: 'power2.in',
          },
          0.22
        );
      }

      // Fade optical lock reticle inward as beam fires
      if (hudRef.current) {
        shutterTl.to(
          hudRef.current,
          {
            opacity: 0,
            scale: 1.09,
            duration: 0.3,
            ease: 'power3.in',
          },
          0.08
        );
      }

      // Engage Phase 3 Hyper-Dolly Pullback right as shutters start splitting!
      shutterTl.call(
        () => {
          if (!cancelled) {
            setIntroPhase('dolly');
          }
        },
        undefined,
        0.16
      );

      // Two-leaf Geometric Shutter Split via pure GPU translate3d (`yPercent`, zero clip-path repaint!)
      if (topShutterRef.current && bottomShutterRef.current) {
        shutterTl.to(
          topShutterRef.current,
          {
            yPercent: -102,
            force3D: true,
            duration: 0.78,
            ease: 'expo.inOut',
          },
          0.16
        );
        shutterTl.to(
          bottomShutterRef.current,
          {
            yPercent: 102,
            force3D: true,
            duration: 0.78,
            ease: 'expo.inOut',
          },
          0.16
        );
      }

      // Unlock Lenis smoothly once shutter clears while Hyper-Dolly glides to rest (~3.0s total)
      shutterTl.call(
        () => {
          if (!cancelled) setSmoothScrollLocked(false);
        },
        undefined,
        0.88
      );

      // Hold clean timeline tail until ~3.0s mark so dolly phase completes cleanly
      shutterTl.to({}, { duration: 0.65 });
    };

    const tickCounter = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startAt;
      const t = Math.min(1, elapsed / PHASE1_MS);

      // Nonlinear S-curve acceleration: slow ignition -> rapid peak sweep -> crisp optical lock
      const eased =
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      const rawVal = Math.min(100, Math.round(eased * 100));
      const velocity = Math.abs(rawVal - prevValue);
      prevValue = rawVal;

      setCount(rawVal);
      setRgbShift(Math.min(5.5, velocity * 1.15));

      const ready = useLabStore.getState().sceneReady || elapsed > 1800;
      if (t < 1 || !ready) {
        rafId = window.requestAnimationFrame(tickCounter);
      } else {
        setCount(100);
        triggerShutterSplit();
      }
    };

    rafId = window.requestAnimationFrame(tickCounter);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter') {
        cancelled = true;
        window.cancelAnimationFrame(rafId);
        shutterTl?.kill();
        if (useLabStore.getState().audioEnabled) {
          oceanAmbience.unlockAndPlay();
        }
        setSmoothScrollLocked(false);
        skipIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      shutterTl?.kill();
      window.removeEventListener('keydown', onKeyDown);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Phase changes inside the timeline must not restart it.
  }, [introReplayTick, setIntroPhase, skipIntro]);

  if (introPhase === 'done') return null;

  const isOverlayInteractive = introPhase === 'loading' || introPhase === 'shutter';
  const progressOffset = RING_CIRCUMFERENCE * (1 - count / 100);
  const formattedCount = String(count).padStart(2, '0');
  const statusLine = getStatusLine(count);

  const handleSkip = () => {
    if (useLabStore.getState().audioEnabled) {
      oceanAmbience.unlockAndPlay();
    }
    setSmoothScrollLocked(false);
    skipIntro();
  };

  return (
    <div
      aria-label="Cinematic spatial intro"
      className={`fixed inset-0 z-[100] overflow-hidden ${
        isOverlayInteractive ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      {/* Top Geometric Shutter Leaf */}
      <div
        ref={topShutterRef}
        className="absolute inset-x-0 top-0 h-1/2 bg-[#050A18]"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 85% 90% at 50% 100%, rgba(37,99,235,0.28) 0%, rgba(12,25,58,0.44) 48%, rgba(5,10,24,0.98) 82%)',
        }}
      >
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#7DD3FC]/45 to-transparent" />
      </div>

      {/* Bottom Geometric Shutter Leaf */}
      <div
        ref={bottomShutterRef}
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[#050A18]"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 85% 90% at 50% 0%, rgba(56,189,248,0.18) 0%, rgba(12,25,58,0.42) 45%, rgba(5,10,24,0.98) 82%)',
        }}
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#60A5FA]/40 to-transparent" />
      </div>

      {/* Prismatic Horizontal Light Sweep Beam (Phase 2) */}
      <div
        ref={flareRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 z-20 h-[3px] -translate-y-1/2 origin-center bg-gradient-to-r from-transparent via-[#E0F2FE] to-transparent shadow-[0_0_28px_6px_rgba(125,211,252,0.85),0_0_64px_14px_rgba(59,130,246,0.55)]"
        style={{ opacity: 0, transform: 'translateY(-50%) scaleX(0)' }}
      />

      {/* Centered Concentric Optical Reticles & Kinetic Counter HUD (Phase 1) */}
      <div
        ref={hudRef}
        className="relative z-10 flex h-full w-full flex-col items-center justify-center px-6"
      >
        {/* Top Pure Vector Brand Emblem */}
        <div className="absolute top-7 flex items-center gap-3 font-mono text-[11px] font-semibold uppercase tracking-[0.26em] text-[#9AA8C2]">
          <KaiLogo tone="light" className="h-5 w-auto" ariaLabel="Kai" />
          <span className="h-3.5 w-px bg-[#EAD4AA]/35" aria-hidden="true" />
          <span>SPATIAL ENGINE</span>
        </div>

        {/* Concentric Precision Optical Reticles + Kinetic Counter */}
        <div className="relative flex h-[310px] w-[310px] items-center justify-center sm:h-[390px] sm:w-[390px]">
          {/* Outer Graduated Degree Compass Ring (CW Rotation) */}
          <svg
            viewBox="0 0 360 360"
            className="animate-reticle-cw absolute inset-0 h-full w-full"
            fill="none"
          >
            <circle
              cx="180"
              cy="180"
              r="168"
              stroke="rgba(148, 172, 214, 0.18)"
              strokeWidth="1"
              strokeDasharray="2 7"
            />
            {Array.from({ length: 36 }).map((_, idx) => {
              const deg = idx * 10;
              const major = idx % 9 === 0;
              return (
                <line
                  key={deg}
                  x1="180"
                  y1={major ? 8 : 14}
                  x2="180"
                  y2={major ? 22 : 20}
                  stroke={major ? '#EAD4AA' : 'rgba(148,172,214,0.32)'}
                  strokeWidth={major ? 1.8 : 1}
                  transform={`rotate(${deg} 180 180)`}
                />
              );
            })}
          </svg>

          {/* Middle Counter-Rotating Optical Aperture Arc (CCW Rotation) */}
          <svg
            viewBox="0 0 360 360"
            className="animate-reticle-ccw absolute inset-0 h-full w-full"
            fill="none"
          >
            <circle
              cx="180"
              cy="180"
              r="148"
              stroke="rgba(96, 165, 250, 0.30)"
              strokeWidth="1.2"
              strokeDasharray="44 18 12 18"
            />
            <circle
              cx="180"
              cy="180"
              r="116"
              stroke="rgba(234, 212, 170, 0.24)"
              strokeWidth="1"
              strokeDasharray="18 28"
            />
          </svg>

          {/* Real-Time Progress Lock Ring */}
          <svg viewBox="0 0 360 360" className="absolute inset-0 h-full w-full -rotate-90" fill="none">
            <defs>
              <linearGradient id="intro-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#60A5FA" />
                <stop offset="52%" stopColor="#EAD4AA" />
                <stop offset="100%" stopColor="#F6EAD5" />
              </linearGradient>
            </defs>
            <circle
              cx="180"
              cy="180"
              r={RING_RADIUS}
              stroke="rgba(148,172,214,0.10)"
              strokeWidth="2.5"
            />
            <circle
              cx="180"
              cy="180"
              r={RING_RADIUS}
              stroke="url(#intro-ring-grad)"
              strokeWidth={locked ? '3.5' : '2.5'}
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={progressOffset}
              style={{
                filter: 'drop-shadow(0 0 10px rgba(234, 212, 170, 0.65))',
              }}
            />
          </svg>

          {/* Optical Lock Corner Brackets */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-12 transition-transform duration-300 ${
              locked ? 'scale-90 opacity-100' : 'scale-100 opacity-60'
            }`}
          >
            <span className="absolute left-0 top-0 h-4 w-4 border-l-2 border-t-2 border-[#EAD4AA]" />
            <span className="absolute right-0 top-0 h-4 w-4 border-r-2 border-t-2 border-[#EAD4AA]" />
            <span className="absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2 border-[#60A5FA]" />
            <span className="absolute bottom-0 right-0 h-4 w-4 border-b-2 border-r-2 border-[#60A5FA]" />
          </div>

          {/* Giant Nonlinear Kinetic Counter with Chromatic Sapphire/Champagne Velocity Split */}
          <div className="relative flex flex-col items-center">
            <div className="relative select-none font-counter text-7xl font-extrabold leading-none tracking-[-0.04em] tabular-nums sm:text-8xl md:text-[106px]">
              {/* Sapphire split ghost */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 text-[#60A5FA]/70 mix-blend-screen"
                style={{ transform: `translate3d(${(-rgbShift).toFixed(1)}px, 0, 0)` }}
              >
                {formattedCount}
              </span>
              {/* Champagne split ghost */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 text-[#EAD4AA]/75 mix-blend-screen"
                style={{ transform: `translate3d(${rgbShift.toFixed(1)}px, 0, 0)` }}
              >
                {formattedCount}
              </span>
              {/* Crisp Warm Ivory core */}
              <span className="relative text-[#FAF7F2]">{formattedCount}</span>
            </div>

            <span className="mt-3 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[#EBD8B7]">
              {statusLine}
            </span>
          </div>
        </div>

        {/* Bottom-Right Subtle Skip Control */}
        <button
          type="button"
          data-no-hold="true"
          onClick={handleSkip}
          className="absolute bottom-7 right-7 rounded-full border border-[#EAD4AA]/22 bg-[#091124]/88 px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F3EDE2] transition-colors hover:border-[#EAD4AA]/60 hover:text-[#EAD4AA] md:backdrop-blur-md"
        >
          [ SKIP INTRO ↵ ]
        </button>
      </div>
    </div>
  );
}

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useMotionPaused } from '../../lib/motion';
import { useLabStore } from '../../store/useLabStore';

/**
 * Dual-Theme Luminous Cyan/Indigo Precision Reticle Cursor.
 * Zero React re-renders & strict dirty-checking: writes ZERO DOM/SVG attributes when stationary
 * (eliminates per-frame RecalcStyle & SVG Layout thrashing).
 */
export function LabCursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const progressArcRef = useRef<SVGCircleElement>(null);

  const motionPaused = useMotionPaused();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!finePointer.matches || motionPaused) return;

    let visible = false;
    let x = -120;
    let y = -120;
    let targetX = -120;
    let targetY = -120;
    let holdCharge = 0;
    let activeTag = '';
    let isPointerInteractive = false;

    // Dirty-check caches — ZERO DOM writes unless a value actually changed!
    let prevOpacity = '';
    let prevTransform = '';
    let prevMode = 'idle';
    let prevText = '';
    let prevDashOffset = '';
    let prevArcOpacity = '0';

    const circumference = 2 * Math.PI * 22;

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      targetX = event.clientX;
      targetY = event.clientY;
      if (!visible) {
        x = targetX;
        y = targetY;
        visible = true;
      }

      const el = event.target as HTMLElement | null;
      const tagged = el?.closest<HTMLElement>('[data-cursor]');
      activeTag = tagged?.dataset.cursor ?? '';
      isPointerInteractive = Boolean(
        activeTag || el?.closest('a, button, input, [role="button"]')
      );
    };

    const onPointerLeave = () => {
      visible = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);

    const tick = (_time: number, deltaMs: number) => {
      const dt = Math.min(deltaMs / 1000, 0.05);

      const { isHolding, preloaderDone } = useLabStore.getState();
      const show = visible && preloaderDone;

      // Fast-path exit when cursor is hidden and completely settled
      if (!show && prevOpacity === '0' && holdCharge < 0.001) return;

      const ease = 1 - Math.exp(-16 * dt);
      const dx = targetX - x;
      const dy = targetY - y;
      if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) {
        x += dx * ease;
        y += dy * ease;
      } else {
        x = targetX;
        y = targetY;
      }

      const targetCharge = isHolding ? 1 : 0;
      if (Math.abs(targetCharge - holdCharge) > 0.0005) {
        holdCharge += (targetCharge - holdCharge) * (1 - Math.exp((isHolding ? -2.4 : -8) * dt));
      } else {
        holdCharge = targetCharge;
      }

      const ring = ringRef.current;
      if (ring) {
        const hasBadge = Boolean(activeTag) && !isHolding;
        const scale = isHolding ? 1.32 : hasBadge ? 1.85 : isPointerInteractive ? 1.24 : 1;

        const nextOpacity = show ? '1' : '0';
        if (nextOpacity !== prevOpacity) {
          prevOpacity = nextOpacity;
          ring.style.opacity = nextOpacity;
        }

        const nextTransform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
        if (nextTransform !== prevTransform) {
          prevTransform = nextTransform;
          ring.style.transform = nextTransform;
        }

        const nextMode = isHolding
          ? 'holding'
          : hasBadge
            ? 'badge'
            : isPointerInteractive
              ? 'interactive'
              : 'idle';
        if (nextMode !== prevMode) {
          prevMode = nextMode;
          ring.dataset.mode = nextMode;
        }
      }

      if (labelRef.current) {
        const nextText = isHolding ? '' : activeTag;
        if (nextText !== prevText) {
          prevText = nextText;
          labelRef.current.textContent = nextText;
        }
      }

      if (progressArcRef.current) {
        const nextArcOpacity = holdCharge > 0.02 ? '1' : '0';
        if (nextArcOpacity !== prevArcOpacity) {
          prevArcOpacity = nextArcOpacity;
          progressArcRef.current.style.opacity = nextArcOpacity;
        }
        if (holdCharge > 0.005 || prevDashOffset === '') {
          const dashOffset = (circumference * (1 - Math.max(0, Math.min(1, holdCharge)))).toFixed(2);
          if (dashOffset !== prevDashOffset) {
            prevDashOffset = dashOffset;
            progressArcRef.current.style.strokeDashoffset = dashOffset;
          }
        }
      }
    };

    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
    };
  }, [motionPaused]);

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      data-mode="idle"
      className="pointer-events-none fixed left-0 top-0 z-[70] hidden h-7 w-7 items-center justify-center rounded-full border border-pearl-cyan/45 opacity-0 transition-[background-color,border-color,opacity] duration-200 will-change-transform data-[mode=badge]:border-pearl-cyan/70 data-[mode=badge]:bg-pearl-bg/95 data-[mode=badge]:shadow-[0_8px_20px_-4px_var(--accent-glow-soft)] data-[mode=holding]:border-pearl-cyan data-[mode=holding]:bg-pearl-indigo/15 data-[mode=interactive]:border-pearl-cyan/75 lg:flex"
      style={{ transform: 'translate3d(-120px, -120px, 0)' }}
    >
      <svg
        className="absolute inset-0 h-full w-full -rotate-90"
        viewBox="0 0 48 48"
        fill="none"
      >
        <defs>
          <linearGradient id="cursor-charge-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgb(var(--c-indigo))" />
            <stop offset="100%" stopColor="rgb(var(--c-cyan))" />
          </linearGradient>
        </defs>
        <circle
          ref={progressArcRef}
          cx="24"
          cy="24"
          r="22"
          stroke="url(#cursor-charge-grad)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={(2 * Math.PI * 22).toFixed(2)}
          strokeDashoffset={(2 * Math.PI * 22).toFixed(2)}
          style={{ opacity: 0 }}
        />
      </svg>

      <span
        ref={labelRef}
        className="scale-[0.55] font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-pearl-cyan"
      />
    </div>
  );
}

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useLabStore } from '../../store/useLabStore';

/**
 * Dual-Theme Luminous Cyan/Indigo Precision Reticle Cursor.
 * Zero React re-renders: piggybacks on GSAP's single unified ticker (no extra requestAnimationFrame loop).
 */
export function LabCursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const progressArcRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reducedMotion.matches) return;

    let visible = false;
    let x = -120;
    let y = -120;
    let targetX = -120;
    let targetY = -120;
    let holdCharge = 0;
    let activeTag = '';
    let isPointerInteractive = false;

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

      const ease = 1 - Math.exp(-16 * dt);
      x += (targetX - x) * ease;
      y += (targetY - y) * ease;

      const targetCharge = isHolding ? 1 : 0;
      holdCharge += (targetCharge - holdCharge) * (1 - Math.exp((isHolding ? -2.4 : -8) * dt));

      const ring = ringRef.current;
      if (ring) {
        const hasBadge = Boolean(activeTag) && !isHolding;
        const scale = isHolding ? 1.32 : hasBadge ? 1.85 : isPointerInteractive ? 1.24 : 1;

        ring.style.opacity = show ? '1' : '0';
        ring.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
        ring.dataset.mode = isHolding
          ? 'holding'
          : hasBadge
            ? 'badge'
            : isPointerInteractive
              ? 'interactive'
              : 'idle';
      }

      if (labelRef.current) {
        const nextText = isHolding ? '' : activeTag;
        if (labelRef.current.textContent !== nextText) {
          labelRef.current.textContent = nextText;
        }
      }

      if (progressArcRef.current) {
        const dashOffset = circumference * (1 - Math.max(0, Math.min(1, holdCharge)));
        progressArcRef.current.style.strokeDashoffset = dashOffset.toFixed(2);
        progressArcRef.current.style.opacity = holdCharge > 0.02 ? '1' : '0';
      }
    };

    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
    };
  }, []);

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      data-mode="idle"
      className="pointer-events-none fixed left-0 top-0 z-[70] hidden h-7 w-7 items-center justify-center rounded-full border border-pearl-cyan/45 opacity-0 transition-[background-color,border-color,opacity] duration-200 will-change-transform data-[mode=badge]:border-pearl-cyan/70 data-[mode=badge]:bg-pearl-bg/90 data-[mode=badge]:shadow-[0_8px_20px_-4px_rgba(56,189,248,0.35)] data-[mode=badge]:backdrop-blur-md data-[mode=holding]:border-pearl-cyan data-[mode=holding]:bg-pearl-indigo/15 data-[mode=interactive]:border-pearl-cyan/75 lg:flex"
      style={{ transform: 'translate3d(-120px, -120px, 0)' }}
    >
      <svg
        className="absolute inset-0 h-full w-full -rotate-90"
        viewBox="0 0 48 48"
        fill="none"
      >
        <defs>
          <linearGradient id="cursor-charge-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#818CF8" />
            <stop offset="100%" stopColor="#38BDF8" />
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

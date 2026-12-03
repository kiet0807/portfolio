import type { ReactNode } from 'react';

export type RevealDirection = 'left' | 'right' | 'center';
export type RevealMode = 'full' | 'hero-exit' | 'enter-only';
export type RevealWeight = 'standard' | 'large';

interface ScrollViewportRevealProps {
  children: ReactNode;
  direction?: RevealDirection;
  staggerIndex?: number;
  mode?: RevealMode;
  weight?: RevealWeight;
  className?: string;
}

/**
 * ScrollViewportReveal — Strict 2-layer DOM boundary for 120fps deep-water GSAP ScrollTrigger:
 *  - Outer `.gsap-reveal-slot`: static layout cell & ScrollTrigger anchor (never transformed).
 *  - Inner `.gsap-reveal-wrapper`: pure GPU `transform` & `opacity` target owned exclusively by GSAP
 *    (`transition: none !important`, zero Tailwind hover conflict).
 *  - `weight="large"` uses ultra-fluid `scrub: 1.75` (Bento / Featured Works); default uses `scrub: 1.55`.
 */
export function ScrollViewportReveal({
  children,
  direction = 'center',
  staggerIndex = 0,
  mode = 'full',
  weight = 'standard',
  className = '',
}: ScrollViewportRevealProps) {
  return (
    <div
      data-scroll-reveal-slot="true"
      data-reveal-dir={direction}
      data-reveal-stagger={staggerIndex}
      data-reveal-mode={mode}
      data-reveal-weight={weight}
      className={`gsap-reveal-slot ${className}`.trim()}
    >
      <div className="gsap-reveal-wrapper h-full w-full">{children}</div>
    </div>
  );
}

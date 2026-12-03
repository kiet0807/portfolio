import type React from 'react';

/**
 * rAF-coalesced, Zero-React-re-render pointer handlers for VisionOS Cursor-Tracking Spotlight Border
 * + optional 3D Perspective Card Tilt (`--spot-x`, `--spot-y`, `--spot-o`, `--tilt-rx`, `--tilt-ry`).
 * Coalescing via requestAnimationFrame caps style writes cleanly to 1 per display refresh frame
 * even on 1000Hz high-polling mice.
 */
export function createSpotlightHandlers(maxTiltDeg = 0) {
  let rafId = 0;
  let pendingEl: HTMLElement | null = null;
  let pendingX = 0;
  let pendingY = 0;

  const flush = () => {
    rafId = 0;
    const el = pendingEl;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const x = pendingX - rect.left;
    const y = pendingY - rect.top;
    el.style.setProperty('--spot-x', `${x.toFixed(1)}px`);
    el.style.setProperty('--spot-y', `${y.toFixed(1)}px`);
    el.style.setProperty('--spot-o', '1');

    if (
      maxTiltDeg > 0 &&
      typeof window !== 'undefined' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const nx = (x / rect.width - 0.5) * 2;
      const ny = (y / rect.height - 0.5) * 2;
      el.style.setProperty('--tilt-rx', `${(-ny * maxTiltDeg).toFixed(2)}deg`);
      el.style.setProperty('--tilt-ry', `${(nx * maxTiltDeg).toFixed(2)}deg`);
    }
  };

  const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse') return;
    pendingEl = event.currentTarget;
    pendingX = event.clientX;
    pendingY = event.clientY;
    if (!rafId) {
      rafId = window.requestAnimationFrame(flush);
    }
  };

  const onPointerLeave = (event: React.PointerEvent<HTMLElement>) => {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    const el = event.currentTarget;
    pendingEl = null;
    el.style.setProperty('--spot-o', '0');
    if (maxTiltDeg > 0) {
      el.style.setProperty('--tilt-rx', '0deg');
      el.style.setProperty('--tilt-ry', '0deg');
    }
  };

  return { onPointerMove, onPointerLeave };
}

/**
 * rAF-coalesced Magnetic Hover button displacement (`translate3d` GPU compositor only).
 */
export function createMagneticHandlers(strengthPx = 9) {
  let rafId = 0;
  let pendingEl: HTMLElement | null = null;
  let pendingX = 0;
  let pendingY = 0;

  const flush = () => {
    rafId = 0;
    const el = pendingEl;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dx = ((pendingX - rect.left) / rect.width - 0.5) * 2 * strengthPx;
    const dy = ((pendingY - rect.top) / rect.height - 0.5) * 2 * strengthPx;
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  };

  const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse') return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    pendingEl = event.currentTarget;
    pendingX = event.clientX;
    pendingY = event.clientY;
    if (!rafId) {
      rafId = window.requestAnimationFrame(flush);
    }
  };

  const onPointerLeave = (event: React.PointerEvent<HTMLElement>) => {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    pendingEl = null;
    event.currentTarget.style.transform = 'translate3d(0px, 0px, 0)';
  };

  return { onPointerMove, onPointerLeave };
}

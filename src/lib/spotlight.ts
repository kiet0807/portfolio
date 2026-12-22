import type React from 'react';
import { useLabStore } from '../store/useLabStore';

/**
 * rAF-coalesced, Zero-React-re-render pointer handlers for VisionOS Cursor-Tracking Spotlight Border
 * (`--spot-x`, `--spot-y`, `--spot-o`). Skips forced layout reads during rapid scrolling so scrolling
 * stays 100% layout-thrash-free.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- Existing callers still pass a tilt value, while the spotlight only tracks position.
export function createSpotlightHandlers(_maxTiltDeg = 0) {
  let rafId = 0;
  let pendingEl: HTMLElement | null = null;
  let pendingX = 0;
  let pendingY = 0;

  const flush = () => {
    rafId = 0;
    const el = pendingEl;
    if (!el) return;
    // Skip forced getBoundingClientRect() reflow while user is actively fast-scrolling!
    if (Math.abs(useLabStore.getState().scrollVelocity) > 2.2) return;

    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const x = pendingX - rect.left;
    const y = pendingY - rect.top;
    el.style.setProperty('--spot-x', `${x.toFixed(1)}px`);
    el.style.setProperty('--spot-y', `${y.toFixed(1)}px`);
    el.style.setProperty('--spot-o', '1');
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
    if (Math.abs(useLabStore.getState().scrollVelocity) > 2.2) return;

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

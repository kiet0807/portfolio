import { useSyncExternalStore } from 'react';

/**
 * "Pause motion": the site's own switch for everything that moves by itself (WCAG 2.2.2).
 * The visitor's choice wins; without one, the system's "reduce motion" setting decides.
 * The state lives on `<html data-motion="paused">`: CSS reads the attribute, and the parts
 * that run in JavaScript (3D scene, intro, scroll reveals) read it through this module.
 */

const STORAGE_KEY = 'kai-lab-motion';
const EVENT = 'kai:motion';

type MotionChoice = 'paused' | 'running';

function readChoice(): MotionChoice | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === 'paused' || raw === 'running' ? raw : null;
  } catch {
    return null;
  }
}

function reduceQuery(): MediaQueryList | null {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
}

export function isMotionPaused(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.motion === 'paused';
}

function apply(paused: boolean): void {
  if (paused === isMotionPaused()) return;
  if (paused) document.documentElement.dataset.motion = 'paused';
  else delete document.documentElement.dataset.motion;
  window.dispatchEvent(new Event(EVENT));
}

export function setMotionPaused(paused: boolean): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, paused ? 'paused' : 'running');
  } catch {
    // The choice still holds for this visit when storage is blocked.
  }
  apply(paused);
}

/** Call once before the first render, so nothing starts moving and then stops. */
export function initMotion(): void {
  const query = reduceQuery();
  const sync = () => {
    const choice = readChoice();
    apply(choice ? choice === 'paused' : (query?.matches ?? false));
  };
  sync();
  query?.addEventListener?.('change', sync);
}

export function subscribeMotion(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

export function useMotionPaused(): boolean {
  return useSyncExternalStore(subscribeMotion, isMotionPaused, () => false);
}

// @vitest-environment jsdom

import { beforeEach, expect, it, vi } from 'vitest';
import { initMotion, isMotionPaused, setMotionPaused, subscribeMotion } from '../lib/motion';

function systemReducesMotion(matches: boolean) {
  window.matchMedia = vi.fn(() => ({ matches, addEventListener: vi.fn() })) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.motion;
});

it('follows the system setting until the visitor chooses', () => {
  systemReducesMotion(true);
  initMotion();
  expect(isMotionPaused()).toBe(true);

  setMotionPaused(false);
  initMotion();
  expect(isMotionPaused()).toBe(false);
});

it('remembers a pause and tells listeners once per change', () => {
  systemReducesMotion(false);
  const onChange = vi.fn();
  const stop = subscribeMotion(onChange);
  setMotionPaused(true);
  setMotionPaused(true);
  stop();
  expect(onChange).toHaveBeenCalledTimes(1);

  delete document.documentElement.dataset.motion;
  initMotion();
  expect(isMotionPaused()).toBe(true);
});

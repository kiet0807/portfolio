// @vitest-environment jsdom

import { beforeEach, expect, it, vi } from 'vitest';

const KEY = 'kai-lab-audio-muted';

async function soundOnArrival(): Promise<boolean> {
  vi.resetModules();
  const { useLabStore } = await import('../store/useLabStore');
  return useLabStore.getState().audioEnabled;
}

beforeEach(() => window.localStorage.clear());

it('is silent for a first visit, and after the visitor muted it', async () => {
  expect(await soundOnArrival()).toBe(false);
  window.localStorage.setItem(KEY, '1');
  expect(await soundOnArrival()).toBe(false);
});

it('stays on for a visitor who turned it on before', async () => {
  window.localStorage.setItem(KEY, '0');
  expect(await soundOnArrival()).toBe(true);
});

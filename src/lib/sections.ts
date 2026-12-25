import { useSyncExternalStore } from 'react';
import type { SectionId } from '../store/useLabStore';

export const COMPACT_MEDIA_QUERY = '(max-width: 1023px)';

export interface SpatialSectionSpec {
  readonly id: SectionId;
  readonly en: string;
  readonly vi: string;
}

export interface OrderedSectionSpec extends SpatialSectionSpec {
  readonly index: string;
}

/** Desktop preserves the original editorial sequence and choreography rhythm. */
export const DESKTOP_SECTION_SPECS: readonly SpatialSectionSpec[] = [
  { id: 'hero', en: 'Hero', vi: 'Mở đầu' },
  { id: 'about', en: 'About', vi: 'Hồ sơ' },
  { id: 'ai', en: 'AI flow', vi: 'Quy trình AI' },
  { id: 'works', en: 'Works', vi: 'Dự án' },
  { id: 'studio', en: 'Ocean lab', vi: 'Lab đại dương' },
  { id: 'career', en: 'Career', vi: 'Kinh nghiệm' },
  { id: 'writing', en: 'Writing', vi: 'Bài viết' },
  { id: 'contact', en: 'Contact', vi: 'Liên hệ' },
];

/**
 * Compact viewports (`< 1024px`) surface Selected Works immediately after Hero so the
 * first project arrives well inside the first 3 screens, followed by Career and AI Flow.
 */
export const COMPACT_SECTION_SPECS: readonly SpatialSectionSpec[] = [
  { id: 'hero', en: 'Hero', vi: 'Mở đầu' },
  { id: 'works', en: 'Works', vi: 'Dự án' },
  { id: 'career', en: 'Career', vi: 'Kinh nghiệm' },
  { id: 'ai', en: 'AI flow', vi: 'Quy trình AI' },
  { id: 'about', en: 'About', vi: 'Hồ sơ' },
  { id: 'studio', en: 'Ocean lab', vi: 'Lab đại dương' },
  { id: 'writing', en: 'Writing', vi: 'Bài viết' },
  { id: 'contact', en: 'Contact', vi: 'Liên hệ' },
];

function withIndices(list: readonly SpatialSectionSpec[]): OrderedSectionSpec[] {
  return list.map((sec, idx) => ({
    ...sec,
    index: String(idx + 1).padStart(2, '0'),
  }));
}

export const DESKTOP_SECTIONS: readonly OrderedSectionSpec[] = withIndices(DESKTOP_SECTION_SPECS);
export const COMPACT_SECTIONS: readonly OrderedSectionSpec[] = withIndices(COMPACT_SECTION_SPECS);

export function getOrderedSections(isCompact: boolean): readonly OrderedSectionSpec[] {
  return isCompact ? COMPACT_SECTIONS : DESKTOP_SECTIONS;
}

export function getSectionIndex(id: SectionId, isCompact: boolean): string {
  const normalized: SectionId = id === 'lab' ? 'studio' : id;
  const list = getOrderedSections(isCompact);
  return list.find((item) => item.id === normalized)?.index ?? '01';
}

export function isCompactViewport(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof window.matchMedia === 'function') {
    return window.matchMedia(COMPACT_MEDIA_QUERY).matches;
  }
  return window.innerWidth < 1024;
}

function subscribeCompactViewport(onChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => undefined;
  }
  const mq = window.matchMedia(COMPACT_MEDIA_QUERY);
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }
  mq.addListener(onChange);
  return () => mq.removeListener(onChange);
}

export function useIsCompactViewport(): boolean {
  return useSyncExternalStore(subscribeCompactViewport, isCompactViewport, () => false);
}

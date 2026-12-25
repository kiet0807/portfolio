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
  { id: 'hero', en: 'HERO', vi: 'MỞ ĐẦU' },
  { id: 'about', en: 'ABOUT', vi: 'HỒ SƠ' },
  { id: 'ai', en: 'AI FLOW', vi: 'QUY TRÌNH AI' },
  { id: 'works', en: 'WORKS', vi: 'DỰ ÁN' },
  { id: 'studio', en: 'OCEAN LAB', vi: 'LAB ĐẠI DƯƠNG' },
  { id: 'career', en: 'CAREER', vi: 'KINH NGHIỆM' },
  { id: 'writing', en: 'WRITING', vi: 'BÀI VIẾT' },
  { id: 'contact', en: 'CONTACT', vi: 'LIÊN HỆ' },
];

/**
 * Compact viewports (`< 1024px`) surface Selected Works immediately after Hero so the
 * first project arrives well inside the first 3 screens, followed by Career and AI Flow.
 */
export const COMPACT_SECTION_SPECS: readonly SpatialSectionSpec[] = [
  { id: 'hero', en: 'HERO', vi: 'MỞ ĐẦU' },
  { id: 'works', en: 'WORKS', vi: 'DỰ ÁN' },
  { id: 'career', en: 'CAREER', vi: 'KINH NGHIỆM' },
  { id: 'ai', en: 'AI FLOW', vi: 'QUY TRÌNH AI' },
  { id: 'about', en: 'ABOUT', vi: 'HỒ SƠ' },
  { id: 'studio', en: 'OCEAN LAB', vi: 'LAB ĐẠI DƯƠNG' },
  { id: 'writing', en: 'WRITING', vi: 'BÀI VIẾT' },
  { id: 'contact', en: 'CONTACT', vi: 'LIÊN HỆ' },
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

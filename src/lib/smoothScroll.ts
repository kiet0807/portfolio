import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initScrollChoreography } from './scrollChoreography';
import { useLabStore, type SectionId } from '../store/useLabStore';

gsap.registerPlugin(ScrollTrigger);

let activeLenis: Lenis | null = null;
let pendingLocked = false;

const TRACKED_SECTIONS: SectionId[] = [
  'hero',
  'about',
  'ai',
  'works',
  'studio',
  'career',
  'contact',
];

export function initSmoothScroll(): () => void {
  ScrollTrigger.config({ ignoreMobileResize: true });

  // On touch / iOS devices, use pure native momentum scrolling (0 Lenis RAF overhead, zero iOS rubber-band jank)
  const isTouchDevice =
    typeof window !== 'undefined' &&
    (window.matchMedia('(pointer: coarse)').matches ||
      /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || ''));

  const lenis = isTouchDevice
    ? null
    : new Lenis({
        lerp: 0.06,
        wheelMultiplier: 0.8,
        smoothWheel: true,
        touchMultiplier: 1.15,
      });

  activeLenis = lenis;
  if (pendingLocked && lenis) {
    lenis.stop();
  }

  let lenisEventSeq = 0;
  let cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

  const updateCachedMaxScroll = () => {
    cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  };

  window.addEventListener('resize', updateCachedMaxScroll, { passive: true });
  ScrollTrigger.addEventListener('refresh', updateCachedMaxScroll);

  const syncFromWindow = (velocity = 0) => {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    useLabStore.getState().setScrollState(y / cachedMaxScroll, velocity);
  };

  if (lenis) {
    lenis.on('scroll', (event: Lenis) => {
      lenisEventSeq += 1;
      ScrollTrigger.update();
      const limit = event.limit > 0 ? event.limit : cachedMaxScroll;
      useLabStore.getState().setScrollState(event.scroll / limit, event.velocity);
    });
  }

  let lastNativeSeq = -1;
  const onNativeScroll = () => {
    // Avoid double ScrollTrigger.update() on frames already driven by Lenis
    if (lenis && lastNativeSeq !== lenisEventSeq) {
      lastNativeSeq = lenisEventSeq;
      return;
    }
    ScrollTrigger.update();
    syncFromWindow(0);
  };

  window.addEventListener('scroll', onNativeScroll, { passive: true });

  const tickerCallback = (time: number) => {
    lenis?.raf(time * 1000);
  };

  if (lenis) {
    gsap.ticker.add(tickerCallback);
    gsap.ticker.lagSmoothing(0);
  }

  // Track active section and converge PrismaticSwarm into Zero-G Orbital Vortex at Section 05 (#studio)
  const sectionTriggers: ScrollTrigger[] = [];

  for (const id of TRACKED_SECTIONS) {
    const el = document.querySelector<HTMLElement>(`[data-section-id="${id}"]`);
    if (!el) continue;

    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 52%',
      end: 'bottom 48%',
      onEnter: () => useLabStore.getState().setActiveSection(id),
      onEnterBack: () => useLabStore.getState().setActiveSection(id),
    });
    sectionTriggers.push(st);

    if (id === 'studio') {
      const vortexTrigger = ScrollTrigger.create({
        trigger: el,
        start: 'top 74%',
        end: 'bottom 22%',
        onEnter: () => useLabStore.getState().setPrismVortexActive(true),
        onEnterBack: () => useLabStore.getState().setPrismVortexActive(true),
        onLeave: () => useLabStore.getState().setPrismVortexActive(false),
        onLeaveBack: () => useLabStore.getState().setPrismVortexActive(false),
      });
      sectionTriggers.push(vortexTrigger);
    }
  }

  const destroyChoreography = initScrollChoreography();
  syncFromWindow(0);

  return () => {
    sectionTriggers.forEach((st) => st.kill());
    destroyChoreography();
    window.removeEventListener('scroll', onNativeScroll);
    window.removeEventListener('resize', updateCachedMaxScroll);
    ScrollTrigger.removeEventListener('refresh', updateCachedMaxScroll);
    if (lenis) {
      gsap.ticker.remove(tickerCallback);
      lenis.destroy();
      if (activeLenis === lenis) {
        activeLenis = null;
      }
    }
  };
}

export function setSmoothScrollLocked(locked: boolean): void {
  pendingLocked = locked;
  if (typeof document !== 'undefined') {
    document.body.style.overflow = locked ? 'hidden' : '';
  }
  if (!activeLenis) return;
  if (locked) {
    activeLenis.stop();
  } else {
    activeLenis.start();
  }
}

export function scrollToSection(sectionId: SectionId): void {
  const normalizedId: SectionId = sectionId === 'lab' ? 'studio' : sectionId;
  const targetEl = document.querySelector<HTMLElement>(`[data-section-id="${normalizedId}"]`);

  if (!targetEl) {
    scrollToTop();
    return;
  }

  const offset = normalizedId === 'hero' ? 0 : -28;

  if (activeLenis) {
    activeLenis.scrollTo(targetEl, { offset, duration: 1.65 });
  } else {
    const top = Math.max(0, targetEl.getBoundingClientRect().top + window.scrollY + offset);
    window.scrollTo({ top, behavior: 'smooth' });
  }
}

export function scrollToTop(immediate = false): void {
  if (activeLenis) {
    activeLenis.scrollTo(0, { immediate, duration: immediate ? 0 : 1.05 });
  } else {
    window.scrollTo({ top: 0, behavior: immediate ? 'auto' : 'smooth' });
  }
}

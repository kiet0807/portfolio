import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initScrollChoreography } from './scrollChoreography';
import { isMotionPaused } from './motion';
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
  'writing',
  'contact',
];

function detectTouchOrMobileScroll(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.innerWidth <= 768 ||
    window.matchMedia('(pointer: coarse)').matches ||
    /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '')
  );
}

export function initSmoothScroll(): () => void {
  ScrollTrigger.config({ ignoreMobileResize: true, limitCallbacks: true });

  // On touch / mobile devices (<= 768px or pointer: coarse), NEVER initialize Lenis:
  // use 100% Native Touch Inertia Scroll on iOS Safari & Chrome Android!
  const isTouchDevice = detectTouchOrMobileScroll();

  const lenis = isTouchDevice || isMotionPaused()
    ? null
    : new Lenis({
        lerp: 0.068,
        wheelMultiplier: 0.82,
        smoothWheel: true,
        touchMultiplier: 1.0,
      });

  activeLenis = lenis;
  if (pendingLocked && lenis) {
    lenis.stop();
  }

  let lenisEventSeq = 0;
  let lastViewportW = typeof window !== 'undefined' ? window.innerWidth : 1440;
  let cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

  // Debounced `is-scrolling` flag on `<html>`: disables pointer-events on `.card-inner` during active scroll
  // so stationary cursor never triggers random hover / paint states on cards gliding underneath!
  let scrollingActive = false;
  let scrollIdleTimer: number | null = null;

  const markActivelyScrolling = () => {
    // Never mutate root `<html>` class list on touch devices (zero hover cursor -> zero Frame-1 style recalc!)
    if (isTouchDevice || typeof document === 'undefined') return;
    if (!scrollingActive) {
      scrollingActive = true;
      document.documentElement.classList.add('is-scrolling');
    }
    if (scrollIdleTimer !== null) {
      window.clearTimeout(scrollIdleTimer);
    }
    scrollIdleTimer = window.setTimeout(() => {
      scrollingActive = false;
      scrollIdleTimer = null;
      document.documentElement.classList.remove('is-scrolling');
    }, 120);
  };

  const updateCachedMaxScroll = () => {
    cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  };

  const onWindowResize = () => {
    // Ignore mobile URL-bar height-only resize jitter
    if (isTouchDevice && Math.abs(window.innerWidth - lastViewportW) < 2) return;
    lastViewportW = window.innerWidth;
    updateCachedMaxScroll();
  };

  window.addEventListener('resize', onWindowResize, { passive: true });
  ScrollTrigger.addEventListener('refresh', updateCachedMaxScroll);

  const syncFromWindow = (velocity = 0) => {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    useLabStore.getState().setScrollState(y / cachedMaxScroll, velocity);
  };

  if (lenis) {
    lenis.on('scroll', (event: Lenis) => {
      lenisEventSeq += 1;
      if (Math.abs(event.velocity) > 0.15) {
        markActivelyScrolling();
      }
      ScrollTrigger.update();
      const limit = event.limit > 0 ? event.limit : cachedMaxScroll;
      useLabStore.getState().setScrollState(event.scroll / limit, event.velocity);
    });
  }

  let lastNativeSeq = -1;
  const onNativeScroll = () => {
    if (lenis && lastNativeSeq !== lenisEventSeq) {
      lastNativeSeq = lenisEventSeq;
      return;
    }
    markActivelyScrolling();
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

  const syncSceneFocus = (id: SectionId) => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.sceneFocus =
      id === 'hero' || id === 'studio' ? 'stage' : 'content';
  };

  syncSceneFocus('hero');

  const sectionTriggers: ScrollTrigger[] = [];

  for (const id of TRACKED_SECTIONS) {
    const el = document.querySelector<HTMLElement>(`[data-section-id="${id}"]`);
    if (!el) continue;

    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 52%',
      end: 'bottom 48%',
      onEnter: () => {
        useLabStore.getState().setActiveSection(id);
        syncSceneFocus(id);
      },
      onEnterBack: () => {
        useLabStore.getState().setActiveSection(id);
        syncSceneFocus(id);
      },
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
    if (scrollIdleTimer !== null) {
      window.clearTimeout(scrollIdleTimer);
      scrollIdleTimer = null;
    }
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('is-scrolling');
      delete document.documentElement.dataset.sceneFocus;
    }
    sectionTriggers.forEach((st) => st.kill());
    destroyChoreography();
    window.removeEventListener('scroll', onNativeScroll);
    window.removeEventListener('resize', onWindowResize);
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
    activeLenis.scrollTo(targetEl, { offset, duration: 1.45, immediate: isMotionPaused() });
  } else {
    const top = Math.max(0, targetEl.getBoundingClientRect().top + window.scrollY + offset);
    window.scrollTo({ top, behavior: isMotionPaused() ? 'auto' : 'smooth' });
  }
}

export function scrollToTop(forceImmediate = false): void {
  const immediate = forceImmediate || isMotionPaused();
  if (activeLenis) {
    activeLenis.scrollTo(0, { immediate, duration: immediate ? 0 : 1.0 });
  } else {
    window.scrollTo({ top: 0, behavior: immediate ? 'auto' : 'smooth' });
  }
}

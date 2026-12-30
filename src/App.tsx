import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { oceanAmbience } from './audio/oceanAmbience';
import { LazyScene } from './components/canvas/LazyScene';
import { NotFoundView } from './components/pages/NotFoundView';
import { AboutBentoSection } from './components/sections/AboutBentoSection';
import { AiWorkflowSection } from './components/sections/AiWorkflowSection';
import { CareerMatrixSection } from './components/sections/CareerMatrixSection';
import { HeroSection } from './components/sections/HeroSection';
import { PhysicsStudioSection } from './components/sections/PhysicsStudioSection';
import { WorksShowcaseSection } from './components/sections/WorksShowcaseSection';
import { WritingContactSection } from './components/sections/WritingContactSection';
import { CinematicIntro } from './components/ui/CinematicIntro';
import { KaiAssistant } from './components/ui/KaiAssistant';
import { LabChrome } from './components/ui/LabChrome';
import { SkipLink } from './components/ui/SkipLink';
import { LabCursor } from './components/ui/LabCursor';
import { LeftSpatialNav } from './components/ui/LeftSpatialNav';
import { PORTFOLIO_DATA } from './data/portfolioData';
import { audioEngine } from './lib/audioEngine';
import {
  NAVIGATE_EVENT,
  navigateTo,
  resolveRoute,
  routePathForLang,
  syncDocumentHeadForRoute,
  type AppRoute,
} from './lib/router';
import { refreshScrollChoreography } from './lib/scrollChoreography';
import { initScrollReveals, refreshScrollReveals } from './lib/scrollReveals';
import { useIsCompactViewport } from './lib/sections';
import { subscribeMotion } from './lib/motion';
import { initSmoothScroll, scrollToSection } from './lib/smoothScroll';
import { useLabStore, type Language, type SectionId } from './store/useLabStore';

const ArticleView = lazy(() => import('./components/pages/ArticleView'));
const CommandPalette = lazy(() => import('./components/ui/CommandPalette'));

const INTERACTIVE_SELECTOR =
  'button, a, input, select, textarea, label, [role="button"], [data-no-hold="true"]';

const HOME_SECTION_IDS = new Set<SectionId>([
  'hero',
  'about',
  'ai',
  'works',
  'studio',
  'career',
  'lab',
  'writing',
  'contact',
]);

export function App() {
  const lang = useLabStore((s) => s.lang);
  const setLang = useLabStore((s) => s.setLang);
  const introPhase = useLabStore((s) => s.introPhase);
  const isCompact = useIsCompactViewport();

  const [route, setRoute] = useState<AppRoute>(() => {
    const initial = resolveRoute(
      typeof window !== 'undefined' ? window.location.pathname : '/',
      useLabStore.getState().lang
    );
    return initial;
  });
  const [paletteOpen, setPaletteOpen] = useState(false);
  const pendingHashRef = useRef<string | null>(
    typeof window !== 'undefined' && window.location.hash ? window.location.hash.slice(1) : null
  );

  // Sync URL language + skip Cinematic Intro when landing directly on an article or 404 route
  useEffect(() => {
    const store = useLabStore.getState();
    if (route.kind !== 'home' && store.introPhase !== 'done') {
      store.skipIntro();
    }
    if ((route.kind === 'article' || (route.kind === 'home' && route.explicitLangPrefix)) && route.lang !== store.lang) {
      setLang(route.lang);
    }
    syncDocumentHeadForRoute(route, route.kind === 'home' && !route.explicitLangPrefix ? store.lang : route.lang);
  }, [route, setLang]);

  // Keep <title>, <meta description>, and canonical synced whenever lang toggles on home
  useEffect(() => {
    syncDocumentHeadForRoute(route, lang);
  }, [route, lang]);

  // Listen for browser back/forward (`popstate`) and in-app SPA navigation (`kai:navigate`)
  useEffect(() => {
    const syncFromLocation = (event?: Event) => {
      const next = resolveRoute(window.location.pathname, useLabStore.getState().lang);
      const customHash = (event as CustomEvent<{ hash?: string }> | undefined)?.detail?.hash;
      const hash = (customHash ?? window.location.hash).replace(/^#/, '');
      if (hash) pendingHashRef.current = hash;
      setRoute(next);
    };

    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener(NAVIGATE_EVENT, syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener(NAVIGATE_EVENT, syncFromLocation);
    };
  }, []);

  // Global Cmd+K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        audioEngine.playClickChime(700);
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Pausing motion undoes the scroll reveals, so no card is left half faded; resuming rebuilds them
  useEffect(() => {
    if (route.kind !== 'home') return;
    return subscribeMotion(refreshScrollReveals);
  }, [route.kind]);

  // Refresh home ScrollTriggers whenever language or compact layout order changes on the home route
  useEffect(() => {
    if (route.kind !== 'home') return;
    const id = window.requestAnimationFrame(() => {
      refreshScrollChoreography();
      refreshScrollReveals();
    });
    return () => window.cancelAnimationFrame(id);
  }, [lang, isCompact, route.kind]);

  // Mount Lenis + GSAP ScrollReveals ONLY on the 7-section home route (and honor pending hash jumps)
  useEffect(() => {
    if (route.kind !== 'home') {
      useLabStore.getState().setScrollState(0.08, 0);
      return;
    }

    const destroyScroll = initSmoothScroll();
    const destroyReveals = initScrollReveals();

    const pendingHash = pendingHashRef.current;
    if (pendingHash) {
      pendingHashRef.current = null;
      const normalized = pendingHash as SectionId;
      if (HOME_SECTION_IDS.has(normalized)) {
        window.setTimeout(() => scrollToSection(normalized), 90);
      }
    }

    return () => {
      destroyReveals();
      destroyScroll();
    };
  }, [route.kind]);

  // Idle Pre-Warm (250ms after Hero reveal): preload lazy chunks & async GPU-decode all portfolio images
  // before the user's very first swipe down, then run a single calm ScrollTrigger.refresh() while stationary.
  useEffect(() => {
    if (route.kind !== 'home') return;
    if (introPhase !== 'dolly' && introPhase !== 'done') return;

    let cancelled = false;
    let idleId: number | null = null;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    const runIdleWarmup = () => {
      if (cancelled) return;

      // 1. Pre-warm all lazy UI chunks so opening Kai Assistant, Command Palette, or Articles never stalls
      void import('./components/ui/KaiAssistantPanel').catch(() => undefined);
      void import('./components/ui/CommandPalette').catch(() => undefined);
      void import('./components/pages/ArticleView').catch(() => undefined);

      // 2. Async pre-decode every portfolio bitmap onto GPU memory ahead of the first scroll
      const imageUrls = new Set<string>();
      const enData = PORTFOLIO_DATA.en;
      if (enData.hero.avatarUrl) imageUrls.add(enData.hero.avatarUrl);
      for (const project of enData.works.featured) {
        const picture = project.productShot.src || project.thumbnail;
        if (picture) imageUrls.add(picture);
      }

      const decodeTasks: Array<Promise<unknown>> = [];
      imageUrls.forEach((url) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        if (typeof img.decode === 'function') {
          decodeTasks.push(img.decode().catch(() => undefined));
        }
      });

      document.querySelectorAll<HTMLImageElement>('img').forEach((el) => {
        // A lazy image that has not loaded yet never settles decode(); it would stall allSettled below.
        // Its bitmap is already covered by the `new Image()` pre-decode above.
        if (el.loading === 'lazy' && !el.complete) return;
        if (typeof el.decode === 'function') {
          decodeTasks.push(el.decode().catch(() => undefined));
        }
      });

      void Promise.allSettled(decodeTasks).then(() => {
        if (cancelled) return;
        if (window.scrollY < 4 && !document.documentElement.classList.contains('is-scrolling')) {
          ScrollTrigger.refresh();
        }
      });
    };

    const timerId = window.setTimeout(() => {
      if (cancelled) return;
      if (typeof win.requestIdleCallback === 'function') {
        idleId = win.requestIdleCallback(runIdleWarmup, { timeout: 600 });
      } else {
        runIdleWarmup();
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (idleId !== null && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
    };
  }, [route.kind, introPhase]);

  // Global ocean audio + pointer telemetry + press-and-hold crystal shockwave
  useEffect(() => {
    let pointerDownAt = 0;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchMoved = false;
    let touchTracking = false;
    let touchHoldTimer: number | null = null;

    const clearTouchHoldTimer = () => {
      if (touchHoldTimer !== null) {
        window.clearTimeout(touchHoldTimer);
        touchHoldTimer = null;
      }
    };

    const initialState = useLabStore.getState();
    const unsubAudio = oceanAmbience.subscribe((status) => {
      useLabStore.getState().setAudioStatus(status);
    });
    oceanAmbience.init(initialState.audioEnabled, initialState.audioVolume);

    const handlePointerMove = (event: PointerEvent) => {
      // On mobile touch: track >8px drag to cancel stationary hold without ANY store/audio mutation during scroll!
      if (event.pointerType === 'touch') {
        if (touchTracking && !touchMoved) {
          if (Math.hypot(event.clientX - touchStartX, event.clientY - touchStartY) >= 8) {
            touchMoved = true;
            clearTouchHoldTimer();
            if (useLabStore.getState().isHolding) {
              useLabStore.getState().setIsHolding(false);
              audioEngine.stopHoldSwell(false);
            }
          }
        }
        return;
      }
      const nx = (event.clientX / window.innerWidth) * 2 - 1;
      const ny = -(event.clientY / window.innerHeight) * 2 + 1;
      useLabStore.getState().setMouse(nx, ny, event.clientX, event.clientY);
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      const state = useLabStore.getState();
      if (state.introPhase === 'loading' || state.introPhase === 'shutter') return;
      const target = event.target as HTMLElement | null;
      if (target && target.closest(INTERACTIVE_SELECTOR)) return;

      pointerDownAt = performance.now();

      // Touch scroll protection: NEVER mutate Zustand or start audio swell on immediate touchstart!
      if (event.pointerType === 'touch') {
        touchTracking = true;
        touchMoved = false;
        touchStartX = event.clientX;
        touchStartY = event.clientY;
        clearTouchHoldTimer();
        touchHoldTimer = window.setTimeout(() => {
          touchHoldTimer = null;
          if (!touchTracking || touchMoved) return;
          useLabStore.getState().setIsHolding(true);
          audioEngine.startHoldSwell();
        }, 190);
        return;
      }

      state.setIsHolding(true);
      audioEngine.startHoldSwell();
    };

    const handlePointerEnd = (event: PointerEvent) => {
      clearTouchHoldTimer();
      const state = useLabStore.getState();

      if (event.pointerType === 'touch') {
        const wasTracking = touchTracking;
        const didMove = touchMoved;
        touchTracking = false;
        touchMoved = false;

        if (state.isHolding) {
          state.setIsHolding(false);
          audioEngine.stopHoldSwell(!didMove);
          return;
        }
        if (wasTracking && !didMove && performance.now() - pointerDownAt < 260) {
          state.triggerShockwave();
          audioEngine.playClickChime(880);
        }
        return;
      }

      if (state.isHolding) {
        const heldMs = performance.now() - pointerDownAt;
        state.setIsHolding(false);
        audioEngine.stopHoldSwell(true);
        if (heldMs < 240) {
          state.triggerShockwave();
          audioEngine.playClickChime(880);
        }
      }
    };

    const handlePointerCancel = () => {
      clearTouchHoldTimer();
      touchTracking = false;
      touchMoved = true;
      if (useLabStore.getState().isHolding) {
        useLabStore.getState().setIsHolding(false);
        audioEngine.stopHoldSwell(false);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerEnd, { passive: true });
    window.addEventListener('pointercancel', handlePointerCancel, { passive: true });
    window.addEventListener('blur', handlePointerCancel);

    return () => {
      clearTouchHoldTimer();
      unsubAudio();
      audioEngine.stopHoldSwell(false);
      oceanAmbience.dispose();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerEnd);
      window.removeEventListener('pointercancel', handlePointerCancel);
      window.removeEventListener('blur', handlePointerCancel);
    };
  }, []);

  const handleSwitchLang = useCallback(
    (nextLang: Language) => {
      setLang(nextLang);
      const nextPath = routePathForLang(route, nextLang);
      if (route.kind === 'article' || (route.kind === 'home' && route.explicitLangPrefix)) {
        navigateTo(nextPath);
      }
    },
    [route, setLang]
  );

  const handleAssistantJump = useCallback(
    (sectionId: SectionId) => {
      if (route.kind === 'home') {
        scrollToSection(sectionId);
      } else {
        navigateTo(`/${lang}#${sectionId}`);
      }
    },
    [route.kind, lang]
  );

  const isHome = route.kind === 'home';

  return (
    <div className="relative min-h-[100svh] w-full overflow-x-clip text-pearl-ink">
      <SkipLink lang={route.kind === 'home' ? lang : route.lang} />

      {/* 3-Phase Cinematic Spatial Intro (home route only) */}
      {isHome ? <CinematicIntro /> : null}

      {/* Persistent WebGL 3D Stage: Dual-Theme Aurora Dome + Crystal Jellyfish + Deep-Sea Humpback Whale Pod */}
      <LazyScene />

      {/* Precision Luminous Reticle Cursor */}
      <LabCursor />

      {isHome ? (
        <>
          <LeftSpatialNav
            onOpenPalette={() => setPaletteOpen(true)}
            onSwitchLang={handleSwitchLang}
          />

          <main
            id="main"
            tabIndex={-1}
            className="pointer-events-none relative z-10 pb-24 outline-none lg:pb-0 lg:pl-24 xl:pl-28"
          >
            <HeroSection />
            {isCompact ? (
              <>
                <WorksShowcaseSection />
                <CareerMatrixSection />
                <AiWorkflowSection />
                <AboutBentoSection />
                <PhysicsStudioSection />
                <WritingContactSection />
              </>
            ) : (
              <>
                <AboutBentoSection />
                <AiWorkflowSection />
                <WorksShowcaseSection />
                <PhysicsStudioSection />
                <CareerMatrixSection />
                <WritingContactSection />
              </>
            )}
          </main>
        </>
      ) : route.kind === 'article' ? (
        <Suspense
          fallback={
            <div className="relative z-20 flex min-h-[100svh] items-center justify-center px-4">
              <div className="vision-glass rounded-full px-5 py-2.5 font-mono text-xs font-semibold text-pearl-cyan">
                {lang === 'en' ? 'Loading article…' : 'Đang tải bài viết…'}
              </div>
            </div>
          }
        >
          <ArticleView
            slug={route.slug}
            lang={route.lang}
            onOpenPalette={() => setPaletteOpen(true)}
          />
        </Suspense>
      ) : (
        <NotFoundView lang={route.lang} />
      )}

      {/* Ask Kai AI Assistant — Docks in mobile bottom bar (<1024px) & inline beside Optics on desktop (>=1024px) */}
      <KaiAssistant
        liftAboveOptics={isHome}
        desktopDockRight={isHome ? <LabChrome inline /> : undefined}
        onJumpSection={handleAssistantJump}
      />

      {/* Spotlight Command Palette (⌘K / Ctrl+K) */}
      {paletteOpen ? (
        <Suspense fallback={null}>
          <CommandPalette
            onClose={() => setPaletteOpen(false)}
            isOnHome={isHome}
            onSwitchLang={handleSwitchLang}
          />
        </Suspense>
      ) : null}
    </div>
  );
}

export default App;

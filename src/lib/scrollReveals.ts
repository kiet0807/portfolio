import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let activeMatchMedia: gsap.MatchMedia | null = null;
let prewarmObserver: IntersectionObserver | null = null;
let resizeTimer: number | null = null;
let resizeListener: (() => void) | null = null;
let lastViewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1440;

function cleanupPrewarmObserver(): void {
  if (prewarmObserver) {
    prewarmObserver.disconnect();
    prewarmObserver = null;
  }
}

function buildScrollRevealTimelines(): void {
  cleanupPrewarmObserver();
  if (activeMatchMedia) {
    activeMatchMedia.revert();
    activeMatchMedia = null;
  }

  if (typeof window === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  lastViewportWidth = window.innerWidth;
  const mm = gsap.matchMedia();
  activeMatchMedia = mm;

  // =========================================================================
  // 1. DESKTOP (`> 768px` & fine pointer):
  //    - Exactly 1 unified `gsap.timeline` per Card (`0% -> 37%` Enter, `37% -> 75%` Hold, `75% -> 100%` Exit)
  //    - Smooth `scrub: 1.38` + `ease: 'sine.inOut'` + +20% wider sibling stagger spacing
  //    - Explicit `force3D: true` on every tween so `scale(1)` NEVER drops/re-promotes GPU texture layer
  //    - 250px offscreen `IntersectionObserver` pre-warms `will-change: transform, opacity` before entry
  // =========================================================================
  mm.add('(min-width: 769px) and (pointer: fine)', () => {
    const slots = gsap.utils.toArray<HTMLElement>('[data-scroll-reveal-slot="true"]');

    if ('IntersectionObserver' in window) {
      prewarmObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const slotEl = entry.target as HTMLElement;
            const wrapper = slotEl.querySelector<HTMLElement>('.gsap-reveal-wrapper');
            if (wrapper) {
              wrapper.style.willChange = entry.isIntersecting ? 'transform, opacity' : 'auto';
            }
          }
        },
        { rootMargin: '250px 0px 250px 0px', threshold: 0 }
      );
      slots.forEach((slot) => prewarmObserver?.observe(slot));
    }

    const headings = gsap.utils.toArray<HTMLElement>('[data-reveal-heading]');
    headings.forEach((heading) => {
      gsap.fromTo(
        heading,
        { yPercent: 88, opacity: 0, force3D: true },
        {
          yPercent: 0,
          opacity: 1,
          ease: 'sine.inOut',
          force3D: true,
          scrollTrigger: {
            trigger: heading.parentElement ?? heading,
            start: 'top 95%',
            end: 'top 64%',
            scrub: 1.38,
            fastScrollEnd: true,
          },
        }
      );
    });

    const rules = gsap.utils.toArray<HTMLElement>('[data-reveal-rule]');
    rules.forEach((rule) => {
      gsap.fromTo(
        rule,
        { scaleX: 0, opacity: 0.15, transformOrigin: 'left center', force3D: true },
        {
          scaleX: 1,
          opacity: 1,
          ease: 'sine.inOut',
          force3D: true,
          scrollTrigger: {
            trigger: rule,
            start: 'top 94%',
            end: 'top 60%',
            scrub: 1.38,
            fastScrollEnd: true,
          },
        }
      );
    });

    slots.forEach((slot) => {
      const wrapper = slot.querySelector<HTMLElement>('.gsap-reveal-wrapper');
      if (!wrapper) return;

      const mode = (slot.dataset.revealMode || 'full') as 'full' | 'hero-exit' | 'enter-only';
      const staggerIdx = Math.min(3, Math.max(0, Number(slot.dataset.revealStagger || 0)));
      const startTopPct = Number((95 - staggerIdx * 3.6).toFixed(1));

      if (mode === 'hero-exit') {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: slot,
            start: 'bottom 34%',
            end: 'bottom 4%',
            scrub: 1.38,
            fastScrollEnd: true,
            invalidateOnRefresh: true,
          },
        });
        tl.fromTo(
          wrapper,
          { opacity: 1, y: 0, scale: 1, force3D: true },
          { opacity: 0, y: -36, scale: 0.96, duration: 1, ease: 'sine.inOut', force3D: true },
          0
        );
        return;
      }

      if (mode === 'enter-only') {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: slot,
            start: `top ${startTopPct}%`,
            end: 'top 38%',
            scrub: 1.38,
            fastScrollEnd: true,
            invalidateOnRefresh: true,
          },
        });
        tl.fromTo(
          wrapper,
          { opacity: 0, y: 48, scale: 0.94, force3D: true },
          { opacity: 1, y: 0, scale: 1, duration: 1, ease: 'sine.inOut', force3D: true },
          0
        );
        return;
      }

      // Unified 1-Timeline Enter (0->37%) · Hold (37->75%) · Exit (75->100%)
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: slot,
          start: `top ${startTopPct}%`,
          end: 'bottom 6%',
          scrub: 1.38,
          fastScrollEnd: true,
          invalidateOnRefresh: true,
        },
      });

      tl.fromTo(
        wrapper,
        { opacity: 0, y: 48, scale: 0.94, force3D: true },
        { opacity: 1, y: 0, scale: 1, duration: 0.37, ease: 'sine.inOut', force3D: true },
        0
      );

      // 37% -> 75%: motionless reading hold with explicit `force3D: true` anchor at 75% -> 100% exit
      tl.to(
        wrapper,
        { opacity: 0, y: -36, scale: 0.96, duration: 0.25, ease: 'sine.inOut', force3D: true },
        0.75
      );
    });

    return () => {
      cleanupPrewarmObserver();
    };
  });

  // =========================================================================
  // 2. MOBILE / TOUCH (`<= 768px` or coarse pointer):
  //    - One-way lightweight entrance (`once: true`, `start: 'top 88%'`, 0.82s + 0.10s stagger)
  //    - ZERO `scale` and ZERO `scrub` so iOS Safari/Android never re-rasterizes text mid-swipe
  //    - Releases GPU memory immediately on completion via `clearProps: 'transform,willChange'`
  // =========================================================================
  mm.add('(max-width: 768px), (pointer: coarse)', () => {
    const headings = gsap.utils.toArray<HTMLElement>('[data-reveal-heading]');
    headings.forEach((heading) => {
      gsap.fromTo(
        heading,
        { y: 20, opacity: 0, force3D: true },
        {
          y: 0,
          opacity: 1,
          duration: 0.72,
          ease: 'power2.out',
          force3D: true,
          clearProps: 'transform,willChange',
          scrollTrigger: {
            trigger: heading.parentElement ?? heading,
            start: 'top 90%',
            once: true,
          },
        }
      );
    });

    const rules = gsap.utils.toArray<HTMLElement>('[data-reveal-rule]');
    rules.forEach((rule) => {
      gsap.fromTo(
        rule,
        { scaleX: 0, opacity: 0.2, transformOrigin: 'left center', force3D: true },
        {
          scaleX: 1,
          opacity: 1,
          duration: 0.72,
          ease: 'power2.out',
          force3D: true,
          clearProps: 'transform,willChange',
          scrollTrigger: {
            trigger: rule,
            start: 'top 90%',
            once: true,
          },
        }
      );
    });

    const slots = gsap.utils.toArray<HTMLElement>('[data-scroll-reveal-slot="true"]');
    slots.forEach((slot) => {
      const wrapper = slot.querySelector<HTMLElement>('.gsap-reveal-wrapper');
      if (!wrapper) return;

      const mode = (slot.dataset.revealMode || 'full') as 'full' | 'hero-exit' | 'enter-only';
      if (mode === 'hero-exit') {
        gsap.set(wrapper, { opacity: 1, clearProps: 'transform,willChange' });
        return;
      }

      const staggerIdx = Math.min(3, Math.max(0, Number(slot.dataset.revealStagger || 0)));

      gsap.fromTo(
        wrapper,
        { y: 24, opacity: 0, force3D: true },
        {
          y: 0,
          opacity: 1,
          duration: 0.82,
          delay: staggerIdx * 0.1,
          ease: 'power2.out',
          force3D: true,
          clearProps: 'transform,willChange',
          scrollTrigger: {
            trigger: slot,
            start: 'top 88%',
            once: true,
          },
        }
      );
    });
  });

  ScrollTrigger.refresh();
}

export function initScrollReveals(): () => void {
  buildScrollRevealTimelines();

  const fontsReady = typeof document !== 'undefined' ? document.fonts?.ready : undefined;
  let cancelled = false;
  if (fontsReady) {
    void fontsReady.then(() => {
      if (!cancelled && window.scrollY < 4) {
        buildScrollRevealTimelines();
      }
    });
  }

  const settleTimer = window.setTimeout(() => {
    if (!cancelled && window.scrollY < 4) {
      ScrollTrigger.refresh();
    }
  }, 380);

  resizeListener = () => {
    // Ignore mobile address-bar height-only resize oscillations!
    if (Math.abs(window.innerWidth - lastViewportWidth) < 2 && window.innerWidth <= 768) {
      return;
    }
    if (resizeTimer !== null) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (!cancelled) {
        buildScrollRevealTimelines();
      }
    }, 260);
  };
  window.addEventListener('resize', resizeListener, { passive: true });

  return () => {
    cancelled = true;
    window.clearTimeout(settleTimer);
    if (resizeTimer !== null) {
      window.clearTimeout(resizeTimer);
      resizeTimer = null;
    }
    if (resizeListener) {
      window.removeEventListener('resize', resizeListener);
      resizeListener = null;
    }
    cleanupPrewarmObserver();
    if (activeMatchMedia) {
      activeMatchMedia.revert();
      activeMatchMedia = null;
    }
  };
}

export function refreshScrollReveals(): void {
  buildScrollRevealTimelines();
}

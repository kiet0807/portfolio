import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let activeRevealCtx: gsap.Context | null = null;
let resizeTimer: number | null = null;
let resizeListener: (() => void) | null = null;

function setActiveWillChange(el: HTMLElement, active: boolean): void {
  el.style.willChange = active ? 'transform, opacity' : 'auto';
}

function buildScrollRevealTimelines(): void {
  if (activeRevealCtx) {
    activeRevealCtx.revert();
    activeRevealCtx = null;
  }

  if (typeof window === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const isCompact = window.innerWidth < 768;
  const vh = window.innerHeight || 900;

  activeRevealCtx = gsap.context(() => {
    // 1. Lightweight Masked Section Headings (pure 2D translate3d + opacity, scrub 1.1)
    const headings = gsap.utils.toArray<HTMLElement>('[data-reveal-heading]');
    headings.forEach((heading) => {
      gsap.fromTo(
        heading,
        { yPercent: 90, opacity: 0, force3D: true },
        {
          yPercent: 0,
          opacity: 1,
          ease: 'sine.out',
          force3D: true,
          scrollTrigger: {
            trigger: heading.parentElement ?? heading,
            start: 'top 95%',
            end: 'top 66%',
            scrub: 1.1,
            fastScrollEnd: true,
          },
        }
      );
    });

    // 2. Flowing Hairline Rule Sweeps (`scaleX: 0 -> 1`, scrub 1.1)
    const rules = gsap.utils.toArray<HTMLElement>('[data-reveal-rule]');
    rules.forEach((rule) => {
      gsap.fromTo(
        rule,
        { scaleX: 0, opacity: 0.15, transformOrigin: 'left center', force3D: true },
        {
          scaleX: 1,
          opacity: 1,
          ease: 'sine.out',
          force3D: true,
          scrollTrigger: {
            trigger: rule,
            start: 'top 94%',
            end: 'top 60%',
            scrub: 1.1,
            fastScrollEnd: true,
          },
        }
      );
    });

    // 3. Lightweight Pure-2D GPU Card Reveal (1 ScrollTrigger per Card, ZERO nested children,
    //    ZERO rotateX/rotateY/perspective, ZERO mid-scroll will-change churn, scrub: 1.1, fastScrollEnd: true)
    const slots = gsap.utils.toArray<HTMLElement>('[data-scroll-reveal-slot="true"]');
    slots.forEach((slot) => {
      const wrapper = slot.querySelector<HTMLElement>('.gsap-reveal-wrapper');
      if (!wrapper) return;

      const staggerIndex = Math.max(0, Math.min(4, Number(slot.dataset.revealStagger || '0')));
      const mode = (slot.dataset.revealMode || 'full') as 'full' | 'hero-exit' | 'enter-only';
      const enterY = isCompact ? 38 : 54;
      const exitY = isCompact ? -30 : -44;

      if (mode === 'hero-exit') {
        gsap.fromTo(
          wrapper,
          { y: 0, scale: 1, opacity: 1, force3D: true },
          {
            y: exitY,
            scale: 0.92,
            opacity: 0,
            ease: 'sine.inOut',
            force3D: true,
            scrollTrigger: {
              trigger: slot,
              start: `bottom ${28 + staggerIndex * 2}%`,
              end: 'bottom -8%',
              scrub: 1.1,
              fastScrollEnd: true,
              invalidateOnRefresh: true,
              onToggle: (self) => setActiveWillChange(wrapper, self.isActive),
            },
          }
        );
        return;
      }

      if (mode === 'enter-only') {
        const startPct = Math.max(78, 94 - staggerIndex * 6);
        const endPct = Math.max(30, 42 - staggerIndex * 2);

        gsap.fromTo(
          wrapper,
          { y: enterY, scale: 0.93, opacity: 0, force3D: true },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            ease: 'sine.out',
            force3D: true,
            scrollTrigger: {
              trigger: slot,
              start: `top ${startPct}%`,
              end: `top ${endPct}%`,
              scrub: 1.1,
              fastScrollEnd: true,
              invalidateOnRefresh: true,
              onToggle: (self) => setActiveWillChange(wrapper, self.isActive),
            },
          }
        );
        return;
      }

      // Full Bidirectional 2D GPU Card Timeline (1 ScrollTrigger, 0 nested targets, scrub: 1.1, idle reading gap!)
      const h = Math.max(80, slot.offsetHeight);
      const startPct = Math.max(68, 94 - staggerIndex * 7);
      const enterEndPct = Math.max(28, 40 - staggerIndex * 2);
      const exitStartPct = 24;
      const exitEndPct = -10;

      const totalTravel = Math.max(180, ((startPct - exitEndPct) / 100) * vh + h);
      const enterDist = Math.max(80, ((startPct - enterEndPct) / 100) * vh);
      const exitDist = Math.max(80, ((exitStartPct - exitEndPct) / 100) * vh);
      const holdDist = Math.max(40, totalTravel - enterDist - exitDist);

      const enterDur = enterDist / totalTravel;
      const holdDur = holdDist / totalTravel;
      const exitDur = exitDist / totalTravel;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: slot,
          start: `top ${startPct}%`,
          end: `bottom ${exitEndPct}%`,
          scrub: 1.1,
          fastScrollEnd: true,
          invalidateOnRefresh: true,
          onToggle: (self) => setActiveWillChange(wrapper, self.isActive),
        },
      });

      tl.fromTo(
        wrapper,
        { y: enterY, scale: 0.93, opacity: 0, force3D: true },
        { y: 0, scale: 1, opacity: 1, duration: enterDur, ease: 'sine.out', force3D: true },
        0
      );

      // Leave Zone 2 `[enterDur .. enterDur + holdDur]` completely tween-free so cards resting
      // at eye level perform ZERO style/transform writes while scrolling!
      tl.to(
        wrapper,
        { y: exitY, scale: 0.93, opacity: 0, duration: exitDur, ease: 'sine.inOut', force3D: true },
        enterDur + holdDur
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
      if (!cancelled) {
        buildScrollRevealTimelines();
      }
    });
  }

  const settleTimer = window.setTimeout(() => {
    if (!cancelled) {
      ScrollTrigger.refresh();
    }
  }, 450);

  resizeListener = () => {
    if (resizeTimer !== null) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (!cancelled) {
        buildScrollRevealTimelines();
      }
    }, 220);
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
    if (activeRevealCtx) {
      activeRevealCtx.revert();
      activeRevealCtx = null;
    }
  };
}

export function refreshScrollReveals(): void {
  buildScrollRevealTimelines();
}

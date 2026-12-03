import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let activeRevealCtx: gsap.Context | null = null;
let resizeTimer: number | null = null;
let resizeListener: (() => void) | null = null;

function collectInnerCascadeTargets(wrapper: HTMLElement): HTMLElement[] {
  const card = wrapper.firstElementChild as HTMLElement | null;
  if (!card) return [];
  const children = Array.from(card.children).filter((node): node is HTMLElement => {
    if (!(node instanceof HTMLElement)) return false;
    if (node.getAttribute('aria-hidden') === 'true') return false;
    const cls = node.className || '';
    if (typeof cls === 'string' && cls.includes('absolute')) return false;
    return true;
  });
  return children.length >= 2 ? children : [];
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
    // 1. Graceful Masked Section Headings (`sine.inOut` — unclips cleanly ahead of slow card cascade)
    const headings = gsap.utils.toArray<HTMLElement>('[data-reveal-heading]');
    headings.forEach((heading) => {
      gsap.fromTo(
        heading,
        { yPercent: 105, opacity: 0, force3D: true },
        {
          yPercent: 0,
          opacity: 1,
          ease: 'sine.inOut',
          force3D: true,
          scrollTrigger: {
            trigger: heading.parentElement ?? heading,
            start: 'top 95%',
            end: 'top 64%',
            scrub: 1.15,
          },
        }
      );
    });

    // 2. Flowing Hairline Rule Sweeps (`scaleX: 0 -> 1`, `sine.inOut`)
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
            end: 'top 56%',
            scrub: 1.4,
          },
        }
      );
    });

    // 3. Deep-Ocean Weightless Card & Section Reveal (`ease: 'sine.inOut'`, `scrub: 2.6` / `2.9`)
    //    - Enter (`top 94%` -> `top 28%`, staggered ~10% VH per sibling): slow floating 3D glide + Zoom In
    //    - Hold  (`top 28%` -> `bottom 28%`): crisp stable focus `scale3d(1,1,1), opacity: 1`
    //    - Exit  (`bottom 28%` -> `bottom -12%`): unhurried Zoom Out `0.82` + slide up + fade out
    const slots = gsap.utils.toArray<HTMLElement>('[data-scroll-reveal-slot="true"]');
    slots.forEach((slot) => {
      const wrapper = slot.querySelector<HTMLElement>('.gsap-reveal-wrapper');
      if (!wrapper) return;

      const dir = (slot.dataset.revealDir || 'center') as 'left' | 'right' | 'center';
      const staggerIndex = Math.max(0, Math.min(4, Number(slot.dataset.revealStagger || '0')));
      const mode = (slot.dataset.revealMode || 'full') as 'full' | 'hero-exit' | 'enter-only';
      const weight = (slot.dataset.revealWeight || 'standard') as 'standard' | 'large';
      const scrubVal = weight === 'large' ? 2.9 : 2.6;

      const xAmp = isCompact ? 34 : 76;
      const enterX = dir === 'left' ? -xAmp : dir === 'right' ? xAmp : 0;
      const enterY = isCompact ? 68 : 96;
      const enterRotY = isCompact ? 0 : dir === 'left' ? 6 : dir === 'right' ? -6 : 0;

      const exitX = dir === 'left' ? -26 : dir === 'right' ? 26 : 0;
      const exitY = isCompact ? -52 : -76;

      if (mode === 'hero-exit') {
        gsap.fromTo(
          wrapper,
          {
            x: 0,
            y: 0,
            scale: 1,
            rotationX: 0,
            opacity: 1,
            transformPerspective: 1100,
            transformOrigin: 'center top',
            force3D: true,
          },
          {
            x: exitX,
            y: exitY,
            scale: 0.82,
            rotationX: -12,
            opacity: 0,
            ease: 'sine.inOut',
            force3D: true,
            scrollTrigger: {
              trigger: slot,
              start: `bottom ${28 + staggerIndex * 2.5}%`,
              end: 'bottom -12%',
              scrub: 2.6,
              invalidateOnRefresh: true,
            },
          }
        );
        return;
      }

      const innerTargets = collectInnerCascadeTargets(wrapper);

      if (mode === 'enter-only') {
        const startPct = Math.max(76, 94 - staggerIndex * 8);
        const endPct = Math.max(26, 34 - staggerIndex * 2);

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: slot,
            start: `top ${startPct}%`,
            end: `top ${endPct}%`,
            scrub: scrubVal,
            invalidateOnRefresh: true,
          },
        });

        tl.fromTo(
          wrapper,
          {
            x: enterX,
            y: enterY,
            scale: 0.78,
            rotationX: 16,
            rotationY: enterRotY,
            transformPerspective: 1100,
            transformOrigin: 'center center',
            force3D: true,
          },
          {
            x: 0,
            y: 0,
            scale: 1,
            rotationX: 0,
            rotationY: 0,
            duration: 1,
            ease: 'sine.inOut',
            force3D: true,
          },
          0
        );

        tl.fromTo(
          wrapper,
          { opacity: 0 },
          { opacity: 1, duration: 0.56, ease: 'sine.inOut' },
          0
        );

        if (innerTargets.length > 0) {
          tl.fromTo(
            innerTargets,
            { y: 24, opacity: 0.35, force3D: true },
            {
              y: 0,
              opacity: 1,
              duration: 0.62,
              stagger: 0.12,
              ease: 'sine.inOut',
              force3D: true,
            },
            0.22
          );
        }
        return;
      }

      // Full Bidirectional Deep-Water 3-Zone Timeline (`scrub: 2.6` / `2.9`, `ease: 'sine.inOut'`)
      // Wide sequential spacing: each sibling starts 10% VH later for unmistakably distinct wave arrival!
      const h = Math.max(80, slot.offsetHeight);
      const startPct = Math.max(62, 94 - staggerIndex * 10);
      const enterEndPct = Math.max(22, 31 - staggerIndex * 3);
      const exitStartPct = 28;
      const exitEndPct = -12;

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
          scrub: scrubVal,
          invalidateOnRefresh: true,
        },
      });

      // Zone 1 Transform: Weightless `sine.inOut` glide across >65% of screen height!
      tl.fromTo(
        wrapper,
        {
          x: enterX,
          y: enterY,
          scale: 0.78,
          rotationX: 16,
          rotationY: enterRotY,
          transformPerspective: 1100,
          transformOrigin: 'center center',
          force3D: true,
        },
        {
          x: 0,
          y: 0,
          scale: 1,
          rotationX: 0,
          rotationY: 0,
          duration: enterDur,
          ease: 'sine.inOut',
          force3D: true,
        },
        0
      );

      // Zone 1 Opacity: rises steadily so the entire slow 3D zoom & unfold stays clearly legible!
      tl.fromTo(
        wrapper,
        { opacity: 0 },
        { opacity: 1, duration: enterDur * 0.58, ease: 'sine.inOut' },
        0
      );

      // Layer 2 Inner Content Cascade (Badge -> Title/Stat -> Description trailing cleanly behind glass frame)
      if (innerTargets.length > 0) {
        const innerStart = enterDur * 0.24;
        const innerSpan = enterDur * 0.72;
        const innerStagger = Math.min(
          enterDur * 0.16,
          (enterDur * 0.36) / Math.max(1, innerTargets.length)
        );
        tl.fromTo(
          innerTargets,
          { y: 24, opacity: 0.38, force3D: true },
          {
            y: 0,
            opacity: 1,
            duration: Math.max(0.05, innerSpan - innerStagger * (innerTargets.length - 1)),
            stagger: innerStagger,
            ease: 'sine.inOut',
            force3D: true,
          },
          innerStart
        );
      }

      // Zone 2: Calm Eye-Level Reading Hold (`scale3d(1,1,1)`, `opacity: 1`)
      tl.to(
        wrapper,
        {
          x: 0,
          y: 0,
          scale: 1,
          rotationX: 0,
          rotationY: 0,
          opacity: 1,
          duration: holdDur,
          ease: 'none',
          force3D: true,
        },
        enterDur
      );

      // Zone 3: Unhurried `sine.inOut` Exit + Zoom Out (`scale 1 -> 0.82`, `y: -76px`, `rotateX: -12deg`)
      tl.to(
        wrapper,
        {
          x: exitX,
          y: exitY,
          scale: 0.82,
          rotationX: -12,
          rotationY: 0,
          opacity: 0,
          duration: exitDur,
          ease: 'sine.inOut',
          force3D: true,
        },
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

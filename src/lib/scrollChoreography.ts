import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { SectionId } from '../store/useLabStore';

gsap.registerPlugin(ScrollTrigger);

export interface ScrollChoreographyState {
  camX: number;
  camY: number;
  camZ: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  fov: number;

  anchorX: number;
  anchorY: number;
  anchorZ: number;
  scale: number;
  tiltX: number;
  tiltZ: number;
}

interface SectionPose {
  id: SectionId;
  cam: [number, number, number];
  look: [number, number, number];
  fov: number;
  anchor: [number, number, number];
  scale: number;
  tilt: [number, number];
  holdFraction?: number;
}

const SECTION_POSES: SectionPose[] = [
  // Section 01 — Eye-Level Asymmetric Spatial Hero (`z = 5.4, y = 0`)
  // Jellyfish perched gracefully in upper-right quadrant (`x = +1.78, y = +0.82, z = 0.0`, ~73% X / ~30% Y)
  // tilted ~+0.14 rad so tentacles drape freely into open right space well above the bottom 4 stat cards!
  {
    id: 'hero',
    cam: [0.0, 0.0, 5.4],
    look: [0.0, 0.04, 0.0],
    fov: 44,
    anchor: [1.78, 0.82, 0.0],
    scale: 0.88,
    tilt: [0.04, -0.14],
  },
  // Section 02 — Deep ~42° Upward Vault Shot (`cam: [-0.35, -2.3, 2.75] -> look: [0.35, 0.8, 0]`)
  // Tilts jellyfish bell backward (`tiltX: -0.46`) to reveal the 22-pleat ribbed violet-indigo sub-umbrella vault!
  {
    id: 'about',
    cam: [-0.35, -2.3, 2.75],
    look: [0.35, 0.8, 0.0],
    fov: 46,
    anchor: [1.02, 1.04, -0.04],
    scale: 1.04,
    tilt: [-0.46, 0.2],
  },
  // Section 03 — 3/4 Side Orbital Angle (`x = -2.12, y = 0.42, z = 4.58` — diagonal parallax orbit)
  {
    id: 'ai',
    cam: [-2.12, 0.42, 4.58],
    look: [-0.15, 0.14, -0.05],
    fov: 44,
    anchor: [-0.62, 0.26, -0.14],
    scale: 0.94,
    tilt: [0.06, 0.16],
  },
  // Section 04 — Diagonal Low-Underside Panoramic Variant (wide shoal orbits + underside vault glimpse)
  {
    id: 'works',
    cam: [-0.85, -1.45, 5.25],
    look: [0.25, 0.42, -0.15],
    fov: 46,
    anchor: [1.14, 0.68, -0.16],
    scale: 0.96,
    tilt: [-0.32, 0.16],
  },
  // Section 05 — Macro Close-Up (`z = 2.82, y = 0.35` — intimate inspection of 16 radial canals & glass refraction)
  {
    id: 'studio',
    cam: [0.0, 0.35, 2.82],
    look: [0.0, -0.06, 0.0],
    fov: 42,
    anchor: [0.0, -0.16, 0.0],
    scale: 0.94,
    tilt: [0.08, 0.02],
    holdFraction: 0.5,
  },
  // Section 06 — High-Angle Top-Down (`y = 2.42, z = 4.48` — looking down onto bioluminescent jellyfish crown)
  {
    id: 'career',
    cam: [0.28, 2.42, 4.48],
    look: [-0.32, -0.14, -0.05],
    fov: 45,
    anchor: [-0.72, 0.05, -0.14],
    scale: 0.95,
    tilt: [-0.14, 0.12],
  },
  // Section 07 — Calm Wide Centered Finale (`y = 0.2, z = 5.8`), held from Writing through Contact
  {
    id: 'writing',
    cam: [0.0, 0.2, 5.8],
    look: [0.0, 0.12, 0.0],
    fov: 43,
    anchor: [0.0, 0.56, -0.1],
    scale: 0.95,
    tilt: [0.03, -0.02],
  },
  {
    id: 'contact',
    cam: [0.0, 0.2, 5.8],
    look: [0.0, 0.12, 0.0],
    fov: 43,
    anchor: [0.0, 0.56, -0.1],
    scale: 0.95,
    tilt: [0.03, -0.02],
  },
];

function poseToState(p: SectionPose, mobileXScale = 1): ScrollChoreographyState {
  return {
    camX: p.cam[0] * mobileXScale,
    camY: p.cam[1],
    camZ: p.cam[2],
    lookX: p.look[0] * mobileXScale,
    lookY: p.look[1],
    lookZ: p.look[2],
    fov: p.fov,
    anchorX: p.anchor[0] * mobileXScale,
    anchorY: p.anchor[1],
    anchorZ: p.anchor[2],
    scale: p.scale,
    tiltX: p.tilt[0],
    tiltZ: p.tilt[1],
  };
}

export const scrollChoreography: ScrollChoreographyState = poseToState(SECTION_POSES[0]);

let activeTimeline: gsap.core.Timeline | null = null;
let resizeHandler: (() => void) | null = null;

function buildChoreographyTimeline(): void {
  if (activeTimeline) {
    activeTimeline.scrollTrigger?.kill();
    activeTimeline.kill();
    activeTimeline = null;
  }

  const isCompact = typeof window !== 'undefined' && window.innerWidth < 1024;
  const mobileXScale = isCompact ? 0.38 : 1.0;

  const docEl = document.documentElement;
  const vh = window.innerHeight || 900;
  const maxScroll = Math.max(1, docEl.scrollHeight - vh);

  const stops: Array<{ at: number; state: ScrollChoreographyState }> = [];

  for (let i = 0; i < SECTION_POSES.length; i++) {
    const pose = SECTION_POSES[i];
    const el = document.querySelector<HTMLElement>(`[data-section-id="${pose.id}"]`);
    const fallbackAt = i / Math.max(1, SECTION_POSES.length - 1);

    let at = fallbackAt;
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY;
      at = i === 0 ? 0 : Math.max(0.02, Math.min(0.985, (top - vh * 0.08) / maxScroll));
    }

    if (stops.length > 0 && at <= stops[stops.length - 1].at + 0.008) {
      at = Math.min(0.992, stops[stops.length - 1].at + 0.012);
    }

    const state = poseToState(pose, mobileXScale);
    stops.push({ at, state });

    if (pose.holdFraction && el) {
      const top = el.getBoundingClientRect().top + window.scrollY;
      const holdAt = Math.min(
        0.96,
        Math.max(at + 0.02, (top + el.offsetHeight * pose.holdFraction) / maxScroll)
      );
      stops.push({ at: holdAt, state });
    }
  }

  const lastStop = stops[stops.length - 1];
  if (lastStop && lastStop.at < 1.0) {
    stops.push({ at: 1.0, state: { ...lastStop.state } });
  }

  Object.assign(scrollChoreography, stops[0].state);

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: document.body,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.45,
      invalidateOnRefresh: true,
    },
  });

  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    const duration = Math.max(0.001, b.at - a.at);
    tl.to(
      scrollChoreography,
      {
        ...b.state,
        duration,
        ease: 'sine.inOut',
      },
      a.at
    );
  }

  activeTimeline = tl;
}

export function initScrollChoreography(): () => void {
  buildChoreographyTimeline();

  let lastViewportW = typeof window !== 'undefined' ? window.innerWidth : 1440;
  let resizeTimer: number | null = null;
  resizeHandler = () => {
    if (window.innerWidth <= 768 && Math.abs(window.innerWidth - lastViewportW) < 2) {
      return;
    }
    lastViewportW = window.innerWidth;
    if (resizeTimer !== null) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      buildChoreographyTimeline();
      ScrollTrigger.refresh();
    }, 220);
  };

  window.addEventListener('resize', resizeHandler, { passive: true });
  ScrollTrigger.refresh();

  return () => {
    if (resizeTimer !== null) window.clearTimeout(resizeTimer);
    if (resizeHandler) {
      window.removeEventListener('resize', resizeHandler);
      resizeHandler = null;
    }
    if (activeTimeline) {
      activeTimeline.scrollTrigger?.kill();
      activeTimeline.kill();
      activeTimeline = null;
    }
  };
}

export function refreshScrollChoreography(): void {
  buildChoreographyTimeline();
  ScrollTrigger.refresh();
}

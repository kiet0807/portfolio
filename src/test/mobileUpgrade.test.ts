import { describe, expect, it } from 'vitest';
import { PORTFOLIO_DATA } from '../data/portfolioData';
import { contrastRatio } from '../lib/contrast';
import { HERO_POSE, poseToState } from '../lib/scrollChoreography';
import { COMPACT_SECTIONS, DESKTOP_SECTIONS, getOrderedSections, getSectionIndex } from '../lib/sections';

type RGB = [number, number, number];

function blendAlpha(fg: RGB, alpha: number, bg: RGB): RGB {
  return [
    Math.round(fg[0] * alpha + bg[0] * (1 - alpha)),
    Math.round(fg[1] * alpha + bg[1] * (1 - alpha)),
    Math.round(fg[2] * alpha + bg[2] * (1 - alpha)),
  ];
}

describe('P1-07 responsive section order', () => {
  it('keeps the original editorial sequence on desktop', () => {
    expect(DESKTOP_SECTIONS.map((s) => s.id)).toEqual([
      'hero',
      'about',
      'ai',
      'works',
      'studio',
      'career',
      'writing',
      'contact',
    ]);
    expect(getSectionIndex('works', false)).toBe('04');
  });

  it('places Selected Works immediately after Hero on compact viewports without dropping sections', () => {
    expect(COMPACT_SECTIONS.map((s) => s.id)).toEqual([
      'hero',
      'works',
      'career',
      'ai',
      'about',
      'studio',
      'writing',
      'contact',
    ]);
    expect(getSectionIndex('works', true)).toBe('02');
    expect(getOrderedSections(true)).toHaveLength(DESKTOP_SECTIONS.length);
  });
});

describe('P1-06 mobile hero 3D framing & AA contrast', () => {
  it('separates the compact hero jellyfish into the upper stage while keeping desktop right-aligned', () => {
    const desktop = poseToState(HERO_POSE, false);
    const compact = poseToState(HERO_POSE, true, { height: 812, isMobile: true });

    expect(desktop.anchorX).toBeGreaterThan(1.5);
    expect(desktop.anchorY).toBeCloseTo(0.82, 2);

    expect(compact.anchorX).toBe(0);
    expect(compact.anchorY).toBeGreaterThan(2.4);
  });

  it.each([
    { label: '360x740', height: 740, cardTop: 198, isMobile: true },
    { label: '375x812', height: 812, cardTop: 198, isMobile: true },
    { label: '414x896', height: 896, cardTop: 198, isMobile: true },
    { label: '768x1024', height: 1024, cardTop: 268, isMobile: true },
  ])(
    'projects crown to 25–35px with full bell + upper tentacles above glass card on $label',
    ({ height, cardTop, isMobile }) => {
      const state = poseToState(HERO_POSE, true, { height, isMobile });
      const camZ = state.camZ + (isMobile ? 1.15 : 0);
      const fov = state.fov + (isMobile ? 4 : 0);
      const activeScale = (isMobile ? 0.62 : 0.78) * state.scale;
      const alpha = Math.atan2(state.lookY, camZ);
      const tanHalf = Math.tan(((fov * Math.PI) / 180) / 2);

      const projectY = (wy: number, wz: number) => {
        const dz = camZ - wz;
        const yCam = wy * Math.cos(alpha) - dz * Math.sin(alpha);
        const zCam = wy * Math.sin(alpha) + dz * Math.cos(alpha);
        return (1 - yCam / (zCam * tanHalf)) * 0.5 * height;
      };

      // Matches FlowCreature.tsx rest bell geometry (crown silhouette & rim)
      const crownPx = projectY(state.anchorY + 0.145 * activeScale, 0.44 * activeScale);
      const rimPx = projectY(state.anchorY - 0.496 * activeScale, 0.6 * activeScale);
      const upperTentaclesPx = projectY(state.anchorY - 1.35 * activeScale, 0);

      expect(crownPx).toBeGreaterThanOrEqual(25);
      expect(crownPx).toBeLessThanOrEqual(35);
      expect(rimPx).toBeLessThan(cardTop - 45);
      expect(upperTentaclesPx).toBeLessThan(cardTop);
    }
  );

  it('maintains WCAG AA (>= 4.5) on the mobile hero glass deck even over bright jellyfish pixels', () => {
    const darkDeckOverBrightJelly = blendAlpha([11, 22, 48], 0.94, [255, 255, 255]);
    const darkTokens: Record<string, RGB> = {
      ink: [248, 250, 252],
      body: [148, 168, 198],
      steel: [130, 151, 186],
      cyan: [125, 211, 252],
    };
    for (const [name, color] of Object.entries(darkTokens)) {
      expect(contrastRatio(color, darkDeckOverBrightJelly), `dark ${name}`).toBeGreaterThanOrEqual(4.5);
    }

    const lightDeckOverDeepCobalt = blendAlpha([255, 255, 255], 0.94, [29, 78, 216]);
    const lightTokens: Record<string, RGB> = {
      ink: [6, 14, 34],
      body: [43, 62, 94],
      steel: [86, 107, 142],
      cyan: [29, 78, 216],
    };
    for (const [name, color] of Object.entries(lightTokens)) {
      expect(contrastRatio(color, lightDeckOverDeepCobalt), `light ${name}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

// Only the file names are used: the pictures themselves are never loaded.
const SHOT_FILES = Object.keys(import.meta.glob('../../public/projects/shots/*.webp'));

describe('P1-04 real product screenshot slots', () => {
  it.each(['en', 'vi'] as const)('gives all 6 featured projects a real screenshot in %s', (lang) => {
    const featured = PORTFOLIO_DATA[lang].works.featured;
    expect(featured).toHaveLength(6);

    for (const project of featured) {
      expect(project.productShot).toBeDefined();
      expect(project.productShot.src).toBe(project.productShot.suggestedPath);
      expect(SHOT_FILES).toContain(`../../public${project.productShot.src}`);
      expect(project.productShot.alt.trim().length).toBeGreaterThan(10);
      expect(project.productShot.sceneLabel.trim().length).toBeGreaterThan(6);
      expect(project.productShot.caption.trim().length).toBeGreaterThan(10);
      expect(project.productShot.suggestedPath).toBe(`/projects/shots/${project.id}.webp`);
    }
  });

  it('localizes Vietnamese product shot descriptions instead of reusing English copy', () => {
    const enShots = PORTFOLIO_DATA.en.works.featured.map((p) => p.productShot);
    const viShots = PORTFOLIO_DATA.vi.works.featured.map((p) => p.productShot);
    for (let i = 0; i < enShots.length; i++) {
      expect(viShots[i].sceneLabel).not.toBe(enShots[i].sceneLabel);
      expect(viShots[i].caption).not.toBe(enShots[i].caption);
    }
  });
});

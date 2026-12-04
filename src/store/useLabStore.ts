import { create } from 'zustand';
import type { OceanAudioStatus } from '../audio/oceanAmbience';

export type Language = 'en' | 'vi';
export type ThemeMode = 'dark' | 'light';
export type IntroPhase = 'loading' | 'shutter' | 'dolly' | 'done';

// Extended with all 7 sections while keeping backwards-compatible keys used by `portfolioData.ts`
export type SectionId = 'hero' | 'about' | 'ai' | 'works' | 'studio' | 'career' | 'lab' | 'contact';

export type CrystalPresetId =
  | 'crystalAzure'
  | 'holographicOpal'
  | 'electricAurora'
  | 'prismaticDiamond';

// Preserves 100% compatibility with untouched `src/data/portfolioData.ts`
export type ColorPresetId =
  | CrystalPresetId
  | 'iridescent'
  | 'lavender'
  | 'cyan'
  | 'coral'
  | 'prism';

export interface CrystalPresetConfig {
  id: CrystalPresetId;
  label: string;
  shortLabel: string;
  swatchClass: string;
  primary: string;
  secondary: string;
  tertiary: string;
  attenuation: string;
  veinGlow: string;
  dispersionBoost: number;
  diamondMix: number;
}

export const CRYSTAL_PRESETS: Record<CrystalPresetId, CrystalPresetConfig> = {
  crystalAzure: {
    id: 'crystalAzure',
    label: 'Crystal Azure & Iris',
    shortLabel: 'Azure',
    swatchClass: 'swatch-crystal-azure',
    primary: '#38BDF8',
    secondary: '#818CF8',
    tertiary: '#FFFFFF',
    attenuation: '#BAE6FD',
    veinGlow: '#7DD3FC',
    dispersionBoost: 0.24,
    diamondMix: 0.0,
  },
  holographicOpal: {
    id: 'holographicOpal',
    label: 'Holographic Opal',
    shortLabel: 'Opal',
    swatchClass: 'swatch-holographic-opal',
    primary: '#2DD4BF',
    secondary: '#A855F7',
    tertiary: '#FB7185',
    attenuation: '#DDD6FE',
    veinGlow: '#5EEAD4',
    dispersionBoost: 0.34,
    diamondMix: 0.0,
  },
  electricAurora: {
    id: 'electricAurora',
    label: 'Electric Aurora',
    shortLabel: 'Aurora',
    swatchClass: 'swatch-electric-aurora',
    primary: '#4F46E5',
    secondary: '#E879F9',
    tertiary: '#22D3EE',
    attenuation: '#E0E7FF',
    veinGlow: '#67E8F9',
    dispersionBoost: 0.38,
    diamondMix: 0.0,
  },
  prismaticDiamond: {
    id: 'prismaticDiamond',
    label: 'Pure Prismatic Diamond',
    shortLabel: 'Diamond',
    swatchClass: 'swatch-prismatic-diamond',
    primary: '#F8FAFC',
    secondary: '#E2E8F0',
    tertiary: '#FFFFFF',
    attenuation: '#F1F5F9',
    veinGlow: '#FFFFFF',
    dispersionBoost: 0.62,
    diamondMix: 1.0,
  },
};

export const CRYSTAL_PRESET_LIST: CrystalPresetConfig[] = [
  CRYSTAL_PRESETS.crystalAzure,
  CRYSTAL_PRESETS.holographicOpal,
  CRYSTAL_PRESETS.electricAurora,
  CRYSTAL_PRESETS.prismaticDiamond,
];

export function resolveCrystalPresetId(id: ColorPresetId | null | undefined): CrystalPresetId {
  switch (id) {
    case 'crystalAzure':
    case 'iridescent':
    case 'cyan':
      return 'crystalAzure';
    case 'holographicOpal':
    case 'coral':
      return 'holographicOpal';
    case 'electricAurora':
    case 'lavender':
      return 'electricAurora';
    case 'prismaticDiamond':
    case 'prism':
      return 'prismaticDiamond';
    default:
      return 'crystalAzure';
  }
}

const SECTION_AUTO_PRESET: Record<SectionId, CrystalPresetId> = {
  hero: 'crystalAzure',
  about: 'holographicOpal',
  ai: 'electricAurora',
  works: 'crystalAzure',
  studio: 'electricAurora',
  lab: 'electricAurora',
  career: 'holographicOpal',
  contact: 'crystalAzure',
};

export interface LabParams {
  ior: number;
  chromaticAberration: number;
  distortion: number;
  roughness: number;
  pulseSpeed: number;
  vortexSpeed: number;
  colorPreset: CrystalPresetId;
}

export const DEFAULT_LAB_PARAMS: LabParams = {
  ior: 1.42,
  chromaticAberration: 0.34,
  distortion: 0.34,
  roughness: 0.05,
  pulseSpeed: 1.0,
  vortexSpeed: 1.0,
  colorPreset: 'crystalAzure',
};

export interface MouseTelemetry {
  x: number;
  y: number;
  clientX: number;
  clientY: number;
}

interface LabStoreState {
  lang: Language;
  theme: ThemeMode;
  audioEnabled: boolean;
  audioStatus: OceanAudioStatus;
  audioVolume: number;
  sceneReady: boolean;

  // Cinematic Spatial Intro state machine
  introPhase: IntroPhase;
  introReplayTick: number;
  preloaderDone: boolean;

  // Imperative telemetry read in R3F useFrame via useLabStore.getState()
  scrollProgress: number;
  scrollVelocity: number;
  activeSection: SectionId;
  prismVortexActive: boolean;
  mouse: MouseTelemetry;
  isHolding: boolean;

  // Live Optical & Prismatic Vortex controls
  hoveredProjectId: string | null;
  hoveredColorPreset: CrystalPresetId | null;
  manualColorPreset: CrystalPresetId | null;
  shockwaveTick: number;
  labParams: LabParams;

  // Actions
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setAudioEnabled: (enabled: boolean) => void;
  toggleAudio: () => void;
  setAudioStatus: (status: OceanAudioStatus) => void;
  setAudioVolume: (volume: number) => void;
  setSceneReady: (ready: boolean) => void;
  setIntroPhase: (phase: IntroPhase) => void;
  skipIntro: () => void;
  replayIntro: () => void;
  setScrollState: (progress: number, velocity: number) => void;
  setActiveSection: (section: SectionId) => void;
  setPrismVortexActive: (active: boolean) => void;
  setMouse: (x: number, y: number, clientX: number, clientY: number) => void;
  setIsHolding: (holding: boolean) => void;
  setHoveredProject: (projectId: string | null, preset?: ColorPresetId | null) => void;
  setLabParam: <K extends keyof LabParams>(key: K, value: LabParams[K]) => void;
  setColorPreset: (preset: CrystalPresetId) => void;
  triggerShockwave: () => void;
  resetLabParams: () => void;
}

function syncDocumentLanguage(lang: Language) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.documentElement.dataset.lang = lang;
  document.title =
    lang === 'en'
      ? 'Kiet Nguyen (Kai) — Frontend & AI-Native Developer'
      : 'Kiệt Nguyễn (Kai) — Lập Trình Viên Frontend & AI-Native';
}

function syncDocumentTheme(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    meta.content = theme === 'dark' ? '#050814' : '#F8FAFF';
  }
}

// Ensure initial document attributes match default `dark` theme immediately
if (typeof document !== 'undefined') {
  syncDocumentTheme('dark');
}

// Lightweight zero-React-re-render listener channel ONLY for LeftSpatialNav's GPU scaleY laser beam!
type ScrollProgressListener = (progress: number) => void;
const scrollProgressListeners = new Set<ScrollProgressListener>();

export function subscribeScrollProgress(listener: ScrollProgressListener): () => void {
  scrollProgressListeners.add(listener);
  return () => {
    scrollProgressListeners.delete(listener);
  };
}

export const useLabStore = create<LabStoreState>((set, get) => ({
  lang: 'en',
  theme: 'dark',
  audioEnabled: true,
  audioStatus: 'awaiting-gesture',
  audioVolume: 0.78,
  sceneReady: false,

  introPhase: 'loading',
  introReplayTick: 0,
  preloaderDone: false,

  scrollProgress: 0,
  scrollVelocity: 0,
  activeSection: 'hero',
  prismVortexActive: false,
  mouse: { x: 0, y: 0, clientX: 0, clientY: 0 },
  isHolding: false,

  hoveredProjectId: null,
  hoveredColorPreset: null,
  manualColorPreset: null,
  shockwaveTick: 0,
  labParams: { ...DEFAULT_LAB_PARAMS },

  setLang: (lang) => {
    syncDocumentLanguage(lang);
    set({ lang });
  },

  toggleLang: () => {
    const nextLang: Language = get().lang === 'en' ? 'vi' : 'en';
    syncDocumentLanguage(nextLang);
    set({ lang: nextLang });
  },

  setTheme: (theme) => {
    syncDocumentTheme(theme);
    set({ theme });
  },

  toggleTheme: () => {
    const nextTheme: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
    syncDocumentTheme(nextTheme);
    set({ theme: nextTheme });
  },

  setAudioEnabled: (enabled) => set({ audioEnabled: enabled }),
  toggleAudio: () => set((state) => ({ audioEnabled: !state.audioEnabled })),
  setAudioStatus: (audioStatus) =>
    set((state) => (state.audioStatus === audioStatus ? state : { audioStatus })),
  setAudioVolume: (volume) => set({ audioVolume: Math.max(0, Math.min(1, volume)) }),

  setSceneReady: (sceneReady) => set({ sceneReady }),

  setIntroPhase: (introPhase) =>
    set({
      introPhase,
      preloaderDone: introPhase === 'done' || introPhase === 'dolly',
    }),

  skipIntro: () =>
    set({
      introPhase: 'done',
      preloaderDone: true,
    }),

  replayIntro: () =>
    set((state) => ({
      introPhase: 'loading',
      preloaderDone: false,
      introReplayTick: state.introReplayTick + 1,
    })),

  // Zero-GC in-place scroll telemetry: NEVER wakes React/Zustand subscribers on scroll ticks!
  // Only notifies LeftSpatialNav's direct DOM ref `scaleY(...)` listener.
  setScrollState: (rawProgress, scrollVelocity) => {
    const state = get();
    const clamped = Math.max(0, Math.min(1, rawProgress));
    const changed = state.scrollProgress !== clamped;
    state.scrollProgress = clamped;
    state.scrollVelocity = scrollVelocity;
    if (changed) {
      scrollProgressListeners.forEach((cb) => cb(clamped));
    }
  },

  setActiveSection: (activeSection) =>
    set((state) => {
      if (state.activeSection === activeSection) return state;
      const nextPreset =
        state.hoveredColorPreset ??
        state.manualColorPreset ??
        SECTION_AUTO_PRESET[activeSection];
      return {
        activeSection,
        labParams:
          state.labParams.colorPreset === nextPreset
            ? state.labParams
            : { ...state.labParams, colorPreset: nextPreset },
      };
    }),

  setPrismVortexActive: (prismVortexActive) =>
    set((state) => (state.prismVortexActive === prismVortexActive ? state : { prismVortexActive })),

  // Zero-GC in-place pointer update: read imperatively inside R3F useFrame with 0 subscriber fan-out!
  setMouse: (x, y, clientX, clientY) => {
    const m = get().mouse;
    m.x = x;
    m.y = y;
    m.clientX = clientX;
    m.clientY = clientY;
  },

  setIsHolding: (isHolding) => set({ isHolding }),

  setHoveredProject: (hoveredProjectId, preset = null) =>
    set((state) => {
      const mapped = hoveredProjectId && preset ? resolveCrystalPresetId(preset) : null;
      const fallback = state.manualColorPreset ?? SECTION_AUTO_PRESET[state.activeSection];
      return {
        hoveredProjectId,
        hoveredColorPreset: mapped,
        labParams: {
          ...state.labParams,
          colorPreset: mapped ?? fallback,
        },
      };
    }),

  setLabParam: (key, value) =>
    set((state) => ({
      labParams: {
        ...state.labParams,
        [key]: value,
      },
    })),

  setColorPreset: (colorPreset) =>
    set((state) => ({
      manualColorPreset: colorPreset,
      labParams: {
        ...state.labParams,
        colorPreset,
      },
    })),

  triggerShockwave: () =>
    set((state) => ({
      shockwaveTick: state.shockwaveTick + 1,
    })),

  resetLabParams: () =>
    set((state) => ({
      manualColorPreset: null,
      hoveredColorPreset: null,
      labParams: {
        ...DEFAULT_LAB_PARAMS,
        colorPreset: SECTION_AUTO_PRESET[state.activeSection],
      },
    })),
}));

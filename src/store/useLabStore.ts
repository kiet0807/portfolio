import { create } from 'zustand';
import type { OceanAudioStatus } from '../audio/oceanAmbience';

export type Language = 'en' | 'vi';
export type ThemeMode = 'dark' | 'light';
export type IntroPhase = 'loading' | 'shutter' | 'dolly' | 'done';

// Extended with all 7 sections while keeping backwards-compatible keys used by `portfolioData.ts`
export type SectionId = 'hero' | 'about' | 'ai' | 'works' | 'studio' | 'career' | 'lab' | 'writing' | 'contact';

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

export interface ActivePresetPalette {
  label: string;
  shortLabel: string;
  primary: string;
  secondary: string;
  tertiary: string;
  attenuation: string;
  veinGlow: string;
  dispersionBoost: number;
  diamondMix: number;
}

export interface CrystalPresetConfig {
  id: CrystalPresetId;
  swatchClass: string;
  // Dark Mode — OLED Cryo-Obsidian Bioluminescence Architecture
  label: string;
  shortLabel: string;
  primary: string;
  secondary: string;
  tertiary: string;
  attenuation: string;
  veinGlow: string;
  dispersionBoost: number;
  diamondMix: number;
  // Light Mode — Preserves 100% of Luminous Pearl & Prismatic Aurora
  light: ActivePresetPalette;
}

export const CRYSTAL_PRESETS: Record<CrystalPresetId, CrystalPresetConfig> = {
  crystalAzure: {
    id: 'crystalAzure',
    swatchClass: 'swatch-crystal-azure',
    label: 'Sapphire & Champagne Bioluminescence',
    shortLabel: 'Sapphire',
    primary: '#3B82F6',
    secondary: '#38BDF8',
    tertiary: '#F7E4C1',
    attenuation: '#2563EB',
    veinGlow: '#E6C384',
    dispersionBoost: 0.28,
    diamondMix: 0.08,
    light: {
      label: 'Crystal Aqua-Sapphire & Periwinkle',
      shortLabel: 'Crystal',
      primary: '#38BDF8',
      secondary: '#2563EB',
      tertiary: '#C7D2FE',
      attenuation: '#38BDF8',
      veinGlow: '#60A5FA',
      dispersionBoost: 0.24,
      diamondMix: 0.08,
    },
  },
  holographicOpal: {
    id: 'holographicOpal',
    swatchClass: 'swatch-holographic-opal',
    label: 'Abyssal Cyan & Warm Gold',
    shortLabel: 'Abyssal',
    primary: '#0EA5E9',
    secondary: '#38BDF8',
    tertiary: '#F7E4C1',
    attenuation: '#0284C7',
    veinGlow: '#F5D491',
    dispersionBoost: 0.3,
    diamondMix: 0.06,
    light: {
      label: 'Glacier Aqua & Cerulean Crystal',
      shortLabel: 'Glacier',
      primary: '#0EA5E9',
      secondary: '#0284C7',
      tertiary: '#BAE6FD',
      attenuation: '#38BDF8',
      veinGlow: '#7DD3FC',
      dispersionBoost: 0.26,
      diamondMix: 0.08,
    },
  },
  electricAurora: {
    id: 'electricAurora',
    swatchClass: 'swatch-electric-aurora',
    label: 'Astral Indigo & Champagne',
    shortLabel: 'Astral',
    primary: '#4F46E5',
    secondary: '#60A5FA',
    tertiary: '#F7E4C1',
    attenuation: '#3730A3',
    veinGlow: '#EAD4AA',
    dispersionBoost: 0.32,
    diamondMix: 0.08,
    light: {
      label: 'Iridescent Periwinkle & Sky Sapphire',
      shortLabel: 'Periwinkle',
      primary: '#60A5FA',
      secondary: '#818CF8',
      tertiary: '#C7D2FE',
      attenuation: '#60A5FA',
      veinGlow: '#818CF8',
      dispersionBoost: 0.28,
      diamondMix: 0.08,
    },
  },
  prismaticDiamond: {
    id: 'prismaticDiamond',
    swatchClass: 'swatch-prismatic-diamond',
    label: 'Champagne Gold & Sapphire',
    shortLabel: 'Champagne',
    primary: '#60A5FA',
    secondary: '#F5D491',
    tertiary: '#FFFBEB',
    attenuation: '#3B82F6',
    veinGlow: '#E6C384',
    dispersionBoost: 0.36,
    diamondMix: 0.14,
    light: {
      label: 'Clear Sky Sapphire & Ice Nacre',
      shortLabel: 'Sky Ice',
      primary: '#7DD3FC',
      secondary: '#38BDF8',
      tertiary: '#E0F2FE',
      attenuation: '#7DD3FC',
      veinGlow: '#60A5FA',
      dispersionBoost: 0.3,
      diamondMix: 0.12,
    },
  },
};

export const CRYSTAL_PRESET_LIST: CrystalPresetConfig[] = [
  CRYSTAL_PRESETS.crystalAzure,
  CRYSTAL_PRESETS.holographicOpal,
  CRYSTAL_PRESETS.electricAurora,
  CRYSTAL_PRESETS.prismaticDiamond,
];

export function getActivePresetPalette(
  preset: CrystalPresetConfig,
  theme: ThemeMode
): ActivePresetPalette {
  if (theme === 'light') return preset.light;
  return preset;
}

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
  about: 'crystalAzure',
  ai: 'holographicOpal',
  works: 'crystalAzure',
  studio: 'holographicOpal',
  lab: 'holographicOpal',
  career: 'electricAurora',
  writing: 'crystalAzure',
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

  introPhase: IntroPhase;
  introReplayTick: number;
  preloaderDone: boolean;

  scrollProgress: number;
  scrollVelocity: number;
  activeSection: SectionId;
  prismVortexActive: boolean;
  mouse: MouseTelemetry;
  isHolding: boolean;

  hoveredProjectId: string | null;
  hoveredColorPreset: CrystalPresetId | null;
  manualColorPreset: CrystalPresetId | null;
  shockwaveTick: number;
  labParams: LabParams;
  kaiOpen: boolean;
  kaiThinking: boolean;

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
  setKaiOpen: (open: boolean) => void;
  toggleKaiOpen: () => void;
  setKaiThinking: (thinking: boolean) => void;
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
    meta.content = theme === 'dark' ? '#050A18' : '#F8FAFF';
  }
}

if (typeof document !== 'undefined') {
  syncDocumentTheme('dark');
}

type ScrollProgressListener = (progress: number) => void;
const scrollProgressListeners = new Set<ScrollProgressListener>();

export function subscribeScrollProgress(listener: ScrollProgressListener): () => void {
  scrollProgressListeners.add(listener);
  return () => {
    scrollProgressListeners.delete(listener);
  };
}

const AUDIO_MUTED_STORAGE_KEY = 'kai-lab-audio-muted';

function readInitialAudioEnabled(): boolean {
  // Sound is opt-in: only a visitor who turned it on before hears it again
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(AUDIO_MUTED_STORAGE_KEY) === '0';
  } catch {
    return false;
  }
}

function persistAudioEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUDIO_MUTED_STORAGE_KEY, enabled ? '0' : '1');
  } catch {
    // ignore storage restrictions
  }
}

const initialAudioEnabled = readInitialAudioEnabled();

export const useLabStore = create<LabStoreState>((set, get) => ({
  lang: 'en',
  theme: 'dark',
  audioEnabled: initialAudioEnabled,
  audioStatus: initialAudioEnabled ? 'awaiting-gesture' : 'muted',
  audioVolume: 0.78,
  sceneReady: false,

  introPhase: 'loading',
  introReplayTick: numberOfZero(),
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
  kaiOpen: false,
  kaiThinking: false,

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

  setAudioEnabled: (enabled) => {
    persistAudioEnabled(enabled);
    set({
      audioEnabled: enabled,
      audioStatus: enabled ? get().audioStatus : 'muted',
    });
  },
  toggleAudio: () =>
    set((state) => {
      const next = !state.audioEnabled;
      persistAudioEnabled(next);
      return {
        audioEnabled: next,
        audioStatus: next ? state.audioStatus : 'muted',
      };
    }),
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

  setKaiOpen: (kaiOpen) => set({ kaiOpen }),
  toggleKaiOpen: () => set((state) => ({ kaiOpen: !state.kaiOpen })),
  setKaiThinking: (kaiThinking) =>
    set((state) => (state.kaiThinking === kaiThinking ? state : { kaiThinking })),
}));

function numberOfZero(): number {
  return 0;
}

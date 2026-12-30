import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { audioEngine } from '../../lib/audioEngine';
import { scrollToSection } from '../../lib/smoothScroll';
import {
  CRYSTAL_PRESET_LIST,
  getActivePresetPalette,
  useLabStore,
  type CrystalPresetId,
} from '../../store/useLabStore';

interface LabChromeProps {
  /** When `true`, renders inline inside the shared bottom-right desktop dock beside the Kai trigger. */
  inline?: boolean;
}

export function LabChrome({ inline = false }: LabChromeProps) {
  const lang = useLabStore((s) => s.lang);
  const theme = useLabStore((s) => s.theme);
  const colorPreset = useLabStore((s) => s.labParams.colorPreset);
  const introPhase = useLabStore((s) => s.introPhase);
  const setColorPreset = useLabStore((s) => s.setColorPreset);
  const resetLabParams = useLabStore((s) => s.resetLabParams);

  const visible = introPhase === 'dolly' || introPhase === 'done';

  const handleSelectPreset = (id: CrystalPresetId, idx: number) => {
    audioEngine.playClickChime(587 + idx * 55);
    setColorPreset(id);
  };

  return (
    <div
      data-no-hold="true"
      className={`vision-glass-fixed pointer-events-auto items-center gap-2.5 rounded-full px-3.5 py-2 transition-[transform,opacity] duration-700 ease-out ${
        inline ? 'flex' : 'fixed bottom-5 right-5 z-30 hidden lg:flex'
      } ${visible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}`}
    >
      <span className="pl-1 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-pearl-steel">
        {lang === 'en' ? 'Optics' : 'Quang học'}
      </span>

      <div className="flex items-center gap-1.5" role="group" aria-label={lang === 'en' ? 'Crystal preset selector' : 'Chọn màu tinh thể'}>
        {CRYSTAL_PRESET_LIST.map((preset, idx) => {
          const active = colorPreset === preset.id;
          const pal = getActivePresetPalette(preset, theme);
          return (
            <button
              key={preset.id}
              type="button"
              data-no-hold="true"
              title={pal.label}
              aria-label={pal.label}
              aria-pressed={active}
              onClick={() => handleSelectPreset(preset.id, idx)}
              className={`optics-swatch-btn group relative flex h-7 w-7 items-center justify-center rounded-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                active ? 'is-active' : 'hover:scale-105'
              }`}
            >
              <span
                className={`optics-swatch-orb block rounded-full transition-[transform,opacity,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${preset.swatchClass} ${
                  active
                    ? 'h-[18px] w-[18px] opacity-100'
                    : 'h-[18px] w-[18px] opacity-75 group-hover:opacity-100'
                }`}
              />
            </button>
          );
        })}
      </div>

      <div className="mx-0.5 h-4 w-px bg-pearl-indigo/25" />

      <button
        type="button"
        data-no-hold="true"
        title={lang === 'en' ? 'Jump to Prism Lab' : 'Tới Prism Lab'}
        aria-label={lang === 'en' ? 'Jump to Prism Lab' : 'Tới Prism Lab'}
        onClick={() => {
          audioEngine.playClickChime(659.25);
          scrollToSection('studio');
        }}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-pearl-body transition-colors hover:bg-pearl-indigo/15 hover:text-pearl-cyan"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        data-no-hold="true"
        title={lang === 'en' ? 'Reset optics' : 'Đặt lại quang học'}
        aria-label={lang === 'en' ? 'Reset optics' : 'Đặt lại quang học'}
        onClick={() => {
          audioEngine.playClickChime(523.25);
          resetLabParams();
        }}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-pearl-steel transition-colors hover:bg-pearl-indigo/15 hover:text-pearl-cyan"
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

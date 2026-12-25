import { RotateCcw, Sliders, Sparkles, Waves } from 'lucide-react';
import { PORTFOLIO_DATA } from '../../data/portfolioData';
import { audioEngine } from '../../lib/audioEngine';
import { getSectionIndex, useIsCompactViewport } from '../../lib/sections';
import { createMagneticHandlers, createSpotlightHandlers } from '../../lib/spotlight';
import {
  CRYSTAL_PRESET_LIST,
  getActivePresetPalette,
  useLabStore,
  type CrystalPresetId,
} from '../../store/useLabStore';
import { ScrollViewportReveal } from '../ui/ScrollViewportReveal';

function StudioRangeSlider({
  label,
  valueDisplay,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  valueDisplay: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (next: number) => void;
}) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));

  return (
    <label className="block">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-pearl-ink">{label}</span>
        <span className="vision-chip rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold text-pearl-cyan tabular-nums">
          {valueDisplay}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        data-no-hold="true"
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="pearl-slider w-full"
        style={{
          background: `linear-gradient(90deg, var(--slider-fill-start) 0%, var(--slider-fill-end) ${pct}%, var(--track-bg) ${pct}%)`,
        }}
      />
    </label>
  );
}

export function PhysicsStudioSection() {
  const lang = useLabStore((s) => s.lang);
  const theme = useLabStore((s) => s.theme);
  const labParams = useLabStore((s) => s.labParams);
  const prismVortexActive = useLabStore((s) => s.prismVortexActive);
  const setLabParam = useLabStore((s) => s.setLabParam);
  const setColorPreset = useLabStore((s) => s.setColorPreset);
  const setPrismVortexActive = useLabStore((s) => s.setPrismVortexActive);
  const triggerShockwave = useLabStore((s) => s.triggerShockwave);
  const resetLabParams = useLabStore((s) => s.resetLabParams);

  const controls = PORTFOLIO_DATA[lang].lab.controls;
  const isCompact = useIsCompactViewport();
  const sectionNum = getSectionIndex('studio', isCompact);
  const panelSpotlight = createSpotlightHandlers(1.5);
  const surgeMagnetic = createMagneticHandlers(8);

  const handleSelectPreset = (id: CrystalPresetId, idx: number) => {
    audioEngine.playClickChime(587 + idx * 55);
    setColorPreset(id);
  };

  const handleCurrentSurge = () => {
    audioEngine.playClickChime(880);
    if (!prismVortexActive) setPrismVortexActive(true);
    triggerShockwave();
  };

  return (
    <section
      id="studio"
      data-section-id="studio"
      className="relative flex flex-col justify-start px-4 py-10 sm:px-6 sm:py-14 lg:min-h-[104svh] lg:pb-[44svh] lg:pt-28"
    >
      {/* Compact open water sightline on phones/tablets so visitors see the live 3D jellyfish react above the panel */}
      <div aria-hidden="true" className="pointer-events-none h-[108px] w-full shrink-0 sm:h-[132px] lg:hidden" />

      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-start gap-5 sm:gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Left Spatial Intro Card — High-Contrast Glass Framing Keeping Lower Aquatic Stage Wide Open */}
        <ScrollViewportReveal direction="left" className="lg:col-span-5">
          <div
            data-no-hold="true"
            {...panelSpotlight}
            className="card-inner vision-glass vision-spotlight group pointer-events-auto relative rounded-[24px] p-5 sm:rounded-[28px] sm:p-6 lg:p-7"
          >
            <span
              aria-hidden="true"
              className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
            <span className="status-pill">
              <Sliders className="h-3.5 w-3.5 text-pearl-cyan" />
              {lang === 'en'
                ? `${sectionNum} · ABYSSAL SHOAL & OPTICAL LAB`
                : `${sectionNum} · PHÒNG LAB ĐÀN CÁ & QUANG HỌC ĐẠI DƯƠNG`}
            </span>

            <div className="mt-4 overflow-hidden py-1">
              <h2
                data-reveal-heading
                className="display-title text-3xl font-bold text-pearl-ink sm:text-4xl"
              >
                {lang === 'en'
                  ? 'Bioluminescent Shoal & Glass Optics'
                  : 'Đàn Cá Phát Sáng & Quang Học 3D'}
              </h2>
            </div>

            <div
              data-reveal-rule
              aria-hidden="true"
              className="mt-3.5 h-px w-full max-w-xs bg-gradient-to-r from-pearl-cyan/60 via-pearl-indigo/40 to-transparent"
            />

            <p className="mt-3.5 text-sm leading-relaxed text-pearl-body sm:text-[15px]">
              {lang === 'en'
                ? 'Sculpt real-time refraction, prismatic dispersion, jellyfish cadence, and ocean current velocity for the pearlescent marine school gliding around the jellyfish. Sweep your cursor to part the current or send a hydrodynamic surge.'
                : 'Tinh chỉnh trực tiếp chiết suất kính, tán sắc cầu vồng, nhịp bơi sứa pha lê và tốc độ dòng chảy của đàn cá ngọc trai đang uốn lượn quanh sứa. Rê chuột để rẽ luồng nước hoặc kích hoạt xung lực hải lưu.'}
            </p>

            {/* Live Marine School Status Pill */}
            <div className="vision-tile mt-5 inline-flex items-center gap-2.5 rounded-full px-4 py-2 font-mono text-[11px] font-medium text-pearl-ink">
              <span
                className={`h-2.5 w-2.5 rounded-full transition-colors ${
                  prismVortexActive
                    ? 'animate-pulse-soft bg-pearl-cyan shadow-[0_0_12px_var(--accent-glow-strong)]'
                    : 'bg-pearl-indigo/60'
                }`}
              />
              <span>
                {lang === 'en'
                  ? 'Marine School · Velocity-Locked Carangiform Swim'
                  : 'Đàn Cá Đại Dương · Sóng Uốn Thân & Bầy Đàn 3D'}
              </span>
            </div>
          </div>
        </ScrollViewportReveal>

        {/* Right Live Optical & Marine Current Panel */}
        <ScrollViewportReveal direction="right" staggerIndex={1} className="lg:col-span-7">
          <div
            data-no-hold="true"
            {...panelSpotlight}
            className="card-inner vision-glass vision-spotlight group pointer-events-auto relative rounded-[24px] p-5 sm:rounded-[28px] sm:p-6 lg:p-7"
          >
            <span
              aria-hidden="true"
              className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
          <div className="vision-divider flex flex-wrap items-center justify-between gap-3 border-b pb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-pearl-ink">
                {lang === 'en' ? 'Ocean Optics & Shoal Current Panel' : 'Bảng Điều Khiển Quang Học & Dòng Hải Lưu'}
              </h3>
              <p className="font-mono text-[11px] text-pearl-steel">
                {lang === 'en'
                  ? 'Pearlescent nacre glass · Dynamic tail-beat cadence · Zero-GC boids'
                  : 'Kính ngọc trai xà cừ · Tần số vẫy đuôi theo tốc độ · Vật lý bầy đàn Zero-GC'}
              </p>
            </div>

            <button
              type="button"
              data-no-hold="true"
              onClick={() => {
                audioEngine.playClickChime(523.25);
                resetLabParams();
              }}
              className="vision-chip inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 py-2 font-mono text-[11px] font-semibold text-pearl-body hover:border-pearl-cyan/50 hover:text-pearl-cyan lg:min-h-0 lg:px-3 lg:py-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{controls.reset}</span>
            </button>
          </div>

          {/* 4 Live Sliders */}
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <StudioRangeSlider
              label={lang === 'en' ? 'Refraction IOR' : 'Chiết suất (IOR)'}
              valueDisplay={labParams.ior.toFixed(2)}
              min={1.08}
              max={2.1}
              step={0.01}
              value={labParams.ior}
              onChange={(v) => setLabParam('ior', v)}
            />

            <StudioRangeSlider
              label={lang === 'en' ? 'Prismatic Dispersion' : 'Tán sắc cầu vồng'}
              valueDisplay={labParams.chromaticAberration.toFixed(2)}
              min={0.0}
              max={1.1}
              step={0.02}
              value={labParams.chromaticAberration}
              onChange={(v) => setLabParam('chromaticAberration', v)}
            />

            <StudioRangeSlider
              label={lang === 'en' ? 'Jellyfish Pulse Speed' : 'Nhịp bơi sứa pha lê'}
              valueDisplay={`${labParams.pulseSpeed.toFixed(2)}×`}
              min={0.4}
              max={2.2}
              step={0.05}
              value={labParams.pulseSpeed}
              onChange={(v) => setLabParam('pulseSpeed', v)}
            />

            <StudioRangeSlider
              label={lang === 'en' ? 'Current & Shoal Speed' : 'Tốc độ dòng cá bơi'}
              valueDisplay={`${labParams.vortexSpeed.toFixed(2)}×`}
              min={0.35}
              max={2.4}
              step={0.05}
              value={labParams.vortexSpeed}
              onChange={(v) => setLabParam('vortexSpeed', v)}
            />
          </div>

          {/* 4 Clickable Crystal Presets */}
          <div className="mt-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-pearl-cyan">
                {controls.presets}
              </span>
              <span className="font-mono text-[10px] text-pearl-steel">
                {
                  getActivePresetPalette(
                    CRYSTAL_PRESET_LIST.find((p) => p.id === labParams.colorPreset) ??
                      CRYSTAL_PRESET_LIST[0],
                    theme
                  ).label
                }
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {CRYSTAL_PRESET_LIST.map((preset, idx) => {
                const active = labParams.colorPreset === preset.id;
                const pal = getActivePresetPalette(preset, theme);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-no-hold="true"
                    aria-pressed={active}
                    onClick={() => handleSelectPreset(preset.id, idx)}
                    className={`flex flex-col items-start gap-2 rounded-2xl border p-3 text-left transition-colors ${
                      active
                        ? 'border-pearl-cyan/50 bg-pearl-cyan/10 shadow-[0_10px_24px_-10px_var(--accent-glow-soft)]'
                        : 'vision-tile hover:border-pearl-cyan/35'
                    }`}
                  >
                    <span
                      className={`optics-swatch-btn flex h-8 w-8 items-center justify-center rounded-full ${
                        active ? 'is-active' : ''
                      }`}
                    >
                      <span
                        className={`optics-swatch-orb block h-[22px] w-[22px] rounded-full ${preset.swatchClass}`}
                      />
                    </span>
                    <span className="text-xs font-semibold leading-tight text-pearl-ink">
                      {pal.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Prominent Hydrodynamic Current Surge Trigger */}
          <div className="vision-divider mt-6 flex flex-wrap items-center justify-between gap-4 border-t pt-5">
            <button
              type="button"
              data-no-hold="true"
              data-cursor="SURGE"
              {...surgeMagnetic}
              onClick={handleCurrentSurge}
              className="cta-primary inline-flex min-h-[44px] items-center gap-2.5 rounded-full px-5 py-3 font-mono text-xs font-bold uppercase tracking-[0.1em] sm:px-6"
            >
              <Waves className="h-4 w-4" />
              <span>
                {lang === 'en' ? '[ TRIGGER CURRENT SURGE ]' : '[ KÍCH HOẠT DÒNG HẢI LƯU ]'}
              </span>
              <Sparkles className="h-3.5 w-3.5" />
            </button>

            <span className="font-mono text-[11px] text-pearl-steel">
              {lang === 'en'
                ? 'Click open water or glide cursor through the shoal ↓'
                : 'Click khoảng trống hoặc rê chuột lướt qua đàn cá ↓'}
            </span>
          </div>
          </div>
        </ScrollViewportReveal>
      </div>
    </section>
  );
}

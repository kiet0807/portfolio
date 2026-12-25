import { useState } from 'react';
import { CheckCircle2, ChevronDown, Code2, Cpu, FileCheck2, MapPin, ShieldCheck } from 'lucide-react';
import { PORTFOLIO_DATA } from '../../data/portfolioData';
import { audioEngine } from '../../lib/audioEngine';
import { refreshScrollChoreography } from '../../lib/scrollChoreography';
import { refreshScrollReveals } from '../../lib/scrollReveals';
import { getSectionIndex, useIsCompactViewport } from '../../lib/sections';
import { createSpotlightHandlers } from '../../lib/spotlight';
import { useLabStore } from '../../store/useLabStore';
import { ScrollViewportReveal } from '../ui/ScrollViewportReveal';

function PrincipleMicroVisual({ index }: { index: number }) {
  if (index === 0) {
    return (
      <div className="vision-tile mt-4 rounded-xl p-3 font-mono text-[11px] text-pearl-body">
        <div className="flex items-center justify-between text-[10px] text-pearl-cyan">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Code2 className="h-3.5 w-3.5" />
            tsconfig.strict.json
          </span>
          <span className="card-tag-pill rounded-full px-2 py-0.5 text-[9px] font-bold">
            0 JS LEFT
          </span>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5 text-[10px]">
          <div className="vision-chip rounded-lg px-2 py-1 text-center font-medium text-pearl-ink">
            OrderDTO
          </div>
          <div className="vision-chip rounded-lg px-2 py-1 text-center font-medium text-pearl-ink">
            StockSync
          </div>
          <div className="vision-chip rounded-lg px-2 py-1 text-center font-medium text-pearl-ink">
            ReturnFlow
          </div>
        </div>
      </div>
    );
  }

  if (index === 1) {
    const checks = ['import-boundary', 'query-keys', 'typed-i18n', 'rbac-guard'];
    return (
      <div className="vision-tile mt-4 rounded-xl p-3 font-mono text-[10px]">
        <div className="flex items-center justify-between text-pearl-indigo">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <ShieldCheck className="h-3.5 w-3.5 text-pearl-cyan" />
            CI LINT GATE
          </span>
          <span className="font-bold text-pearl-cyan">PASSING</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {checks.map((rule) => (
            <span
              key={rule}
              className="vision-chip inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-pearl-body"
            >
              <CheckCircle2 className="h-2.5 w-2.5 text-pearl-cyan" />
              {rule}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (index === 2) {
    const bars = [58, 82, 74, 94, 88, 96, 79, 92];
    return (
      <div className="vision-tile mt-4 rounded-xl p-3">
        <div className="flex items-center justify-between font-mono text-[10px]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-pearl-cyan">
            <FileCheck2 className="h-3.5 w-3.5" />
            VITEST · CO-LOCATED
          </span>
          <span className="font-bold text-pearl-ink tabular-nums">800+ FILES</span>
        </div>
        <div className="mt-2.5 flex h-8 items-end gap-1.5">
          {bars.map((height, bIdx) => (
            <div
              key={bIdx}
              className="flex-1 rounded-t-md bg-gradient-to-t from-pearl-indigo/80 via-pearl-violet/75 to-pearl-cyan/85"
              style={{ height: `${height}%` }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="vision-tile mt-4 rounded-xl p-3 font-mono text-[10px]">
      <div className="flex items-center justify-between text-pearl-cyan">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <Cpu className="h-3.5 w-3.5" />
          SINGLE SOURCE OF TRUTH
        </span>
        <span className="font-bold text-pearl-orchid">AGENTS.md</span>
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span className="vision-chip rounded-lg px-2.5 py-1 font-semibold text-pearl-cyan">
          Engineers
        </span>
        <div className="h-[2px] flex-1 rounded-full bg-gradient-to-r from-pearl-indigo via-pearl-violet to-pearl-cyan" />
        <span className="vision-chip rounded-lg px-2.5 py-1 font-semibold text-pearl-cyan">
          AI Agents
        </span>
      </div>
    </div>
  );
}

export function AboutBentoSection() {
  const lang = useLabStore((s) => s.lang);
  const { about, hero } = PORTFOLIO_DATA[lang];
  const isCompact = useIsCompactViewport();
  const [bioExpanded, setBioExpanded] = useState(false);
  const leadSpotlight = createSpotlightHandlers(2);
  const cardSpotlight = createSpotlightHandlers(3);

  const sectionNum = getSectionIndex('about', isCompact);
  const topPrinciples = about.principles.slice(0, 2);
  const bottomPrinciples = about.principles.slice(2, 4);
  const visibleParagraphs =
    isCompact && !bioExpanded ? about.paragraphs.slice(0, 2) : about.paragraphs;
  const hiddenParagraphCount = about.paragraphs.length - visibleParagraphs.length;

  const handleToggleBio = () => {
    audioEngine.playClickChime(640);
    setBioExpanded((prev) => !prev);
    window.setTimeout(() => {
      refreshScrollChoreography();
      refreshScrollReveals();
    }, 60);
  };

  return (
    <section
      id="about"
      data-section-id="about"
      className="relative px-4 py-10 sm:px-6 sm:py-14 lg:py-32"
    >
      <div className="mx-auto w-full max-w-7xl">
        {/* Section Header */}
        <div className="pointer-events-auto max-w-2xl">
          <span className="status-pill">
            {sectionNum} · {about.eyebrow}
          </span>
          <div className="mt-3 overflow-hidden py-1 sm:mt-4">
            <h2
              data-reveal-heading
              className="display-title text-3xl font-bold text-pearl-ink sm:text-4xl lg:text-5xl"
            >
              {about.heading}
            </h2>
          </div>
          <div
            data-reveal-rule
            aria-hidden="true"
            className="mt-3 h-px w-full max-w-md bg-gradient-to-r from-pearl-cyan/60 via-pearl-indigo/40 to-transparent sm:mt-4"
          />
          <p className="mt-2.5 text-sm text-pearl-body sm:mt-3 sm:text-base">
            {about.principlesHeading} — {hero.title} · {hero.badge}
          </p>
        </div>

        {/* 5-Cell Asymmetric VisionOS Bento Grid with Bidirectional ScrollViewportReveal */}
        <div className="pointer-events-auto mt-6 grid grid-cols-1 gap-3.5 sm:mt-8 sm:gap-5 lg:mt-10 lg:grid-cols-12">
          {/* Cell 1 (Lead Profile & Portrait — 7 cols × 2 rows) */}
          <ScrollViewportReveal direction="left" weight="large" className="lg:col-span-7 lg:row-span-2">
            <article
              data-no-hold="true"
              {...leadSpotlight}
              className="card-inner vision-glass vision-spotlight group relative flex h-full flex-col justify-between rounded-[24px] p-5 sm:rounded-[28px] sm:p-6 lg:p-8"
            >
              <span
                aria-hidden="true"
                className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
              <div>
                {/* Portrait + Live Coordinates Header */}
                <div className="vision-divider flex flex-wrap items-center justify-between gap-4 border-b pb-4 sm:pb-6">
                  <div className="flex items-center gap-3.5 sm:gap-4">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-pearl-cyan/35 shadow-[0_12px_28px_-6px_var(--accent-glow-soft)] sm:h-16 sm:w-16 lg:h-20 lg:w-20">
                      <img
                        src={hero.avatarUrl}
                        alt={hero.avatarAlt}
                        className="h-full w-full object-cover"
                        loading="eager"
                        decoding="async"
                      />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-pearl-ink sm:text-xl lg:text-2xl">
                        {hero.name}
                      </h3>
                      <p className="text-xs font-medium text-pearl-cyan sm:text-sm">
                        {hero.title} · {hero.badge}
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-[11px] text-pearl-steel">
                        <MapPin className="h-3 w-3 shrink-0 text-pearl-cyan" />
                        <span>10.7769° N, 106.7009° E · {hero.location}</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Bio Paragraphs (Compact shows first 2 + expandable toggle; Desktop shows all 4) */}
                <div className="mt-4 space-y-3 text-[14.5px] leading-relaxed text-pearl-body sm:mt-6 sm:space-y-4 sm:text-base sm:leading-relaxed">
                  {visibleParagraphs.map((paragraph, pIdx) => (
                    <p key={pIdx}>{paragraph}</p>
                  ))}
                </div>

                {isCompact && about.paragraphs.length > 2 ? (
                  <button
                    type="button"
                    data-no-hold="true"
                    aria-expanded={bioExpanded}
                    onClick={handleToggleBio}
                    className="vision-chip mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 font-mono text-xs font-semibold text-pearl-cyan hover:border-pearl-cyan/50"
                  >
                    <span>
                      {bioExpanded
                        ? lang === 'en'
                          ? 'Show less'
                          : 'Thu gọn'
                        : lang === 'en'
                          ? `Read full story (+${hiddenParagraphCount})`
                          : `Đọc đầy đủ (+${hiddenParagraphCount} đoạn)`}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-200 ${
                        bioExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                ) : null}
              </div>

              {/* Bottom Metadata Bar */}
              <div className="vision-divider mt-5 grid grid-cols-1 gap-2.5 border-t pt-4 sm:mt-8 sm:grid-cols-2 sm:gap-3 sm:pt-5">
                <div className="vision-tile rounded-2xl px-4 py-3">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-pearl-steel">
                    {about.roleLabel}
                  </span>
                  <p className="mt-0.5 text-sm font-semibold text-pearl-ink">
                    {lang === 'en'
                      ? 'Onflow Fulfillment · Primary OMS Frontend'
                      : 'Onflow Fulfillment · Frontend chính hệ thống OMS'}
                  </p>
                </div>
                <div className="vision-tile rounded-2xl px-4 py-3">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-pearl-steel">
                    {about.basedInLabel}
                  </span>
                  <p className="mt-0.5 text-sm font-semibold text-pearl-ink">{hero.location}</p>
                </div>
              </div>
            </article>
          </ScrollViewportReveal>

          {/* Cells 2 & 3 — Top Right Principles Column */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:col-span-5 lg:row-span-2 lg:grid-cols-1 lg:gap-5">
            {topPrinciples.map((principle, idx) => (
              <ScrollViewportReveal key={principle.index} direction="right" weight="large" staggerIndex={idx + 1}>
                <article
                  data-no-hold="true"
                  {...cardSpotlight}
                  className="card-inner vision-glass vision-spotlight group relative flex h-full flex-col justify-between rounded-[22px] p-4 sm:rounded-[24px] sm:p-5 lg:p-6"
                >
                  <span
                    aria-hidden="true"
                    className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  />
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="card-tag-pill rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold">
                        {principle.index}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-steel">
                        {about.principlesHeading}
                      </span>
                    </div>
                    <h3 className="mt-2.5 font-display text-lg font-bold text-pearl-ink lg:mt-3 lg:text-xl">
                      {principle.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-pearl-body lg:mt-2">
                      {principle.description}
                    </p>
                  </div>
                  <div className="hidden lg:block">
                    <PrincipleMicroVisual index={idx} />
                  </div>
                </article>
              </ScrollViewportReveal>
            ))}
          </div>

          {/* Cells 4 & 5 — Bottom Twin Principles */}
          {bottomPrinciples.map((principle, idx) => {
            const visualIdx = idx + 2;
            return (
              <ScrollViewportReveal
                key={principle.index}
                direction={idx === 0 ? 'left' : 'right'}
                weight="large"
                staggerIndex={idx}
                className="lg:col-span-6"
              >
                <article
                  data-no-hold="true"
                  {...cardSpotlight}
                  className="card-inner vision-glass vision-spotlight group relative flex h-full flex-col justify-between rounded-[22px] p-4 sm:rounded-[24px] sm:p-5 lg:p-6"
                >
                  <span
                    aria-hidden="true"
                    className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  />
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="card-tag-pill rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold">
                        {principle.index}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-steel">
                        {about.principlesHeading}
                      </span>
                    </div>
                    <h3 className="mt-2.5 font-display text-lg font-bold text-pearl-ink lg:mt-3 lg:text-xl">
                      {principle.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-pearl-body lg:mt-2">
                      {principle.description}
                    </p>
                  </div>
                  <div className="hidden lg:block">
                    <PrincipleMicroVisual index={visualIdx} />
                  </div>
                </article>
              </ScrollViewportReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

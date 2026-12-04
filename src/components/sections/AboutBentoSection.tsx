import { CheckCircle2, Code2, Cpu, FileCheck2, MapPin, ShieldCheck } from 'lucide-react';
import { PORTFOLIO_DATA } from '../../data/portfolioData';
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
        <span className="vision-chip rounded-lg px-2.5 py-1 font-semibold text-pearl-indigo">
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
  const leadSpotlight = createSpotlightHandlers(2);
  const cardSpotlight = createSpotlightHandlers(3);

  const topPrinciples = about.principles.slice(0, 2);
  const bottomPrinciples = about.principles.slice(2, 4);

  return (
    <section
      id="about"
      data-section-id="about"
      className="relative px-4 py-24 sm:px-6 sm:py-32"
    >
      <div className="mx-auto w-full max-w-7xl">
        {/* Section Header */}
        <div className="pointer-events-auto max-w-2xl">
          <span className="status-pill">
            {about.index} · {about.eyebrow}
          </span>
          <div className="mt-4 overflow-hidden py-1">
            <h2
              data-reveal-heading
              className="display-title text-4xl font-bold text-pearl-ink sm:text-5xl"
            >
              {about.heading}
            </h2>
          </div>
          <div
            data-reveal-rule
            aria-hidden="true"
            className="mt-4 h-px w-full max-w-md bg-gradient-to-r from-pearl-cyan/60 via-pearl-indigo/40 to-transparent"
          />
          <p className="mt-3 text-base text-pearl-body">
            {about.principlesHeading} — {hero.title} · {hero.badge}
          </p>
        </div>

        {/* 5-Cell Asymmetric VisionOS Bento Grid with Bidirectional ScrollViewportReveal */}
        <div className="pointer-events-auto mt-10 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Cell 1 (Lead Profile & Portrait — 7 cols × 2 rows) */}
          <ScrollViewportReveal direction="left" weight="large" className="lg:col-span-7 lg:row-span-2">
            <article
              data-no-hold="true"
              {...leadSpotlight}
              className="card-inner vision-glass vision-spotlight group relative flex h-full flex-col justify-between rounded-[28px] p-6 sm:p-8"
            >
              <span
                aria-hidden="true"
                className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
              <div>
                {/* Portrait + Live Coordinates Header */}
                <div className="vision-divider flex flex-wrap items-center justify-between gap-4 border-b pb-6">
                  <div className="flex items-center gap-4">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-pearl-cyan/35 shadow-[0_12px_28px_-6px_var(--accent-glow-soft)] sm:h-20 sm:w-20">
                      <img
                        src={hero.avatarUrl}
                        alt={hero.avatarAlt}
                        className="h-full w-full object-cover"
                        loading="eager"
                        decoding="async"
                      />
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-bold text-pearl-ink sm:text-2xl">
                        {hero.name}
                      </h3>
                      <p className="text-sm font-medium text-pearl-cyan">
                        {hero.title} · {hero.badge}
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-[11px] text-pearl-steel">
                        <MapPin className="h-3 w-3 text-pearl-cyan" />
                        10.7769° N, 106.7009° E · {hero.location}
                      </p>
                    </div>
                  </div>
                </div>

                {/* All 3 Real Bio Paragraphs */}
                <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-pearl-body sm:text-base sm:leading-relaxed">
                  {about.paragraphs.map((paragraph, pIdx) => (
                    <p key={pIdx}>{paragraph}</p>
                  ))}
                </div>
              </div>

              {/* Bottom Metadata Bar */}
              <div className="vision-divider mt-8 grid grid-cols-1 gap-3 border-t pt-5 sm:grid-cols-2">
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
          <div className="grid grid-cols-1 gap-5 lg:col-span-5 lg:row-span-2">
            {topPrinciples.map((principle, idx) => (
              <ScrollViewportReveal key={principle.index} direction="right" weight="large" staggerIndex={idx + 1}>
                <article
                  data-no-hold="true"
                  {...cardSpotlight}
                  className="card-inner vision-glass vision-spotlight group relative flex h-full flex-col justify-between rounded-[24px] p-6"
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
                    <h3 className="mt-3 font-display text-xl font-bold text-pearl-ink">
                      {principle.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-pearl-body">
                      {principle.description}
                    </p>
                  </div>
                  <PrincipleMicroVisual index={idx} />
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
                  className="card-inner vision-glass vision-spotlight group relative flex h-full flex-col justify-between rounded-[24px] p-6"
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
                    <h3 className="mt-3 font-display text-xl font-bold text-pearl-ink">
                      {principle.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-pearl-body">
                      {principle.description}
                    </p>
                  </div>
                  <PrincipleMicroVisual index={visualIdx} />
                </article>
              </ScrollViewportReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CheckCircle2, Cpu, ShieldCheck, Sparkles, Workflow } from 'lucide-react';
import { PORTFOLIO_DATA } from '../../data/portfolioData';
import { getSectionIndex, useIsCompactViewport } from '../../lib/sections';
import { createSpotlightHandlers } from '../../lib/spotlight';
import { useLabStore } from '../../store/useLabStore';
import { ScrollViewportReveal } from '../ui/ScrollViewportReveal';

gsap.registerPlugin(ScrollTrigger);

export function AiWorkflowSection() {
  const lang = useLabStore((s) => s.lang);
  const ai = PORTFOLIO_DATA[lang].about.aiWorkflow;
  const isCompact = useIsCompactViewport();
  const sectionNum = getSectionIndex('ai', isCompact);

  const sectionRef = useRef<HTMLElement>(null);
  const tracePathRef = useRef<SVGPathElement>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [hoveredStep, setHoveredStep] = useState<number | null>(null);

  const metricSpotlight = createSpotlightHandlers(2.5);
  const cardSpotlight = createSpotlightHandlers(2.5);

  useEffect(() => {
    const sectionEl = sectionRef.current;
    const pathEl = tracePathRef.current;
    if (!sectionEl || !pathEl) return;

    const totalLen = pathEl.getTotalLength();
    gsap.set(pathEl, {
      strokeDasharray: totalLen,
      strokeDashoffset: totalLen,
    });

    const st = ScrollTrigger.create({
      trigger: sectionEl,
      start: 'top 70%',
      end: 'bottom 45%',
      scrub: 0.4,
      onUpdate: (self) => {
        const p = Math.max(0, Math.min(1, self.progress));
        pathEl.style.strokeDashoffset = `${(totalLen * (1 - p)).toFixed(1)}`;
        const stepIdx = Math.min(3, Math.floor(p * 4.15));
        setActiveStep(stepIdx);
      },
    });

    return () => {
      st.kill();
    };
  }, []);

  const currentFocusStep = hoveredStep ?? activeStep;

  return (
    <section
      id="ai"
      ref={sectionRef}
      data-section-id="ai"
      className="relative px-4 py-10 sm:px-6 sm:py-14 lg:py-32"
    >
      <div className="mx-auto w-full max-w-7xl">
        {/* Header */}
        <div className="pointer-events-auto max-w-3xl">
          <span className="status-pill">
            <Workflow className="h-3.5 w-3.5 text-pearl-cyan" />
            {sectionNum} · {ai.eyebrow}
          </span>
          <div className="mt-3 overflow-hidden py-1 sm:mt-4">
            <h2
              data-reveal-heading
              className="display-title text-3xl font-bold text-pearl-ink sm:text-4xl lg:text-5xl"
            >
              {ai.heading}
            </h2>
          </div>
          <div
            data-reveal-rule
            aria-hidden="true"
            className="mt-3 h-px w-full max-w-md bg-gradient-to-r from-pearl-cyan/60 via-pearl-indigo/40 to-transparent sm:mt-4"
          />
          <p className="mt-3 text-sm leading-relaxed text-pearl-body sm:mt-4 sm:text-base lg:text-lg">
            {ai.intro}
          </p>
        </div>

        {/* 3 Hero Metric Glass Pillars (Compact 3-col strip on Phone, Expansive Pillars on Desktop) */}
        <div className="pointer-events-auto mt-6 grid grid-cols-3 gap-2 sm:mt-8 sm:gap-3.5 lg:mt-10 lg:gap-4">
          {ai.metrics.map((m, idx) => (
            <ScrollViewportReveal
              key={`ai-metric-${idx}`}
              direction={idx === 0 ? 'left' : idx === 2 ? 'right' : 'center'}
              staggerIndex={idx}
            >
              <div
                data-no-hold="true"
                {...metricSpotlight}
                className="card-inner vision-glass vision-spotlight group relative h-full rounded-2xl p-3 sm:p-5 lg:p-6"
              >
                <span
                  aria-hidden="true"
                  className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                />
                <div className="metric-accent break-words font-display text-base font-bold leading-tight tracking-[-0.03em] tabular-nums sm:text-3xl lg:text-5xl">
                  {m.value}
                </div>
                <p className="mt-1 text-[11px] font-medium leading-snug text-pearl-body sm:mt-2 sm:text-sm">
                  {m.label}
                </p>
              </div>
            </ScrollViewportReveal>
          ))}
        </div>

        {/* 4-Step Interactive Circuit Pipeline with Unobstructed Scroll-Scrubbed SVG Luminous Trace */}
        <div className="pointer-events-auto relative mt-6 sm:mt-8 lg:mt-10">
          {/* Desktop Luminous Signal Bus Rail Above Step Cards */}
          <div aria-hidden="true" className="relative mb-5 hidden h-8 items-center lg:block">
            <svg
              viewBox="0 0 1000 16"
              fill="none"
              preserveAspectRatio="none"
              className="absolute inset-x-0 top-1/2 h-4 w-full -translate-y-1/2 overflow-visible"
            >
              <defs>
                <linearGradient id="ai-circuit-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="var(--circuit-stop-a)" />
                  <stop offset="50%" stopColor="var(--circuit-stop-b)" />
                  <stop offset="100%" stopColor="var(--circuit-stop-c)" />
                </linearGradient>
                <filter id="ai-circuit-glow" x="-10%" y="-80%" width="120%" height="260%">
                  <feGaussianBlur stdDeviation="2.8" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <path
                d="M 125 8 H 875"
                stroke="rgba(148, 172, 214, 0.22)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                ref={tracePathRef}
                d="M 125 8 H 875"
                stroke="url(#ai-circuit-grad)"
                strokeWidth="3.5"
                strokeLinecap="round"
                filter="url(#ai-circuit-glow)"
              />
            </svg>

            <div className="relative z-10 grid h-full grid-cols-4 items-center">
              {ai.steps.map((step, idx) => {
                const lit = idx <= currentFocusStep;
                return (
                  <div key={step.index} className="flex justify-center">
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors duration-300 ${
                        lit
                          ? 'border-pearl-cyan bg-pearl-bg shadow-[0_0_14px_var(--accent-glow-strong)]'
                          : 'border-pearl-indigo/30 bg-pearl-bg'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full transition-colors duration-300 ${
                          lit ? 'bg-pearl-cyan' : 'bg-pearl-indigo/25'
                        }`}
                      />
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {ai.steps.map((step, idx) => {
              const lit = idx <= currentFocusStep;
              const isCurrent = idx === currentFocusStep;
              return (
                <ScrollViewportReveal
                  key={step.index}
                  direction={idx === 0 ? 'left' : idx === 3 ? 'right' : 'center'}
                  staggerIndex={idx}
                >
                  <article
                    data-no-hold="true"
                    onMouseEnter={() => {
                      setHoveredStep(idx);
                    }}
                    onMouseLeave={() => setHoveredStep(null)}
                    {...cardSpotlight}
                    className="card-inner vision-glass vision-spotlight group relative h-full rounded-[22px] p-4 sm:rounded-[24px] sm:p-5 lg:p-6"
                  >
                    <span
                      aria-hidden="true"
                      className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    />
                    <span
                      aria-hidden="true"
                      className={`card-focus-ring pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 ${
                        isCurrent ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                    <div className="flex items-center justify-between">
                      <div
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-2xl font-mono text-xs font-bold transition-colors duration-300 lg:h-10 lg:w-10 ${
                          lit
                            ? 'accent-pill-active'
                            : 'vision-chip text-pearl-steel'
                        }`}
                      >
                        {step.index}
                      </div>
                      <span
                        className={`h-2.5 w-2.5 rounded-full transition-colors duration-300 ${
                          lit
                            ? 'bg-pearl-cyan shadow-[0_0_12px_var(--accent-glow-strong)]'
                            : 'bg-pearl-indigo/20'
                        }`}
                      />
                    </div>

                    <h3 className="mt-3.5 font-display text-base font-bold text-pearl-ink sm:text-lg lg:mt-5">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-pearl-body lg:mt-2.5">
                      {step.description}
                    </p>
                  </article>
                </ScrollViewportReveal>
              );
            })}
          </div>
        </div>

        {/* Bottom Pair: Agent Toolkit Chips + Interactive Guardrails Cards */}
        <div className="pointer-events-auto mt-6 grid grid-cols-1 gap-4 sm:mt-8 sm:gap-5 lg:grid-cols-12">
          <ScrollViewportReveal direction="left" className="lg:col-span-5">
            <div
              data-no-hold="true"
              {...cardSpotlight}
              className="card-inner vision-glass vision-spotlight group relative h-full rounded-[22px] p-4 sm:rounded-[24px] sm:p-6 lg:p-7"
            >
              <span
                aria-hidden="true"
                className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-pearl-cyan" />
                <h3 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-pearl-cyan">
                  {ai.toolkitLabel}
                </h3>
              </div>

              <div className="mt-3.5 flex flex-wrap gap-2 sm:mt-5 sm:gap-2.5">
                {ai.toolkit.map((tool) => (
                  <span
                    key={tool}
                    className="vision-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] font-medium text-pearl-ink hover:-translate-y-0.5 hover:border-pearl-cyan/50 hover:text-pearl-cyan sm:px-3.5 sm:py-2 sm:text-xs"
                  >
                    <Sparkles className="h-3 w-3 text-pearl-cyan" />
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          </ScrollViewportReveal>

          <div className="lg:col-span-7">
            <div className="mb-2.5 flex items-center gap-2 px-1 sm:mb-3">
              <ShieldCheck className="h-4 w-4 text-pearl-cyan" />
              <h3 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-pearl-cyan">
                {ai.guardrailsLabel}
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
              {ai.guardrails.map((guardrail, gIdx) => (
                <ScrollViewportReveal
                  key={gIdx}
                  direction={gIdx % 2 === 0 ? 'center' : 'right'}
                  staggerIndex={gIdx % 3}
                  className={gIdx === ai.guardrails.length - 1 ? 'sm:col-span-2' : ''}
                >
                  <div
                    data-no-hold="true"
                    {...cardSpotlight}
                    className="card-inner vision-glass vision-spotlight group relative flex h-full items-start gap-2.5 rounded-2xl p-3.5 sm:gap-3 sm:p-4"
                  >
                    <span
                      aria-hidden="true"
                      className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    />
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-pearl-cyan" />
                    <p className="text-sm font-medium leading-relaxed text-pearl-ink">
                      {guardrail}
                    </p>
                  </div>
                </ScrollViewportReveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Award, Briefcase, ChevronDown, Compass, GraduationCap, Layers, Sparkles } from 'lucide-react';
import { PORTFOLIO_DATA, type SkillEntry } from '../../data/portfolioData';
import { audioEngine } from '../../lib/audioEngine';
import { refreshScrollChoreography } from '../../lib/scrollChoreography';
import { refreshScrollReveals } from '../../lib/scrollReveals';
import { getSectionIndex, useIsCompactViewport } from '../../lib/sections';
import { createSpotlightHandlers } from '../../lib/spotlight';
import { useLabStore } from '../../store/useLabStore';
import { ScrollViewportReveal } from '../ui/ScrollViewportReveal';

gsap.registerPlugin(ScrollTrigger);

function computeTenureWidth(skill: SkillEntry): number {
  if (!skill.years) return 72;
  const match = skill.years.match(/(\d+)/);
  if (!match) return 72;
  const yrs = parseInt(match[1], 10);
  if (yrs >= 6) return 100;
  if (yrs >= 4) return 82;
  if (yrs === 3) return 66;
  if (yrs === 2) return 50;
  return 38;
}

export function CareerMatrixSection() {
  const lang = useLabStore((s) => s.lang);
  const { about, lab } = PORTFOLIO_DATA[lang];
  const isCompact = useIsCompactViewport();
  const sectionNum = getSectionIndex('career', isCompact);

  const timelineRef = useRef<HTMLDivElement>(null);
  const beamRef = useRef<HTMLDivElement>(null);
  const [litMilestone, setLitMilestone] = useState(0);
  const [expandedJobs, setExpandedJobs] = useState<Record<string, boolean>>({});

  const cardSpotlight = createSpotlightHandlers(2);
  const matrixSpotlight = createSpotlightHandlers(3);

  const handleToggleJob = (id: string) => {
    audioEngine.playClickChime(640);
    setExpandedJobs((prev) => ({ ...prev, [id]: !prev[id] }));
    window.setTimeout(() => {
      refreshScrollChoreography();
      refreshScrollReveals();
    }, 80);
  };

  useEffect(() => {
    const container = timelineRef.current;
    const beam = beamRef.current;
    if (!container || !beam) return;

    gsap.set(beam, { scaleY: 0 });

    const st = ScrollTrigger.create({
      trigger: container,
      start: 'top 72%',
      end: 'bottom 45%',
      scrub: 0.35,
      onUpdate: (self) => {
        const p = Math.max(0, Math.min(1, self.progress));
        beam.style.transform = `scaleY(${p.toFixed(4)})`;
        const idx = Math.min(about.experience.length - 1, Math.floor(p * about.experience.length));
        setLitMilestone(idx);
      },
    });

    return () => {
      st.kill();
    };
  }, [about.experience.length]);

  return (
    <section
      id="career"
      data-section-id="career"
      className="relative px-4 py-10 sm:px-6 sm:py-14 lg:py-32"
    >
      <div className="mx-auto w-full max-w-7xl">
        {/* Part A: Scroll-Linked Gradient Beam Career Timeline */}
        <div className="pointer-events-auto max-w-3xl">
          <span className="status-pill">
            <Briefcase className="h-3.5 w-3.5 text-pearl-cyan" />
            {sectionNum} · {about.experienceEyebrow}
          </span>
          <div className="mt-3 overflow-hidden py-1 sm:mt-4">
            <h2
              data-reveal-heading
              className="display-title text-3xl font-bold text-pearl-ink sm:text-4xl lg:text-5xl"
            >
              {about.experienceHeading}
            </h2>
          </div>
          <div
            data-reveal-rule
            aria-hidden="true"
            className="mt-3 h-px w-full max-w-md bg-gradient-to-r from-pearl-cyan/60 via-pearl-indigo/40 to-transparent sm:mt-4"
          />
        </div>

        <div ref={timelineRef} className="pointer-events-auto relative mt-6 pl-7 sm:mt-8 sm:pl-10 lg:mt-10 lg:pl-12">
          {/* Background Spine Track */}
          <div
            aria-hidden="true"
            className="absolute bottom-4 left-2.5 top-3 w-[3px] rounded-full bg-pearl-indigo/20 sm:left-4"
          />

          {/* Scroll-Scrubbed Luminous Gradient Beam */}
          <div
            ref={beamRef}
            aria-hidden="true"
            className="absolute bottom-4 left-2.5 top-3 w-[3px] origin-top rounded-full bg-gradient-to-b from-pearl-indigo via-pearl-orchid to-pearl-cyan shadow-[0_0_16px_var(--accent-glow-strong)] will-change-transform sm:left-4"
          />

          <div className="space-y-4 sm:space-y-5 lg:space-y-6">
            {about.experience.map((exp, idx) => {
              const isLit = idx <= litMilestone;
              const collapsible = isCompact && idx >= 2;
              const isExpanded = !collapsible || Boolean(expandedJobs[exp.id]);
              return (
                <ScrollViewportReveal key={exp.id} direction="right" staggerIndex={0}>
                  <article
                    data-no-hold="true"
                    {...cardSpotlight}
                    className="card-inner vision-glass vision-spotlight group relative rounded-[22px] p-4 sm:rounded-[24px] sm:p-6 lg:p-7"
                  >
                    <span
                      aria-hidden="true"
                      className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    />
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[25px] top-6 flex h-4 w-4 items-center justify-center rounded-full border-2 border-pearl-bg transition-colors duration-300 sm:-left-[31px] lg:-left-[39px] lg:top-7 ${
                        isLit
                          ? 'bg-gradient-to-tr from-pearl-indigo to-pearl-cyan shadow-[0_0_14px_var(--accent-glow-strong)]'
                          : 'bg-pearl-steel/40'
                      }`}
                    />

                    <div className="flex flex-wrap items-start justify-between gap-2.5 sm:gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-lg font-bold text-pearl-ink sm:text-xl lg:text-2xl">
                            {exp.company}
                          </h3>
                          <span className="card-tag-pill rounded-full px-2.5 py-0.5 text-[11px] font-semibold sm:px-3 sm:text-xs">
                            {exp.role}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-pearl-body sm:mt-1.5">{exp.context}</p>
                      </div>

                      <span className="vision-chip shrink-0 rounded-full px-3 py-1 font-mono text-xs font-semibold text-pearl-ink tabular-nums">
                        {exp.period}
                      </span>
                    </div>

                    {isExpanded ? (
                      <>
                        <ul className="mt-3.5 space-y-2 text-sm leading-relaxed text-pearl-body sm:mt-4 sm:space-y-2.5 sm:text-[15px]">
                          {exp.highlights.map((item, hIdx) => (
                            <li key={hIdx} className="flex items-start gap-2.5">
                              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-r from-pearl-indigo to-pearl-cyan" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>

                        {exp.impact && (
                          <div className="mt-4 rounded-2xl border border-pearl-cyan/25 bg-gradient-to-r from-pearl-indigo/15 via-pearl-violet/12 to-pearl-cyan/15 px-3.5 py-2.5 text-sm font-semibold text-pearl-ink sm:mt-5 sm:px-4 sm:py-3">
                            <span className="inline-flex items-start gap-2">
                              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-pearl-cyan" />
                              <span>{exp.impact}</span>
                            </span>
                          </div>
                        )}

                        <div className="mt-4 flex flex-wrap gap-1.5 sm:mt-5 sm:gap-2">
                          {exp.stack.map((tech) => (
                            <span
                              key={tech}
                              className="card-tag-pill rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold sm:px-3"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      </>
                    ) : null}

                    {collapsible ? (
                      <button
                        type="button"
                        data-no-hold="true"
                        aria-expanded={isExpanded}
                        onClick={() => handleToggleJob(exp.id)}
                        className="vision-chip mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 font-mono text-xs font-semibold text-pearl-cyan hover:border-pearl-cyan/50"
                      >
                        <span>
                          {isExpanded
                            ? lang === 'en'
                              ? 'Hide details'
                              : 'Thu gọn chi tiết'
                            : lang === 'en'
                              ? `Details & stack (${exp.highlights.length})`
                              : `Xem chi tiết (${exp.highlights.length} ý)`}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    ) : null}
                  </article>
                </ScrollViewportReveal>
              );
            })}
          </div>
        </div>

        {/* Education & Recognition Row */}
        <div className="pointer-events-auto mt-10 lg:mt-14">
          <h3 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-pearl-cyan">
            {about.credentialsHeading}
          </h3>
          <div className="mt-3.5 grid grid-cols-1 gap-3 sm:mt-4 sm:grid-cols-3 sm:gap-4">
            {about.credentials.map((cred, idx) => (
              <ScrollViewportReveal
                key={idx}
                direction={idx === 0 ? 'left' : idx === 2 ? 'right' : 'center'}
                staggerIndex={idx}
              >
                <div
                  data-no-hold="true"
                  {...matrixSpotlight}
                  className="card-inner vision-glass vision-spotlight group relative h-full rounded-2xl p-4 sm:p-5"
                >
                  <span
                    aria-hidden="true"
                    className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-pearl-indigo/15 text-pearl-cyan sm:h-9 sm:w-9">
                      {idx === 0 ? (
                        <GraduationCap className="h-4 w-4" />
                      ) : (
                        <Award className="h-4 w-4" />
                      )}
                    </span>
                    <span className="font-mono text-xs font-semibold text-pearl-steel tabular-nums">
                      {cred.period}
                    </span>
                  </div>
                  <h4 className="mt-3 font-display text-sm font-bold text-pearl-ink sm:mt-4 sm:text-base">
                    {cred.title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-pearl-body">
                    {cred.organization}
                  </p>
                </div>
              </ScrollViewportReveal>
            ))}
          </div>
        </div>

        {/* Part B: Spotlight Tech Matrix (Compact Chip Cards on Phone/Tablet, Full Tenure Bars on Desktop) */}
        <div className="pointer-events-auto mt-12 sm:mt-16 lg:mt-24">
          <div className="max-w-3xl">
            <span className="status-pill">
              <Layers className="h-3.5 w-3.5 text-pearl-cyan" />
              {lab.skillsHeading}
            </span>
            <div className="mt-3 overflow-hidden py-1 sm:mt-4">
              <h3
                data-reveal-heading
                className="display-title text-2xl font-bold text-pearl-ink sm:text-3xl lg:text-4xl"
              >
                {lab.heading}
              </h3>
            </div>
            <div
              data-reveal-rule
              aria-hidden="true"
              className="mt-3 h-px w-full max-w-md bg-gradient-to-r from-pearl-cyan/60 via-pearl-indigo/40 to-transparent sm:mt-4"
            />
            <p className="mt-2.5 text-sm leading-relaxed text-pearl-body sm:mt-3 sm:text-base">
              {lab.subtitle}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:mt-8 lg:grid-cols-3 lg:gap-5">
            {lab.categories.map((cat, catIdx) => (
              <ScrollViewportReveal
                key={cat.id}
                direction={catIdx % 3 === 0 ? 'left' : catIdx % 3 === 2 ? 'right' : 'center'}
                staggerIndex={catIdx % 3}
              >
                <div
                  data-no-hold="true"
                  {...matrixSpotlight}
                  className="card-inner vision-glass vision-spotlight group relative h-full rounded-[22px] p-4 sm:rounded-[24px] sm:p-5 lg:p-6"
                >
                  <span
                    aria-hidden="true"
                    className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  />
                  <div className="vision-divider flex items-center justify-between border-b pb-2.5 lg:pb-3">
                    <h4 className="font-display text-base font-bold text-pearl-ink lg:text-lg">{cat.label}</h4>
                    <span className="font-mono text-[11px] font-bold text-pearl-cyan tabular-nums">
                      0{catIdx + 1}
                    </span>
                  </div>

                  {/* Compact high-density mirror chips below lg (< 1024px) */}
                  <div className="mt-3 flex flex-wrap gap-1.5 lg:hidden">
                    {cat.items.map((skill) => (
                      <span
                        key={skill.name}
                        className="vision-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-pearl-ink"
                      >
                        <span>{skill.name}</span>
                        {skill.years ? (
                          <span className="font-mono text-[10px] font-semibold text-pearl-cyan tabular-nums">
                            {skill.years}
                          </span>
                        ) : null}
                      </span>
                    ))}
                  </div>

                  {/* Desktop full tenure bar visualization (>= 1024px) */}
                  <div className="mt-4 hidden space-y-3 lg:block">
                    {cat.items.map((skill) => {
                      const widthPct = computeTenureWidth(skill);
                      return (
                        <div key={skill.name}>
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-pearl-ink">{skill.name}</span>
                            <span className="font-mono text-[10px] font-semibold text-pearl-cyan tabular-nums">
                              {skill.years ?? (lang === 'en' ? 'Production' : 'Thực chiến')}
                            </span>
                          </div>
                          <div
                            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
                            style={{ background: 'var(--track-bg)' }}
                          >
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-pearl-indigo via-pearl-violet to-pearl-cyan"
                              style={{ width: `${widthPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </ScrollViewportReveal>
            ))}
          </div>

          {/* Currently Exploring Luminous Strip */}
          <ScrollViewportReveal direction="center" className="mt-5 lg:mt-6">
            <div
              data-no-hold="true"
              {...cardSpotlight}
              className="card-inner vision-glass vision-spotlight group relative flex flex-wrap items-center gap-2.5 rounded-2xl p-4 sm:gap-3 sm:p-5"
            >
              <span
                aria-hidden="true"
                className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
              <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-pearl-cyan">
                <Compass className="h-4 w-4 text-pearl-cyan" />
                {lab.exploringLabel}
              </span>
              <span className="hidden h-4 w-px bg-pearl-indigo/25 sm:inline-block" />
              <div className="flex flex-wrap gap-2">
                {lab.exploring.map((topic) => (
                  <span
                    key={topic}
                    className="vision-chip rounded-full px-3.5 py-1.5 font-mono text-xs font-medium text-pearl-ink"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            </div>
          </ScrollViewportReveal>
        </div>
      </div>
    </section>
  );
}

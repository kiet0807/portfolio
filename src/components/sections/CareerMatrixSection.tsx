import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Award, Briefcase, Compass, GraduationCap, Layers, Sparkles } from 'lucide-react';
import { PORTFOLIO_DATA, type SkillEntry } from '../../data/portfolioData';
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

  const timelineRef = useRef<HTMLDivElement>(null);
  const beamRef = useRef<HTMLDivElement>(null);
  const [litMilestone, setLitMilestone] = useState(0);

  const cardSpotlight = createSpotlightHandlers(2);
  const matrixSpotlight = createSpotlightHandlers(3);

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
      className="relative px-4 py-24 sm:px-6 sm:py-32"
    >
      <div className="mx-auto w-full max-w-7xl">
        {/* Part A: Scroll-Linked Gradient Beam Career Timeline */}
        <div className="pointer-events-auto max-w-3xl">
          <span className="status-pill">
            <Briefcase className="h-3.5 w-3.5 text-pearl-cyan" />
            06 · {about.experienceEyebrow}
          </span>
          <div className="mt-4 overflow-hidden py-1">
            <h2
              data-reveal-heading
              className="display-title text-4xl font-bold text-pearl-ink sm:text-5xl"
            >
              {about.experienceHeading}
            </h2>
          </div>
          <div
            data-reveal-rule
            aria-hidden="true"
            className="mt-4 h-px w-full max-w-md bg-gradient-to-r from-pearl-cyan/60 via-pearl-indigo/40 to-transparent"
          />
        </div>

        <div ref={timelineRef} className="pointer-events-auto relative mt-10 pl-8 sm:pl-12">
          {/* Background Spine Track */}
          <div
            aria-hidden="true"
            className="absolute bottom-4 left-3 top-3 w-[3px] rounded-full bg-pearl-indigo/20 sm:left-4"
          />

          {/* Scroll-Scrubbed Luminous Gradient Beam */}
          <div
            ref={beamRef}
            aria-hidden="true"
            className="absolute bottom-4 left-3 top-3 w-[3px] origin-top rounded-full bg-gradient-to-b from-pearl-indigo via-pearl-orchid to-pearl-cyan shadow-[0_0_16px_var(--accent-glow-strong)] will-change-transform sm:left-4"
          />

          <div className="space-y-6">
            {about.experience.map((exp, idx) => {
              const isLit = idx <= litMilestone;
              return (
                <ScrollViewportReveal key={exp.id} direction="right" staggerIndex={0}>
                  <article
                    data-no-hold="true"
                    {...cardSpotlight}
                    className="card-inner vision-glass vision-spotlight group relative rounded-[24px] p-6 sm:p-7"
                  >
                    <span
                      aria-hidden="true"
                      className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    />
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[27px] top-7 flex h-4 w-4 items-center justify-center rounded-full border-2 border-pearl-bg transition-colors duration-300 sm:-left-[39px] ${
                        isLit
                          ? 'bg-gradient-to-tr from-pearl-indigo to-pearl-cyan shadow-[0_0_14px_var(--accent-glow-strong)]'
                          : 'bg-pearl-steel/40'
                      }`}
                    />

                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="font-display text-xl font-bold text-pearl-ink sm:text-2xl">
                            {exp.company}
                          </h3>
                          <span className="card-tag-pill rounded-full px-3 py-0.5 text-xs font-semibold">
                            {exp.role}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm text-pearl-body">{exp.context}</p>
                      </div>

                      <span className="vision-chip rounded-full px-3 py-1 font-mono text-xs font-semibold text-pearl-ink tabular-nums">
                        {exp.period}
                      </span>
                    </div>

                    <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-pearl-body sm:text-[15px]">
                      {exp.highlights.map((item, hIdx) => (
                        <li key={hIdx} className="flex items-start gap-2.5">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-r from-pearl-indigo to-pearl-cyan" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    {exp.impact && (
                      <div className="mt-5 rounded-2xl border border-pearl-cyan/25 bg-gradient-to-r from-pearl-indigo/15 via-pearl-violet/12 to-pearl-cyan/15 px-4 py-3 text-sm font-semibold text-pearl-ink">
                        <span className="inline-flex items-start gap-2">
                          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-pearl-cyan" />
                          <span>{exp.impact}</span>
                        </span>
                      </div>
                    )}

                    <div className="mt-5 flex flex-wrap gap-2">
                      {exp.stack.map((tech) => (
                        <span
                          key={tech}
                          className="card-tag-pill rounded-full px-3 py-1 font-mono text-[11px] font-semibold"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </article>
                </ScrollViewportReveal>
              );
            })}
          </div>
        </div>

        {/* Education & Recognition Row */}
        <div className="pointer-events-auto mt-14">
          <h3 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-pearl-cyan">
            {about.credentialsHeading}
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {about.credentials.map((cred, idx) => (
              <ScrollViewportReveal
                key={idx}
                direction={idx === 0 ? 'left' : idx === 2 ? 'right' : 'center'}
                staggerIndex={idx}
              >
                <div
                  data-no-hold="true"
                  {...matrixSpotlight}
                  className="card-inner vision-glass vision-spotlight group relative h-full rounded-2xl p-5"
                >
                  <span
                    aria-hidden="true"
                    className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-pearl-indigo/15 text-pearl-cyan">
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
                  <h4 className="mt-4 font-display text-base font-bold text-pearl-ink">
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

        {/* Part B: Spotlight Tech Matrix (6 Categories with Visual Tenure Bars) */}
        <div className="pointer-events-auto mt-24">
          <div className="max-w-3xl">
            <span className="status-pill">
              <Layers className="h-3.5 w-3.5 text-pearl-cyan" />
              {lab.skillsHeading}
            </span>
            <div className="mt-4 overflow-hidden py-1">
              <h3
                data-reveal-heading
                className="display-title text-3xl font-bold text-pearl-ink sm:text-4xl"
              >
                {lab.heading}
              </h3>
            </div>
            <div
              data-reveal-rule
              aria-hidden="true"
              className="mt-4 h-px w-full max-w-md bg-gradient-to-r from-pearl-cyan/60 via-pearl-indigo/40 to-transparent"
            />
            <p className="mt-3 text-sm leading-relaxed text-pearl-body sm:text-base">
              {lab.subtitle}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {lab.categories.map((cat, catIdx) => (
              <ScrollViewportReveal
                key={cat.id}
                direction={catIdx % 3 === 0 ? 'left' : catIdx % 3 === 2 ? 'right' : 'center'}
                staggerIndex={catIdx % 3}
              >
                <div
                  data-no-hold="true"
                  {...matrixSpotlight}
                  className="card-inner vision-glass vision-spotlight group relative h-full rounded-[24px] p-6"
                >
                  <span
                    aria-hidden="true"
                    className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  />
                  <div className="vision-divider flex items-center justify-between border-b pb-3">
                    <h4 className="font-display text-lg font-bold text-pearl-ink">{cat.label}</h4>
                    <span className="font-mono text-[11px] font-bold text-pearl-cyan tabular-nums">
                      0{catIdx + 1}
                    </span>
                  </div>

                  <div className="mt-4 space-y-3">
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
          <ScrollViewportReveal direction="center" className="mt-6">
            <div
              data-no-hold="true"
              {...cardSpotlight}
              className="card-inner vision-glass vision-spotlight group relative flex flex-wrap items-center gap-3 rounded-2xl p-5"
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

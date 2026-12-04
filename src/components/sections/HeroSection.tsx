import { memo, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowDownRight, FileDown, MapPin, Sparkles } from 'lucide-react';
import { PORTFOLIO_DATA, type StatHighlight } from '../../data/portfolioData';
import { audioEngine } from '../../lib/audioEngine';
import { scrollToSection } from '../../lib/smoothScroll';
import { createMagneticHandlers, createSpotlightHandlers } from '../../lib/spotlight';
import { useLabStore } from '../../store/useLabStore';
import { ScrollViewportReveal } from '../ui/ScrollViewportReveal';

function parseMetricTarget(raw: string): {
  prefix: string;
  target: number;
  decimals: number;
  decimalChar: string;
  suffix: string;
} {
  const match = raw.match(/^([^0-9]*)([0-9]+(?:[.,][0-9]+)?)(.*)$/);
  if (!match) {
    return { prefix: '', target: 0, decimals: 0, decimalChar: '.', suffix: raw };
  }
  const [, prefix, numStr, suffix] = match;
  const decimalChar = numStr.includes(',') ? ',' : '.';
  const normalized = numStr.replace(',', '.');
  const decimals = normalized.includes('.') ? normalized.split('.')[1].length : 0;
  return {
    prefix,
    target: parseFloat(normalized) || 0,
    decimals,
    decimalChar,
    suffix,
  };
}

function TelemetryStatCard({
  stat,
  index,
  revealed,
}: {
  stat: StatHighlight;
  index: number;
  revealed: boolean;
}) {
  const spotlight = createSpotlightHandlers(3);
  const parsed = parseMetricTarget(stat.value);
  const [display, setDisplay] = useState(stat.value);
  const cardRef = useRef<HTMLDivElement>(null);
  const animatedRef = useRef(false);

  useEffect(() => {
    if (!revealed) return;
    animatedRef.current = false;
    const el = cardRef.current;
    if (!el || typeof window === 'undefined') {
      setDisplay(stat.value);
      return;
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(stat.value);
      return;
    }

    let rafId = 0;

    const runCountUp = () => {
      if (animatedRef.current) return;
      animatedRef.current = true;
      const startAt = performance.now();
      const duration = 900 + index * 140;

      const step = (now: number) => {
        const t = Math.min(1, (now - startAt) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const val = parsed.target * eased;
        const formatted =
          parsed.decimals > 0
            ? val.toFixed(parsed.decimals).replace('.', parsed.decimalChar)
            : String(Math.round(val));
        setDisplay(`${parsed.prefix}${formatted}${parsed.suffix}`);
        if (t < 1) {
          rafId = window.requestAnimationFrame(step);
        } else {
          setDisplay(stat.value);
        }
      };
      rafId = window.requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          runCountUp();
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, [
    revealed,
    stat.value,
    index,
    parsed.decimalChar,
    parsed.decimals,
    parsed.prefix,
    parsed.suffix,
    parsed.target,
  ]);

  return (
    <div className="hero-stat-enter h-full">
      <div
        ref={cardRef}
        data-no-hold="true"
        {...spotlight}
        className="card-inner vision-glass vision-spotlight group relative h-full rounded-2xl p-4 sm:p-5"
      >
        <span
          aria-hidden="true"
          className="card-hover-glaze card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-pearl-steel">
            0{index + 1}
          </span>
          <span className="card-tag-pill rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold">
            {stat.context}
          </span>
        </div>

        <div className="metric-accent mt-2.5 font-display text-3xl font-bold tracking-[-0.03em] tabular-nums sm:text-4xl">
          {display}
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-pearl-body sm:text-[13px]">
          {stat.label}
        </p>
      </div>
    </div>
  );
}

const RotatingFocusPhrase = memo(function RotatingFocusPhrase({
  phrases,
  lang,
}: {
  phrases: string[];
  lang: string;
}) {
  const [phraseIdx, setPhraseIdx] = useState(0);

  useEffect(() => {
    setPhraseIdx(0);
    if (phrases.length <= 1) return;
    const id = window.setInterval(() => {
      setPhraseIdx((prev) => (prev + 1) % phrases.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [phrases.length, lang]);

  return (
    <span
      key={`${lang}-${phraseIdx}`}
      className="animate-phrase-in focus-phrase-accent text-sm font-medium"
    >
      {phrases[phraseIdx] ?? phrases[0]}
    </span>
  );
});

export function HeroSection() {
  const lang = useLabStore((s) => s.lang);
  const introPhase = useLabStore((s) => s.introPhase);
  const data = PORTFOLIO_DATA[lang].hero;

  const statsBarRef = useRef<HTMLDivElement>(null);
  const magneticSecondary = createMagneticHandlers(7);
  const magneticCv = createMagneticHandlers(6);

  const revealed = introPhase === 'dolly' || introPhase === 'done';

  // Gentle floating GSAP entrance (`duration: 1.32s, stagger: 0.16s, ease: 'power2.out'`) for 4 Hero Stat Cards right after Intro!
  useEffect(() => {
    const container = statsBarRef.current;
    if (!container) return;
    const targets = container.querySelectorAll<HTMLElement>('.hero-stat-enter');
    if (!targets.length) return;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!revealed) {
      gsap.set(targets, {
        y: 36,
        opacity: 0,
        force3D: true,
      });
      return;
    }

    if (reduced) {
      gsap.set(targets, { y: 0, opacity: 1, force3D: true });
      return;
    }

    const tween = gsap.fromTo(
      targets,
      {
        y: 36,
        opacity: 0,
        force3D: true,
      },
      {
        y: 0,
        opacity: 1,
        duration: 1.32,
        stagger: 0.16,
        delay: 0.12,
        ease: 'power2.out',
        force3D: true,
      }
    );

    return () => {
      tween.kill();
    };
  }, [revealed]);

  return (
    <section
      id="hero"
      data-section-id="hero"
      className="relative flex min-h-[100svh] flex-col justify-between px-4 pb-20 pt-14 sm:px-6 sm:pb-20 sm:pt-20"
    >
      {/* Main Asymmetric Spatial Hero Grid — Left Copy + Right Open Crystal Jellyfish & Prismatic Swarm Window */}
      <div className="mx-auto my-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 py-6 lg:grid-cols-12 lg:py-8">
        <div className="pointer-events-auto lg:col-span-7">
          {/* Status Pills */}
          <div
            className={`hero-mask-reveal flex flex-wrap items-center gap-2.5 ${
              revealed ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'
            }`}
          >
            <span className="status-pill">
              <Sparkles className="h-3.5 w-3.5" />
              {data.title} · {data.badge}
            </span>
            <span className="collab-pill inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-mono text-[11px] font-semibold">
              <span className="collab-dot h-2 w-2 animate-pulse-soft rounded-full" />
              {data.availability}
            </span>
          </div>

          {/* Greeting + Location */}
          <div
            style={{ transitionDelay: '80ms' }}
            className={`hero-mask-reveal mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-pearl-steel ${
              revealed ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'
            }`}
          >
            <span>{data.greeting}</span>
            <span className="text-pearl-indigo/60">·</span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-pearl-cyan" />
              {data.location}
            </span>
          </div>

          {/* Monumental Display Identity (`Unbounded` 700/800) with Masked Reveal */}
          <div className="mt-2 overflow-hidden py-1">
            <h1
              style={{ transitionDelay: '120ms' }}
              className={`hero-name-title hero-mask-reveal text-4xl font-extrabold text-pearl-ink sm:text-6xl xl:text-[68px] ${
                revealed ? 'translate-y-0 opacity-100' : 'translate-y-[108%] opacity-0'
              }`}
            >
              {data.name}
            </h1>
          </div>

          {/* Core Tagline */}
          <div className="mt-4 overflow-hidden">
            <p
              style={{ transitionDelay: '210ms' }}
              className={`hero-mask-reveal max-w-xl text-base leading-relaxed text-pearl-body sm:text-xl sm:leading-relaxed ${
                revealed ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
              }`}
            >
              {data.tagline}
            </p>
          </div>

          {/* Rotating Focus Telemetry Pill */}
          <div
            data-no-hold="true"
            style={{ transitionDelay: '280ms' }}
            className={`vision-chip hero-mask-reveal mt-6 inline-flex max-w-full flex-wrap items-center gap-2.5 rounded-full px-4 py-2.5 ${
              revealed ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
            }`}
          >
            <span className="focus-label-accent font-mono text-[10px] font-bold uppercase tracking-[0.14em]">
              {data.focusLabel}
            </span>
            <span className="h-3.5 w-px bg-pearl-indigo/25" />
            <RotatingFocusPhrase phrases={data.focusPhrases} lang={lang} />
          </div>

          {/* Magnetic Hover CTAs */}
          <div
            style={{ transitionDelay: '350ms' }}
            className={`hero-mask-reveal mt-8 flex flex-wrap items-center gap-3.5 ${
              revealed ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
            }`}
          >
            <button
              type="button"
              data-no-hold="true"
              data-cursor="WORKS"
              onClick={() => {
                audioEngine.playClickChime(659.25);
                scrollToSection('works');
              }}
              className="cta-capsule-hitbox group text-sm"
            >
              <span
                aria-hidden="true"
                className="cta-capsule-halo pointer-events-none absolute -inset-1 rounded-full opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
              <span className="cta-capsule-visual">
                <span aria-hidden="true" className="cta-capsule-sheen" />
                <span className="relative z-10">{data.ctaPrimary}</span>
                <span aria-hidden="true" className="cta-signature-badge">
                  <ArrowDownRight className="cta-signature-arrow h-4 w-4" />
                </span>
              </span>
            </button>

            <button
              type="button"
              data-no-hold="true"
              {...magneticSecondary}
              onClick={() => {
                audioEngine.playClickChime(587.33);
                scrollToSection('contact');
              }}
              className="btn-secondary-spatial inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold"
            >
              {data.ctaSecondary}
            </button>

            <a
              href={data.cvUrl}
              target="_blank"
              rel="noreferrer"
              data-no-hold="true"
              {...magneticCv}
              onClick={() => audioEngine.playClickChime(659.25)}
              className="btn-secondary-spatial inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-sm font-medium"
            >
              <FileDown className="h-4 w-4 text-pearl-cyan" />
              <span>{data.ctaCv}</span>
            </a>
          </div>

          {/* Interactive 3D Liquid Glass & Shockwave Hint */}
          <p
            style={{ transitionDelay: '410ms' }}
            className={`hero-mask-reveal mt-6 flex items-center gap-2 font-mono text-[11px] tracking-[0.04em] text-pearl-steel ${
              revealed ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
            }`}
          >
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-pearl-cyan" />
            {data.holdCta}
          </p>
        </div>

        {/* Right Open 3D Stage Breathing Window */}
        <div className="pointer-events-none hidden min-h-[340px] lg:col-span-5 lg:block" />
      </div>

      {/* Bottom Realtime Count-Up VisionOS Telemetry Bar */}
      <div ref={statsBarRef} className="pointer-events-auto mx-auto mt-6 w-full max-w-7xl">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {data.stats.map((stat, idx) => (
            <ScrollViewportReveal
              key={`hero-stat-${idx}`}
              direction={idx < 2 ? 'left' : 'right'}
              staggerIndex={idx}
              mode="hero-exit"
              className="h-full"
            >
              <TelemetryStatCard stat={stat} index={idx} revealed={revealed} />
            </ScrollViewportReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

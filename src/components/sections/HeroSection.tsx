import { memo, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowDownRight, FileDown, MapPin, Sparkles } from 'lucide-react';
import { PORTFOLIO_DATA, type StatHighlight } from '../../data/portfolioData';
import { audioEngine } from '../../lib/audioEngine';
import { isMotionPaused, useMotionPaused } from '../../lib/motion';
import { scrollToSection } from '../../lib/smoothScroll';
import { createMagneticHandlers, createSpotlightHandlers } from '../../lib/spotlight';
import { useLabStore } from '../../store/useLabStore';
import { ScrollViewportReveal } from '../ui/ScrollViewportReveal';

interface MetricTarget {
  prefix: string;
  target: number;
  decimals: number;
  decimalChar: string;
  suffix: string;
}

/**
 * Returns a count-up target only for values that really are a number: an optional symbol
 * prefix (e.g. "−"), digits, and an optional symbol/magnitude suffix ("+", "%", "k", "M").
 * Words and mixed tokens ("Live", "AI", "3D", "Most", "EN · 中文 · VI") return null and are
 * rendered as-is, with no animation.
 */
function parseMetricTarget(raw: string): MetricTarget | null {
  const match = raw.trim().match(/^([^\p{L}\p{N}]*)(\d+(?:[.,]\d+)?)([+%]|[kKmM]\+?)?$/u);
  if (!match) return null;
  const [, prefix, numStr, suffix = ''] = match;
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
  const countTarget = parsed?.target ?? null;
  const countDecimals = parsed?.decimals ?? 0;
  const countDecimalChar = parsed?.decimalChar ?? '.';
  const countPrefix = parsed?.prefix ?? '';
  const countSuffix = parsed?.suffix ?? '';
  const cardRef = useRef<HTMLDivElement>(null);
  const metricTextRef = useRef<HTMLDivElement>(null);
  const animatedRef = useRef(false);

  useEffect(() => {
    const textEl = metricTextRef.current;
    // Non-numeric values ("Live", "3D", "AI") are never animated: render the text as-is.
    if (countTarget === null || !revealed) {
      if (textEl) textEl.textContent = stat.value;
      return;
    }
    animatedRef.current = false;
    const el = cardRef.current;
    if (!el || !textEl || typeof window === 'undefined') {
      if (textEl) textEl.textContent = stat.value;
      return;
    }

    if (isMotionPaused()) {
      textEl.textContent = stat.value;
      return;
    }

    let rafId = 0;

    const runCountUp = () => {
      if (animatedRef.current) return;
      animatedRef.current = true;
      const startAt = performance.now();
      const duration = 900 + index * 140;

      const step = (now: number) => {
        const node = metricTextRef.current;
        if (!node) return;
        const t = Math.min(1, (now - startAt) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const val = countTarget * eased;
        const formatted =
          countDecimals > 0
            ? val.toFixed(countDecimals).replace('.', countDecimalChar)
            : String(Math.round(val));
        node.textContent = `${countPrefix}${formatted}${countSuffix}`;
        if (t < 1) {
          rafId = window.requestAnimationFrame(step);
        } else {
          node.textContent = stat.value;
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
      { rootMargin: '420px 0px', threshold: 0 }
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
    countDecimalChar,
    countDecimals,
    countPrefix,
    countSuffix,
    countTarget,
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

        <div
          ref={metricTextRef}
          className="metric-accent mt-2.5 font-display text-3xl font-bold tracking-[-0.03em] tabular-nums sm:text-4xl"
        >
          {stat.value}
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
  const motionPaused = useMotionPaused();

  useEffect(() => setPhraseIdx(0), [lang]);

  useEffect(() => {
    if (phrases.length <= 1 || motionPaused) return;
    const id = window.setInterval(() => {
      setPhraseIdx((prev) => (prev + 1) % phrases.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [phrases.length, lang, motionPaused]);

  return (
    <span className="focus-phrase-grid min-w-0">
      {phrases.map((phrase, idx) => {
        const isActive = idx === phraseIdx;
        return (
          <span
            key={`${lang}-${idx}`}
            aria-hidden={!isActive}
            className={`focus-phrase-cell focus-phrase-accent text-[12.5px] font-medium leading-snug sm:text-sm ${
              isActive ? 'is-active' : 'is-inactive'
            }`}
          >
            {phrase}
          </span>
        );
      })}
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

    const reduced = isMotionPaused();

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

          {/* Rotating Focus Telemetry Pill (Zero-CLS Grid Overlay: Δheight = 0px across all phrases!) */}
          <div
            data-no-hold="true"
            style={{ transitionDelay: '280ms' }}
            className={`vision-chip hero-mask-reveal mt-6 inline-flex max-w-[calc(100vw-2.5rem)] flex-col items-start gap-0.5 rounded-2xl px-3.5 py-2 sm:max-w-full sm:flex-row sm:items-center sm:gap-2.5 sm:rounded-full sm:px-4 sm:py-2.5 ${
              revealed ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
            }`}
          >
            <span className="focus-label-accent shrink-0 font-mono text-[10px] font-bold uppercase tracking-[0.14em]">
              {data.focusLabel}
            </span>
            <span className="hidden h-3.5 w-px shrink-0 bg-pearl-indigo/25 sm:inline-block" />
            <RotatingFocusPhrase phrases={data.focusPhrases} lang={lang} />
          </div>

          {/* Primary Concentric Capsule + Spatial Action CTAs */}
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
              className="cta-capsule-hitbox text-sm"
            >
              <span className="cta-capsule-visual">
                <span aria-hidden="true" className="cta-capsule-halo" />
                <span aria-hidden="true" className="cta-capsule-sheen-clip">
                  <span className="cta-capsule-sheen" />
                </span>
                <span className="relative z-10">{data.ctaPrimary}</span>
                <span aria-hidden="true" className="cta-signature-badge">
                  <span className="cta-icon-slot">
                    <span className="cta-icon-primary cta-icon-primary--diag">
                      <ArrowDownRight className="h-4 w-4" />
                    </span>
                    <span className="cta-icon-clone cta-icon-clone--diag">
                      <ArrowDownRight className="h-4 w-4" />
                    </span>
                  </span>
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

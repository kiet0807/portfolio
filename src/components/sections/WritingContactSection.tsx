import { useState } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Check,
  Clock,
  Copy,
  FileDown,
  Github,
  Linkedin,
  Mail,
  MessageSquareQuote,
} from 'lucide-react';
import { formatArticleDate } from '../../content/articles';
import { PORTFOLIO_DATA } from '../../data/portfolioData';
import { audioEngine } from '../../lib/audioEngine';
import { isInternalRouteHref, navigateTo } from '../../lib/router';
import { scrollToTop } from '../../lib/smoothScroll';
import { createMagneticHandlers, createSpotlightHandlers } from '../../lib/spotlight';
import { useLabStore } from '../../store/useLabStore';
import { KaiLogo } from '../ui/KaiLogo';
import { LiveHcmClock } from '../ui/LiveHcmClock';
import { ScrollViewportReveal } from '../ui/ScrollViewportReveal';

export function WritingContactSection() {
  const lang = useLabStore((s) => s.lang);
  const { lab, contact } = PORTFOLIO_DATA[lang];

  const [copied, setCopied] = useState(false);

  const cardSpotlight = createSpotlightHandlers(2.5);
  const centerpieceSpotlight = createSpotlightHandlers(1.5);
  const copyMagnetic = createMagneticHandlers(8);
  const cvMagnetic = createMagneticHandlers(7);

  const handleCopyEmail = async () => {
    audioEngine.playClickChime(880);
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      const input = document.createElement('input');
      input.value = contact.email;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  return (
    <section
      id="contact"
      data-section-id="contact"
      className="relative px-4 pb-16 pt-24 sm:px-6 sm:pb-20 sm:pt-32"
    >
      <div className="mx-auto w-full max-w-7xl">
        {/* Part A: 3 Engineering Writing Cards */}
        <div className="pointer-events-auto">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <span className="status-pill">
                <BookOpen className="h-3.5 w-3.5 text-pearl-cyan" />
                07 · {lab.writingHeading}
              </span>
              <div className="mt-4 overflow-hidden py-1">
                <h2
                  data-reveal-heading
                  className="display-title text-3xl font-bold text-pearl-ink sm:text-4xl"
                >
                  {lang === 'en' ? 'Engineering Notes & Deep Dives' : 'Bài Viết Kỹ Thuật Chuyên Sâu'}
                </h2>
              </div>
              <div
                data-reveal-rule
                aria-hidden="true"
                className="mt-4 h-px w-full max-w-md bg-gradient-to-r from-pearl-cyan/60 via-pearl-indigo/40 to-transparent"
              />
            </div>
            <span className="font-mono text-xs text-pearl-steel">{lab.writingSourceNote}</span>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {lab.articles.map((article, idx) => {
              const internal = isInternalRouteHref(article.href);
              return (
                <ScrollViewportReveal
                  key={article.slug}
                  direction={idx === 0 ? 'left' : idx === 2 ? 'right' : 'center'}
                  staggerIndex={idx}
                >
                  <a
                    href={article.href}
                    target={internal ? undefined : '_blank'}
                    rel={internal ? undefined : 'noreferrer'}
                    data-no-hold="true"
                    data-cursor="READ"
                    onMouseEnter={() => audioEngine.playHoverChime(idx)}
                    onClick={(event) => {
                      if (
                        internal &&
                        !event.metaKey &&
                        !event.ctrlKey &&
                        !event.shiftKey &&
                        !event.altKey &&
                        event.button === 0
                      ) {
                        event.preventDefault();
                        audioEngine.playClickChime(700);
                        navigateTo(article.href);
                      }
                    }}
                    {...cardSpotlight}
                    className="vision-glass vision-spotlight vision-tilt-card group flex h-full flex-col justify-between rounded-[24px] p-6"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                        <span className="rounded-full bg-pearl-indigo/15 px-2.5 py-0.5 font-semibold text-pearl-cyan">
                          {article.tag}
                        </span>
                        <span className="text-pearl-steel tabular-nums">
                          {formatArticleDate(article.date, lang)} · {article.readTime}
                        </span>
                      </div>

                      {article.updated ? (
                        <p className="mt-2 font-mono text-[10px] font-medium text-pearl-cyan/85">
                          {lang === 'en' ? 'Updated' : 'Cập nhật'}{' '}
                          {formatArticleDate(article.updated, lang)}
                        </p>
                      ) : null}

                      <h3 className="mt-3.5 font-display text-lg font-bold leading-snug text-pearl-ink transition-colors group-hover:text-pearl-cyan sm:text-xl">
                        {article.title}
                      </h3>

                      <p className="mt-3 text-sm leading-relaxed text-pearl-body">
                        {article.summary}
                      </p>

                      {article.tags && article.tags.length > 0 ? (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {article.tags.map((topicTag) => (
                            <span
                              key={topicTag}
                              className="vision-chip rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium text-pearl-steel"
                            >
                              {topicTag}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <div className="vision-divider mt-6 flex items-center justify-between border-t pt-4 font-mono text-xs font-semibold text-pearl-cyan">
                      <span>{lang === 'en' ? 'Read full article' : 'Đọc bài viết'}</span>
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </div>
                  </a>
                </ScrollViewportReveal>
              );
            })}
          </div>
        </div>

        {/* Part B: 2 Colleague Endorsements Pull-Quotes */}
        <div className="pointer-events-auto mt-16">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <h3 className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-pearl-cyan">
              <MessageSquareQuote className="h-4 w-4 text-pearl-cyan" />
              {lab.testimonialsHeading}
            </h3>
            <p className="text-xs text-pearl-steel">{lab.testimonialsNote}</p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
            {lab.testimonials.map((item, idx) => (
              <ScrollViewportReveal
                key={idx}
                direction={idx === 0 ? 'left' : 'right'}
                staggerIndex={idx}
              >
                <blockquote
                  data-no-hold="true"
                  onMouseEnter={() => audioEngine.playHoverChime(idx)}
                  {...cardSpotlight}
                  className="vision-glass vision-spotlight flex h-full flex-col justify-between rounded-[24px] p-6 sm:p-7"
                >
                  <p className="text-[15px] leading-relaxed text-pearl-ink sm:text-base">
                    “{item.quote}”
                  </p>
                  <footer className="vision-divider mt-5 flex items-center gap-3 border-t pt-4">
                    <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-tr from-pearl-indigo to-pearl-cyan" />
                    <div>
                      <p className="font-display text-sm font-bold text-pearl-ink">{item.author}</p>
                      <p className="font-mono text-[11px] text-pearl-steel">{item.context}</p>
                    </div>
                  </footer>
                </blockquote>
              </ScrollViewportReveal>
            ))}
          </div>
        </div>

        {/* Part C: Grand Finale Contact Centerpiece */}
        <ScrollViewportReveal direction="center" mode="enter-only" className="mt-20">
          <div
            data-no-hold="true"
            {...centerpieceSpotlight}
            className="vision-glass vision-spotlight pointer-events-auto rounded-[32px] p-8 text-center sm:p-12 lg:p-14"
          >
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <span className="status-pill">{contact.eyebrow}</span>
            <span className="vision-chip inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[11px] font-semibold text-pearl-ink">
              <span className="h-2 w-2 animate-pulse-soft rounded-full bg-pearl-cyan shadow-[0_0_8px_rgba(56,189,248,0.85)]" />
              {contact.availabilityBadge}
            </span>
          </div>

          <h2 className="display-title mx-auto mt-5 max-w-3xl text-4xl font-bold text-pearl-ink sm:text-6xl">
            {contact.heading}
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-pearl-body sm:text-lg">
            {contact.note}
          </p>

          {/* 3 Availability Detail Glass Pills */}
          <div className="mx-auto mt-8 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
            {contact.availabilityDetails.map((detail) => (
              <div key={detail.label} className="vision-tile rounded-2xl px-4 py-3.5 text-left">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-pearl-cyan">
                  {detail.label}
                </span>
                <p className="mt-1 text-xs font-semibold leading-snug text-pearl-ink sm:text-sm">
                  {detail.value}
                </p>
              </div>
            ))}
          </div>

          {/* Magnetic 1-Click Copy Email + Download CV (EN & VI) */}
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              data-no-hold="true"
              data-cursor="COPY"
              {...copyMagnetic}
              onClick={handleCopyEmail}
              className="cta-primary inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-semibold"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>{contact.copiedEmail}</span>
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4" />
                  <span>{contact.email}</span>
                  <Copy className="h-3.5 w-3.5 opacity-85" />
                </>
              )}
            </button>

            <a
              href={contact.cvUrl}
              target="_blank"
              rel="noreferrer"
              data-no-hold="true"
              {...cvMagnetic}
              onMouseEnter={() => audioEngine.playHoverChime(1)}
              className="vision-glass inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold text-pearl-ink hover:border-pearl-cyan/50 hover:text-pearl-cyan"
            >
              <FileDown className="h-4 w-4 text-pearl-cyan" />
              <span>{contact.cvLabel}</span>
              <span className="font-mono text-[11px] font-normal text-pearl-steel">
                ({lang === 'en' ? 'EN' : 'VI'})
              </span>
            </a>

            <a
              href={lang === 'en' ? '/cv-vi.pdf' : '/cv-en.pdf'}
              target="_blank"
              rel="noreferrer"
              data-no-hold="true"
              className="vision-chip inline-flex items-center gap-1.5 rounded-full px-4 py-3.5 font-mono text-xs font-semibold text-pearl-body hover:border-pearl-cyan/50 hover:text-pearl-cyan"
            >
              <FileDown className="h-3.5 w-3.5 text-pearl-cyan" />
              <span>CV ({lang === 'en' ? 'VI' : 'EN'})</span>
            </a>
          </div>

          {/* Social Links */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {contact.socials.map((social) => (
              <a
                key={social.href}
                href={social.href}
                target="_blank"
                rel="noreferrer"
                data-no-hold="true"
                className="vision-chip inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-pearl-ink hover:-translate-y-0.5 hover:border-pearl-cyan/50 hover:text-pearl-cyan"
              >
                {social.label === 'GitHub' ? (
                  <Github className="h-3.5 w-3.5 text-pearl-cyan" />
                ) : (
                  <Linkedin className="h-3.5 w-3.5 text-pearl-cyan" />
                )}
                <span>{social.label}</span>
                <span className="hidden font-mono text-[11px] font-normal text-pearl-steel sm:inline">
                  · {social.handle}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-pearl-cyan" />
              </a>
            ))}
          </div>
          </div>
        </ScrollViewportReveal>

        {/* Footer Telemetry Strip with Pure SVG KaiLogo & Live Ho Chi Minh City (GMT+7) Clock */}
        <footer className="vision-divider pointer-events-auto mt-10 flex flex-col items-center justify-between gap-4 border-t pt-6 text-xs text-pearl-steel sm:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
            <button
              type="button"
              data-no-hold="true"
              onClick={() => {
                audioEngine.playClickChime(587.33);
                scrollToTop();
              }}
              aria-label={lang === 'en' ? 'Kai — Scroll to top' : 'Kai — Cuộn lên đầu trang'}
              className="inline-flex items-center transition-opacity hover:opacity-85"
            >
              <KaiLogo className="h-[20px] w-auto" />
            </button>
            <span className="h-3.5 w-px bg-pearl-indigo/25" aria-hidden="true" />
            <span className="vision-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-semibold text-pearl-ink tabular-nums">
              <Clock className="h-3.5 w-3.5 text-pearl-cyan" />
              <LiveHcmClock /> GMT+7
            </span>
            <span>{contact.footerLocation}</span>
          </div>

          <p>{contact.footerCopyright}</p>

          <button
            type="button"
            data-no-hold="true"
            onClick={() => {
              audioEngine.playClickChime(783.99);
              scrollToTop();
            }}
            className="vision-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] font-semibold text-pearl-cyan hover:-translate-y-0.5 hover:border-pearl-cyan hover:bg-pearl-indigo/20"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            <span>{contact.backToTop}</span>
          </button>
        </footer>
      </div>
    </section>
  );
}

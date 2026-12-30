import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Calendar,
  ChevronRight,
  Clock,
  Command,
  FileDown,
  List,
  Mail,
  Moon,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ARTICLES,
  articlePath,
  formatArticleDate,
  loadArticle,
  type Article,
  type ArticleMeta,
} from '../../content/articles';
import { PORTFOLIO_DATA } from '../../data/portfolioData';
import { audioEngine } from '../../lib/audioEngine';
import { navigateTo } from '../../lib/router';
import { createSpotlightHandlers } from '../../lib/spotlight';
import { useLabStore, type Language } from '../../store/useLabStore';
import { Prose } from '../article/Prose';
import { KaiLogo } from '../ui/KaiLogo';
import { MotionToggle } from '../ui/MotionToggle';

interface TocEntry {
  id: string;
  text: string;
}

interface ArticleViewProps {
  slug: string;
  lang: Language;
  onOpenPalette: () => void;
}

export default function ArticleView({ slug, lang, onOpenPalette }: ArticleViewProps) {
  const theme = useLabStore((s) => s.theme);
  const audioEnabled = useLabStore((s) => s.audioEnabled);
  const audioStatus = useLabStore((s) => s.audioStatus);
  const toggleTheme = useLabStore((s) => s.toggleTheme);
  const setLang = useLabStore((s) => s.setLang);
  const setAudioEnabled = useLabStore((s) => s.setAudioEnabled);

  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTocId, setActiveTocId] = useState<string | null>(null);
  const [readProgress, setReadProgress] = useState(0);

  const data = PORTFOLIO_DATA[lang];
  const cardSpotlight = createSpotlightHandlers(1.5);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    window.scrollTo({ top: 0, behavior: 'auto' });

    void loadArticle(slug, lang)
      .then((loaded) => {
        if (!cancelled) {
          setArticle(loaded);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setArticle(null);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [slug, lang]);

  const toc = useMemo<TocEntry[]>(() => {
    if (!article) return [];
    return article.blocks.flatMap((item) =>
      item.kind === 'heading' && item.level === 2 ? [{ id: item.id, text: item.text }] : []
    );
  }, [article]);

  // Reading progress bar + active TOC heading tracking
  useEffect(() => {
    const updateScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      setReadProgress(ratio);

      if (toc.length > 0) {
        let current: string | null = toc[0]?.id ?? null;
        for (const entry of toc) {
          const el = document.getElementById(entry.id);
          if (el && el.getBoundingClientRect().top <= 160) {
            current = entry.id;
          }
        }
        setActiveTocId(current);
      }
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, [toc]);

  const handleSwitchLang = () => {
    const nextLang: Language = lang === 'en' ? 'vi' : 'en';
    audioEngine.playClickChime(740);
    setLang(nextLang);
    navigateTo(articlePath(nextLang, slug));
  };

  const handleToggleAudio = () => {
    const next = !audioEnabled;
    setAudioEnabled(next);
    audioEngine.setEnabled(next);
  };

  const otherArticles: readonly ArticleMeta[] = useMemo(
    () => ARTICLES.filter((item) => item.slug !== slug),
    [slug]
  );

  const meta = article?.meta ?? ARTICLES.find((item) => item.slug === slug);

  return (
    <div className="pointer-events-auto relative z-20 min-h-[100svh] w-full pb-24">
      {/* Top Laser Reading Progress Line */}
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-50 h-[2.5px] bg-pearl-indigo/15">
        <div
          className="h-full origin-left bg-gradient-to-r from-pearl-indigo via-pearl-cyan to-pearl-orchid shadow-[0_0_12px_var(--accent-glow-strong)] will-change-transform"
          style={{ transform: `scaleX(${readProgress.toFixed(4)})` }}
        />
      </div>

      {/* Floating VisionOS Glass Top Bar */}
      <header className="sticky top-4 z-40 mx-auto max-w-6xl px-4 sm:px-6" data-no-hold="true">
        <div className="vision-glass flex items-center justify-between gap-3 rounded-full px-3.5 py-2 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
            <a
              href={`/${lang}`}
              data-no-hold="true"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
                  e.preventDefault();
                  audioEngine.playClickChime(587.33);
                  navigateTo(`/${lang}`);
                }
              }}
              aria-label={lang === 'en' ? 'Back to Kai portfolio' : 'Về trang chủ Kai'}
              className="inline-flex shrink-0 items-center transition-opacity hover:opacity-85"
            >
              <KaiLogo className="h-[20px] w-auto" />
            </a>

            <span className="h-4 w-px bg-pearl-indigo/25" aria-hidden="true" />

            <nav
              aria-label={lang === 'en' ? 'Breadcrumb' : 'Đường dẫn'}
              className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-pearl-steel"
            >
              <a
                href={`/${lang}#writing`}
                data-no-hold="true"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
                    e.preventDefault();
                    audioEngine.playClickChime(620);
                    navigateTo(`/${lang}#writing`);
                  }
                }}
                className="inline-flex items-center gap-1 whitespace-nowrap text-pearl-body transition-colors hover:text-pearl-cyan"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-pearl-cyan" />
                <span>{lang === 'en' ? 'Writing' : 'Bài viết'}</span>
              </a>
              {meta ? (
                <>
                  <ChevronRight className="hidden h-3 w-3 shrink-0 opacity-60 sm:block" />
                  <span className="hidden truncate text-pearl-ink sm:block">
                    {meta.title[lang]}
                  </span>
                </>
              ) : null}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              data-no-hold="true"
              onClick={onOpenPalette}
              aria-label={lang === 'en' ? 'Open command menu' : 'Mở bảng lệnh'}
              className="vision-chip hidden items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-xs font-semibold text-pearl-steel transition-colors hover:border-pearl-cyan/50 hover:text-pearl-cyan sm:inline-flex"
            >
              <Command className="h-3 w-3 text-pearl-cyan" />
              <span>K</span>
            </button>

            <button
              type="button"
              data-no-hold="true"
              onClick={() => {
                audioEngine.playClickChime(theme === 'dark' ? 784 : 523.25);
                toggleTheme();
              }}
              aria-label={
                lang === 'en'
                  ? theme === 'dark'
                    ? 'Switch to Light Mode'
                    : 'Switch to Dark Mode'
                  : theme === 'dark'
                    ? 'Chuyển giao diện Sáng'
                    : 'Chuyển giao diện Tối'
              }
              className="vision-chip flex h-8 w-8 items-center justify-center rounded-full text-pearl-cyan hover:border-pearl-cyan/60"
            >
              {theme === 'dark' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              data-no-hold="true"
              onClick={handleSwitchLang}
              aria-label={lang === 'en' ? 'Switch to Vietnamese' : 'Chuyển sang tiếng Anh'}
              className="vision-chip flex h-8 w-8 items-center justify-center rounded-full font-mono text-xs font-bold text-pearl-ink hover:border-pearl-cyan/60 hover:text-pearl-cyan"
            >
              {lang.toUpperCase()}
            </button>

            <MotionToggle
              className="vision-chip flex h-8 w-8 items-center justify-center rounded-full text-pearl-steel hover:border-pearl-cyan/60 hover:text-pearl-cyan"
              iconClassName="h-3.5 w-3.5"
            />

            <button
              type="button"
              data-no-hold="true"
              data-audio-toggle="true"
              onClick={handleToggleAudio}
              aria-pressed={audioEnabled}
              aria-label={audioEnabled ? 'Mute ocean ambience' : 'Enable ocean ambience'}
              className={`vision-chip flex h-8 w-8 items-center justify-center rounded-full ${
                audioEnabled && audioStatus === 'playing'
                  ? 'border-pearl-cyan/50 text-pearl-cyan'
                  : 'text-pearl-steel'
              }`}
            >
              {audioEnabled ? (
                <Volume2 className={`h-3.5 w-3.5 ${audioStatus === 'playing' ? '' : 'opacity-65'}`} />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="mx-auto outline-none mt-8 max-w-6xl px-4 pb-24 sm:mt-12 sm:px-6 lg:pb-12">
        {meta ? (
          <article aria-labelledby="article-title" data-no-hold="true">
            {/* Hero Article Header Card */}
            <div className="vision-glass rounded-[30px] p-6 sm:p-10 lg:p-12">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="status-pill">
                  <BookOpen className="h-3.5 w-3.5 text-pearl-cyan" />
                  {lang === 'en' ? 'Engineering note' : 'Bài viết kỹ thuật'}
                </span>
                <span className="vision-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-medium text-pearl-body tabular-nums">
                  <Calendar className="h-3 w-3 text-pearl-cyan" />
                  <time dateTime={meta.date}>{formatArticleDate(meta.date, lang)}</time>
                  {meta.updated ? (
                    <span className="text-pearl-steel">
                      , {lang === 'en' ? 'Updated' : 'Cập nhật'}{' '}
                      <time dateTime={meta.updated}>{formatArticleDate(meta.updated, lang)}</time>
                    </span>
                  ) : null}
                </span>
                <span className="vision-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-medium text-pearl-cyan tabular-nums">
                  <Clock className="h-3 w-3" />
                  {meta.minutes[lang]} {lang === 'en' ? 'min read' : 'phút đọc'}
                </span>
              </div>

              <h1
                id="article-title"
                className="display-title mt-6 max-w-4xl text-3xl font-bold text-pearl-ink sm:text-5xl"
              >
                {meta.title[lang]}
              </h1>

              <p className="mt-5 max-w-3xl text-base leading-relaxed text-pearl-body sm:text-lg">
                {meta.summary[lang]}
              </p>

              <div className="vision-divider mt-7 flex flex-wrap items-center justify-between gap-4 border-t pt-6">
                <a
                  href={`/${lang}`}
                  data-no-hold="true"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
                      e.preventDefault();
                      navigateTo(`/${lang}`);
                    }
                  }}
                  className="group flex items-center gap-3.5"
                >
                  <img
                    src={data.hero.avatarUrl}
                    alt={data.hero.avatarAlt}
                    decoding="async"
                    className="h-11 w-11 rounded-2xl border border-pearl-cyan/40 object-cover shadow-[0_8px_20px_-6px_var(--accent-glow-soft)]"
                  />
                  <div>
                    <p className="font-display text-sm font-bold text-pearl-ink transition-colors group-hover:text-pearl-cyan">
                      {data.hero.name}
                    </p>
                    <p className="text-xs text-pearl-steel">
                      {data.hero.title.replace(/\s+Developer$/i, '')} &amp; {data.hero.badge}
                    </p>
                  </div>
                </a>

                <ul
                  aria-label={lang === 'en' ? 'Article topics' : 'Chủ đề bài viết'}
                  className="flex flex-wrap gap-2"
                >
                  {meta.tags.map((tag) => (
                    <li
                      key={tag}
                      className="vision-chip rounded-full px-3 py-1 text-xs font-medium text-pearl-cyan"
                    >
                      {tag}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Body Grid: Glass Reading Sheet + Sticky Spatial Table of Contents */}
            <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              {/* Mobile Collapsible TOC */}
              {toc.length > 0 ? (
                <details className="vision-glass group rounded-2xl px-5 py-4 lg:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-display text-sm font-bold text-pearl-cyan [&::-webkit-details-marker]:hidden">
                    <span className="inline-flex items-center gap-2">
                      <List className="h-3.5 w-3.5" />
                      {lang === 'en' ? 'On this page' : 'Nội dung bài viết'}
                    </span>
                    <ChevronRight className="h-4 w-4 transition-transform duration-200 group-open:rotate-90" />
                  </summary>
                  <ol className="vision-divider mt-3 space-y-1.5 border-t pt-3">
                    {toc.map((entry, idx) => (
                      <li key={entry.id}>
                        <a
                          href={`#${entry.id}`}
                          className="flex items-start gap-2.5 rounded-lg px-2 py-1 text-sm text-pearl-body transition-colors hover:text-pearl-cyan"
                        >
                          <span className="font-mono text-xs text-pearl-cyan/80">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span>{entry.text}</span>
                        </a>
                      </li>
                    ))}
                  </ol>
                </details>
              ) : null}

              {/* Main Glass Prose Surface */}
              <div className="min-w-0 lg:col-span-8 xl:col-span-9">
                <div className="vision-glass rounded-[30px] p-6 sm:p-10 lg:p-12">
                  {loading || !article ? (
                    <div className="space-y-4 py-10">
                      <div className="h-6 w-2/3 animate-pulse rounded-full bg-pearl-indigo/20" />
                      <div className="h-4 w-full animate-pulse rounded-full bg-pearl-indigo/10" />
                      <div className="h-4 w-5/6 animate-pulse rounded-full bg-pearl-indigo/10" />
                      <div className="h-4 w-4/5 animate-pulse rounded-full bg-pearl-indigo/10" />
                    </div>
                  ) : (
                    <Prose
                      blocks={article.blocks}
                      labels={{
                        external: lang === 'en' ? 'opens in a new tab' : 'mở trong tab mới',
                        table: lang === 'en' ? 'Table' : 'Bảng',
                        copy: lang === 'en' ? 'Copy' : 'Chép',
                        copied: lang === 'en' ? 'Copied' : 'Đã chép',
                      }}
                    />
                  )}
                </div>

                {/* Author CTA Glass Card */}
                <aside
                  {...cardSpotlight}
                  className="vision-glass vision-spotlight mt-8 rounded-[28px] p-6 sm:p-8"
                >
                  <span className="font-display text-sm font-bold text-pearl-cyan">
                    {lang === 'en' ? 'About the author' : 'Về tác giả'}
                  </span>
                  <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-start">
                    <img
                      src={data.hero.avatarUrl}
                      alt={data.hero.avatarAlt}
                      decoding="async"
                      className="h-16 w-16 shrink-0 rounded-2xl border-2 border-pearl-cyan/40 object-cover shadow-[0_12px_28px_-6px_var(--accent-glow-soft)]"
                    />
                    <div className="min-w-0">
                      <h2 className="font-display text-xl font-bold text-pearl-ink">
                        {data.hero.name}
                      </h2>
                      <p className="text-sm font-medium text-pearl-cyan">
                        {data.hero.title} · {data.hero.location}
                      </p>
                      <p className="mt-2.5 text-sm leading-relaxed text-pearl-body sm:text-[15px]">
                        {data.hero.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <a
                      href={`/${lang}`}
                      data-no-hold="true"
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
                          e.preventDefault();
                          audioEngine.playClickChime(680);
                          navigateTo(`/${lang}`);
                        }
                      }}
                      className="cta-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold sm:text-sm"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>{lang === 'en' ? 'Back to 3D Portfolio' : 'Về Portfolio 3D'}</span>
                    </a>

                    <a
                      href={data.contact.cvUrl}
                      target="_blank"
                      rel="noreferrer"
                      data-no-hold="true"
                      className="vision-chip inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-pearl-ink hover:border-pearl-cyan/50 hover:text-pearl-cyan sm:text-sm"
                    >
                      <FileDown className="h-4 w-4 text-pearl-cyan" />
                      <span>{data.contact.cvLabel}</span>
                    </a>

                    <a
                      href={`mailto:${data.contact.email}`}
                      data-no-hold="true"
                      className="vision-chip inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-pearl-ink hover:border-pearl-cyan/50 hover:text-pearl-cyan sm:text-sm"
                    >
                      <Mail className="h-4 w-4 text-pearl-cyan" />
                      <span>{data.contact.email}</span>
                    </a>
                  </div>
                </aside>

                {/* Related Articles */}
                <div className="mt-10">
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="font-display text-sm font-bold text-pearl-cyan">
                      {lang === 'en' ? 'More engineering notes' : 'Các bài viết khác'}
                    </h2>
                    <button
                      type="button"
                      data-no-hold="true"
                      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                      className="vision-chip inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-pearl-cyan hover:border-pearl-cyan lg:min-h-0 lg:px-3 lg:py-1"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                      <span>{lang === 'en' ? 'Top' : 'Lên đầu'}</span>
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    {otherArticles.map((item) => (
                      <a
                        key={item.slug}
                        href={articlePath(lang, item.slug)}
                        data-no-hold="true"
                        onClick={(e) => {
                          if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
                            e.preventDefault();
                            audioEngine.playClickChime(700);
                            navigateTo(articlePath(lang, item.slug));
                          }
                        }}
                        {...cardSpotlight}
                        className="vision-glass vision-spotlight group flex flex-col justify-between rounded-[24px] p-5 transition-transform duration-300 hover:-translate-y-0.5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 font-mono text-xs text-pearl-steel tabular-nums">
                            <span>{formatArticleDate(item.date, lang)}</span>
                            <span className="text-pearl-cyan">
                              {item.minutes[lang]} {lang === 'en' ? 'min' : 'phút'}
                            </span>
                          </div>
                          <h3 className="mt-2.5 font-display text-base font-bold leading-snug text-pearl-ink transition-colors group-hover:text-pearl-cyan sm:text-lg">
                            {item.title[lang]}
                          </h3>
                        </div>
                        <div className="mt-4 flex items-center justify-between text-sm font-semibold text-pearl-cyan">
                          <span>{lang === 'en' ? 'Read note' : 'Đọc bài viết'}</span>
                          <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sticky Desktop Table of Contents */}
              {toc.length > 0 ? (
                <aside className="hidden lg:sticky lg:top-24 lg:col-span-4 lg:block xl:col-span-3">
                  <nav
                    aria-label={lang === 'en' ? 'Table of contents' : 'Mục lục bài viết'}
                    className="vision-glass rounded-[24px] p-5"
                  >
                    <p className="inline-flex items-center gap-2 font-display text-sm font-bold text-pearl-cyan">
                      <List className="h-3.5 w-3.5" />
                      {lang === 'en' ? 'On this page' : 'Nội dung bài viết'}
                    </p>
                    <ol className="vision-divider mt-4 space-y-1 border-l pl-3">
                      {toc.map((entry, idx) => {
                        const active = entry.id === activeTocId;
                        return (
                          <li key={entry.id}>
                            <a
                              href={`#${entry.id}`}
                              aria-current={active ? 'location' : undefined}
                              className={`-ml-[13px] flex items-start gap-2.5 border-l-2 py-1.5 pl-3 text-[13px] leading-snug transition-colors ${
                                active
                                  ? 'border-pearl-cyan font-semibold text-pearl-ink'
                                  : 'border-transparent text-pearl-steel hover:border-pearl-indigo/45 hover:text-pearl-ink'
                              }`}
                            >
                              <span
                                className={`font-mono text-xs leading-5 ${
                                  active ? 'text-pearl-cyan' : 'text-pearl-steel/70'
                                }`}
                              >
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span>{entry.text}</span>
                            </a>
                          </li>
                        );
                      })}
                    </ol>
                  </nav>
                </aside>
              ) : null}
            </div>
          </article>
        ) : null}
      </main>
    </div>
  );
}

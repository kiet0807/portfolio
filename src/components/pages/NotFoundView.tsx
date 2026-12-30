import { ArrowLeft, BookOpen, Compass, Moon, Sun } from 'lucide-react';
import { ARTICLES, articlePath } from '../../content/articles';
import { audioEngine } from '../../lib/audioEngine';
import { navigateTo } from '../../lib/router';
import { useLabStore, type Language } from '../../store/useLabStore';
import { KaiLogo } from '../ui/KaiLogo';

export function NotFoundView({ lang }: { lang: Language }) {
  const theme = useLabStore((s) => s.theme);
  const toggleTheme = useLabStore((s) => s.toggleTheme);
  const setLang = useLabStore((s) => s.setLang);

  const handleToggleLang = () => {
    const next: Language = lang === 'en' ? 'vi' : 'en';
    audioEngine.playClickChime(740);
    setLang(next);
    navigateTo(`/${next}`);
  };

  return (
    <div className="pointer-events-auto relative z-20 flex min-h-[100svh] w-full flex-col items-center justify-center px-4 py-16">
      {/* Compact Top Utility Strip */}
      <div className="fixed right-5 top-5 z-30 flex items-center gap-2" data-no-hold="true">
        <button
          type="button"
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
          className="vision-glass flex h-9 w-9 items-center justify-center rounded-full text-pearl-cyan"
        >
          {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={handleToggleLang}
          aria-label={lang === 'en' ? 'Switch to Vietnamese' : 'Chuyển sang tiếng Anh'}
          className="vision-glass flex h-9 w-9 items-center justify-center rounded-full font-mono text-xs font-bold text-pearl-ink"
        >
          {lang.toUpperCase()}
        </button>
      </div>

      <main
        id="main"
        tabIndex={-1}
        data-no-hold="true"
        className="vision-glass mx-auto w-full max-w-2xl outline-none rounded-[32px] p-8 text-center sm:p-12"
      >
        <div className="flex justify-center">
          <KaiLogo className="h-7 w-auto" />
        </div>

        <div className="mt-6 flex justify-center">
          <span className="status-pill">
            <Compass className="h-3.5 w-3.5 text-pearl-cyan" />
            <span className="font-mono">404</span>
            <span>{lang === 'en' ? 'Deep sea drift' : 'Không tìm thấy trang'}</span>
          </span>
        </div>

        <p
          aria-hidden="true"
          className="hero-name-title mt-5 bg-gradient-to-r from-pearl-cyan via-pearl-indigo to-pearl-orchid bg-clip-text text-6xl font-extrabold text-transparent sm:text-8xl"
        >
          404
        </p>

        <h1 className="display-title mt-4 text-2xl font-bold text-pearl-ink sm:text-3xl">
          {lang === 'en'
            ? 'This page seems to have drifted away.'
            : 'Có vẻ trang này đã trôi đi mất rồi.'}
        </h1>

        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-pearl-body sm:text-base">
          {lang === 'en'
            ? 'The link may be mistyped, or this section moved to another current.'
            : 'Địa chỉ có thể sai, hoặc trang đã chuyển đến một vùng nước khác.'}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a
            href={`/${lang}`}
            data-no-hold="true"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
                e.preventDefault();
                audioEngine.playClickChime(660);
                navigateTo(`/${lang}`);
              }
            }}
            className="cta-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{lang === 'en' ? 'Return to Portfolio' : 'Về trang chủ'}</span>
          </a>
        </div>

        <div className="vision-divider mt-9 border-t pt-6 text-left">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-pearl-cyan">
            <BookOpen className="h-3.5 w-3.5" />
            {lang === 'en' ? 'Or jump into an engineering note' : 'Hoặc đọc bài viết kỹ thuật'}
          </p>
          <div className="mt-3 space-y-2">
            {ARTICLES.map((item) => (
              <a
                key={item.slug}
                href={articlePath(lang, item.slug)}
                data-no-hold="true"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
                    e.preventDefault();
                    navigateTo(articlePath(lang, item.slug));
                  }
                }}
                className="vision-tile flex items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-pearl-ink transition-colors hover:border-pearl-cyan/50 hover:text-pearl-cyan"
              >
                <span className="truncate">{item.title[lang]}</span>
                <span className="shrink-0 font-mono text-xs text-pearl-steel tabular-nums">
                  {item.minutes[lang]}m
                </span>
              </a>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

import type { Language } from '../../store/useLabStore';

/** First stop of the Tab key: jumps past the navigation to the content of the page. */
export function SkipLink({ lang }: { lang: Language }) {
  return (
    <a
      href="#main"
      data-no-hold="true"
      onClick={(event) => {
        // The hash belongs to the section router, so move the focus instead of the address
        event.preventDefault();
        document.getElementById('main')?.focus();
      }}
      className="vision-glass sr-only z-[110] rounded-full text-sm font-semibold text-pearl-ink focus:not-sr-only focus:!fixed focus:left-4 focus:top-4 focus:!px-5 focus:!py-3"
    >
      {lang === 'en' ? 'Skip to content' : 'Bỏ qua, tới nội dung'}
    </a>
  );
}

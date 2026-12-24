import { articleOgPath, articlePath, type ArticleMeta } from '../content/articles';
import type { Language } from '../store/useLabStore';

/**
 * What a page says about itself, in one place: the browser tab, search results and link previews.
 * The router applies it as the visitor moves around; `scripts/prerender.mjs` writes the same words
 * into each page's HTML, for search engines and chat apps that do not run JavaScript.
 */

export type HeadRoute =
  | { kind: 'home'; lang: Language }
  | { kind: 'article'; lang: Language; article: ArticleMeta }
  | { kind: 'notFound'; lang: Language };

export interface PageHead {
  title: string;
  description: string;
  /** Shorter text for link previews. */
  shareDescription: string;
  /** Site-relative preview image, or null for the site's own picture. */
  image: string | null;
  /** The same page in each language; null for the 404 page. */
  alternates: Record<Language, string> | null;
}

const NAME: Record<Language, string> = { en: 'Kiet Nguyen (Kai)', vi: 'Kiệt Nguyễn (Kai)' };

const HOME: Record<Language, { title: string; description: string; share: string }> = {
  en: {
    title: 'Kiet Nguyen (Kai) — Frontend & AI-Native Developer',
    description:
      'Kiet Nguyen (Kai) — Frontend & AI-Native Developer with 6+ years of experience in Ho Chi Minh City specializing in E-commerce, Order Management Systems (OMS), and large-scale React & TypeScript architecture.',
    share:
      'Frontend developer in Ho Chi Minh City. I build and run web and 3D products with React, TypeScript and Three.js.',
  },
  vi: {
    title: 'Kiệt Nguyễn (Kai) — Lập Trình Viên Frontend & AI-Native',
    description:
      'Kiệt Nguyễn (Kai) — Lập trình viên Frontend & AI-Native với hơn 6 năm kinh nghiệm tại TP. Hồ Chí Minh, chuyên sâu E-commerce, hệ thống OMS và kiến trúc React & TypeScript quy mô lớn.',
    share:
      'Lập trình viên frontend tại TP. Hồ Chí Minh. Tôi tự làm và vận hành các sản phẩm web và 3D bằng React, TypeScript và Three.js.',
  },
};

const NOT_FOUND: Record<Language, string> = { en: 'Page not found', vi: 'Không tìm thấy trang' };

export function pageHead(route: HeadRoute): PageHead {
  const { lang } = route;
  const home = HOME[lang];
  if (route.kind === 'article') {
    const { article } = route;
    return {
      title: `${article.title[lang]} · ${NAME[lang]}`,
      description: article.summary[lang],
      shareDescription: article.summary[lang],
      image: articleOgPath(lang, article.slug),
      alternates: { en: articlePath('en', article.slug), vi: articlePath('vi', article.slug) },
    };
  }
  return {
    title: route.kind === 'notFound' ? `${NOT_FOUND[lang]} · ${NAME[lang]}` : home.title,
    description: home.description,
    shareDescription: home.share,
    image: null,
    alternates: route.kind === 'notFound' ? null : { en: '/en', vi: '/vi' },
  };
}

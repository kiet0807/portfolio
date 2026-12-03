import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        pearl: {
          bg: 'rgb(var(--c-bg) / <alpha-value>)',
          sky: 'rgb(var(--c-sky) / <alpha-value>)',
          iris: 'rgb(var(--c-iris) / <alpha-value>)',
          blush: 'rgb(var(--c-blush) / <alpha-value>)',
          ink: 'rgb(var(--c-ink) / <alpha-value>)',
          body: 'rgb(var(--c-body) / <alpha-value>)',
          steel: 'rgb(var(--c-steel) / <alpha-value>)',
          indigo: 'rgb(var(--c-indigo) / <alpha-value>)',
          violet: 'rgb(var(--c-violet) / <alpha-value>)',
          cyan: 'rgb(var(--c-cyan) / <alpha-value>)',
          orchid: 'rgb(var(--c-orchid) / <alpha-value>)',
        },
      },
      fontFamily: {
        hero: ['Unbounded', 'Be Vietnam Pro', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Be Vietnam Pro', 'system-ui', 'sans-serif'],
        sans: ['Be Vietnam Pro', 'system-ui', 'sans-serif'],
        counter: ['Unbounded', 'Space Grotesk', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        vision: 'var(--shadow-vision)',
        'vision-hover': 'var(--shadow-vision-hover)',
        'cta-indigo': 'var(--shadow-cta)',
      },
    },
  },
  plugins: [],
};

export default config;

import type { ColorPresetId, Language, SectionId } from '../store/useLabStore';

export interface StatHighlight {
  value: string;
  context: string;
  label: string;
}

export interface WorkflowStep {
  index: string;
  title: string;
  description: string;
}

export interface PrincipleItem {
  index: string;
  title: string;
  description: string;
}

export interface ExperienceItem {
  id: string;
  period: string;
  role: string;
  company: string;
  context: string;
  highlights: string[];
  impact?: string;
  stack: string[];
}

export interface CredentialItem {
  period: string;
  title: string;
  organization: string;
}

export interface ProjectMetric {
  value: string;
  label: string;
}

export interface ProjectLink {
  label: string;
  href: string;
  kind: 'demo' | 'github' | 'article' | 'product';
}

export interface FeaturedProject {
  id: string;
  index: string;
  name: string;
  year: string;
  category: string;
  role: string;
  description: string;
  metrics: ProjectMetric[];
  stack: string[];
  links: ProjectLink[];
  visibilityNote?: string;
  thumbnail?: string;
  thumbnailAlt?: string;
  colorPreset: ColorPresetId;
  accentHex: string;
  previewTag: string;
}

export interface ArchiveProject {
  id: string;
  year: string;
  name: string;
  description: string;
  stack: string[];
  href?: string;
}

export interface SkillEntry {
  name: string;
  years?: string;
}

export interface SkillCategory {
  id: string;
  label: string;
  items: SkillEntry[];
}

export interface ArticleItem {
  slug: string;
  date: string;
  updated?: string;
  tag: string;
  tags?: string[];
  title: string;
  summary: string;
  readTime: string;
  href: string;
}

export interface TestimonialItem {
  quote: string;
  author: string;
  context: string;
}

export interface NavItem {
  id: SectionId;
  index: string;
  label: string;
}

export interface PortfolioLocaleData {
  meta: {
    title: string;
    description: string;
  };
  nav: NavItem[];
  header: {
    brandLabel: string;
    holdHint: string;
    audioOn: string;
    audioOff: string;
    scrollLabel: string;
  };
  hero: {
    eyebrow: string;
    greeting: string;
    name: string;
    title: string;
    badge: string;
    location: string;
    availability: string;
    tagline: string;
    focusLabel: string;
    focusPhrases: string[];
    avatarUrl: string;
    avatarAlt: string;
    cvUrl: string;
    ctaPrimary: string;
    ctaSecondary: string;
    ctaCv: string;
    holdCta: string;
    stats: StatHighlight[];
  };
  about: {
    index: string;
    eyebrow: string;
    heading: string;
    roleLabel: string;
    basedInLabel: string;
    paragraphs: string[];
    aiWorkflow: {
      eyebrow: string;
      heading: string;
      intro: string;
      metrics: Array<{ value: string; label: string }>;
      steps: WorkflowStep[];
      toolkitLabel: string;
      toolkit: string[];
      guardrailsLabel: string;
      guardrails: string[];
    };
    principlesHeading: string;
    principles: PrincipleItem[];
    experienceEyebrow: string;
    experienceHeading: string;
    experience: ExperienceItem[];
    credentialsHeading: string;
    credentials: CredentialItem[];
  };
  works: {
    index: string;
    eyebrow: string;
    heading: string;
    subtitle: string;
    featuredLabel: string;
    archiveLabel: string;
    archiveSubtitle: string;
    hoverPrompt: string;
    roleLabel: string;
    featured: FeaturedProject[];
    archive: ArchiveProject[];
  };
  lab: {
    index: string;
    eyebrow: string;
    heading: string;
    subtitle: string;
    skillsHeading: string;
    exploringLabel: string;
    categories: SkillCategory[];
    exploring: string[];
    writingHeading: string;
    writingSourceNote: string;
    articles: ArticleItem[];
    testimonialsHeading: string;
    testimonialsNote: string;
    testimonials: TestimonialItem[];
    controls: {
      title: string;
      subtitle: string;
      ior: string;
      dispersion: string;
      distortion: string;
      roughness: string;
      presets: string;
      reset: string;
    };
  };
  contact: {
    index: string;
    eyebrow: string;
    heading: string;
    availabilityBadge: string;
    note: string;
    availabilityDetails: Array<{ label: string; value: string }>;
    email: string;
    copyEmail: string;
    copiedEmail: string;
    cvLabel: string;
    cvMeta: string;
    cvUrl: string;
    socialsHeading: string;
    socials: Array<{ label: string; handle: string; href: string }>;
    footerLocation: string;
    footerCopyright: string;
    backToTop: string;
  };
}

export const PORTFOLIO_DATA: Record<Language, PortfolioLocaleData> = {
  en: {
    meta: {
      title: 'Kiet Nguyen · Frontend Developer — Interactive 3D Lab',
      description:
        'Kiet Nguyen is a frontend developer in Ho Chi Minh City with 6+ years in React and TypeScript, building order management and fulfillment software at Onflow.',
    },
    nav: [
      { id: 'hero', index: '01', label: 'Hero' },
      { id: 'about', index: '02', label: 'About' },
      { id: 'works', index: '03', label: 'Works' },
      { id: 'lab', index: '04', label: 'Lab & Stack' },
      { id: 'contact', index: '05', label: 'Contact' },
    ],
    header: {
      brandLabel: 'KAI // LABS',
      holdHint: 'Hold anywhere to morph glass',
      audioOn: 'Sound On',
      audioOff: 'Sound Off',
      scrollLabel: 'SCROLL',
    },
    hero: {
      eyebrow: 'EXPERIMENT 01 · INTERACTIVE PORTFOLIO',
      greeting: "Hi, I'm",
      name: 'Kiet Nguyen',
      title: 'Frontend Developer',
      badge: 'AI-native Developer',
      location: 'Ho Chi Minh City, Vietnam',
      availability: 'Open to collaboration',
      tagline: 'I build the web apps that keep e-commerce orders moving.',
      focusLabel: 'CURRENT FOCUS',
      focusPhrases: [
        'AI-assisted development with guardrails',
        'order management systems',
        'TypeScript at scale',
        'shared component libraries',
      ],
      avatarUrl: '/avatar.webp',
      avatarAlt: 'Portrait of Kiet Nguyen',
      cvUrl: '/cv-en.pdf',
      ctaPrimary: 'Explore Selected Works',
      ctaSecondary: 'Get in touch',
      ctaCv: 'Download CV',
      holdCta: 'Press & hold anywhere to bend the liquid glass',
      stats: [
        {
          value: '6+',
          context: '2020 – 2026',
          label: 'years building production frontends',
        },
        {
          value: '50%',
          context: 'Onflow',
          label: 'shorter release cycle on the Onflow frontends',
        },
        {
          value: '1.6k',
          context: 'Onflow OMS',
          label: 'files migrated to strict TypeScript, zero JavaScript left',
        },
        {
          value: '800+',
          context: 'Onflow',
          label: 'test files guarding three production codebases',
        },
      ],
    },
    about: {
      index: '02',
      eyebrow: 'PROFILE & ARCHITECTURE',
      heading: 'About & Experience',
      roleLabel: 'Role',
      basedInLabel: 'Based in',
      paragraphs: [
        "I'm a frontend developer based in Ho Chi Minh City. For more than six years I've built production web apps with React and TypeScript: e-commerce storefronts, GBST's wealth-management software for the UK market and, today, the platform behind Onflow Fulfillment.",
        "At Onflow I'm the primary frontend developer of the OMS that multichannel sellers use to run products, orders, inbound stock and returns across their sales channels. After taking over the codebase I restructured it into feature-based modules, redesigned its UI/UX, migrated it to strict TypeScript and wrote most of its test suite. I also built the Fulfillment Connect console and the shared frontend library from scratch.",
        "I like codebases that explain themselves: typed data layers, rules enforced by lint instead of by memory, and documentation that both people and coding agents can follow. That is what lets me work AI-first: about 80% of the code I ship starts with an AI coding agent, and I plan, review and own all of it. When a feature needs it, I'm comfortable on the backend too, with NestJS, Strapi and SQL.",
      ],
      aiWorkflow: {
        eyebrow: 'HOW I WORK WITH AI',
        heading: 'AI-assisted development, with guardrails',
        intro:
          'Most of my code now starts with an AI agent. What makes it safe to ship is everything around the agent: a written spec, rules it cannot skip, and a human who reads every diff.',
        metrics: [
          { value: '≈80%', label: 'of my code is drafted by AI' },
          { value: '100%', label: 'of diffs reviewed by me' },
          { value: '3', label: 'repositories with agent guides' },
        ],
        steps: [
          {
            index: '01',
            title: 'Spec first',
            description:
              'I write down what to build and how it will be checked before the agent writes a line.',
          },
          {
            index: '02',
            title: 'Rules and skills',
            description:
              'Each repository carries an agent guide, lint rules and reusable skills, so the agent works the way the team does.',
          },
          {
            index: '03',
            title: 'The agent drafts',
            description:
              'The agent writes the code and its tests in small steps. Subagents search, review and verify, each on a model sized for the task, which saves tokens.',
          },
          {
            index: '04',
            title: 'I review, CI decides',
            description:
              'I read every diff and own the result. Nothing merges until types, lint and tests pass.',
          },
        ],
        toolkitLabel: 'Agent toolkit',
        toolkit: [
          'Claude Code',
          'Agent Skills',
          'Subagents',
          'Hooks',
          'AGENTS.md / CLAUDE.md',
          'Model routing',
          'Token optimization',
          'MCP',
        ],
        guardrailsLabel: 'What keeps it under control',
        guardrails: [
          'Strict TypeScript, no JavaScript left',
          'Architecture rules checked by lint in CI',
          'Tests run on every pull request: 800+ files across three codebases',
          'Agent guides and skills in the repository',
          'A human reads every diff before it merges',
        ],
      },
      principlesHeading: 'How I work',
      principles: [
        {
          index: '01',
          title: 'Types before features',
          description:
            'Strict TypeScript end to end. I moved a large app off JavaScript and typed its data layer one domain at a time.',
        },
        {
          index: '02',
          title: 'Rules as code',
          description:
            'Import direction, query keys, i18n and permissions are checked by lint scripts in CI, not by a reviewer who has to remember them.',
        },
        {
          index: '03',
          title: 'Tests next to the code',
          description:
            'Vitest and Testing Library live beside each module, so a refactor shows what it broke within minutes.',
        },
        {
          index: '04',
          title: 'Docs for people and agents',
          description:
            'One accurate guide per repository, so a new teammate and an AI agent follow the same rules.',
        },
      ],
      experienceEyebrow: 'CAREER TIMELINE',
      experienceHeading: 'Experience',
      experience: [
        {
          id: 'onflow',
          period: '2025 – Present',
          role: 'Frontend Developer',
          company: 'Onflow Fulfillment',
          context:
            'E-commerce fulfillment service built on its own technology platform: OMS, WMS, TMS and Fulfillment Connect.',
          highlights: [
            'Took over the Onflow OMS frontend as primary developer (3,700+ commits): restructured it into seven feature-based modules, redesigned the UI/UX and migrated 1,600+ files to strict TypeScript.',
            'Moved the OMS build from Create React App to Vite and upgraded its core dependencies for faster builds and deployments; authored most of the test suite and the architecture lint rules.',
            'Built the Fulfillment Connect console from an empty repository to production in seven weeks (nine feature modules today), then created Onflow Shared Packages: the UI, API runtime and tooling both apps share.',
            'Delivered inbound, outbound, courier and reporting screens for the Operations System (OPS) and built two internal Google Apps Script tools: a warehouse inbound booking form and a Taiga-to-Sheets sync.',
            'Established an AI-assisted workflow: authored the agent guides (AGENTS.md, CLAUDE.md) in three repositories and built 7 reusable skills, 3 subagents and session hooks, matching the model to each task to save tokens; about 80% of the code is drafted by AI agents and 100% is reviewed before merge.',
          ],
          impact:
            'Impact: release cycle 50% shorter, deploy time cut from 8 to 3.8 minutes, production hotfixes nearly eliminated.',
          stack: ['React', 'TypeScript', 'Vite', 'TanStack Query', 'Vitest', 'Sentry'],
        },
        {
          id: 'freelance',
          period: '2024',
          role: 'Full-stack Developer',
          company: 'Freelance',
          context: 'Company website for Diamond Owl Solution, an IT services firm.',
          highlights: [
            'Designed and built the website end to end with Next.js on a headless Strapi CMS.',
            'Modeled the content, exposed it through a GraphQL API and integrated email and third-party services.',
            "Containerized the stack with Docker for portable deployment on the client's infrastructure.",
            'Worked in a three-person team, turning requirements from the team lead and the client into features.',
          ],
          stack: ['Next.js', 'TypeScript', 'Strapi', 'GraphQL', 'Docker'],
        },
        {
          id: 'tma-gbst',
          period: '2022 – 2024',
          role: 'Frontend Developer',
          company: 'TMA Solutions × GBST',
          context:
            'GBST builds wealth-management software for investment platforms and pension providers. Contributed to two of its products: Composer and Catalyst.',
          highlights: [
            "Developed React features for Composer, the wealth administration platform behind some of the UK's largest investment platforms.",
            'Delivered new React features for Catalyst, a self-service digital portal for investors and advisers, alongside its legacy Ember.js application.',
            'Worked in an Agile Scrum team, communicating directly with the overseas client to refine requirements; covered new features with Jest and Testing Library tests.',
            'Recognized twice: for delivering a release ahead of schedule, and for high performance and support of colleagues.',
          ],
          stack: ['React', 'Ember.js', 'Jest', 'Formik', 'Jenkins'],
        },
        {
          id: 'pavn',
          period: '2021',
          role: 'Frontend Developer',
          company: 'PAVN',
          context: 'Online marketplace for buying and selling digital services.',
          highlights: [
            'Built the storefront with Next.js and TypeScript, using server-side rendering for performance and SEO.',
            'Managed server state with React Query and built the interface with Material UI.',
            'Worked in a Scrum team, reporting progress daily to the product owner.',
          ],
          stack: ['Next.js', 'TypeScript', 'React Query', 'Material UI'],
        },
        {
          id: 'just-enough',
          period: '2020',
          role: 'Frontend Developer Intern',
          company: 'Just Enough',
          context: 'Bakery e-commerce app with online payment.',
          highlights: [
            'Implemented the product browsing, cart and checkout flows with Next.js and Theme UI.',
            'Integrated a Strapi and MongoDB backend, with order confirmation emails sent through Nodemailer.',
            'Delivered features under the guidance of a mentor and the team lead.',
          ],
          stack: ['Next.js', 'TypeScript', 'Theme UI', 'Strapi', 'MongoDB'],
        },
      ],
      credentialsHeading: 'Education & Recognition',
      credentials: [
        {
          period: '2015 – 2020',
          title: 'B.Sc. in Computer Science',
          organization: 'University of Information Technology (UIT), VNU-HCM',
        },
        {
          period: '2023',
          title: 'Recognition for high performance and teamwork',
          organization: 'TMA Solutions',
        },
        {
          period: '2022',
          title: 'Recognition for delivering a release ahead of schedule',
          organization: 'GBST',
        },
      ],
    },
    works: {
      index: '03',
      eyebrow: 'PRODUCTION SYSTEMS & OPEN SOURCE',
      heading: 'Selected Works',
      subtitle:
        'Production platforms, internal shared libraries, and open-source AI tooling. Hover any featured project to shift the 3D refraction spectrum.',
      featuredLabel: 'Featured Case Studies',
      archiveLabel: 'More Work & Archive',
      archiveSubtitle: 'Additional enterprise platforms, internal tools, and 3D experiments.',
      hoverPrompt: 'HOVER TO REFRACT',
      roleLabel: 'Role',
      featured: [
        {
          id: 'taiga-mcp',
          index: '01',
          name: 'Taiga MCP',
          year: '2026',
          category: 'Open source',
          role: 'Author',
          description:
            'A Model Context Protocol server that lets Claude and other AI assistants work with Taiga: 14 read tools (sprints, stories, tasks, issues, epics, the wiki, activity, attached files) + 3 write tools (create, update, comment), on only when the user allows it, with no delete. Runs locally or hosted over OAuth 2.1 with zero stored credentials.',
          metrics: [
            { value: '14 + 3', label: 'read + write tools' },
            { value: '249', label: 'automated tests' },
            { value: '0', label: 'passwords stored' },
          ],
          stack: ['TypeScript', 'MCP SDK', 'OAuth 2.1', 'Express', 'Vitest'],
          links: [
            { label: 'Product page', href: 'https://taiga.kaidev.io.vn', kind: 'demo' },
            { label: 'Source code', href: 'https://github.com/kiet0807/taiga-mcp', kind: 'github' },
            {
              label: 'Read the article',
              href: '/en/writing/taiga-mcp',
              kind: 'article',
            },
          ],
          thumbnail: '/projects/taiga-mcp.webp',
          thumbnailAlt:
            'taiga-mcp: Taiga for AI assistants. Ask Claude about your projects, sprints, user stories, tasks and issues, in plain words.',
          colorPreset: 'lavender',
          accentHex: '#8B6CFF',
          previewTag: 'MCP · OAUTH 2.1 · 249 TESTS',
        },
        {
          id: 'onflow-oms',
          index: '02',
          name: 'Onflow OMS',
          year: '2026',
          category: 'Company product',
          role: 'Primary frontend developer',
          description:
            'Multichannel order management: orders from marketplaces, websites and social channels on one screen, inventory in sync, and every order handed to the fulfillment warehouse. Frontend restructured into seven feature-based modules, with a redesigned UI/UX, a typed data layer and lint-enforced import rules.',
          metrics: [
            { value: '−50%', label: 'release cycle' },
            { value: '−53%', label: 'deploy time' },
            { value: '2.1k', label: 'TS files today (1.6k migrated)' },
          ],
          stack: ['React', 'TypeScript', 'TanStack Query', 'React Hook Form', 'Vitest'],
          links: [
            {
              label: 'Product page',
              href: 'https://onflow.vn/giai-phap/he-thong-quan-ly-ban-hang-da-kenh-oms/',
              kind: 'product',
            },
            { label: 'Live app (sign-in)', href: 'https://oms.onflow.vn', kind: 'demo' },
            {
              label: 'Read the article',
              href: '/en/writing/typescript-migration',
              kind: 'article',
            },
          ],
          visibilityNote: 'Company work, private source',
          colorPreset: 'cyan',
          accentHex: '#38BDF8',
          previewTag: '7 MODULES · 1.6K MIGRATED TS',
        },
        {
          id: 'onflow-connect',
          index: '03',
          name: 'Onflow Fulfillment Connect',
          year: '2026',
          category: 'Company product',
          role: 'Primary frontend developer, from day one',
          description:
            'Fulfillment Connect lets a business keep the OMS or ERP it already runs and plug Onflow fulfillment into it. This is its console: create and track shipments, handle returns, run inbound orders, watch inventory and pull reports. Released behind feature flags.',
          metrics: [
            { value: '9', label: 'feature modules' },
            { value: '7', label: 'weeks to production' },
            { value: '197', label: 'test files' },
          ],
          stack: ['React', 'TypeScript', 'Zustand', 'TanStack Query', 'Unleash'],
          links: [
            {
              label: 'Product page',
              href: 'https://onflow.vn/fulfillment-connect/',
              kind: 'product',
            },
            { label: 'Live app (sign-in)', href: 'https://portal.onflow.vn', kind: 'demo' },
          ],
          visibilityNote: 'Company work, private source',
          colorPreset: 'coral',
          accentHex: '#FB7185',
          previewTag: '9 MODULES · 7 WEEKS TO PROD',
        },
        {
          id: 'onflow-shared',
          index: '04',
          name: 'Onflow Shared Packages',
          year: '2026',
          category: 'Internal library',
          role: 'Author and maintainer',
          description:
            'The frontend library shared across the company: components, hooks and runtime published as three private npm packages. UI, core (API client, session, analytics, feature flags) and config (ESLint, Prettier, TypeScript presets, git hooks).',
          metrics: [
            { value: '3', label: 'published packages' },
            { value: '2', label: 'apps built on them' },
            { value: '173', label: 'test files' },
          ],
          stack: ['React', 'TypeScript', 'Sass', 'ESLint', 'GitHub Packages'],
          links: [],
          visibilityNote: 'Company work, private source',
          colorPreset: 'prism',
          accentHex: '#8B6CFF',
          previewTag: '3 NPM PACKAGES · 173 TESTS',
        },
      ],
      archive: [
        {
          id: 'onflow-ops',
          year: '2026',
          name: 'Onflow Operations System (OPS)',
          description:
            'Where the other Onflow products are configured. Built its inbound, outbound, courier and report screens.',
          stack: ['React', 'TypeScript', 'Redux Toolkit', 'TanStack Query'],
        },
        {
          id: 'inbound-booking',
          year: '2026',
          name: 'Warehouse Inbound Booking',
          description:
            'Web form for booking warehouse inbound slots: reads the order from OMS, checks capacity in Google Sheets and spills over into the next slots.',
          stack: ['Google Apps Script', 'Google Sheets', 'JavaScript'],
        },
        {
          id: 'taiga-sheets',
          year: '2026',
          name: 'Taiga Sync for Google Sheets',
          description:
            'Google Sheets menu for product owners: syncs epics and issues from Taiga, tracks user-story progress, creates items in bulk and closes epics when done.',
          stack: ['Google Apps Script', 'Taiga API', 'Google Sheets'],
        },
        {
          id: 'diamond-owl',
          year: '2024',
          name: 'Diamond Owl Solution Website',
          description:
            'Company website for an IT services firm, with a Strapi CMS and a GraphQL content API.',
          stack: ['Next.js', 'Strapi', 'GraphQL', 'Docker'],
        },
        {
          id: 'gbst-composer',
          year: '2023',
          name: 'GBST Composer',
          description:
            'Wealth administration platform for investment platforms, pension providers and insurers. Built frontend features in React.',
          stack: ['React', 'Jest'],
          href: 'https://gbst.com/composer/',
        },
        {
          id: 'gbst-catalyst',
          year: '2023',
          name: 'GBST Catalyst',
          description:
            'Digital wealth portal where investors and advisers onboard, transact and self-serve online. New React features next to the Ember.js app.',
          stack: ['React', 'Ember.js', 'Jest'],
          href: 'https://gbst.com/catalyst/',
        },
        {
          id: 'pavn-marketplace',
          year: '2021',
          name: 'PAVN Marketplace',
          description: 'Server-rendered marketplace for buying and selling online services.',
          stack: ['Next.js', 'React Query', 'Material UI'],
        },
        {
          id: 'kais-bakery',
          year: '2020',
          name: "Kai's Bakery",
          description:
            'A cake shop in real-time 3D: design a layer cake, slice it to see the layers, watch it get boxed. Vietnamese and English, four colour sets, rebuilt in 2026.',
          stack: ['Next.js', 'React Three Fiber', 'Tailwind CSS', 'Playwright'],
          href: 'https://bakery.kaidev.io.vn',
        },
      ],
    },
    lab: {
      index: '04',
      eyebrow: 'INTERACTIVE LAB & TECH STACK',
      heading: 'Skills, Writing & Shader Lab',
      subtitle:
        'Six years of production React & TypeScript craft paired with AI agent engineering — plus live optical controls driving the glass sculpture behind this page.',
      skillsHeading: 'Technical Matrix',
      exploringLabel: 'Currently exploring',
      categories: [
        {
          id: 'core',
          label: 'Core',
          items: [
            { name: 'React', years: '6 yrs' },
            { name: 'TypeScript', years: '6 yrs' },
            { name: 'JavaScript', years: '6 yrs' },
            { name: 'HTML', years: '6 yrs' },
            { name: 'CSS / Sass', years: '6 yrs' },
          ],
        },
        {
          id: 'frameworks',
          label: 'Frameworks & state',
          items: [
            { name: 'Next.js', years: '3 yrs' },
            { name: 'TanStack Query', years: '3 yrs' },
            { name: 'React Hook Form', years: '2 yrs' },
            { name: 'React Router', years: '3 yrs' },
            { name: 'Zustand' },
            { name: 'Ember.js' },
          ],
        },
        {
          id: 'ui',
          label: 'UI & styling',
          items: [
            { name: 'Bootstrap / reactstrap', years: '3 yrs' },
            { name: 'Material UI' },
            { name: 'Recharts', years: '2 yrs' },
            { name: 'react-i18next', years: '2 yrs' },
          ],
        },
        {
          id: 'testing',
          label: 'Testing & tooling',
          items: [
            { name: 'Vitest', years: '2 yrs' },
            { name: 'Jest' },
            { name: 'React Testing Library', years: '3 yrs' },
            { name: 'Vite', years: '2 yrs' },
            { name: 'ESLint', years: '3 yrs' },
            { name: 'GitHub Actions', years: '2 yrs' },
            { name: 'Google Apps Script' },
          ],
        },
        {
          id: 'backend',
          label: 'Backend & data',
          items: [
            { name: 'Node.js (NestJS, Express)' },
            { name: 'Strapi' },
            { name: 'REST', years: '6 yrs' },
            { name: 'GraphQL' },
            { name: 'PostgreSQL / MySQL' },
            { name: 'MongoDB' },
            { name: 'Docker', years: '2 yrs' },
          ],
        },
        {
          id: 'ai',
          label: 'AI & agents',
          items: [
            { name: 'Claude Code' },
            { name: 'Agent Skills' },
            { name: 'Subagents' },
            { name: 'Hooks' },
            { name: 'AGENTS.md / CLAUDE.md' },
            { name: 'Model routing' },
            { name: 'Token optimization' },
            { name: 'MCP' },
          ],
        },
      ],
      exploring: [
        'Claude Certified Architect',
        'Prompt caching',
        'React 19',
        'Tailwind CSS 4',
        'React Three Fiber',
        'Turborepo',
      ],
      writingHeading: 'Writing',
      writingSourceNote: 'Full articles on this site',
      articles: [
        {
          slug: 'taiga-mcp',
          date: '2026-11-13',
          tag: 'Article',
          tags: ['MCP', 'AI agents', 'OAuth', 'TypeScript'],
          title: 'Letting Claude read and write Taiga: an MCP server from scratch',
          summary:
            'How I built taiga-mcp, an open-source MCP server for Taiga: tools designed for a model as the reader, attachments read as an overview first, a hosted server that stores nothing, and writing behind three locks, with no delete.',
          readTime: '10 min',
          href: '/en/writing/taiga-mcp',
        },
        {
          slug: 'ai-agent-setup',
          date: '2026-11-12',
          updated: '2026-11-23',
          tag: 'Article',
          tags: ['AI agents', 'Claude Code', 'DX', 'Tooling'],
          title: 'Write the rules once, and four AI agents follow them',
          summary:
            'How I set up a frontend repository so that Claude Code, Codex, Gemini CLI and Copilot all read one source of rules: AGENTS.md at the root, skills loaded on demand, three subagents with a model sized to each job, a hook that carries work across sessions, and a linter for the agent configuration itself.',
          readTime: '8 min',
          href: '/en/writing/ai-agent-setup',
        },
        {
          slug: 'typescript-migration',
          date: '2026-11-12',
          tag: 'Article',
          tags: ['TypeScript', 'React', 'Refactoring', 'AI agents'],
          title: 'Moving 1,600+ JavaScript files to strict TypeScript in 10 days',
          summary:
            'How a production order management frontend went from JavaScript to strict TypeScript in ten days: ten months of structure first, small batches, AI agents with guardrails, and the real bugs that typing the data layer uncovered.',
          readTime: '5 min',
          href: '/en/writing/typescript-migration',
        },
      ],
      testimonialsHeading: 'Feedback from colleagues',
      testimonialsNote: 'Summarized from what my tech lead and teammates have told me.',
      testimonials: [
        {
          quote:
            'Responsible and persistent: takes ownership of the work, digs into unfamiliar problems until they are understood, adapts quickly to a new environment and is ready to put in extra time when the project needs it.',
          author: 'Tech Lead',
          context: 'Onflow Fulfillment',
        },
        {
          quote:
            'Enthusiastic, friendly and easy to work with. Settles into a new team quickly and is always willing to help when a colleague needs a hand.',
          author: 'Teammates',
          context: 'Onflow and previous companies',
        },
      ],
      controls: {
        title: 'Live Lab Controls',
        subtitle: 'Optical refraction telemetry (active in Phase 4)',
        ior: 'Index of Refraction (IOR)',
        dispersion: 'Chromatic Aberration',
        distortion: 'Fluid Distortion',
        roughness: 'Surface Roughness',
        presets: 'Refraction Spectrum',
        reset: 'Reset Defaults',
      },
    },
    contact: {
      index: '05',
      eyebrow: 'START A CONVERSATION',
      heading: "Let's build something resilient.",
      availabilityBadge: 'Open to collaboration',
      note: "Have a product to build or a codebase to untangle? I'd love to hear about it.",
      availabilityDetails: [
        { label: 'Good fit', value: 'Frontend and full-stack product work' },
        { label: 'Work mode', value: 'Remote, or on site in Ho Chi Minh City' },
        { label: 'Reply time', value: 'Usually within a day' },
      ],
      email: 'dev.kietnv@gmail.com',
      copyEmail: 'Copy email',
      copiedEmail: 'Copied to clipboard',
      cvLabel: 'Download CV',
      cvMeta: 'PDF · English version',
      cvUrl: '/cv-en.pdf',
      socialsHeading: 'Elsewhere',
      socials: [
        {
          label: 'LinkedIn',
          handle: 'linkedin.com/in/kiet-nguyen-dev',
          href: 'https://www.linkedin.com/in/kiet-nguyen-dev',
        },
        {
          label: 'GitHub',
          handle: 'github.com/kiet0807',
          href: 'https://github.com/kiet0807',
        },
      ],
      footerLocation: 'Ho Chi Minh City, VN (GMT+7)',
      footerCopyright: '© Kiet Nguyen. All rights reserved.',
      backToTop: 'Back to top',
    },
  },
  vi: {
    meta: {
      title: 'Kiệt Nguyễn · Frontend Developer — Interactive 3D Lab',
      description:
        'Kiệt Nguyễn là frontend developer tại TP. Hồ Chí Minh với hơn 6 năm kinh nghiệm React và TypeScript, đang xây dựng hệ thống quản lý đơn hàng và fulfillment tại Onflow.',
    },
    nav: [
      { id: 'hero', index: '01', label: 'Mở đầu' },
      { id: 'about', index: '02', label: 'Giới thiệu' },
      { id: 'works', index: '03', label: 'Dự án' },
      { id: 'lab', index: '04', label: 'Lab & Kỹ năng' },
      { id: 'contact', index: '05', label: 'Liên hệ' },
    ],
    header: {
      brandLabel: 'KAI // LABS',
      holdHint: 'Nhấn giữ để biến dạng khối kính',
      audioOn: 'Bật âm thanh',
      audioOff: 'Tắt âm thanh',
      scrollLabel: 'CUỘN',
    },
    hero: {
      eyebrow: 'THỬ NGHIỆM 01 · PORTFOLIO 3D TƯƠNG TÁC',
      greeting: 'Xin chào, tôi là',
      name: 'Kiệt Nguyễn',
      title: 'Frontend Developer',
      badge: 'AI-native Developer',
      location: 'TP. Hồ Chí Minh, Việt Nam',
      availability: 'Sẵn sàng hợp tác',
      tagline:
        'Tôi xây dựng những ứng dụng web giữ cho dòng đơn hàng thương mại điện tử luôn thông suốt.',
      focusLabel: 'TRỌNG TÂM HIỆN TẠI',
      focusPhrases: [
        'phát triển cùng AI có kiểm soát',
        'hệ thống quản lý đơn hàng',
        'TypeScript quy mô lớn',
        'thư viện component dùng chung',
      ],
      avatarUrl: '/avatar.webp',
      avatarAlt: 'Ảnh chân dung của Kiệt Nguyễn',
      cvUrl: '/cv-vi.pdf',
      ctaPrimary: 'Xem dự án tiêu biểu',
      ctaSecondary: 'Liên hệ',
      ctaCv: 'Tải CV',
      holdCta: 'Nhấn giữ bất kỳ khoảng trống nào để uốn cong khối thủy tinh lỏng',
      stats: [
        {
          value: '6+',
          context: '2020 – 2026',
          label: 'năm xây dựng frontend cho sản phẩm thực tế',
        },
        {
          value: '50%',
          context: 'Onflow',
          label: 'rút ngắn chu kỳ release trên các frontend Onflow',
        },
        {
          value: '1,6k',
          context: 'Onflow OMS',
          label: 'file chuyển sang TypeScript strict, không còn JavaScript',
        },
        {
          value: '800+',
          context: 'Onflow',
          label: 'file test bảo vệ ba codebase production',
        },
      ],
    },
    about: {
      index: '02',
      eyebrow: 'HỒ SƠ & KIẾN TRÚC',
      heading: 'Giới thiệu & Kinh nghiệm',
      roleLabel: 'Vai trò',
      basedInLabel: 'Địa điểm',
      paragraphs: [
        'Tôi là frontend developer tại TP. Hồ Chí Minh. Hơn sáu năm qua, tôi xây dựng các ứng dụng web chạy thực tế bằng React và TypeScript: từ website thương mại điện tử, phần mềm quản lý tài sản của GBST cho thị trường Anh, đến nền tảng công nghệ của Onflow Fulfillment hiện nay.',
        'Tại Onflow, tôi là người phát triển chính frontend của hệ thống OMS mà nhà bán hàng đa kênh dùng để quản lý sản phẩm, đơn hàng, nhập kho và hoàn trả trên mọi kênh bán. Sau khi tiếp nhận codebase, tôi tái cấu trúc theo hướng feature-based, thiết kế lại UI/UX, chuyển toàn bộ sang TypeScript strict và viết phần lớn bộ test. Tôi cũng xây dựng từ đầu giao diện Fulfillment Connect và thư viện frontend dùng chung.',
        'Tôi thích những codebase tự giải thích được chính nó: data layer có type, quy tắc do lint kiểm tra thay vì dựa vào trí nhớ, và tài liệu mà cả con người lẫn AI coding agent đều làm theo được. Đó cũng là nền để tôi làm việc theo hướng AI-first: khoảng 80% code tôi đưa lên production bắt đầu từ AI coding agent, còn tôi lên kế hoạch, review và chịu trách nhiệm cho toàn bộ. Khi tính năng cần, tôi cũng làm được backend với NestJS, Strapi và SQL.',
      ],
      aiWorkflow: {
        eyebrow: 'CÁCH TÔI LÀM VIỆC VỚI AI',
        heading: 'Phát triển cùng AI, có kiểm soát',
        intro:
          'Phần lớn code của tôi hiện bắt đầu từ AI agent. Điều giúp nó đủ an toàn để đưa lên production là mọi thứ quanh agent: yêu cầu viết rõ ràng, những quy tắc agent không thể bỏ qua, và một người đọc từng diff.',
        metrics: [
          { value: '≈80%', label: 'code do AI viết nháp' },
          { value: '100%', label: 'diff do tôi review' },
          { value: '3', label: 'repository có hướng dẫn cho agent' },
        ],
        steps: [
          {
            index: '01',
            title: 'Spec trước',
            description:
              'Tôi viết rõ cần làm gì và sẽ kiểm tra thế nào trước khi agent viết dòng code đầu tiên.',
          },
          {
            index: '02',
            title: 'Rule và skill',
            description:
              'Mỗi repository có bản hướng dẫn cho agent, bộ lint rule và các skill dùng lại, để agent làm việc đúng cách của team.',
          },
          {
            index: '03',
            title: 'Agent viết nháp',
            description:
              'Agent viết code và test đi kèm theo từng bước nhỏ. Subagent lo việc tìm mã, review và kiểm tra, mỗi việc dùng model vừa đủ để tiết kiệm token.',
          },
          {
            index: '04',
            title: 'Tôi review, CI quyết định',
            description:
              'Tôi đọc từng diff và chịu trách nhiệm về kết quả. Không gì được merge khi type, lint và test chưa đạt.',
          },
        ],
        toolkitLabel: 'Bộ công cụ agent',
        toolkit: [
          'Claude Code',
          'Agent Skills',
          'Subagents',
          'Hooks',
          'AGENTS.md / CLAUDE.md',
          'Model routing',
          'Token optimization',
          'MCP',
        ],
        guardrailsLabel: 'Điều giữ mọi thứ trong tầm kiểm soát',
        guardrails: [
          'TypeScript strict, không còn JavaScript',
          'Quy tắc kiến trúc do lint kiểm tra trong CI',
          'Test chạy trên mỗi pull request: hơn 800 file ở ba codebase',
          'Hướng dẫn và skill cho agent nằm trong repository',
          'Mọi diff đều có người đọc trước khi merge',
        ],
      },
      principlesHeading: 'Cách tôi làm việc',
      principles: [
        {
          index: '01',
          title: 'Type trước, tính năng sau',
          description:
            'TypeScript strict từ đầu đến cuối. Tôi đã đưa một ứng dụng lớn rời khỏi JavaScript và thêm type cho data layer theo từng domain.',
        },
        {
          index: '02',
          title: 'Quy tắc viết thành code',
          description:
            'Chiều import, query key, i18n và phân quyền đều do lint script kiểm tra trong CI, không dựa vào trí nhớ của người review.',
        },
        {
          index: '03',
          title: 'Test nằm cạnh code',
          description:
            'Vitest và Testing Library nằm ngay cạnh từng module, nên mỗi lần refactor đều biết hỏng gì chỉ sau vài phút.',
        },
        {
          index: '04',
          title: 'Tài liệu cho người và agent',
          description:
            'Mỗi repository có một bản hướng dẫn chính xác, để đồng nghiệp mới và AI agent cùng làm theo một bộ quy tắc.',
        },
      ],
      experienceEyebrow: 'HÀNH TRÌNH NGHỀ NGHIỆP',
      experienceHeading: 'Kinh nghiệm làm việc',
      experience: [
        {
          id: 'onflow',
          period: '2025 – Hiện tại',
          role: 'Frontend Developer',
          company: 'Onflow Fulfillment',
          context:
            'Dịch vụ fulfillment thương mại điện tử dựa trên nền tảng công nghệ riêng: OMS, WMS, TMS và Fulfillment Connect.',
          highlights: [
            'Tiếp nhận và là người phát triển chính frontend Onflow OMS (hơn 3.700 commit): tái cấu trúc codebase thành bảy module theo hướng feature-based, thiết kế lại UI/UX và chuyển đổi hơn 1.600 file từ JavaScript sang TypeScript strict.',
            'Chuyển build của OMS từ Create React App sang Vite và nâng cấp các dependency cốt lõi để build và deploy nhanh hơn; xây dựng phần lớn bộ test và các quy tắc lint kiến trúc.',
            'Xây dựng giao diện Fulfillment Connect từ repository trống tới production trong bảy tuần (hiện có chín module), sau đó tạo Onflow Shared Packages: bộ UI, API runtime và tooling dùng chung cho hai ứng dụng.',
            'Phát triển các màn hình nhập kho, xuất kho, vận chuyển và báo cáo cho hệ thống vận hành OPS; xây dựng hai công cụ nội bộ bằng Google Apps Script: form đặt lịch nhập kho và công cụ đồng bộ Taiga với Google Sheets.',
            'Thiết lập quy trình phát triển có AI hỗ trợ: soạn bản hướng dẫn cho agent (AGENTS.md, CLAUDE.md) trong ba repository, xây dựng 7 skill dùng lại, 3 subagent và hook, chọn model theo từng tác vụ để tiết kiệm token; khoảng 80% code do AI agent viết nháp và 100% được review trước khi merge.',
          ],
          impact:
            'Kết quả: rút ngắn 50% chu kỳ release, deploy từ 8 phút còn 3,8 phút và gần như loại bỏ hotfix trên production.',
          stack: ['React', 'TypeScript', 'Vite', 'TanStack Query', 'Vitest', 'Sentry'],
        },
        {
          id: 'freelance',
          period: '2024',
          role: 'Full-stack Developer',
          company: 'Freelance',
          context: 'Website doanh nghiệp cho Diamond Owl Solution, công ty dịch vụ công nghệ.',
          highlights: [
            'Thiết kế và xây dựng toàn bộ website bằng Next.js trên nền headless CMS Strapi.',
            'Thiết kế mô hình dữ liệu nội dung, cung cấp qua GraphQL API và tích hợp email cùng các dịch vụ bên thứ ba.',
            'Đóng gói hệ thống bằng Docker, giúp khách hàng triển khai linh hoạt trên hạ tầng riêng.',
            'Phối hợp trong nhóm ba người, chuyển yêu cầu từ team leader và khách hàng thành tính năng hoàn chỉnh.',
          ],
          stack: ['Next.js', 'TypeScript', 'Strapi', 'GraphQL', 'Docker'],
        },
        {
          id: 'tma-gbst',
          period: '2022 – 2024',
          role: 'Frontend Developer',
          company: 'TMA Solutions × GBST',
          context:
            'GBST phát triển phần mềm quản lý tài sản cho các nền tảng đầu tư và quỹ hưu trí. Tham gia hai sản phẩm: Composer và Catalyst.',
          highlights: [
            'Phát triển tính năng bằng React cho Composer, nền tảng quản trị tài sản đứng sau nhiều nền tảng đầu tư lớn tại Anh.',
            'Phát triển tính năng mới bằng React cho Catalyst, cổng thông tin tự phục vụ dành cho nhà đầu tư và cố vấn tài chính, song song với ứng dụng Ember.js hiện hữu.',
            'Làm việc theo mô hình Agile Scrum, trao đổi trực tiếp với khách hàng nước ngoài để làm rõ yêu cầu; viết test cho tính năng mới bằng Jest và Testing Library.',
            'Hai lần được ghi nhận: hoàn thành release trước thời hạn; đạt hiệu suất cao và tích cực hỗ trợ đồng nghiệp.',
          ],
          stack: ['React', 'Ember.js', 'Jest', 'Formik', 'Jenkins'],
        },
        {
          id: 'pavn',
          period: '2021',
          role: 'Frontend Developer',
          company: 'PAVN',
          context: 'Sàn giao dịch trực tuyến cho các dịch vụ số.',
          highlights: [
            'Xây dựng storefront bằng Next.js và TypeScript, áp dụng server-side rendering để tối ưu tốc độ và SEO.',
            'Quản lý server state bằng React Query và xây dựng giao diện với Material UI.',
            'Làm việc theo mô hình Scrum, báo cáo tiến độ hằng ngày cho product owner.',
          ],
          stack: ['Next.js', 'TypeScript', 'React Query', 'Material UI'],
        },
        {
          id: 'just-enough',
          period: '2020',
          role: 'Thực tập sinh Frontend',
          company: 'Just Enough',
          context: 'Ứng dụng e-commerce cho tiệm bánh, có thanh toán trực tuyến.',
          highlights: [
            'Xây dựng các luồng duyệt sản phẩm, giỏ hàng và thanh toán bằng Next.js và Theme UI.',
            'Tích hợp backend Strapi và MongoDB, gửi email xác nhận đơn hàng qua Nodemailer.',
            'Hoàn thành các tính năng dưới sự hướng dẫn của mentor và team leader.',
          ],
          stack: ['Next.js', 'TypeScript', 'Theme UI', 'Strapi', 'MongoDB'],
        },
      ],
      credentialsHeading: 'Học vấn & Ghi nhận',
      credentials: [
        {
          period: '2015 – 2020',
          title: 'Cử nhân Khoa học máy tính',
          organization: 'Trường Đại học Công nghệ Thông tin (UIT), ĐHQG-HCM',
        },
        {
          period: '2023',
          title: 'Ghi nhận hiệu suất cao và tinh thần hỗ trợ đồng nghiệp',
          organization: 'TMA Solutions',
        },
        {
          period: '2022',
          title: 'Ghi nhận hoàn thành release trước thời hạn',
          organization: 'GBST',
        },
      ],
    },
    works: {
      index: '03',
      eyebrow: 'SẢN PHẨM PRODUCTION & MÃ NGUỒN MỞ',
      heading: 'Dự án tiêu biểu',
      subtitle:
        'Các nền tảng chạy thực tế, thư viện nội bộ dùng chung và công cụ AI mã nguồn mở. Di chuột qua từng dự án để đổi phổ khúc xạ 3D.',
      featuredLabel: 'Dự án trọng điểm',
      archiveLabel: 'Dự án khác',
      archiveSubtitle: 'Các hệ thống doanh nghiệp, công cụ vận hành nội bộ và thử nghiệm 3D.',
      hoverPrompt: 'DI CHUỘT ĐỂ KHÚC XẠ',
      roleLabel: 'Vai trò',
      featured: [
        {
          id: 'taiga-mcp',
          index: '01',
          name: 'Taiga MCP',
          year: '2026',
          category: 'Mã nguồn mở',
          role: 'Tác giả',
          description:
            'Server Model Context Protocol giúp Claude và các trợ lý AI khác làm việc với Taiga: 14 tool đọc (sprint, story, task, issue, epic, wiki, hoạt động, file đính kèm) + 3 tool ghi (tạo, sửa, bình luận), bật khi người dùng cho phép, không xóa. Chạy trên máy hoặc hosted qua OAuth 2.1 và server không lưu mật khẩu.',
          metrics: [
            { value: '14 + 3', label: 'tool đọc + ghi' },
            { value: '249', label: 'test tự động' },
            { value: '0', label: 'mật khẩu được lưu' },
          ],
          stack: ['TypeScript', 'MCP SDK', 'OAuth 2.1', 'Express', 'Vitest'],
          links: [
            { label: 'Trang sản phẩm', href: 'https://taiga.kaidev.io.vn', kind: 'demo' },
            { label: 'Mã nguồn', href: 'https://github.com/kiet0807/taiga-mcp', kind: 'github' },
            {
              label: 'Đọc bài viết',
              href: '/vi/writing/taiga-mcp',
              kind: 'article',
            },
          ],
          thumbnail: '/projects/taiga-mcp.webp',
          thumbnailAlt:
            'taiga-mcp: Taiga cho trợ lý AI. Hỏi Claude về project, sprint, user story, task và issue bằng lời bình thường.',
          colorPreset: 'lavender',
          accentHex: '#8B6CFF',
          previewTag: 'MCP · OAUTH 2.1 · 249 TEST',
        },
        {
          id: 'onflow-oms',
          index: '02',
          name: 'Onflow OMS',
          year: '2026',
          category: 'Sản phẩm công ty',
          role: 'Frontend developer chính',
          description:
            'Hệ thống quản lý bán hàng đa kênh: gom đơn từ sàn, website và mạng xã hội về một màn hình, đồng bộ tồn kho và chuyển đơn sang kho fulfillment xử lý. Frontend được tái cấu trúc thành bảy module feature-based, thiết kế lại UI/UX, kèm data layer có type và quy tắc import do lint kiểm soát.',
          metrics: [
            { value: '−50%', label: 'chu kỳ release' },
            { value: '−53%', label: 'thời gian deploy' },
            { value: '2,1k', label: 'file TS hôm nay (1,6k chuyển đổi)' },
          ],
          stack: ['React', 'TypeScript', 'TanStack Query', 'React Hook Form', 'Vitest'],
          links: [
            {
              label: 'Trang sản phẩm',
              href: 'https://onflow.vn/giai-phap/he-thong-quan-ly-ban-hang-da-kenh-oms/',
              kind: 'product',
            },
            { label: 'Ứng dụng (cần đăng nhập)', href: 'https://oms.onflow.vn', kind: 'demo' },
            {
              label: 'Đọc bài viết',
              href: '/vi/writing/typescript-migration',
              kind: 'article',
            },
          ],
          visibilityNote: 'Sản phẩm công ty, mã nguồn nội bộ',
          colorPreset: 'cyan',
          accentHex: '#38BDF8',
          previewTag: '7 MODULE · 1,6K FILE TS STRICT',
        },
        {
          id: 'onflow-connect',
          index: '03',
          name: 'Onflow Fulfillment Connect',
          year: '2026',
          category: 'Sản phẩm công ty',
          role: 'Frontend developer chính từ ngày đầu',
          description:
            'Fulfillment Connect giúp doanh nghiệp giữ nguyên OMS hoặc ERP đang dùng và kết nối với dịch vụ fulfillment của Onflow. Đây là giao diện của sản phẩm: tạo và theo dõi vận đơn, xử lý hoàn trả, quản lý đơn nhập hàng, theo dõi tồn kho và xuất báo cáo. Phát hành qua feature flag.',
          metrics: [
            { value: '9', label: 'module tính năng' },
            { value: '7', label: 'tuần tới production' },
            { value: '197', label: 'file test' },
          ],
          stack: ['React', 'TypeScript', 'Zustand', 'TanStack Query', 'Unleash'],
          links: [
            {
              label: 'Trang sản phẩm',
              href: 'https://onflow.vn/fulfillment-connect/',
              kind: 'product',
            },
            { label: 'Ứng dụng (cần đăng nhập)', href: 'https://portal.onflow.vn', kind: 'demo' },
          ],
          visibilityNote: 'Sản phẩm công ty, mã nguồn nội bộ',
          colorPreset: 'coral',
          accentHex: '#FB7185',
          previewTag: '9 MODULE · 7 TUẦN LÊN PROD',
        },
        {
          id: 'onflow-shared',
          index: '04',
          name: 'Onflow Shared Packages',
          year: '2026',
          category: 'Thư viện nội bộ',
          role: 'Tác giả và maintainer',
          description:
            'Thư viện frontend dùng chung của công ty: component, hook và runtime phát hành thành ba package npm nội bộ. UI, core (API client, session, analytics, feature flag) và config (preset ESLint, Prettier, TypeScript, git hook).',
          metrics: [
            { value: '3', label: 'package đã phát hành' },
            { value: '2', label: 'ứng dụng đang dùng' },
            { value: '173', label: 'file test' },
          ],
          stack: ['React', 'TypeScript', 'Sass', 'ESLint', 'GitHub Packages'],
          links: [],
          visibilityNote: 'Sản phẩm công ty, mã nguồn nội bộ',
          colorPreset: 'prism',
          accentHex: '#8B6CFF',
          previewTag: '3 PACKAGE NPM · 173 FILE TEST',
        },
      ],
      archive: [
        {
          id: 'onflow-ops',
          year: '2026',
          name: 'Onflow Operations System (OPS)',
          description:
            'Nơi cấu hình cho các sản phẩm khác của Onflow. Phát triển các màn hình nhập kho, xuất kho, vận chuyển và báo cáo.',
          stack: ['React', 'TypeScript', 'Redux Toolkit', 'TanStack Query'],
        },
        {
          id: 'inbound-booking',
          year: '2026',
          name: 'Warehouse Inbound Booking',
          description:
            'Form web đặt lịch nhập kho: lấy thông tin đơn nhập từ OMS, kiểm tra sức chứa từng khung giờ trên Google Sheets và tự phân bổ sang các khung giờ kế tiếp.',
          stack: ['Google Apps Script', 'Google Sheets', 'JavaScript'],
        },
        {
          id: 'taiga-sheets',
          year: '2026',
          name: 'Taiga Sync for Google Sheets',
          description:
            'Menu trên Google Sheets cho product owner: đồng bộ epic và issue từ Taiga, theo dõi tiến độ user story, tạo hàng loạt từ các dòng trong sheet và tự đóng epic khi xong hết story.',
          stack: ['Google Apps Script', 'Taiga API', 'Google Sheets'],
        },
        {
          id: 'diamond-owl',
          year: '2024',
          name: 'Diamond Owl Solution Website',
          description:
            'Website doanh nghiệp cho một công ty dịch vụ công nghệ, dùng CMS Strapi và content API GraphQL.',
          stack: ['Next.js', 'Strapi', 'GraphQL', 'Docker'],
        },
        {
          id: 'gbst-composer',
          year: '2023',
          name: 'GBST Composer',
          description:
            'Nền tảng quản trị tài sản cho các nền tảng đầu tư, quỹ hưu trí và công ty bảo hiểm. Phát triển tính năng frontend bằng React.',
          stack: ['React', 'Jest'],
          href: 'https://gbst.com/composer/',
        },
        {
          id: 'gbst-catalyst',
          year: '2023',
          name: 'GBST Catalyst',
          description:
            'Cổng thông tin quản lý tài sản, nơi nhà đầu tư và cố vấn mở tài khoản, giao dịch và tự thao tác trực tuyến. Tính năng mới bằng React bên cạnh ứng dụng Ember.js.',
          stack: ['React', 'Ember.js', 'Jest'],
          href: 'https://gbst.com/catalyst/',
        },
        {
          id: 'pavn-marketplace',
          year: '2021',
          name: 'PAVN Marketplace',
          description: 'Sàn giao dịch dịch vụ trực tuyến, render phía server.',
          stack: ['Next.js', 'React Query', 'Material UI'],
        },
        {
          id: 'kais-bakery',
          year: '2020',
          name: "Kai's Bakery",
          description:
            'Web tiệm bánh dựng 3D thời gian thực: tự thiết kế bánh nhiều tầng, cắt xem ruột, xem bánh được đóng hộp. Tiếng Việt và tiếng Anh, 4 bộ màu, làm lại năm 2026.',
          stack: ['Next.js', 'React Three Fiber', 'Tailwind CSS', 'Playwright'],
          href: 'https://bakery.kaidev.io.vn',
        },
      ],
    },
    lab: {
      index: '04',
      eyebrow: 'PHÒNG THÍ NGHIỆM & CÔNG NGHỆ',
      heading: 'Kỹ năng, Bài viết & Shader Lab',
      subtitle:
        'Hơn 6 năm kinh nghiệm React & TypeScript kết hợp kỹ thuật phát triển AI Agent — cùng bảng điều khiển quang học tinh chỉnh trực tiếp khối kính 3D.',
      skillsHeading: 'Hệ sinh thái kỹ thuật',
      exploringLabel: 'Đang tìm hiểu',
      categories: [
        {
          id: 'core',
          label: 'Nền tảng',
          items: [
            { name: 'React', years: '6 năm' },
            { name: 'TypeScript', years: '6 năm' },
            { name: 'JavaScript', years: '6 năm' },
            { name: 'HTML', years: '6 năm' },
            { name: 'CSS / Sass', years: '6 năm' },
          ],
        },
        {
          id: 'frameworks',
          label: 'Framework & state',
          items: [
            { name: 'Next.js', years: '3 năm' },
            { name: 'TanStack Query', years: '3 năm' },
            { name: 'React Hook Form', years: '2 năm' },
            { name: 'React Router', years: '3 năm' },
            { name: 'Zustand' },
            { name: 'Ember.js' },
          ],
        },
        {
          id: 'ui',
          label: 'UI & styling',
          items: [
            { name: 'Bootstrap / reactstrap', years: '3 năm' },
            { name: 'Material UI' },
            { name: 'Recharts', years: '2 năm' },
            { name: 'react-i18next', years: '2 năm' },
          ],
        },
        {
          id: 'testing',
          label: 'Testing & tooling',
          items: [
            { name: 'Vitest', years: '2 năm' },
            { name: 'Jest' },
            { name: 'React Testing Library', years: '3 năm' },
            { name: 'Vite', years: '2 năm' },
            { name: 'ESLint', years: '3 năm' },
            { name: 'GitHub Actions', years: '2 năm' },
            { name: 'Google Apps Script' },
          ],
        },
        {
          id: 'backend',
          label: 'Backend & dữ liệu',
          items: [
            { name: 'Node.js (NestJS, Express)' },
            { name: 'Strapi' },
            { name: 'REST', years: '6 năm' },
            { name: 'GraphQL' },
            { name: 'PostgreSQL / MySQL' },
            { name: 'MongoDB' },
            { name: 'Docker', years: '2 năm' },
          ],
        },
        {
          id: 'ai',
          label: 'AI & agent',
          items: [
            { name: 'Claude Code' },
            { name: 'Agent Skills' },
            { name: 'Subagents' },
            { name: 'Hooks' },
            { name: 'AGENTS.md / CLAUDE.md' },
            { name: 'Model routing' },
            { name: 'Token optimization' },
            { name: 'MCP' },
          ],
        },
      ],
      exploring: [
        'Claude Certified Architect',
        'Prompt caching',
        'React 19',
        'Tailwind CSS 4',
        'React Three Fiber',
        'Turborepo',
      ],
      writingHeading: 'Bài viết kỹ thuật',
      writingSourceNote: 'Đọc trực tiếp trên trang',
      articles: [
        {
          slug: 'taiga-mcp',
          date: '2026-11-13',
          tag: 'Bài viết',
          tags: ['MCP', 'AI agents', 'OAuth', 'TypeScript'],
          title: 'Cho Claude đọc và ghi Taiga: dựng một server MCP từ đầu',
          summary:
            'Cách tôi xây taiga-mcp, server MCP mã nguồn mở cho Taiga: tool thiết kế cho người đọc là model, file đính kèm đọc theo bản tóm lược trước, bản hosted không lưu gì, và quyền ghi sau ba lớp khóa, không có xóa.',
          readTime: '11 phút',
          href: '/vi/writing/taiga-mcp',
        },
        {
          slug: 'ai-agent-setup',
          date: '2026-11-12',
          updated: '2026-11-23',
          tag: 'Bài viết',
          tags: ['AI agents', 'Claude Code', 'DX', 'Tooling'],
          title: 'Viết quy tắc một lần, bốn AI agent cùng làm theo',
          summary:
            'Cách tôi cấu hình một repository frontend để Claude Code, Codex, Gemini CLI và Copilot cùng đọc một nguồn quy tắc: AGENTS.md làm gốc, skill tải theo nhu cầu, ba subagent chọn model theo việc, hook nối các phiên với nhau, và một linter cho chính cấu hình agent.',
          readTime: '9 phút',
          href: '/vi/writing/ai-agent-setup',
        },
        {
          slug: 'typescript-migration',
          date: '2026-11-12',
          tag: 'Bài viết',
          tags: ['TypeScript', 'React', 'Refactoring', 'AI agents'],
          title: 'Chuyển hơn 1.600 file JavaScript sang TypeScript strict trong 10 ngày',
          summary:
            'Cách frontend của một hệ thống quản lý đơn hàng đang chạy production chuyển từ JavaScript sang TypeScript strict trong mười ngày: mười tháng dựng cấu trúc trước, chia lô nhỏ, AI agent có kiểm soát, và những lỗi thật mà việc đặt type tìm ra.',
          readTime: '6 phút',
          href: '/vi/writing/typescript-migration',
        },
      ],
      testimonialsHeading: 'Nhận xét từ đồng nghiệp',
      testimonialsNote: 'Tóm tắt từ nhận xét của tech lead và đồng nghiệp dành cho tôi.',
      testimonials: [
        {
          quote:
            'Có trách nhiệm với công việc, chịu khó tìm hiểu đến cùng những vấn đề mới, thích nghi nhanh với môi trường và sẵn sàng dành thêm thời gian khi dự án cần.',
          author: 'Tech Lead',
          context: 'Onflow Fulfillment',
        },
        {
          quote:
            'Nhiệt huyết, hòa đồng và thân thiện. Hòa nhập nhanh với đội nhóm mới và luôn sẵn sàng hỗ trợ khi đồng nghiệp cần.',
          author: 'Đồng nghiệp',
          context: 'Onflow và các công ty trước',
        },
      ],
      controls: {
        title: 'Bảng điều khiển Lab',
        subtitle: 'Thông số khúc xạ thời gian thực (hoàn thiện ở Phase 4)',
        ior: 'Chiết suất (IOR)',
        dispersion: 'Tán sắc (Chromatic Aberration)',
        distortion: 'Biến dạng lỏng (Distortion)',
        roughness: 'Độ nhám bề mặt (Roughness)',
        presets: 'Phổ màu khúc xạ',
        reset: 'Đặt lại mặc định',
      },
    },
    contact: {
      index: '05',
      eyebrow: 'BẮT ĐẦU CUỘC TRÒ CHUYỆN',
      heading: 'Cùng xây dựng sản phẩm bền vững.',
      availabilityBadge: 'Sẵn sàng hợp tác',
      note: 'Bạn có sản phẩm cần xây dựng hoặc một codebase cần gỡ rối? Tôi rất sẵn lòng trao đổi.',
      availabilityDetails: [
        { label: 'Phù hợp', value: 'Dự án frontend và full-stack' },
        { label: 'Hình thức', value: 'Remote, hoặc tại TP. Hồ Chí Minh' },
        { label: 'Phản hồi', value: 'Thường trong vòng một ngày' },
      ],
      email: 'dev.kietnv@gmail.com',
      copyEmail: 'Sao chép email',
      copiedEmail: 'Đã sao chép',
      cvLabel: 'Tải CV',
      cvMeta: 'PDF · Bản tiếng Việt',
      cvUrl: '/cv-vi.pdf',
      socialsHeading: 'Kết nối',
      socials: [
        {
          label: 'LinkedIn',
          handle: 'linkedin.com/in/kiet-nguyen-dev',
          href: 'https://www.linkedin.com/in/kiet-nguyen-dev',
        },
        {
          label: 'GitHub',
          handle: 'github.com/kiet0807',
          href: 'https://github.com/kiet0807',
        },
      ],
      footerLocation: 'Ho Chi Minh City, VN (GMT+7)',
      footerCopyright: '© Kiệt Nguyễn. Bảo lưu mọi quyền.',
      backToTop: 'Về đầu trang',
    },
  },
};

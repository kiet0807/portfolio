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

/**
 * Reserved frame slot for an owner-supplied real in-use product screenshot.
 * Keep `src` as `''` until the real capture file is added under `public/projects/shots/`
 * and wired here; the UI renders an intentional mirror-glazed viewport plate without fake mockups.
 */
export interface ProductShotSlot {
  src: string;
  alt: string;
  sceneLabel: string;
  caption: string;
  suggestedPath: string;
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
  productShot: ProductShotSlot;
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
    musicCredit: { title: string; by: string; license: string; changes: string };
    backToTop: string;
  };
}

export const PORTFOLIO_DATA: Record<Language, PortfolioLocaleData> = {
  en: {
    meta: {
      title: 'Kiet Nguyen · Frontend Developer — Interactive 3D Lab',
      description:
        'Kiet Nguyen is a frontend developer in Ho Chi Minh City with 6+ years in React and TypeScript. He builds order management and fulfillment software at Onflow, and builds and runs his own live 3D and web products.',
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
      focusLabel: 'Current focus',
      focusPhrases: [
        'AI-assisted development with guardrails',
        'multi-agent AI workflow',
        '3D web products',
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
          value: 'Live',
          context: 'Own products',
          label: 'products I build, ship and run myself, used by real people',
        },
        {
          value: '3D',
          context: 'In the browser',
          label: 'web products that open on an ordinary phone, nothing to install',
        },
        {
          value: 'AI',
          context: 'Multi-agent',
          label: 'agents plan, code and test; I review every change',
        },
      ],
    },
    about: {
      index: '02',
      eyebrow: 'Profile & architecture',
      heading: 'About & Experience',
      roleLabel: 'Role',
      basedInLabel: 'Based in',
      paragraphs: [
        "I'm a frontend developer based in Ho Chi Minh City. For more than six years I've built production web apps with React and TypeScript: e-commerce storefronts, GBST's wealth-management software for the UK market and, today, the platform behind Onflow Fulfillment.",
        "At Onflow I'm the primary frontend developer of the OMS that multichannel sellers use to run products, orders, inbound stock and returns across their sales channels. After taking over the codebase I restructured it into feature-based modules, redesigned its UI/UX, migrated it to strict TypeScript and wrote most of its test suite. I also built the Fulfillment Connect console and the shared frontend library from scratch.",
        "Outside Onflow I build and run my own products, and people use them: Seek to Know, a 3D game for children and adults who find word lists boring; Song Duyên, online wedding invitations for couples whose guests live far away; and MiniClass, one website for a teacher's lessons, exercises, marks and each student's progress.",
        "I like codebases that explain themselves: typed data layers, rules enforced by lint instead of by memory, and documentation that both people and coding agents can follow. That is what lets me work AI-first: most of the code I ship starts with an AI coding agent, and I plan, review and own all of it. When a feature needs it, I'm comfortable on the backend too, with NestJS, Strapi and SQL.",
      ],
      aiWorkflow: {
        eyebrow: 'How I work with AI',
        heading: 'AI-assisted development, with guardrails',
        intro:
          'I no longer work with one AI agent but with a small team of them. One plans and reviews, others write code and test it in parallel, and UI goes to an agent built for design. What makes it safe to ship is everything around them: a written brief, rules they cannot skip, and me reading every change.',
        metrics: [
          { value: 'Most', label: 'of my code is drafted by AI agents' },
          { value: 'Every', label: 'change reviewed and owned by me' },
          { value: 'Parallel', label: 'agents, each in its own worktree' },
        ],
        steps: [
          {
            index: '01',
            title: 'Plan and brief',
            description:
              'A planning agent and I split the work into steps. Each step gets a written brief: what to build, which files, and how it will be checked.',
          },
          {
            index: '02',
            title: 'Agents code in parallel',
            description:
              'Coding agents take the briefs, each in its own Git worktree and branch, and run every check the repository defines: types, lint, tests, build and E2E.',
          },
          {
            index: '03',
            title: 'UI to a design agent',
            description:
              'Layout, styling and 3D look and feel go to a design-focused agent. Logic, data and infrastructure stay with the coding agents. Repository rules and skills keep them all on the same conventions.',
          },
          {
            index: '04',
            title: 'Review, then I own it',
            description:
              'A reviewing agent checks each report against the diff. Then I read every change myself and commit it. Nothing merges until types, lint and tests pass.',
          },
        ],
        toolkitLabel: 'Agent toolkit',
        toolkit: [
          'Claude Code',
          'Codex',
          'Antigravity',
          'Multi-agent orchestration',
          'Git worktrees',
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
          'Tests run on every pull request, in every codebase',
          'One worktree per agent, so parallel work never collides',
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
      experienceEyebrow: 'Career timeline',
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
            'Took over the Onflow OMS frontend as primary developer: restructured it into feature-based modules, redesigned the UI/UX and moved the whole codebase to strict TypeScript.',
            'Moved the OMS build from Create React App to Vite and upgraded its core dependencies for faster builds and deployments; authored most of the test suite and the architecture lint rules.',
            'Built the Fulfillment Connect console from an empty repository to production in under two months, then created Onflow Shared Packages: the UI, API runtime and tooling both apps share.',
            'Delivered inbound, outbound, courier and reporting screens for the Operations System (OPS) and built internal Google Apps Script tools: a warehouse inbound booking form and a Taiga-to-Sheets sync.',
            "Established an AI-assisted workflow: wrote the agent guides (AGENTS.md, CLAUDE.md) for the team's main repositories, plus reusable skills, subagents and session hooks, with the model matched to each task to save tokens. Most code is drafted by AI agents, and every change is reviewed before merge.",
          ],
          impact:
            'Impact: release cycle cut in half, faster deploys, production hotfixes nearly eliminated.',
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
      credentialsHeading: 'Education & recognition',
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
      eyebrow: 'Live products & production systems',
      heading: 'Selected Works',
      subtitle:
        'Products I build and run myself, the company platforms I work on every day, and open-source AI tooling. Hover any featured project to shift the 3D refraction spectrum.',
      featuredLabel: 'Featured case studies',
      archiveLabel: 'More work & archive',
      archiveSubtitle: 'Smaller live tools, enterprise platforms, internal tools and 3D experiments.',
      hoverPrompt: 'Hover to refract',
      roleLabel: 'Role',
      featured: [
        {
          id: 'seek-to-know',
          index: '01',
          name: 'Seek to Know',
          year: '2026',
          category: 'Own product',
          role: 'Solo builder: design, code, 3D and content',
          description:
            'A 3D web game for children and adults who would rather play than study word lists, in English, Chinese or Vietnamese. You walk through a small 3D world, find the objects, people and actions a task names, then answer by typing, speaking, writing or in a short dialogue. Every level has its own leaderboard. It runs in the browser on a phone or a laptop, installs as an app, and real learners play it.',
          metrics: [
            { value: 'EN · 中文 · VI', label: 'three languages to learn' },
            { value: '3D', label: 'walk-and-find world' },
            { value: 'Live', label: 'real players' },
          ],
          stack: ['React', 'TypeScript', 'React Three Fiber', 'Supabase', 'Playwright'],
          links: [{ label: 'Play it', href: 'https://seek.kaidev.io.vn', kind: 'demo' }],
          thumbnail: '/projects/seek-to-know.webp',
          thumbnailAlt:
            'Seek to Know start screen: a choose-your-language step in front of a bright, soft 3D landscape with a small house, a market stall and trees.',
          productShot: {
            src: '/projects/shots/seek-to-know.webp',
            alt: 'Seek to Know start screen: choosing your own language and the one to learn, in front of a soft 3D landscape with a house, a market stall and four characters.',
            sceneLabel: 'Start screen with language choice',
            caption: 'The first screen: pick your language and the one you want to learn.',
            suggestedPath: '/projects/shots/seek-to-know.webp',
          },
          colorPreset: 'prism',
          accentHex: '#F5B544',
          previewTag: '3D game, EN / 中文 / VI, leaderboard',
        },
        {
          id: 'onflow-oms',
          index: '02',
          name: 'Onflow OMS',
          year: '2026',
          category: 'Company product',
          role: 'Primary frontend developer',
          description:
            'Multichannel order management: orders from marketplaces, websites and social channels on one screen, inventory in sync, and every order handed to the fulfillment warehouse. Sellers run their daily operations on it. I restructured the frontend into feature-based modules, redesigned the UI/UX, moved it to strict TypeScript with a typed data layer, and put the architecture rules into lint.',
          metrics: [
            { value: '−50%', label: 'release cycle' },
            { value: 'Strict TS', label: 'no JavaScript left' },
            { value: 'Live', label: 'sellers run their shops on it' },
          ],
          stack: ['React', 'TypeScript', 'TanStack Query', 'React Hook Form', 'Vitest'],
          links: [
            {
              label: 'Product page',
              href: 'https://onflow.vn/giai-phap/he-thong-quan-ly-ban-hang-da-kenh-oms/',
              kind: 'product',
            },
            { label: 'Live app (sign-in)', href: 'https://oms.onflow.vn', kind: 'demo' },
          ],
          visibilityNote: 'Company work, private source',
          thumbnail: '/projects/onflow-oms.webp',
          thumbnailAlt:
            'Abstract diagram for Onflow OMS: three channel boxes feed one central order panel, which passes orders on to two outputs. Caption: Multichannel order management.',
          productShot: {
            src: '/projects/shots/onflow-oms.webp',
            alt: 'Onflow OMS sign-in page in Vietnamese: a short product introduction on the left and the email and password form on the right.',
            sceneLabel: 'Onflow OMS sign-in page',
            caption: 'The live sign-in page. Order screens hold customer data, so they are not shown here.',
            suggestedPath: '/projects/shots/onflow-oms.webp',
          },
          colorPreset: 'cyan',
          accentHex: '#38BDF8',
          previewTag: 'Feature modules, strict TypeScript, redesign',
        },
        {
          id: 'song-duyen',
          index: '03',
          name: 'Song Duyên',
          year: '2026',
          category: 'Own product',
          role: 'Solo builder',
          description:
            'Online wedding invitations for Vietnamese couples whose guests live far away: every guest still gets a card with their own name, in 3D or modern templates. Couples pick a template in the storefront, edit it right on the canvas in the invitation studio, send each guest their own link, and follow replies in a guest list. An owner admin runs the business side, and the whole app, invitations included, runs on Cloudflare Workers, so they open fast on any phone.',
          metrics: [
            { value: '3D', label: 'and modern templates' },
            { value: 'Per guest', label: 'an invitation with each name' },
            { value: 'Edge', label: 'runs on Cloudflare Workers' },
          ],
          stack: ['Next.js', 'React', 'Three.js', 'Cloudflare Workers', 'D1 / R2'],
          links: [{ label: 'Live site', href: 'https://songduyen.io.vn', kind: 'demo' }],
          thumbnail: '/projects/song-duyen.webp',
          thumbnailAlt:
            'Abstract card for Song Duyên: a stack of invitation cards with two interlocked rings. Caption: Online wedding invitations.',
          productShot: {
            src: '/projects/shots/song-duyen.webp',
            alt: 'Song Duyên home page in Vietnamese: a gallery of wedding invitation designs, each with sample names, a date and a guest greeting.',
            sceneLabel: 'Invitation gallery',
            caption: 'The home page: invitation designs to open and try, with sample names.',
            suggestedPath: '/projects/shots/song-duyen.webp',
          },
          colorPreset: 'coral',
          accentHex: '#FB7185',
          previewTag: '3D invitations, studio, edge',
        },
        {
          id: 'onflow-connect',
          index: '04',
          name: 'Onflow Fulfillment Connect',
          year: '2026',
          category: 'Company product',
          role: 'Primary frontend developer, from day one',
          description:
            'Fulfillment Connect lets a business keep the OMS or ERP it already runs and plug Onflow fulfillment into it. This is its console: create and track shipments, handle returns, run inbound orders, watch inventory and pull reports. I took it from an empty repository to production in under two months, and it ships behind feature flags.',
          metrics: [
            { value: 'Day one', label: 'primary frontend developer' },
            { value: 'Fast', label: 'from empty repo to production' },
            { value: 'Flags', label: 'every release behind a feature flag' },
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
          thumbnail: '/projects/onflow-connect.webp',
          thumbnailAlt:
            'Abstract diagram for Onflow Fulfillment Connect: an existing system on the left joined by a bridge to the Onflow fulfillment panel on the right. Caption: Plug Onflow fulfillment into the OMS or ERP you already run.',
          productShot: {
            src: '/projects/shots/onflow-connect.webp',
            alt: 'Onflow Fulfillment Connect sign-in page in Vietnamese: a short product introduction on the left and the email and password form on the right.',
            sceneLabel: 'Fulfillment Connect sign-in page',
            caption: 'The live sign-in page. Shipment screens hold customer data, so they are not shown here.',
            suggestedPath: '/projects/shots/onflow-connect.webp',
          },
          colorPreset: 'lavender',
          accentHex: '#A78BFA',
          previewTag: 'From empty repo, feature flags',
        },
        {
          id: 'miniclass',
          index: '05',
          name: 'MiniClass',
          year: '2026',
          category: 'Own product',
          role: 'Solo builder',
          description:
            'A lightweight shared LMS that keeps lessons, exercises, marks and each student\'s progress in one place for Vietnamese secondary and high-school teachers. Several teachers can run their own subjects and classes side by side, and a student joins every class with one account. Students hand in handwritten work as photos: the browser rotates, stitches and compresses the pages before upload, so it works on a weak connection. Teachers grade visually and export the gradebook to Excel or CSV. Real teachers use it in their classes.',
          metrics: [
            { value: 'Multi', label: 'teachers, subjects and classes' },
            { value: 'In-browser', label: 'photo stitching and compression' },
            { value: 'Excel', label: 'gradebook export' },
          ],
          stack: ['Next.js', 'React', 'Supabase', 'Tailwind CSS', 'Playwright'],
          links: [{ label: 'Open MiniClass', href: 'https://miniclass.kaidev.io.vn', kind: 'demo' }],
          thumbnail: '/projects/miniclass.webp',
          thumbnailAlt:
            'MiniClass start screen in Vietnamese on a dark blue background: a headline about a light, standard digital classroom, three feature points on the left and the sign-in card on the right.',
          productShot: {
            src: '/projects/shots/miniclass.webp',
            alt: 'MiniClass sign-in page in Vietnamese: a short product introduction on the left and the email and password form with a demo teacher account on the right.',
            sceneLabel: 'MiniClass sign-in page',
            caption: 'The live sign-in page, with a demo teacher account to try.',
            suggestedPath: '/projects/shots/miniclass.webp',
          },
          colorPreset: 'cyan',
          accentHex: '#34D399',
          previewTag: 'LMS, photo homework, gradebook',
        },
        {
          id: 'teacher-site',
          index: '06',
          name: 'Classroom Websites for Teachers',
          year: '2026',
          category: 'Made to order',
          role: 'Solo builder',
          description:
            'A classroom website of their own for one teacher. MiniClass is the shared platform; this is the version I build to order, with the teacher\'s name, subject, colours and address. It opens with a ready set of sample material that AI drafts from the textbooks: lessons, practice questions, illustrations and short clips. The teacher edits what they need instead of starting from an empty page, and the teaching and the feedback stay in their hands. The example here is a high-school history class.',
          metrics: [
            { value: 'One teacher', label: 'own name, look and address' },
            { value: 'Ready to edit', label: 'sample lessons AI drafts from the textbooks' },
            { value: 'EN + VI', label: 'or both side by side' },
          ],
          stack: ['Next.js', 'React', 'Supabase', 'Tailwind CSS', 'Playwright'],
          links: [{ label: 'See an example site', href: 'https://phuctran.kaidev.io.vn', kind: 'demo' }],
          productShot: {
            src: '/projects/shots/teacher-site.webp',
            alt: 'Example classroom website for a high-school history class, in Vietnamese: the class name, the teacher portrait and motto on the left, the sign-in card on the right, in warm paper and red tones.',
            sceneLabel: 'Example site for a history class',
            caption: 'An example made for one history class. Each teacher gets their own look.',
            suggestedPath: '/projects/shots/teacher-site.webp',
          },
          colorPreset: 'coral',
          accentHex: '#F97362',
          previewTag: 'Own brand, sample lessons, practice',
        },
        {
          id: 'taiga-mcp',
          index: '07',
          name: 'Taiga MCP',
          year: '2026',
          category: 'Open source',
          role: 'Author',
          description:
            'AI assistants can\'t see a team\'s Taiga board on their own, so this Model Context Protocol server lets Claude and others work with it. It reads sprints, stories, tasks, issues, epics, the wiki and attached files, and it creates, updates and comments only when the user allows it. It never deletes. Runs locally or as a hosted connector over OAuth 2.1, and the server never stores a password.',
          metrics: [
            { value: 'Read + write', label: 'writing is opt-in, no delete' },
            { value: 'OAuth 2.1', label: 'hosted, no password stored' },
            { value: 'Open source', label: 'on npm and the MCP Registry' },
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
          productShot: {
            src: '/projects/shots/taiga-mcp.webp',
            alt: 'Taiga MCP home page: what the connector does, three notes on permissions and privacy, and the steps to connect it to Claude.',
            sceneLabel: 'Connector home page',
            caption: 'The public page: what it can do and how to connect it to Claude.',
            suggestedPath: '/projects/shots/taiga-mcp.webp',
          },
          colorPreset: 'lavender',
          accentHex: '#8B6CFF',
          previewTag: 'MCP, OAuth 2.1, open source',
        },
      ],
      archive: [
        {
          id: 'batchframe-studio',
          year: '2026',
          name: 'BatchFrame Studio',
          description:
            'Adds frames, sale badges and shop logos to whole batches of product photos for Shopee, TikTok Shop and Lazada sellers. Everything is processed in the browser with Web Workers, iPhone HEIC photos included, with no sign-up; more exports unlock with a VietQR payment.',
          stack: ['Next.js', 'Web Workers', 'OffscreenCanvas', 'Cloudflare Workers'],
          href: 'https://batchframe-studio.tracking-guard.workers.dev',
        },
        {
          id: 'tracking-guard',
          year: '2026',
          name: 'Tracking Guard',
          description:
            'For Vietnamese shops that pay for ads without knowing whether the pixel works: paste a landing page and see whether the Meta, TikTok, Google and Zalo pixels fire correctly. Fixes are explained in Vietnamese. It\'s free and runs on Cloudflare Workers.',
          stack: ['Astro', 'Hono', 'Cloudflare Workers', 'D1', 'Playwright'],
          href: 'https://pixel.kaidev.io.vn',
        },
        {
          id: 'onflow-shared',
          year: '2026',
          name: 'Onflow Shared Packages',
          description:
            "The company's shared frontend library: UI components, API runtime and tooling, published as private npm packages that the Onflow apps build on.",
          stack: ['React', 'TypeScript', 'Sass', 'ESLint', 'GitHub Packages'],
        },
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
            'A 3D cake shop where customers build a custom cake instead of describing it in words, slice it to see the layers and watch it get boxed. Vietnamese and English, several colour sets, rebuilt in 2026.',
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
      skillsHeading: 'Technical matrix',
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
            { name: 'Web Workers / OffscreenCanvas' },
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
            { name: 'Tailwind CSS' },
            { name: 'Three.js / React Three Fiber' },
          ],
        },
        {
          id: 'testing',
          label: 'Testing & tooling',
          items: [
            { name: 'Vitest', years: '2 yrs' },
            { name: 'Jest' },
            { name: 'Playwright' },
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
            { name: 'Supabase' },
            { name: 'Cloudflare Workers / D1 / R2' },
            { name: 'Docker', years: '2 yrs' },
          ],
        },
        {
          id: 'ai',
          label: 'AI & agents',
          items: [
            { name: 'Claude Code' },
            { name: 'Codex' },
            { name: 'Antigravity' },
            { name: 'Multi-agent orchestration' },
            { name: 'Git worktrees' },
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
        'Multi-agent workflows',
        'Cloudflare Workers',
        'Claude Certified Architect',
        'Prompt caching',
        'Capacitor',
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
        presets: 'Refraction spectrum',
        reset: 'Reset defaults',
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
      musicCredit: {
        title: 'Music: Meditation Impromptu 01',
        by: 'by Kevin MacLeod',
        license: 'CC BY 3.0',
        changes: 'filtered and looped',
      },
      backToTop: 'Back to top',
    },
  },
  vi: {
    meta: {
      title: 'Kiệt Nguyễn · Frontend Developer — Interactive 3D Lab',
      description:
        'Kiệt Nguyễn là frontend developer tại TP. Hồ Chí Minh với hơn 6 năm kinh nghiệm React và TypeScript. Anh xây dựng hệ thống quản lý đơn hàng và fulfillment tại Onflow, đồng thời tự làm và vận hành các sản phẩm web, 3D đang có người dùng thật.',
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
      focusLabel: 'Trọng tâm hiện tại',
      focusPhrases: [
        'phát triển cùng AI có kiểm soát',
        'quy trình nhiều AI agent',
        'sản phẩm web 3D',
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
          value: 'Live',
          context: 'Sản phẩm riêng',
          label: 'sản phẩm tôi tự làm, tự vận hành và đang có người dùng thật',
        },
        {
          value: '3D',
          context: 'Trên trình duyệt',
          label: 'sản phẩm web mở được trên điện thoại bình thường, không cần cài',
        },
        {
          value: 'AI',
          context: 'Nhiều agent',
          label: 'agent lên kế hoạch, code và test; tôi review mọi thay đổi',
        },
      ],
    },
    about: {
      index: '02',
      eyebrow: 'Hồ sơ & kiến trúc',
      heading: 'Giới thiệu & Kinh nghiệm',
      roleLabel: 'Vai trò',
      basedInLabel: 'Địa điểm',
      paragraphs: [
        'Tôi là frontend developer tại TP. Hồ Chí Minh. Hơn sáu năm qua, tôi xây dựng các ứng dụng web chạy thực tế bằng React và TypeScript: từ website thương mại điện tử, phần mềm quản lý tài sản của GBST cho thị trường Anh, đến nền tảng công nghệ của Onflow Fulfillment hiện nay.',
        'Tại Onflow, tôi là người phát triển chính frontend của hệ thống OMS mà nhà bán hàng đa kênh dùng để quản lý sản phẩm, đơn hàng, nhập kho và hoàn trả trên mọi kênh bán. Sau khi tiếp nhận codebase, tôi tái cấu trúc theo hướng feature-based, thiết kế lại UI/UX, chuyển toàn bộ sang TypeScript strict và viết phần lớn bộ test. Tôi cũng xây dựng từ đầu giao diện Fulfillment Connect và thư viện frontend dùng chung.',
        'Ngoài Onflow, tôi tự làm và tự vận hành vài sản phẩm riêng, và chúng đều đang có người dùng: Seek to Know, game 3D cho các bé và người lớn chán học từ theo danh sách; Song Duyên, thiệp cưới online cho các cặp đôi có khách ở xa; và MiniClass, một trang web giữ bài giảng, bài tập, điểm và tiến bộ của từng học sinh.',
        'Tôi thích những codebase tự giải thích được chính nó: data layer có type, quy tắc do lint kiểm tra thay vì dựa vào trí nhớ, và tài liệu mà cả con người lẫn AI coding agent đều làm theo được. Đó cũng là nền để tôi làm việc theo hướng AI-first: phần lớn code tôi đưa lên production bắt đầu từ AI coding agent, còn tôi lên kế hoạch, review và chịu trách nhiệm cho toàn bộ. Khi tính năng cần, tôi cũng làm được backend với NestJS, Strapi và SQL.',
      ],
      aiWorkflow: {
        eyebrow: 'Cách tôi làm việc với AI',
        heading: 'Phát triển cùng AI, có kiểm soát',
        intro:
          'Giờ tôi không làm với một AI agent nữa mà với cả một nhóm nhỏ. Một agent lo lên kế hoạch và review, vài agent khác viết code và test song song, còn phần UI giao cho agent chuyên thiết kế. Điều giúp nó đủ an toàn để đưa lên production là mọi thứ xung quanh: brief viết rõ ràng, quy tắc agent không thể bỏ qua, và chính tôi đọc từng thay đổi.',
        metrics: [
          { value: 'Phần lớn', label: 'code do AI agent viết nháp' },
          { value: 'Mọi', label: 'thay đổi đều do tôi review và chịu trách nhiệm' },
          { value: 'Song song', label: 'mỗi agent một worktree riêng' },
        ],
        steps: [
          {
            index: '01',
            title: 'Lên kế hoạch, viết brief',
            description:
              'Tôi cùng một agent lập kế hoạch chia việc thành từng bước. Mỗi bước có một brief: làm gì, sửa file nào, và kiểm tra ra sao.',
          },
          {
            index: '02',
            title: 'Agent code song song',
            description:
              'Các agent code nhận brief, mỗi agent làm trong một Git worktree và branch riêng, rồi tự chạy mọi bước kiểm tra repo yêu cầu: type, lint, test, build và E2E.',
          },
          {
            index: '03',
            title: 'UI giao cho agent thiết kế',
            description:
              'Layout, style và cảm giác 3D giao cho một agent chuyên về thiết kế. Logic, dữ liệu và hạ tầng vẫn do agent code đảm nhận. Rule và skill trong từng repo giữ cho tất cả theo cùng một quy ước.',
          },
          {
            index: '04',
            title: 'Review, rồi tôi chịu trách nhiệm',
            description:
              'Một agent review đối chiếu báo cáo với diff. Sau đó tôi tự đọc từng thay đổi và commit. Không gì được merge khi type, lint và test chưa đạt.',
          },
        ],
        toolkitLabel: 'Bộ công cụ agent',
        toolkit: [
          'Claude Code',
          'Codex',
          'Antigravity',
          'Multi-agent orchestration',
          'Git worktrees',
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
          'Test chạy trên mỗi pull request, ở mọi codebase',
          'Mỗi agent một worktree, làm song song không giẫm chân nhau',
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
      experienceEyebrow: 'Hành trình nghề nghiệp',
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
            'Tiếp nhận và là người phát triển chính frontend Onflow OMS: tái cấu trúc codebase thành các module theo hướng feature-based, thiết kế lại UI/UX và chuyển toàn bộ codebase từ JavaScript sang TypeScript strict.',
            'Chuyển build của OMS từ Create React App sang Vite và nâng cấp các dependency cốt lõi để build và deploy nhanh hơn; xây dựng phần lớn bộ test và các quy tắc lint kiến trúc.',
            'Xây dựng giao diện Fulfillment Connect từ repository trống tới production trong chưa tới hai tháng, sau đó tạo Onflow Shared Packages: bộ UI, API runtime và tooling dùng chung cho hai ứng dụng.',
            'Phát triển các màn hình nhập kho, xuất kho, vận chuyển và báo cáo cho hệ thống vận hành OPS; xây dựng các công cụ nội bộ bằng Google Apps Script: form đặt lịch nhập kho và công cụ đồng bộ Taiga với Google Sheets.',
            'Thiết lập quy trình phát triển có AI hỗ trợ: soạn bản hướng dẫn cho agent (AGENTS.md, CLAUDE.md) cho các repository chính của team, cùng các skill dùng lại, subagent và hook, chọn model theo từng tác vụ để tiết kiệm token. Phần lớn code do AI agent viết nháp, và mọi thay đổi đều được review trước khi merge.',
          ],
          impact:
            'Kết quả: chu kỳ release rút ngắn một nửa, deploy nhanh hơn và gần như không còn hotfix trên production.',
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
      credentialsHeading: 'Học vấn & ghi nhận',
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
      eyebrow: 'Sản phẩm đang chạy & hệ thống production',
      heading: 'Dự án tiêu biểu',
      subtitle:
        'Những sản phẩm tôi tự làm và tự vận hành, các nền tảng công ty tôi làm mỗi ngày, cùng công cụ AI mã nguồn mở. Di chuột qua từng dự án để đổi phổ khúc xạ 3D.',
      featuredLabel: 'Dự án trọng điểm',
      archiveLabel: 'Dự án khác',
      archiveSubtitle: 'Công cụ nhỏ đang chạy, hệ thống doanh nghiệp, công cụ nội bộ và thử nghiệm 3D.',
      hoverPrompt: 'Di chuột để khúc xạ',
      roleLabel: 'Vai trò',
      featured: [
        {
          id: 'seek-to-know',
          index: '01',
          name: 'Seek to Know',
          year: '2026',
          category: 'Sản phẩm cá nhân',
          role: 'Tự làm toàn bộ: thiết kế, code, 3D và nội dung',
          description:
            'Game web 3D cho các bé và người lớn thích chơi hơn học từ theo danh sách, có tiếng Anh, tiếng Trung và tiếng Việt. Người chơi đi lại trong một thế giới 3D nhỏ, tìm đúng đồ vật, con người hay hành động mà nhiệm vụ yêu cầu, rồi trả lời bằng cách gõ, nói, viết tay hoặc hội thoại ngắn. Mỗi màn có bảng xếp hạng riêng. Game chạy ngay trên trình duyệt điện thoại hay laptop, cài được như app, và đã có người học thật đang chơi.',
          metrics: [
            { value: 'EN · 中文 · VI', label: 'ba ngôn ngữ để học' },
            { value: '3D', label: 'thế giới đi và tìm' },
            { value: 'Live', label: 'người chơi thật' },
          ],
          stack: ['React', 'TypeScript', 'React Three Fiber', 'Supabase', 'Playwright'],
          links: [{ label: 'Chơi thử', href: 'https://seek.kaidev.io.vn', kind: 'demo' }],
          thumbnail: '/projects/seek-to-know.webp',
          thumbnailAlt:
            'Màn hình bắt đầu của Seek to Know: bước chọn ngôn ngữ muốn học, đặt trên phong cảnh 3D mềm, sáng với ngôi nhà nhỏ, quầy chợ và cây cối.',
          productShot: {
            src: '/projects/shots/seek-to-know.webp',
            alt: 'Màn hình bắt đầu của Seek to Know: chọn ngôn ngữ của bạn và ngôn ngữ muốn học, phía sau là khung cảnh 3D có ngôi nhà, quầy hàng và bốn nhân vật.',
            sceneLabel: 'Màn hình bắt đầu, chọn ngôn ngữ',
            caption: 'Màn hình đầu tiên: chọn ngôn ngữ của bạn và ngôn ngữ muốn học.',
            suggestedPath: '/projects/shots/seek-to-know.webp',
          },
          colorPreset: 'prism',
          accentHex: '#F5B544',
          previewTag: 'Game 3D, EN / 中文 / VI, bảng xếp hạng',
        },
        {
          id: 'onflow-oms',
          index: '02',
          name: 'Onflow OMS',
          year: '2026',
          category: 'Sản phẩm công ty',
          role: 'Frontend developer chính',
          description:
            'Hệ thống quản lý bán hàng đa kênh: gom đơn từ sàn, website và mạng xã hội về một màn hình, đồng bộ tồn kho và chuyển đơn sang kho fulfillment xử lý. Nhà bán hàng dùng nó để vận hành shop hằng ngày. Tôi tái cấu trúc frontend thành các module feature-based, thiết kế lại UI/UX, chuyển sang TypeScript strict với data layer có type, và đưa quy tắc kiến trúc vào lint.',
          metrics: [
            { value: '−50%', label: 'chu kỳ release' },
            { value: 'Strict TS', label: 'không còn JavaScript' },
            { value: 'Live', label: 'nhà bán hàng vận hành shop trên đó' },
          ],
          stack: ['React', 'TypeScript', 'TanStack Query', 'React Hook Form', 'Vitest'],
          links: [
            {
              label: 'Trang sản phẩm',
              href: 'https://onflow.vn/giai-phap/he-thong-quan-ly-ban-hang-da-kenh-oms/',
              kind: 'product',
            },
            { label: 'Ứng dụng (cần đăng nhập)', href: 'https://oms.onflow.vn', kind: 'demo' },
          ],
          visibilityNote: 'Sản phẩm công ty, mã nguồn nội bộ',
          thumbnail: '/projects/onflow-oms.webp',
          thumbnailAlt:
            'Sơ đồ minh họa Onflow OMS: ba kênh bán hàng nối vào một bảng đơn hàng ở giữa, rồi chuyển tiếp ra hai đầu ra. Chú thích: Multichannel order management.',
          productShot: {
            src: '/projects/shots/onflow-oms.webp',
            alt: 'Trang đăng nhập Onflow OMS: phần giới thiệu ngắn bên trái, khung nhập email và mật khẩu bên phải.',
            sceneLabel: 'Trang đăng nhập Onflow OMS',
            caption: 'Trang đăng nhập đang chạy thật. Màn hình đơn hàng có dữ liệu khách nên không đưa lên đây.',
            suggestedPath: '/projects/shots/onflow-oms.webp',
          },
          colorPreset: 'cyan',
          accentHex: '#38BDF8',
          previewTag: 'Module feature-based, TypeScript strict, giao diện mới',
        },
        {
          id: 'song-duyen',
          index: '03',
          name: 'Song Duyên',
          year: '2026',
          category: 'Sản phẩm cá nhân',
          role: 'Tự làm toàn bộ',
          description:
            'Thiệp cưới online cho các cặp đôi Việt có khách ở xa: mỗi khách nhận một tấm mang tên mình, mẫu 3D hoặc hiện đại. Cô dâu chú rể chọn mẫu ở cửa hàng, chỉnh trực tiếp trên canvas trong studio thiệp, gửi link riêng cho từng khách, và theo dõi phản hồi trong danh sách khách mời. Phần quản trị giúp tôi vận hành việc kinh doanh, còn toàn bộ ứng dụng, kể cả thiệp, chạy trên Cloudflare Workers nên thiệp mở nhanh trên mọi điện thoại.',
          metrics: [
            { value: '3D', label: 'và mẫu hiện đại' },
            { value: 'Từng khách', label: 'thiệp ghi đúng tên' },
            { value: 'Edge', label: 'chạy trên Cloudflare Workers' },
          ],
          stack: ['Next.js', 'React', 'Three.js', 'Cloudflare Workers', 'D1 / R2'],
          links: [{ label: 'Xem trang', href: 'https://songduyen.io.vn', kind: 'demo' }],
          thumbnail: '/projects/song-duyen.webp',
          thumbnailAlt:
            'Thẻ minh họa Song Duyên: chồng thiệp cưới với hai chiếc nhẫn lồng vào nhau. Chú thích: Online wedding invitations.',
          productShot: {
            src: '/projects/shots/song-duyen.webp',
            alt: 'Trang chủ Song Duyên với bộ sưu tập mẫu thiệp cưới, mỗi mẫu có tên cô dâu chú rể, ngày cưới và lời mời minh họa.',
            sceneLabel: 'Bộ sưu tập mẫu thiệp',
            caption: 'Trang chủ: các mẫu thiệp có thể mở xem thử, tên trên thiệp là tên minh họa.',
            suggestedPath: '/projects/shots/song-duyen.webp',
          },
          colorPreset: 'coral',
          accentHex: '#FB7185',
          previewTag: 'Thiệp 3D, studio, edge',
        },
        {
          id: 'onflow-connect',
          index: '04',
          name: 'Onflow Fulfillment Connect',
          year: '2026',
          category: 'Sản phẩm công ty',
          role: 'Frontend developer chính từ ngày đầu',
          description:
            'Fulfillment Connect giúp doanh nghiệp giữ nguyên OMS hoặc ERP đang dùng và kết nối với dịch vụ fulfillment của Onflow. Đây là giao diện của sản phẩm: tạo và theo dõi vận đơn, xử lý hoàn trả, quản lý đơn nhập hàng, theo dõi tồn kho và xuất báo cáo. Tôi đưa nó từ repository trống lên production trong chưa tới hai tháng, và mọi bản phát hành đều đi qua feature flag.',
          metrics: [
            { value: 'Ngày đầu', label: 'frontend developer chính' },
            { value: 'Nhanh', label: 'từ repo trống lên production' },
            { value: 'Flag', label: 'mỗi bản phát hành sau feature flag' },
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
          thumbnail: '/projects/onflow-connect.webp',
          thumbnailAlt:
            'Sơ đồ minh họa Onflow Fulfillment Connect: hệ thống sẵn có ở bên trái nối qua một cầu nối tới bảng fulfillment của Onflow ở bên phải. Chú thích: Plug Onflow fulfillment into the OMS or ERP you already run.',
          productShot: {
            src: '/projects/shots/onflow-connect.webp',
            alt: 'Trang đăng nhập Onflow Fulfillment Connect: phần giới thiệu ngắn bên trái, khung nhập email và mật khẩu bên phải.',
            sceneLabel: 'Trang đăng nhập Fulfillment Connect',
            caption: 'Trang đăng nhập đang chạy thật. Màn hình vận đơn có dữ liệu khách nên không đưa lên đây.',
            suggestedPath: '/projects/shots/onflow-connect.webp',
          },
          colorPreset: 'lavender',
          accentHex: '#A78BFA',
          previewTag: 'Từ repo trống, feature flag',
        },
        {
          id: 'miniclass',
          index: '05',
          name: 'MiniClass',
          year: '2026',
          category: 'Sản phẩm cá nhân',
          role: 'Tự làm toàn bộ',
          description:
            'LMS dùng chung, gọn nhẹ cho giáo viên THCS, THPT: bài giảng, bài tập, điểm và tiến bộ của từng học sinh ở một chỗ. Nhiều giáo viên cùng mở lớp theo môn của mình, học sinh chỉ cần một tài khoản để vào lớp của mọi thầy cô. Học sinh nộp bài viết tay bằng ảnh chụp: trình duyệt tự xoay, ghép trang và nén ảnh trước khi tải lên, nên mạng yếu vẫn nộp được. Giáo viên chấm bài trực quan và xuất sổ điểm ra Excel hoặc CSV. Thầy cô đang dùng thật trong lớp của mình.',
          metrics: [
            { value: 'Nhiều lớp', label: 'nhiều giáo viên, nhiều môn' },
            { value: 'Trên máy', label: 'ghép và nén ảnh ngay trong trình duyệt' },
            { value: 'Excel', label: 'xuất sổ điểm' },
          ],
          stack: ['Next.js', 'React', 'Supabase', 'Tailwind CSS', 'Playwright'],
          links: [{ label: 'Mở MiniClass', href: 'https://miniclass.kaidev.io.vn', kind: 'demo' }],
          thumbnail: '/projects/miniclass.webp',
          thumbnailAlt:
            'Màn hình đầu của MiniClass trên nền xanh đậm: tiêu đề về không gian lớp học số gọn nhẹ và chuẩn mực, ba ý chính ở bên trái và khung đăng nhập ở bên phải.',
          productShot: {
            src: '/projects/shots/miniclass.webp',
            alt: 'Trang đăng nhập MiniClass: phần giới thiệu ngắn bên trái, khung nhập email, mật khẩu và tài khoản giáo viên dùng thử bên phải.',
            sceneLabel: 'Trang đăng nhập MiniClass',
            caption: 'Trang đăng nhập đang chạy thật, có tài khoản giáo viên để dùng thử.',
            suggestedPath: '/projects/shots/miniclass.webp',
          },
          colorPreset: 'cyan',
          accentHex: '#34D399',
          previewTag: 'LMS, nộp bài bằng ảnh, sổ điểm',
        },
        {
          id: 'teacher-site',
          index: '06',
          name: 'Website lớp học riêng cho giáo viên',
          year: '2026',
          category: 'Nhận làm theo yêu cầu',
          role: 'Tự làm toàn bộ',
          description:
            'Trang web lớp học riêng cho từng giáo viên. MiniClass là nền tảng dùng chung, còn đây là bản tôi nhận làm riêng, mang tên, môn dạy, màu sắc và địa chỉ web của chính thầy cô. Trang có sẵn bộ dữ liệu mẫu do AI soạn theo SGK: bài giảng, câu hỏi luyện tập, hình minh họa và clip ngắn. Thầy cô chỉ cần chỉnh lại theo ý mình, không phải bắt đầu từ trang trắng, còn việc dạy và nhận xét học sinh vẫn do thầy cô làm. Trang mẫu ở đây là một lớp Lịch sử THPT.',
          metrics: [
            { value: 'Riêng một lớp', label: 'tên, giao diện và địa chỉ web riêng' },
            { value: 'Có sẵn bài', label: 'dữ liệu mẫu AI soạn theo SGK' },
            { value: 'Việt + Anh', label: 'hoặc song ngữ' },
          ],
          stack: ['Next.js', 'React', 'Supabase', 'Tailwind CSS', 'Playwright'],
          links: [{ label: 'Xem trang mẫu', href: 'https://phuctran.kaidev.io.vn', kind: 'demo' }],
          productShot: {
            src: '/projects/shots/teacher-site.webp',
            alt: 'Trang mẫu của một lớp Lịch sử THPT: tên lớp, ảnh giáo viên và phương châm ở bên trái, khung đăng nhập ở bên phải, tông màu giấy ấm và đỏ.',
            sceneLabel: 'Trang mẫu cho lớp Lịch sử',
            caption: 'Trang mẫu làm cho một lớp Lịch sử. Mỗi thầy cô có một giao diện riêng.',
            suggestedPath: '/projects/shots/teacher-site.webp',
          },
          colorPreset: 'coral',
          accentHex: '#F97362',
          previewTag: 'Thương hiệu riêng, bài mẫu, luyện đề',
        },
        {
          id: 'taiga-mcp',
          index: '07',
          name: 'Taiga MCP',
          year: '2026',
          category: 'Mã nguồn mở',
          role: 'Tác giả',
          description:
            'Trợ lý AI không tự thấy bảng Taiga của team, nên server MCP này giúp Claude và các trợ lý khác làm việc với Taiga. Nó đọc sprint, story, task, issue, epic, wiki và file đính kèm; chỉ tạo, sửa và bình luận khi người dùng cho phép, và không bao giờ xóa. Chạy trên máy hoặc dùng bản hosted qua OAuth 2.1, server không lưu mật khẩu.',
          metrics: [
            { value: 'Đọc + ghi', label: 'ghi phải bật, không có xóa' },
            { value: 'OAuth 2.1', label: 'bản hosted, không lưu mật khẩu' },
            { value: 'Mã nguồn mở', label: 'có trên npm và MCP Registry' },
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
          productShot: {
            src: '/projects/shots/taiga-mcp.webp',
            alt: 'Trang chủ Taiga MCP bằng tiếng Anh: công dụng, ba lưu ý về quyền và riêng tư, cùng các bước kết nối với Claude.',
            sceneLabel: 'Trang giới thiệu connector',
            caption: 'Trang công khai: làm được gì và cách kết nối với Claude.',
            suggestedPath: '/projects/shots/taiga-mcp.webp',
          },
          colorPreset: 'lavender',
          accentHex: '#8B6CFF',
          previewTag: 'MCP, OAuth 2.1, mã nguồn mở',
        },
      ],
      archive: [
        {
          id: 'batchframe-studio',
          year: '2026',
          name: 'BatchFrame Studio',
          description:
            'Đóng khung, gắn nhãn sale và logo shop hàng loạt cho ảnh sản phẩm của người bán trên Shopee, TikTok Shop và Lazada. Ảnh được xử lý hoàn toàn trong trình duyệt bằng Web Worker, đọc được cả ảnh HEIC của iPhone, không cần đăng ký; muốn xuất nhiều hơn thì mở khóa bằng VietQR.',
          stack: ['Next.js', 'Web Workers', 'OffscreenCanvas', 'Cloudflare Workers'],
          href: 'https://batchframe-studio.tracking-guard.workers.dev',
        },
        {
          id: 'tracking-guard',
          year: '2026',
          name: 'Tracking Guard',
          description:
            'Dành cho shop Việt đang chạy quảng cáo mà không chắc pixel có hoạt động: dán link landing page là biết pixel Meta, TikTok, Google và Zalo có chạy đúng không. Kèm cách sửa bằng tiếng Việt, miễn phí, chạy trên Cloudflare Workers.',
          stack: ['Astro', 'Hono', 'Cloudflare Workers', 'D1', 'Playwright'],
          href: 'https://pixel.kaidev.io.vn',
        },
        {
          id: 'onflow-shared',
          year: '2026',
          name: 'Onflow Shared Packages',
          description:
            'Thư viện frontend dùng chung của công ty: component UI, API runtime và tooling, phát hành thành các package npm nội bộ cho các ứng dụng Onflow.',
          stack: ['React', 'TypeScript', 'Sass', 'ESLint', 'GitHub Packages'],
        },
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
            'Tiệm bánh 3D để khách khỏi phải tả bánh bằng lời: tự làm bánh, cắt xem ruột, xem bánh được đóng hộp. Tiếng Việt và tiếng Anh, nhiều bộ màu, làm lại năm 2026.',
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
            { name: 'Web Workers / OffscreenCanvas' },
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
            { name: 'Tailwind CSS' },
            { name: 'Three.js / React Three Fiber' },
          ],
        },
        {
          id: 'testing',
          label: 'Testing & tooling',
          items: [
            { name: 'Vitest', years: '2 năm' },
            { name: 'Jest' },
            { name: 'Playwright' },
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
            { name: 'Supabase' },
            { name: 'Cloudflare Workers / D1 / R2' },
            { name: 'Docker', years: '2 năm' },
          ],
        },
        {
          id: 'ai',
          label: 'AI & agent',
          items: [
            { name: 'Claude Code' },
            { name: 'Codex' },
            { name: 'Antigravity' },
            { name: 'Multi-agent orchestration' },
            { name: 'Git worktrees' },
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
        'Multi-agent workflows',
        'Cloudflare Workers',
        'Claude Certified Architect',
        'Prompt caching',
        'Capacitor',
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
      musicCredit: {
        title: 'Nhạc: Meditation Impromptu 01',
        by: 'của Kevin MacLeod',
        license: 'CC BY 3.0',
        changes: 'đã lọc âm và ghép lặp',
      },
      backToTop: 'Về đầu trang',
    },
  },
};

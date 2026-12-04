import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  Code2,
  ExternalLink,
  FileText,
  Globe,
  Layers,
  Lock,
  Sparkles,
} from 'lucide-react';
import {
  PORTFOLIO_DATA,
  type ArchiveProject,
  type FeaturedProject,
  type ProjectLink,
} from '../../data/portfolioData';
import { audioEngine } from '../../lib/audioEngine';
import { isInternalRouteHref, navigateTo } from '../../lib/router';
import { refreshScrollChoreography } from '../../lib/scrollChoreography';
import { refreshScrollReveals } from '../../lib/scrollReveals';
import { createSpotlightHandlers } from '../../lib/spotlight';
import {
  CRYSTAL_PRESETS,
  getActivePresetPalette,
  resolveCrystalPresetId,
  useLabStore,
} from '../../store/useLabStore';
import { ScrollViewportReveal } from '../ui/ScrollViewportReveal';

type ArchiveFilter = 'all' | 'onflow' | 'fintech' | 'web';

function getArchiveGroup(id: string): ArchiveFilter {
  if (id === 'onflow-ops' || id === 'inbound-booking' || id === 'taiga-sheets') return 'onflow';
  if (id === 'gbst-composer' || id === 'gbst-catalyst') return 'fintech';
  return 'web';
}

function LinkIcon({ kind }: { kind: ProjectLink['kind'] }) {
  switch (kind) {
    case 'github':
      return <Code2 className="h-3.5 w-3.5" />;
    case 'article':
      return <FileText className="h-3.5 w-3.5" />;
    case 'product':
      return <Globe className="h-3.5 w-3.5" />;
    default:
      return <ExternalLink className="h-3.5 w-3.5" />;
  }
}

function ProjectVisualPreview({ project }: { project: FeaturedProject }) {
  const theme = useLabStore((s) => s.theme);
  const isDark = theme === 'dark';

  if (project.thumbnail) {
    return (
      <div className="vision-tile relative overflow-hidden rounded-2xl shadow-lg">
        <div className="vision-divider flex items-center justify-between border-b px-3.5 py-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-pearl-indigo/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-pearl-violet/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-pearl-cyan/90" />
          </div>
          <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-pearl-cyan">
            {project.previewTag}
          </span>
        </div>
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#050A18]">
          <img
            src={project.thumbnail}
            alt={project.thumbnailAlt ?? project.name}
            loading="eager"
            decoding="async"
            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </div>
      </div>
    );
  }

  if (project.id === 'onflow-oms') {
    const boxFill = isDark ? 'rgba(12,24,52,0.90)' : 'rgba(255,255,255,0.95)';
    const boxStroke = isDark ? 'rgba(125,211,252,0.20)' : 'rgba(30,64,175,0.16)';
    const textInk = isDark ? '#F8FAFC' : '#060E22';
    const accentInk = isDark ? '#60A5FA' : '#1D4ED8';
    const dotFill = isDark ? '#38BDF8' : '#2563EB';
    const badgeFill = isDark ? 'rgba(59,130,246,0.16)' : '#DCE7F8';

    return (
      <div className="vision-tile relative overflow-hidden rounded-2xl p-5">
        <div className="flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-pearl-cyan">
          <span>MULTICHANNEL OMS TOPOLOGY</span>
          <span className="vision-chip rounded-full px-2.5 py-0.5 text-pearl-cyan">
            {project.previewTag}
          </span>
        </div>
        <svg viewBox="0 0 640 210" className="mt-3 h-auto w-full" fill="none">
          <defs>
            <linearGradient id="oms-line" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--circuit-stop-a)" />
              <stop offset="50%" stopColor="var(--circuit-stop-b)" />
              <stop offset="100%" stopColor="var(--circuit-stop-c)" />
            </linearGradient>
          </defs>
          {[
            { y: 24, label: 'Marketplaces' },
            { y: 84, label: 'Brand Webstores' },
            { y: 144, label: 'Social Channels' },
          ].map((node, i) => (
            <g key={i}>
              <rect
                x="14"
                y={node.y}
                width="148"
                height="40"
                rx="12"
                fill={boxFill}
                stroke={boxStroke}
              />
              <circle cx="32" cy={node.y + 20} r="4.5" fill={dotFill} />
              <text
                x="46"
                y={node.y + 24}
                fill={textInk}
                fontSize="12"
                fontWeight="600"
                fontFamily="Be Vietnam Pro, sans-serif"
              >
                {node.label}
              </text>
              <path
                d={`M 162 ${node.y + 20} C 202 ${node.y + 20}, 202 104, 240 104`}
                stroke="url(#oms-line)"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
            </g>
          ))}

          <rect
            x="240"
            y="42"
            width="180"
            height="124"
            rx="20"
            fill={boxFill}
            stroke={accentInk}
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          <text
            x="330"
            y="78"
            textAnchor="middle"
            fill={accentInk}
            fontSize="11"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            ONFLOW OMS
          </text>
          <text
            x="330"
            y="104"
            textAnchor="middle"
            fill={textInk}
            fontSize="13"
            fontWeight="700"
            fontFamily="Space Grotesk, Be Vietnam Pro, sans-serif"
          >
            7 Feature Modules
          </text>
          <rect x="266" y="122" width="128" height="24" rx="12" fill={badgeFill} />
          <text
            x="330"
            y="138"
            textAnchor="middle"
            fill={accentInk}
            fontSize="10"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
          >
            2.1k Strict TS Files
          </text>

          {[
            { y: 40, label: 'Inventory Sync' },
            { y: 120, label: 'Warehouse WMS' },
          ].map((out, i) => (
            <g key={i}>
              <path
                d={`M 420 104 C 452 104, 456 ${out.y + 24}, 484 ${out.y + 24}`}
                stroke="url(#oms-line)"
                strokeWidth="2"
              />
              <rect
                x="484"
                y={out.y}
                width="142"
                height="48"
                rx="14"
                fill={boxFill}
                stroke={boxStroke}
              />
              <text
                x="555"
                y={out.y + 28}
                textAnchor="middle"
                fill={textInk}
                fontSize="12"
                fontWeight="600"
                fontFamily="Be Vietnam Pro, sans-serif"
              >
                {out.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  }

  if (project.id === 'onflow-connect') {
    return (
      <div className="vision-tile relative overflow-hidden rounded-2xl p-5">
        <div className="flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-pearl-orchid">
          <span>FULFILLMENT CONNECT CONSOLE</span>
          <span className="vision-chip rounded-full px-2.5 py-0.5 text-pearl-orchid">
            {project.previewTag}
          </span>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { tag: 'FLAG: LIVE', title: 'Shipments', metric: 'Track & Dispatch' },
            { tag: 'FLAG: LIVE', title: 'Inbound Stock', metric: 'Slot & Receive' },
            { tag: 'FLAG: LIVE', title: 'Returns & RMA', metric: 'Restock Pipeline' },
          ].map((panel) => (
            <div key={panel.title} className="vision-chip rounded-xl p-3">
              <span className="inline-block rounded-full bg-pearl-cyan/15 px-2 py-0.5 font-mono text-[9px] font-bold text-pearl-cyan">
                {panel.tag}
              </span>
              <p className="mt-2 font-display text-sm font-bold text-pearl-ink">{panel.title}</p>
              <p className="mt-0.5 font-mono text-[10px] text-pearl-steel">{panel.metric}</p>
            </div>
          ))}
        </div>
        <div className="vision-chip mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2 font-mono text-[10px] text-pearl-body">
          <span>External ERP / OMS Plug-in Bridge</span>
          <span className="font-bold text-pearl-cyan">Unleash Feature Flags · 197 Tests</span>
        </div>
      </div>
    );
  }

  return (
    <div className="vision-tile relative overflow-hidden rounded-2xl p-5">
      <div className="flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-pearl-cyan">
        <span>PRIVATE NPM ARCHITECTURE</span>
        <span className="vision-chip rounded-full px-2.5 py-0.5 text-pearl-cyan">
          {project.previewTag}
        </span>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { pkg: '@onflow/ui', desc: 'Design System Components & Hooks' },
          { pkg: '@onflow/core', desc: 'API Runtime · Auth · Feature Flags' },
          { pkg: '@onflow/config', desc: 'ESLint · TS Strict · Git Hooks' },
        ].map((item) => (
          <div key={item.pkg} className="vision-chip rounded-xl p-3.5">
            <p className="font-mono text-xs font-bold text-pearl-cyan">{item.pkg}</p>
            <p className="mt-1 text-[11px] leading-snug text-pearl-body">{item.desc}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-3 font-mono text-[10px] text-pearl-steel">
        <span className="vision-chip rounded-full px-2.5 py-0.5 font-semibold text-pearl-ink">
          Onflow OMS
        </span>
        <span>← GitHub Packages Registry →</span>
        <span className="vision-chip rounded-full px-2.5 py-0.5 font-semibold text-pearl-ink">
          Fulfillment Connect
        </span>
      </div>
    </div>
  );
}

function FeaturedProjectCard({
  project,
  roleLabel,
  isFocused,
  onFocusCard,
}: {
  project: FeaturedProject;
  roleLabel: string;
  isFocused: boolean;
  onFocusCard: (index: number) => void;
}) {
  const theme = useLabStore((s) => s.theme);
  const setHoveredProject = useLabStore((s) => s.setHoveredProject);
  const cardRef = useRef<HTMLElement>(null);
  const spotlight = createSpotlightHandlers(2.5);
  const crystalCfg = CRYSTAL_PRESETS[resolveCrystalPresetId(project.colorPreset)];
  const crystal = getActivePresetPalette(crystalCfg, theme);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.45) {
            onFocusCard(Number(project.index) - 1);
          }
        });
      },
      { threshold: [0.45, 0.7] }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [onFocusCard, project.index]);

  return (
    <article
      ref={cardRef}
      id={`project-${project.id}`}
      data-no-hold="true"
      data-cursor="REFRACT"
      onMouseEnter={() => {
        setHoveredProject(project.id, project.colorPreset);
        onFocusCard(Number(project.index) - 1);
      }}
      onMouseLeave={() => setHoveredProject(null, null)}
      {...spotlight}
      className="card-inner vision-glass vision-spotlight group relative rounded-[28px] p-6 sm:p-8"
    >
      <span
        aria-hidden="true"
        className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />
      <span
        aria-hidden="true"
        className={`card-focus-ring pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 ${
          isFocused ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="card-tag-pill rounded-full px-2.5 py-0.5 font-mono text-xs font-bold">
            {project.index}
          </span>
          <span className="card-tag-pill rounded-full px-3 py-0.5 font-mono text-[11px] font-semibold">
            {project.category}
          </span>
          <span className="font-mono text-xs text-pearl-steel">{project.year}</span>
        </div>

        <span className="vision-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold text-pearl-steel">
          <span className={`h-2.5 w-2.5 rounded-full ${crystalCfg.swatchClass}`} />
          {crystal.shortLabel}
        </span>
      </div>

      <div className="mt-4">
        <h3 className="font-display text-2xl font-bold tracking-[-0.02em] text-pearl-ink sm:text-3xl">
          {project.name}
        </h3>
        <p className="mt-1 text-sm font-medium text-pearl-cyan">
          {roleLabel}: {project.role}
        </p>
      </div>

      <div className="mt-5">
        <ProjectVisualPreview project={project} />
      </div>

      <p className="mt-5 text-[15px] leading-relaxed text-pearl-body sm:text-base">
        {project.description}
      </p>

      <div className="mt-6 grid grid-cols-3 gap-3">
        {project.metrics.map((metric, idx) => (
          <div
            key={idx}
            className="vision-tile rounded-2xl px-3.5 py-3 text-center sm:text-left"
          >
            <div className="metric-accent font-display text-xl font-bold tabular-nums sm:text-2xl">
              {metric.value}
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-pearl-steel sm:text-xs">
              {metric.label}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {project.stack.map((tech) => (
          <span
            key={tech}
            className="card-tag-pill rounded-full px-3 py-1 font-mono text-[11px] font-semibold"
          >
            {tech}
          </span>
        ))}
      </div>

      <div className="vision-divider mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-5">
        <div className="flex flex-wrap items-center gap-2.5">
          {project.links.map((link) => {
            const internal = isInternalRouteHref(link.href);
            return (
              <a
                key={link.href}
                href={link.href}
                target={internal ? undefined : '_blank'}
                rel={internal ? undefined : 'noreferrer'}
                data-no-hold="true"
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
                    navigateTo(link.href);
                  }
                }}
                className="vision-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-pearl-ink hover:-translate-y-0.5 hover:border-pearl-cyan/50 hover:text-pearl-cyan"
              >
                <LinkIcon kind={link.kind} />
                <span>{link.label}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-pearl-cyan" />
              </a>
            );
          })}
        </div>

        {project.visibilityNote && (
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-pearl-steel">
            <Lock className="h-3.5 w-3.5 text-pearl-indigo" />
            {project.visibilityNote}
          </span>
        )}
      </div>
    </article>
  );
}

function ArchiveAccordionRow({
  item,
  expanded,
  onToggle,
  lang,
}: {
  item: ArchiveProject;
  expanded: boolean;
  onToggle: () => void;
  lang: 'en' | 'vi';
}) {
  const spotlight = createSpotlightHandlers(0);

  return (
    <div
      data-no-hold="true"
      {...spotlight}
      className="card-inner vision-glass vision-spotlight group relative overflow-hidden rounded-2xl"
    >
      <span
        aria-hidden="true"
        className="card-hover-sheen pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />
      <button
        type="button"
        data-no-hold="true"
        aria-expanded={expanded}
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
          <span className="font-mono text-xs font-semibold text-pearl-cyan tabular-nums">
            {item.year}
          </span>
          <span className="font-display text-base font-bold text-pearl-ink sm:text-lg">
            {item.name}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden flex-wrap gap-1.5 md:flex">
            {item.stack.slice(0, 3).map((tech) => (
              <span
                key={tech}
                className="vision-chip rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium text-pearl-steel"
              >
                {tech}
              </span>
            ))}
          </div>
          <span
            className={`vision-chip inline-flex h-8 w-8 items-center justify-center rounded-full text-pearl-cyan transition-transform duration-300 ${
              expanded ? 'rotate-180 border-pearl-cyan/50' : ''
            }`}
          >
            <ChevronDown className="h-4 w-4" />
          </span>
        </div>
      </button>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="vision-divider border-t px-5 pb-5 pt-4 sm:px-6">
            <p className="text-sm leading-relaxed text-pearl-body sm:text-[15px]">
              {item.description}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {item.stack.map((tech) => (
                  <span
                    key={tech}
                    className="vision-chip rounded-full px-2.5 py-1 font-mono text-[11px] font-medium text-pearl-ink"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              {item.href && (
                <a
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  data-no-hold="true"
                  className="vision-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-pearl-cyan hover:border-pearl-cyan hover:bg-pearl-indigo/20"
                >
                  <span>{lang === 'en' ? 'Visit project' : 'Xem dự án'}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function WorksShowcaseSection() {
  const lang = useLabStore((s) => s.lang);
  const theme = useLabStore((s) => s.theme);
  const works = PORTFOLIO_DATA[lang].works;

  const [focusedIdx, setFocusedIdx] = useState(0);
  const [filter, setFilter] = useState<ArchiveFilter>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const filteredArchive = useMemo(() => {
    if (filter === 'all') return works.archive;
    return works.archive.filter((item) => getArchiveGroup(item.id) === filter);
  }, [filter, works.archive]);

  const filterOptions: Array<{ id: ArchiveFilter; label: string }> = [
    {
      id: 'all',
      label: lang === 'en' ? `All (${works.archive.length})` : `Tất cả (${works.archive.length})`,
    },
    { id: 'onflow', label: 'Onflow & Ops' },
    { id: 'fintech', label: 'GBST Fintech' },
    { id: 'web', label: 'Web & 3D' },
  ];

  const handleToggleArchive = (id: string) => {
    audioEngine.playClickChime(659.25);
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
    window.setTimeout(() => {
      refreshScrollChoreography();
      refreshScrollReveals();
    }, 320);
  };

  const handleFilterChange = (nextFilter: ArchiveFilter) => {
    audioEngine.playClickChime(620);
    setFilter(nextFilter);
    window.requestAnimationFrame(() => {
      refreshScrollChoreography();
      refreshScrollReveals();
    });
  };

  const activeFeatured = works.featured[focusedIdx] ?? works.featured[0];
  const activeCrystal = getActivePresetPalette(
    CRYSTAL_PRESETS[resolveCrystalPresetId(activeFeatured.colorPreset)],
    theme
  );

  return (
    <section
      id="works"
      data-section-id="works"
      className="relative px-4 py-24 sm:px-6 sm:py-32"
    >
      <div className="mx-auto w-full max-w-7xl">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Sticky Index Rail */}
          <div className="pointer-events-auto lg:sticky lg:top-20 lg:col-span-4">
            <span className="status-pill">
              <Layers className="h-3.5 w-3.5 text-pearl-cyan" />
              04 · {works.eyebrow}
            </span>

            <div className="mt-4 overflow-hidden py-1">
              <h2
                data-reveal-heading
                className="display-title text-4xl font-bold text-pearl-ink sm:text-5xl"
              >
                {works.heading}
              </h2>
            </div>

            <div
              data-reveal-rule
              aria-hidden="true"
              className="mt-4 h-px w-full max-w-xs bg-gradient-to-r from-pearl-cyan/60 via-pearl-indigo/40 to-transparent"
            />

            <p className="mt-4 text-sm leading-relaxed text-pearl-body sm:text-base">
              {works.subtitle}
            </p>

            <div data-no-hold="true" className="vision-glass mt-7 rounded-[24px] p-5">
              <div className="vision-divider flex items-center justify-between border-b pb-3.5">
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-pearl-cyan">
                  {works.featuredLabel}
                </span>
                <span className="font-mono text-xs font-bold text-pearl-ink tabular-nums">
                  0{focusedIdx + 1} / 0{works.featured.length}
                </span>
              </div>

              <div className="mt-3 space-y-1.5">
                {works.featured.map((proj, idx) => {
                  const preset = CRYSTAL_PRESETS[resolveCrystalPresetId(proj.colorPreset)];
                  const isCurrent = idx === focusedIdx;
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      data-no-hold="true"
                      onClick={() => {
                        audioEngine.playClickChime(620 + idx * 55);
                        setFocusedIdx(idx);
                        const el = document.getElementById(`project-${proj.id}`);
                        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors ${
                        isCurrent
                          ? 'bg-pearl-indigo/20 text-pearl-cyan shadow-sm'
                          : 'text-pearl-body hover:bg-pearl-indigo/10 hover:text-pearl-ink'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-sm font-semibold">
                        <span className="font-mono text-[11px] opacity-70">{proj.index}</span>
                        <span>{proj.name}</span>
                      </span>
                      <span className={`h-2.5 w-2.5 rounded-full ${preset.swatchClass}`} />
                    </button>
                  );
                })}
              </div>

              <div className="vision-tile mt-4 flex items-center justify-between rounded-xl px-3.5 py-2.5 font-mono text-[10px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-pearl-cyan">
                  <Sparkles className="h-3 w-3 text-pearl-cyan" />
                  {works.hoverPrompt}
                </span>
                <span className="font-semibold text-pearl-ink">{activeCrystal.shortLabel}</span>
              </div>
            </div>
          </div>

          {/* Right Stacked 3D Perspective Tilt Case Study Cards (`weight="large"` scrub 1.75) */}
          <div className="pointer-events-auto space-y-6 lg:col-span-8">
            {works.featured.map((project, idx) => (
              <ScrollViewportReveal key={project.id} direction="right" weight="large" staggerIndex={idx % 2}>
                <FeaturedProjectCard
                  project={project}
                  roleLabel={works.roleLabel}
                  isFocused={idx === focusedIdx}
                  onFocusCard={setFocusedIdx}
                />
              </ScrollViewportReveal>
            ))}
          </div>
        </div>

        {/* Expandable 8-Project Archive */}
        <div className="pointer-events-auto mt-20 sm:mt-24">
          <ScrollViewportReveal direction="center">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-pearl-cyan">
                  {works.archiveLabel}
                </span>
                <p className="mt-1.5 text-base text-pearl-body">{works.archiveSubtitle}</p>
              </div>

              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Archive categories">
                {filterOptions.map((opt) => {
                  const active = filter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-no-hold="true"
                      onClick={() => handleFilterChange(opt.id)}
                      className={`rounded-full px-4 py-2 font-mono text-xs font-semibold transition-colors ${
                        active
                          ? 'accent-pill-active'
                          : 'vision-chip text-pearl-body hover:border-pearl-cyan/45 hover:text-pearl-cyan'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </ScrollViewportReveal>

          <div className="mt-6 space-y-3">
            {filteredArchive.map((item, idx) => (
              <ScrollViewportReveal
                key={item.id}
                direction={idx % 2 === 0 ? 'left' : 'right'}
                staggerIndex={idx % 3}
              >
                <ArchiveAccordionRow
                  item={item}
                  expanded={Boolean(expandedIds[item.id])}
                  onToggle={() => handleToggleArchive(item.id)}
                  lang={lang}
                />
              </ScrollViewportReveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

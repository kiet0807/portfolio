import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  Code2,
  ExternalLink,
  FileText,
  Globe,
  Image as ImageIcon,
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
import { useIsCompactViewport } from '../../lib/sections';
import { createSpotlightHandlers } from '../../lib/spotlight';
import {
  CRYSTAL_PRESETS,
  getActivePresetPalette,
  resolveCrystalPresetId,
  useLabStore,
  type Language,
} from '../../store/useLabStore';
import { ScrollViewportReveal } from '../ui/ScrollViewportReveal';

type ArchiveFilter = 'all' | 'onflow' | 'fintech' | 'web';

const COMPACT_ARCHIVE_LIMIT = 4;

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

const PREVIEW_WIDTH = 1200;
const PREVIEW_HEIGHT = 750;
const THUMBNAIL_HEIGHT = 630;

/**
 * Reserved real-product screenshot frame (P1-04):
 * - Renders the real screenshot automatically as soon as `project.productShot.src` is supplied by the owner.
 * - Until then the project keeps its current picture (`project.thumbnail`), in that picture's own proportions.
 * - With neither (or when the picture fails to load), displays a high-tech mirror-glazed optical capture frame
 *   describing the real workflow screen — with zero fabricated mockups and locked 16:10 geometry (0 CLS).
 */
function ProjectVisualPreview({
  project,
  lang,
}: {
  project: FeaturedProject;
  lang: Language;
}) {
  const shot = project.productShot;
  const shotSrc = shot.src.trim();
  const rawSrc = shotSrc || (project.thumbnail ?? '');
  const height = shotSrc ? PREVIEW_HEIGHT : THUMBNAIL_HEIGHT;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const hasPicture = rawSrc.length > 0 && failedSrc !== rawSrc;

  return (
    <figure
      data-product-shot-slot={project.id}
      data-shot-state={hasPicture ? (shotSrc ? 'ready' : 'thumbnail') : 'awaiting-capture'}
      className="vision-tile relative overflow-hidden rounded-2xl shadow-lg"
    >
      {/* Top Spatial Viewport Bezel */}
      <div className="vision-divider flex items-center justify-between gap-2.5 border-b px-3.5 py-2">
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-pearl-indigo/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-pearl-violet/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-pearl-cyan/90" />
        </div>
        <span className="min-w-0 truncate text-xs font-medium text-pearl-steel">
          {project.previewTag}
        </span>
        {!hasPicture ? (
          <span className="hidden shrink-0 rounded-full border border-pearl-cyan/25 bg-pearl-indigo/15 px-2.5 py-0.5 text-xs font-medium text-pearl-steel sm:inline-flex">
            {lang === 'en' ? '16:10, screen slot' : '16:10, khung ảnh thật'}
          </span>
        ) : null}
      </div>

      {/* Locked 16:10 Media Stage (zero layout shift when real screenshot drops in) */}
      <div
        className="project-shot-stage relative w-full overflow-hidden"
        style={{ aspectRatio: `${PREVIEW_WIDTH} / ${hasPicture ? height : PREVIEW_HEIGHT}` }}
      >
        {hasPicture ? (
          <img
            src={rawSrc}
            alt={shotSrc ? shot.alt : (project.thumbnailAlt ?? project.name)}
            width={PREVIEW_WIDTH}
            height={height}
            loading="lazy"
            decoding="async"
            onError={() => setFailedSrc(rawSrc)}
            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="relative flex h-full w-full flex-col items-center justify-center px-5 py-4 text-center sm:px-8">
            {/* Project-tinted bioluminescent radial aura */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(ellipse 68% 60% at 50% 24%, ${project.accentHex}30, transparent 72%)`,
              }}
            />

            {/* Precision Optical Corner Reticle Brackets */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-3 h-3.5 w-3.5 border-l-2 border-t-2 border-pearl-cyan/45"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-3 h-3.5 w-3.5 border-r-2 border-t-2 border-pearl-cyan/45"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 left-3 h-3.5 w-3.5 border-b-2 border-l-2 border-pearl-indigo/50"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 right-3 h-3.5 w-3.5 border-b-2 border-r-2 border-pearl-indigo/50"
            />

            {/* Center Lens Medallion + Real View Specification (NO fake product UI) */}
            <div className="relative z-10 flex max-w-md flex-col items-center">
              <span
                aria-hidden="true"
                className="vision-chip flex h-10 w-10 items-center justify-center rounded-2xl sm:h-11 sm:w-11"
                style={{
                  borderColor: `${project.accentHex}66`,
                  boxShadow: `0 0 22px -6px ${project.accentHex}80`,
                }}
              >
                <ImageIcon className="h-4 w-4 text-pearl-cyan sm:h-5 sm:w-5" />
              </span>

              <p className="mt-2.5 font-display text-lg font-bold tracking-[-0.02em] text-pearl-ink sm:mt-3 sm:text-2xl">
                {project.name}
              </p>

              <p className="mt-1 text-xs font-medium leading-snug text-pearl-body sm:text-sm">
                {shot.sceneLabel}
              </p>

              <span className="vision-chip mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-pearl-cyan">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: project.accentHex }}
                />
                <span>
                  {lang === 'en'
                    ? 'Real product screenshot, coming soon'
                    : 'Ảnh sản phẩm thực tế, đang cập nhật'}
                </span>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* The caption describes the real screenshot, so it only comes with it */}
      {shotSrc ? (
        <figcaption className="vision-divider flex items-center justify-between gap-3 border-t px-3.5 py-2 text-xs leading-snug text-pearl-steel">
          <span className="min-w-0">{shot.caption}</span>
        </figcaption>
      ) : null}
    </figure>
  );
}

function FeaturedProjectCard({
  project,
  roleLabel,
  lang,
  isFocused,
  onFocusCard,
}: {
  project: FeaturedProject;
  roleLabel: string;
  lang: Language;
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
          if (entry.isIntersecting) {
            onFocusCard(Number(project.index) - 1);
          }
        });
      },
      // Focus the card that crosses the middle of the viewport. A ratio threshold never fires
      // for cards taller than the viewport / ratio (long copy on a phone), a centre band always does.
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 }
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
      className="card-inner vision-glass vision-spotlight group relative rounded-[24px] p-4 sm:rounded-[26px] sm:p-6 lg:rounded-[28px] lg:p-8"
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
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="card-tag-pill rounded-full px-2.5 py-0.5 font-mono text-xs font-bold">
            {project.index}
          </span>
          <span className="card-tag-pill rounded-full px-3 py-0.5 text-xs font-medium">
            {project.category}
          </span>
          <span className="font-mono text-xs text-pearl-steel">{project.year}</span>
        </div>

        <span className="vision-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-pearl-steel">
          <span className={`h-2.5 w-2.5 rounded-full ${crystalCfg.swatchClass}`} />
          {crystal.shortLabel}
        </span>
      </div>

      <div className="mt-3 sm:mt-4">
        <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-pearl-ink sm:text-2xl lg:text-3xl">
          {project.name}
        </h3>
        <p className="mt-1 text-xs font-medium text-pearl-cyan sm:text-sm">
          {roleLabel}: {project.role}
        </p>
      </div>

      <div className="mt-4 sm:mt-5">
        <ProjectVisualPreview project={project} lang={lang} />
      </div>

      <p className="mt-4 text-[14.5px] leading-relaxed text-pearl-body sm:mt-5 sm:text-base">
        {project.description}
      </p>

      {/* Metrics: compact unified 3-row strip on phones (< 640px, zero cramping at 360px) -> 3-column grid on >= 640px */}
      <div className="mt-4 max-sm:vision-tile max-sm:overflow-hidden max-sm:rounded-2xl sm:mt-6 sm:grid sm:grid-cols-3 sm:gap-3">
        {project.metrics.map((metric, idx) => (
          <div
            key={idx}
            className="flex min-w-0 items-baseline justify-between gap-3 px-3.5 py-2.5 max-sm:vision-divider max-sm:border-t max-sm:first:border-t-0 sm:vision-tile sm:block sm:rounded-2xl sm:px-3.5 sm:py-3"
          >
            <div className="metric-accent shrink-0 font-display text-base font-bold leading-tight tabular-nums sm:text-xl xl:text-2xl">
              {metric.value}
            </div>
            <p className="min-w-0 text-right text-xs leading-snug text-pearl-steel sm:mt-0.5 sm:text-left">
              {metric.label}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5 sm:mt-5 sm:gap-2">
        {project.stack.map((tech) => (
          <span
            key={tech}
            className="card-tag-pill rounded-full px-2.5 py-1 text-xs font-medium sm:px-3"
          >
            {tech}
          </span>
        ))}
      </div>

      <div className="vision-divider mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t pt-4 sm:mt-6 sm:gap-3 sm:pt-5">
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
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
                className="vision-chip inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-pearl-ink hover:-translate-y-0.5 hover:border-pearl-cyan/50 hover:text-pearl-cyan lg:min-h-0 lg:py-1.5"
              >
                <LinkIcon kind={link.kind} />
                <span>{link.label}</span>
                {internal ? (
                  <ArrowUpRight className="h-3.5 w-3.5 text-pearl-cyan" />
                ) : (
                  <span className="sr-only">
                    {lang === 'en' ? ' (opens in new tab)' : ' (mở trong tab mới)'}
                  </span>
                )}
              </a>
            );
          })}
        </div>

        {project.visibilityNote && (
          <span className="inline-flex items-center gap-1.5 text-xs text-pearl-steel">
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
        className="flex min-h-[52px] w-full items-center justify-between gap-4 px-4 py-3.5 text-left sm:px-6 sm:py-4"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 sm:gap-x-4">
          <span className="font-mono text-xs font-semibold text-pearl-cyan tabular-nums">
            {item.year}
          </span>
          <span className="font-display text-sm font-bold text-pearl-ink sm:text-base lg:text-lg">
            {item.name}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden flex-wrap gap-1.5 md:flex">
            {item.stack.slice(0, 3).map((tech) => (
              <span
                key={tech}
                className="vision-chip rounded-full px-2.5 py-0.5 text-xs font-medium text-pearl-steel"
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
        aria-hidden={!expanded}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="vision-divider border-t px-4 pb-4 pt-3.5 sm:px-6 sm:pb-5 sm:pt-4">
            <p className="text-sm leading-relaxed text-pearl-body sm:text-[15px]">
              {item.description}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {item.stack.map((tech) => (
                  <span
                    key={tech}
                    className="vision-chip rounded-full px-2.5 py-1 text-xs font-medium text-pearl-ink"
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
                  tabIndex={expanded ? undefined : -1}
                  data-no-hold="true"
                  className="vision-chip inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-pearl-cyan hover:border-pearl-cyan hover:bg-pearl-indigo/20 lg:min-h-0 lg:py-1.5"
                >
                  <span>{lang === 'en' ? 'Visit project' : 'Xem dự án'}</span>
                  <span className="sr-only">
                    {lang === 'en' ? ' (opens in new tab)' : ' (mở trong tab mới)'}
                  </span>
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
  const activeSection = useLabStore((s) => s.activeSection);
  const works = PORTFOLIO_DATA[lang].works;
  const isCompact = useIsCompactViewport();

  const [focusedIdx, setFocusedIdx] = useState(0);
  const [filter, setFilter] = useState<ArchiveFilter>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [showAllArchiveCompact, setShowAllArchiveCompact] = useState(false);

  // Keep the sticky index anchored at the first project (Seek to Know) whenever the visitor is above Selected Works
  useEffect(() => {
    if (
      activeSection === 'hero' ||
      (!isCompact && (activeSection === 'about' || activeSection === 'ai'))
    ) {
      setFocusedIdx(0);
    }
  }, [activeSection, isCompact]);

  const filteredArchive = useMemo(() => {
    if (filter === 'all') return works.archive;
    return works.archive.filter((item) => getArchiveGroup(item.id) === filter);
  }, [filter, works.archive]);

  const visibleArchive =
    isCompact && !showAllArchiveCompact
      ? filteredArchive.slice(0, COMPACT_ARCHIVE_LIMIT)
      : filteredArchive;
  const hiddenArchiveCount = filteredArchive.length - visibleArchive.length;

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
    setShowAllArchiveCompact(false);
    window.requestAnimationFrame(() => {
      refreshScrollChoreography();
      refreshScrollReveals();
    });
  };

  const handleToggleShowAllArchive = () => {
    audioEngine.playClickChime(640);
    setShowAllArchiveCompact((prev) => !prev);
    window.setTimeout(() => {
      refreshScrollChoreography();
      refreshScrollReveals();
    }, 80);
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
      className="relative px-4 py-10 sm:px-6 sm:py-14 lg:py-32"
    >
      <div className="mx-auto w-full max-w-7xl">
        <div className="grid grid-cols-1 items-start gap-5 sm:gap-6 lg:grid-cols-12 lg:gap-10">
          {/* Left Sticky Index Rail */}
          <div className="pointer-events-auto lg:sticky lg:top-20 lg:col-span-4">
            <span className="status-pill">
              <Layers className="h-3.5 w-3.5 text-pearl-cyan" />
              {works.eyebrow}
            </span>

            <div className="mt-3 overflow-hidden py-1 sm:mt-4">
              <h2
                data-reveal-heading
                className="display-title text-3xl font-bold text-pearl-ink sm:text-4xl lg:text-5xl"
              >
                {works.heading}
              </h2>
            </div>

            <div
              data-reveal-rule
              aria-hidden="true"
              className="mt-3 h-px w-full max-w-xs bg-gradient-to-r from-pearl-cyan/60 via-pearl-indigo/40 to-transparent sm:mt-4"
            />

            <p className="mt-3 text-sm leading-relaxed text-pearl-body sm:mt-4 sm:text-base">
              {works.subtitle}
            </p>

            {/* Compact Horizontal Quick-Jump Pill Rail (< 1024px) — keeps first project card high above fold */}
            <div
              data-no-hold="true"
              aria-label={works.featuredLabel}
              className="mt-4 -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] lg:hidden"
            >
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
                      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                      isCurrent
                        ? 'accent-pill-active'
                        : 'vision-chip text-pearl-body hover:border-pearl-cyan/45 hover:text-pearl-ink'
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${preset.swatchClass}`} />
                    <span className="font-mono text-xs opacity-75">{proj.index}</span>
                    <span className="whitespace-nowrap">{proj.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Desktop Full Vertical Sticky Index Card (>= 1024px) */}
            <div data-no-hold="true" className="vision-glass mt-7 hidden rounded-[24px] p-5 lg:block">
              <div className="vision-divider flex items-center justify-between border-b pb-3.5">
                <span className="text-xs font-semibold text-pearl-cyan">
                  {works.featuredLabel}
                </span>
                <span className="font-mono text-xs font-bold text-pearl-ink tabular-nums">
                  0{focusedIdx + 1} / 0{works.featured.length}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-1.5">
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
                        <span className="font-mono text-xs opacity-70">{proj.index}</span>
                        <span>{proj.name}</span>
                      </span>
                      <span className={`h-2.5 w-2.5 rounded-full ${preset.swatchClass}`} />
                    </button>
                  );
                })}
              </div>

              <div className="vision-tile mt-4 flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-pearl-cyan">
                  <Sparkles className="h-3 w-3 text-pearl-cyan" />
                  {works.hoverPrompt}
                </span>
                <span className="font-semibold text-pearl-ink">{activeCrystal.shortLabel}</span>
              </div>
            </div>
          </div>

          {/* Right Stacked 3D Perspective Tilt Case Study Cards (`weight="large"` scrub 1.75) */}
          <div className="pointer-events-auto space-y-4 sm:space-y-5 lg:col-span-8 lg:space-y-6">
            {works.featured.map((project, idx) => (
              <ScrollViewportReveal key={project.id} direction="right" weight="large" staggerIndex={idx % 2}>
                <FeaturedProjectCard
                  project={project}
                  roleLabel={works.roleLabel}
                  lang={lang}
                  isFocused={idx === focusedIdx}
                  onFocusCard={setFocusedIdx}
                />
              </ScrollViewportReveal>
            ))}
          </div>
        </div>

        {/* Expandable project archive */}
        <div className="pointer-events-auto mt-12 sm:mt-16 lg:mt-24">
          <ScrollViewportReveal direction="center">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <h3 className="font-display text-lg font-bold text-pearl-ink sm:text-xl">
                  {works.archiveLabel}
                </h3>
                <p className="mt-1.5 text-sm text-pearl-body sm:text-base">{works.archiveSubtitle}</p>
              </div>

              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label={lang === 'en' ? 'Archive categories' : 'Lọc nhóm dự án lưu trữ'}
              >
                {filterOptions.map((opt) => {
                  const active = filter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      data-no-hold="true"
                      onClick={() => handleFilterChange(opt.id)}
                      className={`inline-flex min-h-[44px] items-center rounded-full px-4 py-2 text-xs font-semibold transition-colors lg:min-h-0 ${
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

          <div className="mt-5 space-y-2.5 sm:mt-6 sm:space-y-3">
            {visibleArchive.map((item, idx) => (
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

          {isCompact && filteredArchive.length > COMPACT_ARCHIVE_LIMIT ? (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                data-no-hold="true"
                aria-expanded={showAllArchiveCompact}
                onClick={handleToggleShowAllArchive}
                className="vision-chip inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-pearl-cyan hover:border-pearl-cyan/50"
              >
                <span>
                  {showAllArchiveCompact
                    ? lang === 'en'
                      ? 'Show fewer archived projects'
                      : 'Thu gọn danh sách lưu trữ'
                    : lang === 'en'
                      ? `Show ${hiddenArchiveCount} more archived projects`
                      : `Xem thêm ${hiddenArchiveCount} dự án lưu trữ`}
                </span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${
                    showAllArchiveCompact ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

import { lazy, Suspense, useCallback, useEffect, useId, useRef, type ReactNode } from 'react';
import { Sparkles, X } from 'lucide-react';
import { audioEngine } from '../../lib/audioEngine';
import { useLabStore, type SectionId } from '../../store/useLabStore';

const KaiAssistantPanel = lazy(() => import('./KaiAssistantPanel'));

export const OPEN_KAI_EVENT = 'kai:open-assistant';
export const KAI_PANEL_DOM_ID = 'kai-assistant-panel';

// eslint-disable-next-line react-refresh/only-export-components -- Keep the shared event dispatcher beside its listener.
export function dispatchOpenKaiAssistant(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_KAI_EVENT));
  }
}

/**
 * Bioluminescent Kai AI spatial orb emblem matching the KaiLogo signature cyan-indigo orb.
 */
export function KaiOrbEmblem({ className = 'h-7 w-7' }: { className?: string }) {
  const theme = useLabStore((s) => s.theme);
  const uid = useId().replace(/:/g, '');
  const isDark = theme === 'dark';

  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={className} fill="none">
      <defs>
        {isDark ? (
          <>
            <radialGradient id={`kai-orb-core-${uid}`} cx="38%" cy="34%" r="68%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="34%" stopColor="#7DD3FC" />
              <stop offset="72%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </radialGradient>
            <radialGradient id={`kai-orb-aura-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.62" />
              <stop offset="58%" stopColor="#2563EB" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0" />
            </radialGradient>
          </>
        ) : (
          <>
            <radialGradient id={`kai-orb-core-${uid}`} cx="38%" cy="34%" r="68%">
              <stop offset="0%" stopColor="#DBEAFE" />
              <stop offset="34%" stopColor="#3B82F6" />
              <stop offset="72%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </radialGradient>
            <radialGradient id={`kai-orb-aura-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.58" />
              <stop offset="60%" stopColor="#1D4ED8" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0" />
            </radialGradient>
          </>
        )}
      </defs>
      <circle cx="20" cy="20" r="19" fill={`url(#kai-orb-aura-${uid})`} className="kai-orb-halo" />
      <circle
        cx="20"
        cy="20"
        r="12"
        fill={`url(#kai-orb-core-${uid})`}
        stroke={isDark ? '#BAE6FD' : '#93C5FD'}
        strokeOpacity="0.78"
        strokeWidth="1.2"
      />
      <ellipse cx="16.2" cy="15.2" rx="4.2" ry="2.4" transform="rotate(-24 16.2 15.2)" fill="#FFFFFF" fillOpacity="0.62" />
      {/* Minimal spatial visor eyes */}
      <rect x="14.4" y="18.6" width="3.4" height="5.2" rx="1.7" fill="#050A18" fillOpacity="0.88" />
      <rect x="22.2" y="18.6" width="3.4" height="5.2" rx="1.7" fill="#050A18" fillOpacity="0.88" />
      <circle cx="15.7" cy="20.1" r="0.95" fill="#BAE6FD" />
      <circle cx="23.5" cy="20.1" r="0.95" fill="#BAE6FD" />
    </svg>
  );
}

interface KaiAssistantProps {
  /** When `true` (home page with bottom-right Optics pill & mobile bottom nav), docks Kai into the mobile bar below `lg` and sits inline beside Optics on desktop (`>= 1024px`) so it never touches Card 04. */
  liftAboveOptics?: boolean;
  /** Optional inline companion rendered to the right of the desktop Kai button on the same bottom-right row (e.g. `<LabChrome inline />`). */
  desktopDockRight?: ReactNode;
  /** Optional custom jump callback so articles/404 navigate back to home + section cleanly. */
  onJumpSection?: (sectionId: SectionId) => void;
}

export function KaiAssistant({
  liftAboveOptics = true,
  desktopDockRight,
  onJumpSection,
}: KaiAssistantProps) {
  const lang = useLabStore((s) => s.lang);
  const introPhase = useLabStore((s) => s.introPhase);
  const activeSection = useLabStore((s) => s.activeSection);
  const open = useLabStore((s) => s.kaiOpen);
  const thinking = useLabStore((s) => s.kaiThinking);
  const setKaiOpen = useLabStore((s) => s.setKaiOpen);
  const toggleKaiOpen = useLabStore((s) => s.toggleKaiOpen);
  const setKaiThinking = useLabStore((s) => s.setKaiThinking);

  const buttonRef = useRef<HTMLButtonElement>(null);

  const visible = !liftAboveOptics || introPhase === 'dolly' || introPhase === 'done';

  useEffect(() => {
    const onOpen = () => {
      audioEngine.playClickChime(784);
      setKaiOpen(true);
    };
    window.addEventListener(OPEN_KAI_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_KAI_EVENT, onOpen);
  }, [setKaiOpen]);

  const close = useCallback(
    (restoreFocus: boolean) => {
      setKaiOpen(false);
      if (restoreFocus) {
        if (buttonRef.current && buttonRef.current.offsetParent !== null) {
          buttonRef.current.focus();
        } else {
          const docked = document.querySelector<HTMLButtonElement>('[data-kai-docked="true"]');
          docked?.focus();
        }
      }
    },
    [setKaiOpen]
  );

  const label = open
    ? lang === 'en'
      ? 'Close Kai Assistant'
      : 'Đóng trợ lý Kai'
    : lang === 'en'
      ? 'Ask Kai AI'
      : 'Hỏi trợ lý Kai';

  return (
    <>
      {/* On the home route:
          - Compact (< 1024px): Kai docks inside the mobile bottom glass bar (`LeftSpatialNav`).
          - Desktop (>= 1024px): Kai sits on the same `bottom-5` row immediately to the left of the
            OPTICS pill (`gap-3`), clearing Card 04 cleanly at 1024/1280/1440/1920 in both EN and VI.
          On non-home routes (`liftAboveOptics = false`), Kai renders as a standalone bottom-right FAB. */}
      <div
        data-no-hold="true"
        className={`pointer-events-auto fixed right-4 z-40 items-center gap-3 transition-[transform,opacity] duration-700 ease-out sm:right-5 ${
          liftAboveOptics
            ? 'hidden lg:bottom-5 lg:flex'
            : 'flex bottom-[max(1rem,env(safe-area-inset-bottom))] lg:bottom-6'
        } ${visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'}`}
      >
        <button
          ref={buttonRef}
          type="button"
          data-no-hold="true"
          data-kai-trigger="true"
          aria-expanded={open}
          aria-controls={open ? KAI_PANEL_DOM_ID : undefined}
          aria-label={label}
          onClick={() => {
            audioEngine.playClickChime(open ? 523.25 : 783.99);
            toggleKaiOpen();
          }}
          className={`vision-glass group relative flex items-center justify-center rounded-2xl transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 active:scale-95 ${
            liftAboveOptics ? 'h-11 w-11' : 'h-12 w-12 sm:h-[52px] sm:w-[52px]'
          } ${
            thinking
              ? 'border-pearl-cyan shadow-[0_0_26px_-4px_var(--accent-glow-strong)] ring-2 ring-pearl-cyan/40'
              : open
                ? 'border-pearl-cyan/70 shadow-[0_0_24px_-4px_var(--accent-glow-strong)]'
                : 'border-pearl-cyan/35 hover:border-pearl-cyan/70'
          }`}
        >
          {/* Subtle rotating telemetry orbit ring */}
          <span
            aria-hidden="true"
            className="animate-reticle-cw pointer-events-none absolute -inset-1 rounded-[20px] border border-dashed border-pearl-cyan/30"
          />

          {/* Hover Frosted Label Pill */}
          {!open ? (
            <span
              aria-hidden="true"
              className="vision-glass pointer-events-none absolute right-full top-1/2 mr-3 hidden -translate-y-1/2 translate-x-2 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-pearl-cyan opacity-0 transition-[transform,opacity] duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 sm:inline-flex"
            >
              <Sparkles className="h-3 w-3" />
              <span>{lang === 'en' ? 'Ask Kai' : 'Hỏi Kai'}</span>
            </span>
          ) : null}

          {open ? (
            <X className="h-5 w-5 text-pearl-cyan" />
          ) : (
            <KaiOrbEmblem className={liftAboveOptics ? 'h-7 w-7' : 'h-8 w-8 sm:h-9 sm:w-9'} />
          )}

          {/* Luminous AI Badge */}
          <span
            aria-hidden="true"
            className="kai-ai-badge absolute -bottom-1 -right-1 flex h-[17px] min-w-[19px] items-center justify-center rounded-md px-1 font-mono text-[8.5px] font-bold tracking-[0.04em]"
          >
            AI
          </span>
        </button>

        {liftAboveOptics ? desktopDockRight : null}
      </div>

      {/* Rendered outside transformed FAB wrapper so `position: fixed` binds directly to the true viewport! */}
      {open ? (
        <Suspense fallback={null}>
          <KaiAssistantPanel
            id={KAI_PANEL_DOM_ID}
            activeSection={activeSection}
            liftAboveOptics={liftAboveOptics}
            triggerRef={buttonRef}
            onClose={close}
            onThinkingChange={setKaiThinking}
            onJumpSection={onJumpSection}
          />
        </Suspense>
      ) : null}
    </>
  );
}

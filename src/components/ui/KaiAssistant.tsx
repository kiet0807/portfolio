import { lazy, Suspense, useCallback, useEffect, useId, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { audioEngine } from '../../lib/audioEngine';
import { useLabStore, type SectionId } from '../../store/useLabStore';

const KaiAssistantPanel = lazy(() => import('./KaiAssistantPanel'));

export const OPEN_KAI_EVENT = 'kai:open-assistant';

export function dispatchOpenKaiAssistant(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_KAI_EVENT));
  }
}

/**
 * Bioluminescent Kai AI spatial orb emblem matching the KaiLogo signature cyan-indigo orb.
 */
export function KaiOrbEmblem({ className = 'h-7 w-7' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={className} fill="none">
      <defs>
        <radialGradient id={`kai-orb-core-${uid}`} cx="38%" cy="34%" r="68%">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="32%" stopColor="#38BDF8" />
          <stop offset="72%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#4338CA" />
        </radialGradient>
        <radialGradient id={`kai-orb-aura-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.65" />
          <stop offset="60%" stopColor="#818CF8" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#818CF8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="20" cy="20" r="19" fill={`url(#kai-orb-aura-${uid})`} className="kai-orb-halo" />
      <circle
        cx="20"
        cy="20"
        r="12"
        fill={`url(#kai-orb-core-${uid})`}
        stroke="#BAE6FD"
        strokeOpacity="0.7"
        strokeWidth="1.2"
      />
      <ellipse cx="16.2" cy="15.2" rx="4.2" ry="2.4" transform="rotate(-24 16.2 15.2)" fill="#FFFFFF" fillOpacity="0.55" />
      {/* Minimal spatial visor eyes */}
      <rect x="14.4" y="18.6" width="3.4" height="5.2" rx="1.7" fill="#050814" fillOpacity="0.82" />
      <rect x="22.2" y="18.6" width="3.4" height="5.2" rx="1.7" fill="#050814" fillOpacity="0.82" />
      <circle cx="15.7" cy="20.1" r="0.95" fill="#7DD3FC" />
      <circle cx="23.5" cy="20.1" r="0.95" fill="#7DD3FC" />
    </svg>
  );
}

interface KaiAssistantProps {
  /** When `true` (home page with bottom-right Optics pill), lifts FAB cleanly above it. */
  liftAboveOptics?: boolean;
  /** Optional custom jump callback so articles/404 navigate back to home + section cleanly. */
  onJumpSection?: (sectionId: SectionId) => void;
}

export function KaiAssistant({ liftAboveOptics = true, onJumpSection }: KaiAssistantProps) {
  const lang = useLabStore((s) => s.lang);
  const introPhase = useLabStore((s) => s.introPhase);
  const activeSection = useLabStore((s) => s.activeSection);

  const [open, setOpen] = useState(false);
  const [thinking, setThinking] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  const visible = !liftAboveOptics || introPhase === 'dolly' || introPhase === 'done';

  useEffect(() => {
    const onOpen = () => {
      audioEngine.playClickChime(784);
      setOpen(true);
    };
    window.addEventListener(OPEN_KAI_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_KAI_EVENT, onOpen);
  }, []);

  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  }, []);

  const label = open
    ? lang === 'en'
      ? 'Close Kai Assistant'
      : 'Đóng trợ lý Kai'
    : lang === 'en'
      ? 'Ask Kai AI'
      : 'Hỏi trợ lý Kai';

  return (
    <div
      data-no-hold="true"
      className={`pointer-events-auto fixed right-4 z-40 transition-[transform,opacity] duration-700 ease-out sm:right-5 ${
        liftAboveOptics ? 'bottom-[74px] lg:bottom-[76px]' : 'bottom-6'
      } ${visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'}`}
    >
      <button
        ref={buttonRef}
        type="button"
        data-no-hold="true"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={label}
        onClick={() => {
          audioEngine.playClickChime(open ? 523.25 : 783.99);
          setOpen((prev) => !prev);
        }}
        className={`vision-glass group relative flex h-12 w-12 items-center justify-center rounded-2xl transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 active:scale-95 sm:h-[52px] sm:w-[52px] ${
          thinking
            ? 'border-pearl-cyan shadow-[0_0_26px_-4px_rgba(56,189,248,0.7)] ring-2 ring-pearl-cyan/40'
            : open
              ? 'border-pearl-cyan/70 shadow-[0_0_24px_-4px_rgba(56,189,248,0.55)]'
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
          <KaiOrbEmblem className="h-8 w-8 sm:h-9 sm:w-9" />
        )}

        {/* Luminous AI Badge */}
        <span
          aria-hidden="true"
          className="cta-primary absolute -bottom-1 -right-1 flex h-[18px] min-w-[20px] items-center justify-center rounded-md px-1 font-mono text-[9px] font-bold tracking-[0.04em] text-white"
        >
          AI
        </span>
      </button>

      {open ? (
        <Suspense fallback={null}>
          <KaiAssistantPanel
            id={panelId}
            activeSection={activeSection}
            onClose={close}
            onThinkingChange={setThinking}
            onJumpSection={onJumpSection}
          />
        </Suspense>
      ) : null}
    </div>
  );
}

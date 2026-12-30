import { useEffect, useRef, useState } from 'react';
import { Clock, Command, Layers, Moon, RotateCcw, Sun, Volume2, VolumeX, X } from 'lucide-react';
import { oceanAmbience } from '../../audio/oceanAmbience';
import { audioEngine } from '../../lib/audioEngine';
import { DESKTOP_SECTIONS, getOrderedSections, useIsCompactViewport } from '../../lib/sections';
import { scrollToSection, scrollToTop } from '../../lib/smoothScroll';
import {
  subscribeScrollProgress,
  useLabStore,
  type Language,
  type SectionId,
} from '../../store/useLabStore';
import { KAI_PANEL_DOM_ID, KaiOrbEmblem } from './KaiAssistant';
import { KaiLogo } from './KaiLogo';
import { LiveHcmClock } from './LiveHcmClock';
import { MotionToggle } from './MotionToggle';

const SCRAMBLE_GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/';

function ScramblePillLabel({ text, active }: { text: string; active: boolean }) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (!active) {
      setDisplay(text);
      return;
    }

    let frame = 0;
    const totalFrames = 9;
    let rafId = 0;

    const tick = () => {
      frame += 1;
      const revealCount = Math.floor((frame / totalFrames) * text.length);
      let next = '';
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === ' ' || i < revealCount) {
          next += ch;
        } else {
          next += SCRAMBLE_GLYPHS[(frame * 3 + i * 7) % SCRAMBLE_GLYPHS.length];
        }
      }
      setDisplay(next);
      if (frame < totalFrames) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setDisplay(text);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, text]);

  return <span>{display}</span>;
}

/**
 * LeftSpatialNav — Floating Vertical Spatial Glass Dock on Desktop (`>= 1024px`)
 * + Ultra-slim Top-Right Telemetry Readout + Compact Mobile Floating Glass Bottom Bar (`< 1024px`).
 */
interface LeftSpatialNavProps {
  onOpenPalette?: () => void;
  onSwitchLang?: (next: Language) => void;
}

export function LeftSpatialNav({ onOpenPalette, onSwitchLang }: LeftSpatialNavProps) {
  const lang = useLabStore((s) => s.lang);
  const theme = useLabStore((s) => s.theme);
  const activeSection = useLabStore((s) => s.activeSection);
  const audioEnabled = useLabStore((s) => s.audioEnabled);
  const audioStatus = useLabStore((s) => s.audioStatus);
  const audioVolume = useLabStore((s) => s.audioVolume);
  const introPhase = useLabStore((s) => s.introPhase);
  const kaiOpen = useLabStore((s) => s.kaiOpen);
  const kaiThinking = useLabStore((s) => s.kaiThinking);

  const toggleLang = useLabStore((s) => s.toggleLang);
  const toggleTheme = useLabStore((s) => s.toggleTheme);
  const setAudioEnabled = useLabStore((s) => s.setAudioEnabled);
  const setAudioVolume = useLabStore((s) => s.setAudioVolume);
  const replayIntro = useLabStore((s) => s.replayIntro);
  const toggleKaiOpen = useLabStore((s) => s.toggleKaiOpen);

  const isCompact = useIsCompactViewport();
  const compactSections = getOrderedSections(isCompact);

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [audioPopoverOpen, setAudioPopoverOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const holdTimerRef = useRef<number | null>(null);
  const laserBeamRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (kaiOpen) setMobileMenuOpen(false);
  }, [kaiOpen]);

  // Zero-React-re-render GPU scaleY update for the vertical scroll progress laser beam
  useEffect(() => {
    const syncLaser = (progress: number) => {
      if (laserBeamRef.current) {
        const clamped = Math.max(0.06, Math.min(1, progress));
        laserBeamRef.current.style.transform = `scaleY(${clamped.toFixed(4)})`;
      }
    };
    syncLaser(useLabStore.getState().scrollProgress);
    return subscribeScrollProgress(syncLaser);
  }, []);

  const normalizedActive: SectionId = activeSection === 'lab' ? 'studio' : activeSection;
  const activeIndex = Math.max(
    0,
    DESKTOP_SECTIONS.findIndex((s) => s.id === normalizedActive)
  );
  const compactActiveIndex = Math.max(
    0,
    compactSections.findIndex((s) => s.id === normalizedActive)
  );
  const navRevealed = introPhase === 'dolly' || introPhase === 'done';

  const handleJump = (id: SectionId, idx: number) => {
    audioEngine.playClickChime(587 + idx * 45);
    setMobileMenuOpen(false);
    scrollToSection(id);
  };

  const handleToggleTheme = () => {
    audioEngine.playClickChime(theme === 'dark' ? 784 : 523.25);
    toggleTheme();
  };

  const handleToggleLang = () => {
    audioEngine.playClickChime(740);
    if (onSwitchLang) {
      onSwitchLang(lang === 'en' ? 'vi' : 'en');
    } else {
      toggleLang();
    }
  };

  const handleToggleAudio = () => {
    const next = !audioEnabled;
    setAudioEnabled(next);
    audioEngine.setEnabled(next);
  };

  const handleVolumeChange = (nextVol: number) => {
    setAudioVolume(nextVol);
    if (nextVol > 0.01 && !audioEnabled) {
      setAudioEnabled(true);
      audioEngine.setEnabled(true);
    } else if (nextVol <= 0.01 && audioEnabled) {
      setAudioEnabled(false);
      audioEngine.setEnabled(false);
    }
    oceanAmbience.setVolume(nextVol);
  };

  const audioStatusLabel = !audioEnabled
    ? lang === 'en'
      ? 'Muted'
      : 'Đã tắt'
    : audioStatus === 'awaiting-gesture'
      ? lang === 'en'
        ? 'Ready to play'
        : 'Chạm để phát'
      : lang === 'en'
        ? 'Ocean on'
        : 'Đang phát';

  const handleReplayIntro = () => {
    audioEngine.playClickChime(880);
    setMobileMenuOpen(false);
    scrollToTop(true);
    replayIntro();
  };

  const handleLogoPointerDown = () => {
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      handleReplayIntro();
    }, 550);
  };

  const handleLogoPointerUp = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  return (
    <>
      {/* Desktop Top-Right Minimal Spatial Telemetry Bar (anchored at top of Hero so it never overlaps cards on scroll; Command Palette remains globally available via ⌘K / Ctrl+K and both buttons stay keyboard-focusable) */}
      <div
        data-no-hold="true"
        data-top-hud="true"
        className={`pointer-events-auto absolute right-6 top-5 z-30 hidden items-center gap-2 transition-[transform,opacity] duration-700 ease-out lg:flex ${
          navRevealed ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0'
        }`}
      >
        {/* Subtle auto-hiding 1-tap cue ONLY when browser autoplay policy pauses default-ON music */}
        {audioEnabled && audioStatus === 'awaiting-gesture' && (
          <button
            type="button"
            data-no-hold="true"
            onClick={() => oceanAmbience.unlockAndPlay(1.2)}
            className="vision-glass-fixed inline-flex items-center gap-2 rounded-full border-pearl-cyan/40 px-3.5 py-2 text-xs font-medium text-pearl-cyan shadow-[0_0_20px_-6px_var(--accent-glow-strong)] transition-[transform,border-color] hover:scale-[1.02] hover:border-pearl-cyan/70"
          >
            <Volume2 className="h-3.5 w-3.5 animate-pulse-soft" />
            <span>
              {lang === 'en' ? 'Tap anywhere to enable sound' : 'Chạm để bật nhạc nền'}
            </span>
          </button>
        )}

        <div className="vision-glass-fixed inline-flex items-center gap-3 rounded-full px-4 py-2 text-xs font-medium text-pearl-body">
          <span className="inline-flex items-center gap-1.5 text-pearl-ink tabular-nums">
            <Clock className="h-3 w-3 text-pearl-cyan" />
            <span className="text-pearl-body">
              {lang === 'en' ? 'Ho Chi Minh City' : 'TP. Hồ Chí Minh'}
            </span>
            <span className="h-3 w-px bg-pearl-indigo/25" aria-hidden="true" />
            <span className="font-mono text-xs font-semibold tracking-[0.02em] text-pearl-ink tabular-nums">
              <LiveHcmClock /> GMT+7
            </span>
          </span>
        </div>

        {onOpenPalette ? (
          <button
            type="button"
            data-no-hold="true"
            onClick={() => {
              audioEngine.playClickChime(700);
              onOpenPalette();
            }}
            aria-keyshortcuts="Meta+K Control+K"
            aria-label={lang === 'en' ? 'Open Command Palette (Cmd+K)' : 'Mở bảng lệnh (Cmd+K)'}
            title={lang === 'en' ? 'Command Palette (⌘K / Ctrl+K)' : 'Bảng lệnh nhanh (⌘K / Ctrl+K)'}
            className="vision-glass-fixed inline-flex items-center gap-1.5 rounded-full px-3 py-2 font-mono text-xs font-semibold tracking-[0.1em] text-pearl-ink transition-colors hover:border-pearl-cyan/50 hover:text-pearl-cyan"
          >
            <Command className="h-3 w-3 text-pearl-cyan" />
            <span>K</span>
          </button>
        ) : null}

        <button
          type="button"
          data-no-hold="true"
          onClick={handleReplayIntro}
          aria-label={lang === 'en' ? 'Replay Cinematic Intro' : 'Xem lại đoạn mở màn'}
          title={lang === 'en' ? 'Replay Cinematic Intro' : 'Xem lại đoạn mở màn'}
          className="vision-glass-fixed inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-pearl-steel transition-colors hover:text-pearl-cyan"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Intro</span>
        </button>
      </div>

      {/* Desktop Left Vertical Spatial Glass Dock (>= 1024px) */}
      <aside
        aria-label={lang === 'en' ? 'Primary spatial navigation' : 'Điều hướng chính'}
        data-no-hold="true"
        onMouseLeave={() => {
          setHoveredIdx(null);
        }}
        className={`pointer-events-auto fixed left-5 top-1/2 z-40 hidden -translate-y-1/2 transition-[transform,opacity] duration-700 ease-out lg:flex ${
          navRevealed ? 'translate-x-0 opacity-100' : '-translate-x-10 opacity-0'
        }`}
      >
        <div className="vision-glass-fixed vision-nav-dock flex flex-col items-center gap-3 rounded-[30px] px-2.5 py-3.5">
          {/* Top Brand Emblem (Pure SVG KaiLogo · Click = Top · Hold = Replay Intro) */}
          <button
            type="button"
            data-no-hold="true"
            onPointerDown={handleLogoPointerDown}
            onPointerUp={handleLogoPointerUp}
            onPointerLeave={handleLogoPointerUp}
            onClick={() => {
              audioEngine.playClickChime(587.33);
              scrollToTop();
            }}
            aria-label={lang === 'en' ? 'Kai — Scroll to top' : 'Kai — Cuộn lên đầu trang'}
            title={lang === 'en' ? 'Kai — Click for top · Hold to replay intro' : 'Kai — Bấm lên đầu · Giữ xem lại intro'}
            className="group relative flex h-11 w-11 items-center justify-center rounded-2xl transition-transform hover:scale-105 active:scale-95"
          >
            <KaiLogo className="h-[22px] w-auto" />
          </button>

          <div className="h-px w-7 bg-pearl-indigo/20" />

          {/* Center Track: Vertical Track + Glowing Active Bar + 8 Circular Section Nodes */}
          <nav className="relative flex items-center pl-2">
            {/* Vertical Track + Synchronized Active Vertical Bar (#7DD3FC Dark / #1D4ED8 Light) */}
            <div
              aria-hidden="true"
              className="relative mr-2 h-[348px] w-[2.5px] rounded-full bg-pearl-indigo/15"
            >
              <div
                ref={laserBeamRef}
                className="h-full w-full origin-top rounded-full bg-gradient-to-b from-pearl-cyan/45 via-pearl-violet/35 to-transparent will-change-transform"
                style={{ transform: 'scaleY(0.06)' }}
              />
              <div
                className="pointer-events-none absolute left-0 top-0 h-8 w-full rounded-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  transform: `translate3d(0, ${activeIndex * 44 + 4}px, 0)`,
                  backgroundColor: 'var(--nav-bar-color)',
                  boxShadow: 'var(--nav-bar-glow)',
                }}
              />
            </div>

            {/* 8 Nodes Column with Smooth Sliding Active Mirror Circle */}
            <div className="relative flex flex-col gap-1">
              {/* Sliding Active Circular Glass Indicator */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 h-10 w-10 rounded-full border transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  transform: `translate3d(0, ${activeIndex * 44}px, 0)`,
                  borderColor: 'var(--nav-active-border)',
                  background: 'var(--nav-active-bg)',
                  boxShadow: 'var(--nav-active-glow)',
                }}
              />

              {DESKTOP_SECTIONS.map((sec, idx) => {
                const isActive = idx === activeIndex;
                const isNodeHovered = hoveredIdx === idx;
                const sectionName = lang === 'en' ? sec.en : sec.vi;
                const labelText = `${sec.index} ${sectionName}`;

                return (
                  <div key={sec.id} className="relative flex items-center">
                    <button
                      type="button"
                      data-no-hold="true"
                      aria-current={isActive ? 'location' : undefined}
                      aria-label={labelText}
                      onMouseEnter={() => {
                        setHoveredIdx(idx);
                      }}
                      onClick={() => handleJump(sec.id, idx)}
                      style={isActive ? { color: 'var(--nav-active-ink)' } : undefined}
                      className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full font-mono text-xs font-bold tracking-[0.04em] transition-colors ${
                        isActive
                          ? ''
                          : 'text-pearl-steel hover:text-pearl-ink'
                      }`}
                    >
                      {sec.index}
                    </button>

                    {/* Crisp Single-Node Hover Pill Tooltip with Lightweight Scramble Reveal */}
                    <button
                      type="button"
                      tabIndex={-1}
                      data-no-hold="true"
                      onClick={() => handleJump(sec.id, idx)}
                      className={`absolute left-12 z-30 whitespace-nowrap rounded-full border border-pearl-cyan/35 bg-pearl-bg/95 px-3.5 py-1.5 text-xs font-semibold shadow-[0_12px_28px_-6px_rgba(0,0,0,0.45)] transition-[transform,opacity] duration-200 ${
                        isNodeHovered
                          ? 'pointer-events-auto translate-x-0 opacity-100'
                          : 'pointer-events-none -translate-x-2 opacity-0'
                      } ${
                        isActive ? 'text-pearl-cyan' : 'text-pearl-ink'
                      }`}
                    >
                      <span>
                        <span className="font-mono">{sec.index}</span>{' '}
                        <ScramblePillLabel text={sectionName} active={isNodeHovered} />
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </nav>

          <div className="h-px w-7 bg-pearl-indigo/20" />

          {/* Bottom Vertical Quick Controls: Theme (Dark/Light) · Lang (EN/VI) · Audio Wave */}
          <div className="flex flex-col items-center gap-2">
            {/* Theme Switch Button (Obsidian Aurora Dark <-> Luminous Pearl Light) */}
            <button
              type="button"
              data-no-hold="true"
              onClick={handleToggleTheme}
              aria-label={
                lang === 'en'
                  ? theme === 'dark'
                    ? 'Switch to Light Mode'
                    : 'Switch to Dark Mode'
                  : theme === 'dark'
                    ? 'Chuyển giao diện Sáng'
                    : 'Chuyển giao diện Tối'
              }
              title={
                theme === 'dark'
                  ? lang === 'en'
                    ? 'Switch to Light Theme (Luminous Pearl)'
                    : 'Chuyển giao diện Sáng (Luminous Pearl)'
                  : lang === 'en'
                    ? 'Switch to Dark Theme (Abyssal Navy)'
                    : 'Chuyển giao diện Tối (Abyssal Navy)'
              }
              className="vision-chip flex h-9 w-9 items-center justify-center rounded-xl text-pearl-cyan transition-[transform,border-color,color] hover:scale-105 hover:border-pearl-cyan/60"
            >
              {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            {/* EN / VI Toggle */}
            <button
              type="button"
              data-no-hold="true"
              onClick={handleToggleLang}
              aria-label={lang === 'en' ? 'Switch to Vietnamese' : 'Chuyển sang tiếng Anh'}
              title={lang === 'en' ? 'Switch to Vietnamese (VI)' : 'Chuyển sang tiếng Anh (EN)'}
              className="vision-chip flex h-9 w-9 items-center justify-center rounded-xl font-mono text-xs font-bold tracking-[0.06em] text-pearl-ink transition-[transform,border-color,color] hover:scale-105 hover:border-pearl-cyan/60 hover:text-pearl-cyan"
            >
              {lang.toUpperCase()}
            </button>

            <MotionToggle
              className="vision-chip flex h-9 w-9 items-center justify-center rounded-xl text-pearl-steel transition-[transform,border-color,color] hover:scale-105 hover:text-pearl-ink"
              iconClassName="h-3.5 w-3.5"
            />

            {/* Sound Wave Toggle + Compact Hover Volume Capsule */}
            <div
              className="relative flex items-center"
              onMouseEnter={() => setAudioPopoverOpen(true)}
              onMouseLeave={() => setAudioPopoverOpen(false)}
            >
              <button
                type="button"
                data-no-hold="true"
                data-audio-toggle="true"
                onClick={handleToggleAudio}
                aria-pressed={audioEnabled}
                aria-label={
                  !audioEnabled
                    ? lang === 'en'
                      ? 'Enable deep ocean soundscape'
                      : 'Bật nhạc nền đại dương'
                    : audioStatus === 'awaiting-gesture'
                      ? lang === 'en'
                        ? 'Start deep ocean soundscape'
                        : 'Phát nhạc nền đại dương'
                      : lang === 'en'
                        ? 'Mute deep ocean soundscape'
                        : 'Tắt nhạc nền đại dương'
                }
                title={audioStatusLabel}
                className={`vision-chip relative flex h-9 w-9 items-center justify-center rounded-xl transition-[transform,border-color,color] hover:scale-105 ${
                  audioEnabled && audioStatus === 'playing'
                    ? 'border-pearl-cyan/55 text-pearl-cyan shadow-[0_0_14px_var(--accent-glow-soft)]'
                    : 'text-pearl-steel hover:text-pearl-ink'
                }`}
              >
                {audioEnabled ? (
                  audioStatus === 'playing' ? (
                    <span className="flex h-3.5 items-center gap-[2.5px]">
                      <span className="h-3 w-[2px] animate-sound-bar rounded-full bg-pearl-cyan" />
                      <span
                        className="h-3.5 w-[2px] animate-sound-bar rounded-full bg-pearl-indigo"
                        style={{ animationDelay: '180ms' }}
                      />
                      <span
                        className="h-2.5 w-[2px] animate-sound-bar rounded-full bg-pearl-orchid"
                        style={{ animationDelay: '340ms' }}
                      />
                    </span>
                  ) : (
                    /* Honest Paused / Standby Bars while AudioContext awaits first user gesture */
                    <span className="flex h-3.5 items-center gap-[2.5px]">
                      <span className="h-[5px] w-[2px] rounded-full bg-pearl-steel/75" />
                      <span className="h-[5px] w-[2px] rounded-full bg-pearl-steel/75" />
                      <span className="h-[5px] w-[2px] rounded-full bg-pearl-steel/75" />
                    </span>
                  )
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
              </button>

              {/* Compact Floating Volume Popover */}
              <div
                className={`absolute left-9 z-30 pl-3 transition-[transform,opacity] duration-200 ${
                  audioPopoverOpen
                    ? 'pointer-events-auto translate-x-0 opacity-100'
                    : 'pointer-events-none -translate-x-2 opacity-0'
                }`}
              >
                <div className="flex w-44 flex-col gap-2 rounded-2xl border border-pearl-cyan/35 bg-pearl-bg/95 px-3.5 py-2.5 shadow-[0_16px_36px_-8px_rgba(0,0,0,0.6)]">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5 text-pearl-cyan">
                      <Volume2 className="h-3 w-3" />
                      {audioStatusLabel}
                    </span>
                    <span className="font-mono text-pearl-steel tabular-nums">
                      {audioEnabled ? `${Math.round(audioVolume * 100)}%` : '0%'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={audioEnabled ? audioVolume : 0}
                    aria-label={lang === 'en' ? 'Ocean ambience volume' : 'Âm lượng nhạc nền đại dương'}
                    data-no-hold="true"
                    data-audio-toggle="true"
                    onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                    className="pearl-slider w-full"
                    style={{
                      background: `linear-gradient(90deg, var(--slider-fill-start) 0%, var(--slider-fill-end) ${Math.round(
                        (audioEnabled ? audioVolume : 0) * 100
                      )}%, var(--track-bg) ${Math.round((audioEnabled ? audioVolume : 0) * 100)}%)`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile / Tablet Floating Glass Bottom Bar (< 1024px) — Kai AI docked cleanly in bar, all touch targets >= 44px */}
      <div
        data-no-hold="true"
        className={`pointer-events-auto fixed inset-x-2 bottom-[max(0.625rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-xl transition-[transform,opacity] duration-500 sm:inset-x-3 lg:hidden ${
          navRevealed ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
        }`}
      >
        {mobileMenuOpen && (
          <nav
            aria-label={lang === 'en' ? 'Mobile section navigation' : 'Các mục trên trang'}
            className="vision-glass mb-2.5 grid grid-cols-2 gap-1.5 rounded-2xl p-2.5"
          >
            {compactSections.map((sec, idx) => {
              const isActive = idx === compactActiveIndex;
              return (
                <button
                  key={sec.id}
                  type="button"
                  data-no-hold="true"
                  onClick={() => handleJump(sec.id, idx)}
                  className={`flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-pearl-indigo/20 text-pearl-cyan'
                      : 'text-pearl-body hover:bg-pearl-indigo/10 hover:text-pearl-ink'
                  }`}
                >
                  <span className="font-mono opacity-70">{sec.index}</span>
                  <span className="truncate">{lang === 'en' ? sec.en : sec.vi}</span>
                </button>
              );
            })}

            <div className="vision-divider col-span-2 mt-1 grid grid-cols-2 gap-1.5 border-t pt-2">
              <MotionToggle
                showLabel
                className="flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-pearl-body transition-colors hover:bg-pearl-indigo/10 hover:text-pearl-ink"
                iconClassName="h-3.5 w-3.5 shrink-0"
              />
              <button
                type="button"
                data-no-hold="true"
                data-audio-toggle="true"
                onClick={handleToggleAudio}
                aria-pressed={audioEnabled}
                aria-label={
                  audioEnabled
                    ? lang === 'en'
                      ? 'Mute deep ocean soundscape'
                      : 'Tắt nhạc nền đại dương'
                    : lang === 'en'
                      ? 'Enable deep ocean soundscape'
                      : 'Bật nhạc nền đại dương'
                }
                title={audioStatusLabel}
                className={`flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  audioEnabled && audioStatus === 'playing'
                    ? 'bg-pearl-indigo/20 text-pearl-cyan'
                    : 'text-pearl-body hover:bg-pearl-indigo/10 hover:text-pearl-ink'
                }`}
              >
                {audioEnabled ? (
                  audioStatus === 'playing' ? (
                    <span className="flex h-3.5 shrink-0 items-center gap-[2px]">
                      <span className="h-2.5 w-[2px] animate-sound-bar rounded-full bg-pearl-cyan" />
                      <span
                        className="h-3.5 w-[2px] animate-sound-bar rounded-full bg-pearl-indigo"
                        style={{ animationDelay: '160ms' }}
                      />
                    </span>
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 shrink-0 text-pearl-cyan" />
                  )
                ) : (
                  <VolumeX className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="truncate">{audioStatusLabel}</span>
              </button>
            </div>
          </nav>
        )}

        <div className="vision-glass-fixed flex items-center justify-between gap-1.5 rounded-full px-2 py-1.5 sm:gap-2 sm:px-2.5">
          <button
            type="button"
            data-no-hold="true"
            onClick={() => scrollToTop()}
            aria-label={lang === 'en' ? 'Kai — Scroll to top' : 'Kai — Cuộn lên đầu trang'}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full px-1.5"
          >
            <KaiLogo className="h-[18px] w-auto" />
          </button>

          <button
            type="button"
            data-no-hold="true"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={lang === 'en' ? 'Toggle section menu' : 'Mở danh sách mục'}
            className="vision-chip inline-flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-pearl-ink sm:flex-initial sm:px-3.5"
          >
            <Layers className="h-3.5 w-3.5 shrink-0 text-pearl-cyan" />
            <span className="truncate">
              <span className="font-mono text-pearl-cyan">
                {compactSections[compactActiveIndex]?.index}
              </span>{' '}
              {lang === 'en'
                ? compactSections[compactActiveIndex]?.en
                : compactSections[compactActiveIndex]?.vi}
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              data-no-hold="true"
              onClick={handleToggleTheme}
              aria-label={
                theme === 'dark'
                  ? lang === 'en'
                    ? 'Switch to Light Mode'
                    : 'Chuyển giao diện Sáng'
                  : lang === 'en'
                    ? 'Switch to Dark Mode'
                    : 'Chuyển giao diện Tối'
              }
              className="vision-chip flex h-11 w-11 items-center justify-center rounded-full text-pearl-cyan"
            >
              {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <button
              type="button"
              data-no-hold="true"
              onClick={handleToggleLang}
              aria-label={lang === 'en' ? 'Switch to Vietnamese' : 'Chuyển sang tiếng Anh'}
              className="vision-chip flex h-11 w-11 items-center justify-center rounded-full font-mono text-xs font-bold text-pearl-ink"
            >
              {lang.toUpperCase()}
            </button>
            <button
              type="button"
              data-no-hold="true"
              data-kai-trigger="true"
              data-kai-docked="true"
              aria-expanded={kaiOpen}
              aria-controls={kaiOpen ? KAI_PANEL_DOM_ID : undefined}
              aria-label={
                kaiOpen
                  ? lang === 'en'
                    ? 'Close Kai Assistant'
                    : 'Đóng trợ lý Kai'
                  : lang === 'en'
                    ? 'Ask Kai AI'
                    : 'Hỏi trợ lý Kai'
              }
              onClick={() => {
                audioEngine.playClickChime(kaiOpen ? 523.25 : 783.99);
                setMobileMenuOpen(false);
                toggleKaiOpen();
              }}
              className={`vision-chip relative flex h-11 w-11 items-center justify-center rounded-full transition-[border-color,box-shadow] ${
                kaiThinking
                  ? 'border-pearl-cyan shadow-[0_0_18px_-3px_var(--accent-glow-strong)] ring-2 ring-pearl-cyan/40'
                  : kaiOpen
                    ? 'border-pearl-cyan/75 shadow-[0_0_16px_-3px_var(--accent-glow-strong)]'
                    : 'border-pearl-cyan/40'
              }`}
            >
              {kaiOpen ? (
                <X className="h-4 w-4 text-pearl-cyan" />
              ) : (
                <KaiOrbEmblem className="h-7 w-7" />
              )}
              <span
                aria-hidden="true"
                className="kai-ai-badge absolute -bottom-0.5 -right-0.5 flex h-[15px] min-w-[17px] items-center justify-center rounded px-0.5 font-mono text-[8px] font-bold leading-none"
              >
                AI
              </span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

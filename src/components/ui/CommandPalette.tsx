import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  BookOpen,
  Check,
  Compass,
  Copy,
  FileDown,
  Github,
  Globe,
  Languages,
  Linkedin,
  Mail,
  Moon,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ARTICLES, articlePath } from '../../content/articles';
import { PORTFOLIO_DATA } from '../../data/portfolioData';
import { audioEngine } from '../../lib/audioEngine';
import { setMotionPaused, useMotionPaused } from '../../lib/motion';
import { navigateTo } from '../../lib/router';
import { matchesQuery } from '../../lib/search';
import { getOrderedSections, useIsCompactViewport } from '../../lib/sections';
import { scrollToSection, scrollToTop } from '../../lib/smoothScroll';
import {
  CRYSTAL_PRESET_LIST,
  useLabStore,
  type CrystalPresetId,
  type Language,
  type SectionId,
} from '../../store/useLabStore';
import { dispatchOpenKaiAssistant } from './KaiAssistant';

type GroupId = 'navigate' | 'spatial' | 'actions' | 'links';

interface PaletteCommand {
  id: string;
  group: GroupId;
  label: string;
  hint?: string;
  keywords?: string;
  keepOpen?: boolean;
  icon: 'nav' | 'article' | 'optics' | 'audio' | 'ai' | 'theme' | 'lang' | 'copy' | 'cv' | 'mail' | 'github' | 'linkedin' | 'link' | 'replay';
  run: () => void;
}

const GROUP_ORDER: readonly GroupId[] = ['navigate', 'spatial', 'actions', 'links'];

const GROUP_LABELS: Record<GroupId, Record<Language, string>> = {
  navigate: { en: 'Navigate & Reading', vi: 'Điều hướng & Bài viết' },
  spatial: { en: '3D Ocean, Optics & AI', vi: 'Không gian 3D, Quang học & AI' },
  actions: { en: 'Quick Actions', vi: 'Thao tác nhanh' },
  links: { en: 'Profiles & Live Work', vi: 'Liên kết & Sản phẩm' },
};

function CommandIcon({ kind }: { kind: PaletteCommand['icon'] }) {
  const cls = 'h-4 w-4 shrink-0 text-pearl-cyan';
  switch (kind) {
    case 'nav':
      return <Compass className={cls} />;
    case 'article':
      return <BookOpen className={cls} />;
    case 'optics':
    case 'ai':
      return <Sparkles className={cls} />;
    case 'audio':
      return <Volume2 className={cls} />;
    case 'theme':
      return <Moon className={cls} />;
    case 'lang':
      return <Languages className={cls} />;
    case 'copy':
      return <Copy className={cls} />;
    case 'cv':
      return <FileDown className={cls} />;
    case 'mail':
      return <Mail className={cls} />;
    case 'github':
      return <Github className={cls} />;
    case 'linkedin':
      return <Linkedin className={cls} />;
    case 'replay':
      return <RotateCcw className={cls} />;
    default:
      return <Globe className={cls} />;
  }
}

interface CommandPaletteProps {
  onClose: () => void;
  isOnHome: boolean;
  onSwitchLang: (next: Language) => void;
}

export default function CommandPalette({
  onClose,
  isOnHome,
  onSwitchLang,
}: CommandPaletteProps) {
  const lang = useLabStore((s) => s.lang);
  const theme = useLabStore((s) => s.theme);
  const audioEnabled = useLabStore((s) => s.audioEnabled);
  const motionPaused = useMotionPaused();
  const audioStatus = useLabStore((s) => s.audioStatus);
  const activePreset = useLabStore((s) => s.labParams.colorPreset);

  const toggleTheme = useLabStore((s) => s.toggleTheme);
  const setAudioEnabled = useLabStore((s) => s.setAudioEnabled);
  const setColorPreset = useLabStore((s) => s.setColorPreset);
  const replayIntro = useLabStore((s) => s.replayIntro);

  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const [copied, setCopied] = useState(false);
  const isCompact = useIsCompactViewport();

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onGlobalKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [onClose]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(onClose, 1000);
    return () => window.clearTimeout(timer);
  }, [copied, onClose]);

  const data = PORTFOLIO_DATA[lang];

  const jumpToSection = (sectionId: SectionId) => {
    if (isOnHome) {
      if (sectionId === 'hero') scrollToTop();
      else scrollToSection(sectionId);
    } else {
      navigateTo(sectionId === 'hero' ? `/${lang}` : `/${lang}#${sectionId}`);
    }
  };

  const commands = useMemo<PaletteCommand[]>(() => {
    const otherLang: Language = lang === 'en' ? 'vi' : 'en';
    const sectionMeta: Record<SectionId, { en: string; vi: string; kw: string }> = {
      hero: { en: 'Hero & Overview', vi: 'Mở đầu & Tổng quan', kw: 'home top hero' },
      about: { en: 'About & Principles', vi: 'Hồ sơ & Nguyên tắc', kw: 'about bio principles' },
      ai: { en: 'AI-First Workflow', vi: 'Quy trình AI', kw: 'ai workflow claude agents' },
      works: {
        en: 'Selected Works & Archive',
        vi: 'Dự án tiêu biểu & Lưu trữ',
        kw: 'projects works onflow taiga seek miniclass song duyen oms connect',
      },
      studio: { en: 'Interactive Ocean Lab', vi: 'Phòng Lab Đại Dương 3D', kw: '3d lab optics shader studio' },
      lab: { en: 'Interactive Ocean Lab', vi: 'Phòng Lab Đại Dương 3D', kw: '3d lab optics shader studio' },
      career: { en: 'Career Timeline & Skills', vi: 'Kinh nghiệm & Kỹ năng', kw: 'experience career skills resume' },
      writing: { en: 'Writing & Endorsements', vi: 'Bài viết & Nhận xét', kw: 'writing blog article notes' },
      contact: { en: 'Contact', vi: 'Liên hệ', kw: 'contact email cv hire' },
    };
    const sections = getOrderedSections(isCompact).map((sec) => ({
      id: sec.id,
      num: sec.index,
      ...sectionMeta[sec.id],
    }));

    return [
      ...sections.map(
        (sec): PaletteCommand => ({
          id: `sec-${sec.id}`,
          group: 'navigate',
          label: lang === 'en' ? sec.en : sec.vi,
          hint: sec.num,
          keywords: sec.kw,
          icon: 'nav',
          run: () => jumpToSection(sec.id),
        })
      ),
      ...ARTICLES.map(
        (article): PaletteCommand => ({
          id: `art-${article.slug}`,
          group: 'navigate',
          label: article.title[lang],
          hint: `${article.minutes[lang]}m`,
          keywords: `${article.tags.join(' ')} article blog writing bai viet`,
          icon: 'article',
          run: () => navigateTo(articlePath(lang, article.slug)),
        })
      ),
      {
        id: 'open-kai',
        group: 'spatial',
        label: lang === 'en' ? 'Ask Kai AI Assistant' : 'Mở trợ lý AI Kai',
        hint: 'AI',
        keywords: 'chat bot assistant kai gemini ask hoi tro ly',
        icon: 'ai',
        run: () => dispatchOpenKaiAssistant(),
      },
      ...CRYSTAL_PRESET_LIST.map(
        (preset): PaletteCommand => ({
          id: `preset-${preset.id}`,
          group: 'spatial',
          label:
            lang === 'en'
              ? `Optics Preset: ${preset.label}`
              : `Quang học 3D: ${preset.label}`,
          hint: activePreset === preset.id ? '●' : '3D',
          keywords: `optics preset crystal color ${preset.label} ${preset.shortLabel}`,
          icon: 'optics',
          keepOpen: true,
          run: () => {
            audioEngine.playClickChime(720);
            setColorPreset(preset.id as CrystalPresetId);
          },
        })
      ),
      {
        id: 'toggle-motion',
        group: 'spatial',
        label:
          lang === 'en'
            ? motionPaused
              ? 'Resume Motion'
              : 'Pause Motion'
            : motionPaused
              ? 'Bật lại chuyển động'
              : 'Tạm dừng chuyển động',
        hint: motionPaused ? 'OFF' : 'ON',
        keywords: 'motion animation pause reduce chuyen dong dung',
        icon: 'optics',
        keepOpen: true,
        run: () => setMotionPaused(!motionPaused),
      },
      {
        id: 'toggle-audio',
        group: 'spatial',
        label:
          lang === 'en'
            ? audioEnabled
              ? 'Mute Deep Ocean Music'
              : 'Enable Deep Ocean Music'
            : audioEnabled
              ? 'Tắt nhạc nền đại dương'
              : 'Bật nhạc nền đại dương',
        hint: audioEnabled ? (audioStatus === 'awaiting-gesture' ? 'READY' : 'ON') : 'OFF',
        keywords: 'audio music sound ocean mute am thanh nhac',
        icon: 'audio',
        keepOpen: true,
        run: () => {
          const next = !audioEnabled;
          setAudioEnabled(next);
          audioEngine.setEnabled(next);
        },
      },
      ...(isOnHome
        ? [
            {
              id: 'replay-intro',
              group: 'spatial' as const,
              label: lang === 'en' ? 'Replay Cinematic Intro' : 'Xem lại đoạn mở màn',
              hint: '3D',
              keywords: 'intro replay animation mo man',
              icon: 'replay' as const,
              run: () => {
                scrollToTop(true);
                replayIntro();
              },
            },
          ]
        : []),
      {
        id: 'toggle-theme',
        group: 'actions',
        label:
          lang === 'en'
            ? theme === 'dark'
              ? 'Switch to Light Mode (Luminous Pearl)'
              : 'Switch to Dark Mode (Abyssal Navy)'
            : theme === 'dark'
              ? 'Chuyển giao diện Sáng (Luminous Pearl)'
              : 'Chuyển giao diện Tối (Abyssal Navy)',
        hint: theme === 'dark' ? 'LIGHT' : 'DARK',
        keywords: 'theme dark light mode giao dien sang toi',
        icon: 'theme',
        keepOpen: true,
        run: () => {
          audioEngine.playClickChime(theme === 'dark' ? 784 : 523.25);
          toggleTheme();
        },
      },
      {
        id: 'switch-lang',
        group: 'actions',
        label:
          lang === 'en' ? 'Switch Language to Vietnamese' : 'Chuyển ngôn ngữ sang Tiếng Anh',
        hint: otherLang.toUpperCase(),
        keywords: 'language english vietnamese ngon ngu tieng viet tieng anh',
        icon: 'lang',
        run: () => onSwitchLang(otherLang),
      },
      {
        id: 'copy-email',
        group: 'actions',
        label: copied
          ? data.contact.copiedEmail
          : lang === 'en'
            ? 'Copy Email Address'
            : 'Sao chép địa chỉ Email',
        hint: data.contact.email,
        keywords: 'email copy mail contact sao chep',
        icon: 'copy',
        keepOpen: true,
        run: () => {
          void navigator.clipboard.writeText(data.contact.email).then(
            () => setCopied(true),
            () => undefined
          );
        },
      },
      {
        id: 'download-cv',
        group: 'actions',
        label: `${data.contact.cvLabel} (${lang.toUpperCase()})`,
        hint: 'PDF',
        keywords: 'cv resume pdf download tai cv',
        icon: 'cv',
        run: () => window.open(data.contact.cvUrl, '_blank', 'noopener,noreferrer'),
      },
      {
        id: 'send-email',
        group: 'links',
        label: lang === 'en' ? 'Compose Email' : 'Gửi Email trực tiếp',
        hint: data.contact.email,
        keywords: 'mail email contact',
        icon: 'mail',
        run: () => window.location.assign(`mailto:${data.contact.email}`),
      },
      ...data.contact.socials.map(
        (social): PaletteCommand => ({
          id: `social-${social.label}`,
          group: 'links',
          label: social.label,
          hint: social.handle,
          keywords: `${social.label} ${social.handle} social profile`,
          icon: social.label === 'GitHub' ? 'github' : 'linkedin',
          run: () => window.open(social.href, '_blank', 'noopener,noreferrer'),
        })
      ),
      {
        id: 'live-taiga',
        group: 'links',
        label: 'Taiga MCP — Live Product Page',
        hint: 'taiga.kaidev.io.vn',
        keywords: 'taiga mcp open source demo',
        icon: 'link',
        run: () => window.open('https://taiga.kaidev.io.vn', '_blank', 'noopener,noreferrer'),
      },
      {
        id: 'live-bakery',
        group: 'links',
        label: "Kai's Bakery — Real-time 3D Demo",
        hint: 'bakery.kaidev.io.vn',
        keywords: 'bakery 3d r3f demo',
        icon: 'link',
        run: () => window.open('https://bakery.kaidev.io.vn', '_blank', 'noopener,noreferrer'),
      },
    ];
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Keep the command list stable across renders during scroll navigation.
  }, [
    lang,
    theme,
    motionPaused,
    audioEnabled,
    audioStatus,
    activePreset,
    copied,
    isOnHome,
    isCompact,
    data,
    setColorPreset,
    setAudioEnabled,
    replayIntro,
    toggleTheme,
    onSwitchLang,
  ]);

  const visible = useMemo(
    () =>
      GROUP_ORDER.flatMap((group) =>
        commands.filter(
          (cmd) =>
            cmd.group === group &&
            matchesQuery(query, `${cmd.label} ${cmd.keywords ?? ''} ${GROUP_LABELS[group][lang]}`)
        )
      ),
    [commands, query, lang]
  );

  const active = Math.min(cursor, Math.max(0, visible.length - 1));

  useEffect(() => {
    const selectedEl = listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    selectedEl?.scrollIntoView({ block: 'nearest' });
  }, [active, query]);

  const execute = (cmd: PaletteCommand) => {
    audioEngine.playClickChime(740);
    if (cmd.keepOpen) {
      cmd.run();
      return;
    }
    onClose();
    window.setTimeout(cmd.run, 20);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const last = visible.length - 1;
    if (last < 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setCursor(active >= last ? 0 : active + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setCursor(active <= 0 ? last : active - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setCursor(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setCursor(last);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const cmd = visible[active];
      if (cmd) execute(cmd);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'en' ? 'Command Palette' : 'Bảng lệnh nhanh'}
      data-no-hold="true"
      data-lenis-prevent
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[12vh] md:backdrop-blur-md"
    >
      <div className="vision-glass animate-phrase-in flex max-h-[72vh] w-full max-w-xl flex-col overflow-hidden rounded-[26px] border-pearl-cyan/35 shadow-[0_32px_80px_-14px_rgba(0,0,0,0.72),0_0_32px_-10px_var(--accent-glow-soft)]">
        {/* Search Input Strip */}
        <div className="vision-divider flex items-center gap-3 border-b px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-pearl-cyan" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              lang === 'en'
                ? 'Type a section, article, or command…'
                : 'Nhập mục, bài viết hoặc lệnh nhanh…'
            }
            className="min-w-0 flex-1 bg-transparent text-[16px] text-pearl-ink outline-none placeholder:text-pearl-steel sm:text-sm"
          />
          <button
            type="button"
            onClick={onClose}
            className="vision-chip rounded-lg px-2 py-0.5 font-mono text-xs font-semibold text-pearl-steel hover:border-pearl-cyan/50 hover:text-pearl-cyan"
          >
            ESC
          </button>
        </div>

        {/* Scrollable Command Results */}
        <ul
          ref={listRef}
          role="listbox"
          data-lenis-prevent
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2.5"
        >
          {visible.flatMap((cmd, idx) => {
            const selected = idx === active;
            const prevGroup = visible[idx - 1]?.group;
            const itemNode = (
              <li
                key={cmd.id}
                role="option"
                aria-selected={selected}
                onMouseDown={(e) => e.preventDefault()}
                onPointerMove={() => setCursor(idx)}
                onClick={() => execute(cmd)}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-colors ${
                  selected
                    ? 'border-pearl-cyan/45 bg-pearl-indigo/15 text-pearl-ink'
                    : 'border-transparent text-pearl-body hover:text-pearl-ink'
                }`}
              >
                {cmd.id === 'copy-email' && copied ? (
                  <Check className="h-4 w-4 shrink-0 text-pearl-cyan" />
                ) : cmd.id === 'toggle-theme' ? (
                  theme === 'dark' ? (
                    <Sun className="h-4 w-4 shrink-0 text-pearl-cyan" />
                  ) : (
                    <Moon className="h-4 w-4 shrink-0 text-pearl-cyan" />
                  )
                ) : cmd.id === 'toggle-audio' && !audioEnabled ? (
                  <VolumeX className="h-4 w-4 shrink-0 text-pearl-steel" />
                ) : (
                  <CommandIcon kind={cmd.icon} />
                )}
                <span className="min-w-0 flex-1 truncate font-medium">{cmd.label}</span>
                {cmd.hint ? (
                  <span className="max-w-[40%] shrink-0 truncate font-mono text-xs text-pearl-steel">
                    {cmd.hint}
                  </span>
                ) : null}
              </li>
            );

            if (prevGroup === cmd.group) return [itemNode];
            return [
              <li
                key={`hdr-${cmd.group}`}
                role="presentation"
                className={`px-3 pb-1.5 pt-2 text-xs font-semibold text-pearl-cyan/85 ${
                  idx > 0 ? 'mt-2' : ''
                }`}
              >
                {GROUP_LABELS[cmd.group][lang]}
              </li>,
              itemNode,
            ];
          })}

          {visible.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-pearl-steel">
              {lang === 'en' ? 'No matching commands.' : 'Không tìm thấy lệnh phù hợp.'}
            </li>
          ) : null}
        </ul>

        {/* Footer Shortcuts Legend */}
        <div className="vision-divider flex items-center justify-between border-t px-4 py-2.5 text-xs text-pearl-steel">
          <div className="flex items-center gap-4">
            <span>
              <span className="font-mono">↑↓</span> {lang === 'en' ? 'navigate' : 'di chuyển'}
            </span>
            <span>
              <span className="font-mono">↵</span> {lang === 'en' ? 'select' : 'chọn'}
            </span>
            <span>
              <span className="font-mono">ESC</span> {lang === 'en' ? 'close' : 'đóng'}
            </span>
          </div>
          <span className="font-mono text-pearl-cyan">⌘K / Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}

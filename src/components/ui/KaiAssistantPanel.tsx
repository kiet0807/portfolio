import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Send, Sparkles, X } from 'lucide-react';
import { PORTFOLIO_DATA } from '../../data/portfolioData';
import { audioEngine } from '../../lib/audioEngine';
import { scrollToSection } from '../../lib/smoothScroll';
import { useLabStore, type Language, type SectionId } from '../../store/useLabStore';
import { KaiOrbEmblem } from './KaiAssistant';

const CHAT_URL = '/api/chat';
const MAX_CHARS = 400;
const MAX_TURNS = 10;

let availabilityPromise: Promise<boolean> | null = null;
function checkAiAvailable(): Promise<boolean> {
  availabilityPromise ??= fetch(CHAT_URL)
    .then((res) => (res.ok ? (res.json() as Promise<{ ai?: unknown }>) : null))
    .then((data) => data?.ai === true)
    .catch(() => false);
  return availabilityPromise;
}

interface QuickTopic {
  readonly id: string;
  readonly section: SectionId;
  readonly question: Record<Language, string>;
  readonly answer: (lang: Language) => string;
}

const QUICK_TOPICS: readonly QuickTopic[] = [
  {
    id: 'role',
    section: 'career',
    question: {
      en: 'What does Kiet do now?',
      vi: 'Kiệt đang làm gì?',
    },
    answer: (lang) => {
      const data = PORTFOLIO_DATA[lang];
      const current = data.about.experience[0];
      return lang === 'en'
        ? `Kiet is a ${data.hero.title} at ${current?.company ?? 'Onflow Fulfillment'}. ${current?.context ?? ''}`
        : `Kiệt là ${data.hero.title} tại ${current?.company ?? 'Onflow Fulfillment'}. ${current?.context ?? ''}`;
    },
  },
  {
    id: 'stack',
    section: 'career',
    question: {
      en: 'What is his main stack?',
      vi: 'Công nghệ chính là gì?',
    },
    answer: (lang) =>
      lang === 'en'
        ? 'Day to day: React, TypeScript, Vite, TanStack Query, Vitest, and AI coding agents with CI guardrails. The full matrix with years of experience is in the Career & Skills section.'
        : 'Hằng ngày: React, TypeScript, Vite, TanStack Query, Vitest và quy trình AI coding agent có kiểm soát CI. Danh sách đầy đủ kèm số năm sử dụng nằm ở mục Kinh nghiệm & Kỹ năng.',
  },
  {
    id: 'ai',
    section: 'ai',
    question: {
      en: 'How does he work with AI?',
      vi: 'Kiệt dùng AI thế nào?',
    },
    answer: (lang) => PORTFOLIO_DATA[lang].about.aiWorkflow.intro,
  },
  {
    id: 'projects',
    section: 'works',
    question: {
      en: 'Which projects should I see?',
      vi: 'Nên xem dự án nào?',
    },
    answer: (lang) => {
      const names = PORTFOLIO_DATA[lang].works.featured.map((p) => p.name).join(', ');
      return lang === 'en'
        ? `Start with ${names}. Each case study includes role, production metrics, and architecture highlights.`
        : `Hãy bắt đầu với ${names}. Mỗi thẻ đều có vai trò, số liệu thực tế và công nghệ sử dụng.`;
    },
  },
  {
    id: 'contact',
    section: 'contact',
    question: {
      en: 'How can I reach him?',
      vi: 'Liên hệ bằng cách nào?',
    },
    answer: (lang) => {
      const email = PORTFOLIO_DATA[lang].contact.email;
      return lang === 'en'
        ? `Email ${email}. The Contact section also has his downloadable EN/VI CV PDFs, LinkedIn, and GitHub.`
        : `Gửi email tới ${email}. Mục Liên hệ còn có file CV (EN/VI), LinkedIn và GitHub.`;
    },
  },
];

interface ChatEntry {
  readonly id: number;
  readonly role: 'user' | 'bot';
  readonly text: string;
  readonly topic?: string;
  readonly section?: SectionId;
  readonly ai?: boolean;
}

interface KaiAssistantPanelProps {
  id: string;
  activeSection: SectionId;
  onClose: (restoreFocus: boolean) => void;
  onThinkingChange: (thinking: boolean) => void;
  onJumpSection?: (sectionId: SectionId) => void;
}

export default function KaiAssistantPanel({
  id,
  activeSection,
  onClose,
  onThinkingChange,
  onJumpSection,
}: KaiAssistantPanelProps) {
  const lang = useLabStore((s) => s.lang);
  const email = PORTFOLIO_DATA[lang].contact.email;

  const [entries, setEntries] = useState<readonly ChatEntry[]>([]);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const [ai, setAi] = useState<boolean | null>(null);
  const [more, setMore] = useState({ left: false, right: true });

  const nextId = useRef(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLUListElement>(null);
  const requestRef = useRef<AbortController | null>(null);

  const addEntry = useCallback((entry: Omit<ChatEntry, 'id'>) => {
    nextId.current += 1;
    setEntries((prev) => [...prev, { ...entry, id: nextId.current }]);
  }, []);

  useEffect(() => {
    let mounted = true;
    void checkAiAvailable().then((enabled) => {
      if (mounted) setAi(enabled);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    onThinkingChange(pending);
    return () => onThinkingChange(false);
  }, [pending, onThinkingChange]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose(true);
    };
    const onPointerDown = (event: PointerEvent) => {
      const wrapper = rootRef.current?.parentElement;
      if (wrapper && event.target instanceof Node && !wrapper.contains(event.target)) {
        onClose(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
      requestRef.current?.abort();
    };
  }, [onClose]);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [entries, pending]);

  // Smooth wheel + overflow measurement for horizontal topic chips
  useEffect(() => {
    const row = chipsRef.current;
    if (!row) return;
    const measure = () => {
      const left = row.scrollLeft > 4;
      const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 4;
      setMore((cur) => (cur.left === left && cur.right === right ? cur : { left, right }));
    };
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX) || row.scrollWidth <= row.clientWidth) {
        return;
      }
      event.preventDefault();
      row.scrollLeft += event.deltaY;
    };
    measure();
    row.addEventListener('scroll', measure, { passive: true });
    row.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', measure);
    return () => {
      row.removeEventListener('scroll', measure);
      row.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', measure);
    };
  }, [lang]);

  const scrollChips = (dir: -1 | 1) => {
    const row = chipsRef.current;
    if (!row) return;
    row.scrollBy({ left: dir * row.clientWidth * 0.65, behavior: 'smooth' });
  };

  const handleJump = (section: SectionId) => {
    audioEngine.playClickChime(680);
    onClose(false);
    if (onJumpSection) {
      onJumpSection(section);
    } else {
      scrollToSection(section);
    }
  };

  const askTopic = (topic: QuickTopic) => {
    audioEngine.playHoverChime(2);
    addEntry({ role: 'user', text: topic.question[lang] });
    addEntry({
      role: 'bot',
      text: topic.answer(lang),
      topic: topic.id,
      section: topic.section,
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const question = draft.trim();
    if (!question || pending) return;

    const history = [...entries, { role: 'user' as const, text: question }]
      .slice(-MAX_TURNS)
      .map((item) => ({ role: item.role, text: item.text.slice(0, MAX_CHARS) }));

    addEntry({ role: 'user', text: question });
    setDraft('');
    setPending(true);

    const controller = new AbortController();
    requestRef.current = controller;

    try {
      const response = await fetch(CHAT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang, messages: history }),
        signal: controller.signal,
      });
      const data = (await response.json().catch(() => null)) as { reply?: unknown } | null;

      if (response.ok && typeof data?.reply === 'string' && data.reply.trim() !== '') {
        audioEngine.playClickChime(880);
        addEntry({ role: 'bot', text: data.reply, ai: true });
      } else {
        const msg =
          response.status === 429
            ? lang === 'en'
              ? "I've answered quite a few questions recently. Please try again later, or use the quick topics below."
              : 'Tôi đã trả lời khá nhiều câu hỏi rồi. Bạn vui lòng thử lại sau, hoặc dùng các câu hỏi gợi ý bên dưới.'
            : lang === 'en'
              ? `I couldn't answer that right now. Try the quick topics below, or email ${email}.`
              : `Tôi chưa trả lời được câu này lúc này. Bạn thử các câu hỏi gợi ý bên dưới, hoặc gửi email tới ${email}.`;
        addEntry({ role: 'bot', text: msg });
      }
    } catch {
      if (!controller.signal.aborted) {
        addEntry({
          role: 'bot',
          text:
            lang === 'en'
              ? `Connection interrupted. Try the quick topics below, or email ${email}.`
              : `Kết nối bị gián đoạn. Bạn thử các câu hỏi gợi ý bên dưới, hoặc gửi email tới ${email}.`,
        });
      }
    } finally {
      if (!controller.signal.aborted) setPending(false);
    }
  };

  const greetingText = useMemo(() => {
    if (ai) {
      return lang === 'en'
        ? "Hi, I'm Kai, Kiet's AI assistant. Pick a quick topic or type any question about his work, stack, or experience."
        : 'Chào bạn, tôi là Kai, trợ lý AI của Kiệt. Bạn có thể chọn nhanh một chủ đề hoặc gõ câu hỏi về kinh nghiệm, dự án của Kiệt nhé.';
    }
    return lang === 'en'
      ? "Hi, I'm Kai, Kiet's portfolio guide. Pick a quick topic below and I'll summarize and guide you right to that section."
      : 'Chào bạn, tôi là Kai, trợ lý hướng dẫn hồ sơ của Kiệt. Hãy chọn một chủ đề bên dưới, tôi sẽ tóm tắt và dẫn bạn đến đúng mục nhé.';
  }, [ai, lang]);

  return (
    <div
      ref={rootRef}
      id={id}
      role="dialog"
      aria-label={lang === 'en' ? 'Kai AI Assistant' : 'Trợ lý AI Kai'}
      data-no-hold="true"
      data-lenis-prevent
      className="vision-glass animate-phrase-in absolute bottom-full right-0 mb-3.5 flex max-h-[min(35rem,calc(100dvh-9rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-[28px] border-pearl-cyan/35 shadow-[0_28px_72px_-12px_rgba(0,0,0,0.68),0_0_28px_-8px_rgba(56,189,248,0.28)]"
    >
      {/* Top VisionOS Glass Header */}
      <div className="vision-divider flex items-center gap-3 border-b px-4 py-3.5">
        <div className="vision-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-pearl-cyan/35">
          <KaiOrbEmblem className="h-8 w-8" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="font-display text-sm font-bold text-pearl-ink">Kai</p>
            <span className="vision-chip inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-pearl-cyan">
              <Sparkles className="h-2.5 w-2.5" />
              {ai ? 'GEMINI AI' : lang === 'en' ? 'GUIDE' : 'TRỢ LÝ'}
            </span>
            <span className="hidden rounded-md bg-pearl-indigo/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-pearl-steel sm:inline">
              #{activeSection}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-pearl-steel">
            {lang === 'en' ? "Kiet's spatial portfolio assistant" : 'Trợ lý hồ sơ của Kiệt Nguyễn'}
          </p>
        </div>

        <button
          type="button"
          data-no-hold="true"
          onClick={() => onClose(true)}
          aria-label={lang === 'en' ? 'Close Kai' : 'Đóng Kai'}
          className="vision-chip flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-pearl-steel hover:border-pearl-cyan/50 hover:text-pearl-cyan"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Conversation Feed */}
      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        data-lenis-prevent
        className="flex min-h-[13.5rem] flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-4 py-4 text-[13.5px] leading-relaxed"
      >
        <div className="vision-tile max-w-[90%] rounded-2xl rounded-tl-md px-3.5 py-2.5 text-pearl-body">
          {greetingText}
        </div>

        {entries.map((entry) =>
          entry.role === 'user' ? (
            <div
              key={entry.id}
              className="cta-primary max-w-[85%] self-end rounded-2xl rounded-tr-md px-3.5 py-2.5 text-[13.5px] font-medium text-white"
            >
              {entry.text}
            </div>
          ) : (
            <div
              key={entry.id}
              className="vision-tile max-w-[90%] rounded-2xl rounded-tl-md px-3.5 py-2.5 text-pearl-body"
            >
              <p className="whitespace-pre-line">{entry.text}</p>
              {entry.section ? (
                <button
                  type="button"
                  data-no-hold="true"
                  onClick={() => handleJump(entry.section!)}
                  className="mt-2 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-pearl-cyan transition-colors hover:underline"
                >
                  <span>{lang === 'en' ? 'Take me there' : 'Đưa tôi tới đó'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          )
        )}

        {pending ? (
          <div className="vision-tile inline-flex w-fit items-center gap-1.5 rounded-2xl rounded-tl-md px-4 py-3">
            <span className="sr-only">
              {lang === 'en' ? 'Kai is thinking' : 'Kai đang trả lời'}
            </span>
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                aria-hidden="true"
                style={{ animationDelay: `${dot * 160}ms` }}
                className="h-1.5 w-1.5 animate-pulse rounded-full bg-pearl-cyan"
              />
            ))}
          </div>
        ) : null}
      </div>

      {/* Bottom Quick-Topic Chips & Optional Live Gemini Input */}
      <div className="vision-divider relative border-t px-4 pb-3.5 pt-3">
        {more.left ? (
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => scrollChips(-1)}
            className="vision-glass absolute left-2 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full text-pearl-cyan"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        ) : null}
        {more.right ? (
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => scrollChips(1)}
            className="vision-glass absolute right-2 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full text-pearl-cyan"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        ) : null}

        <ul
          ref={chipsRef}
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pr-10 [scrollbar-width:none]"
        >
          {QUICK_TOPICS.map((topic) => (
            <li key={topic.id} className="shrink-0">
              <button
                type="button"
                data-no-hold="true"
                onClick={() => askTopic(topic)}
                className="vision-chip rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap text-pearl-ink hover:border-pearl-cyan/60 hover:text-pearl-cyan"
              >
                {topic.question[lang]}
              </button>
            </li>
          ))}
        </ul>

        {ai ? (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-3 flex items-center gap-2">
            <label htmlFor={`${id}-input`} className="sr-only">
              {lang === 'en' ? 'Ask Kai about Kiet' : 'Hỏi Kai về Kiệt'}
            </label>
            <input
              id={`${id}-input`}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={MAX_CHARS}
              autoComplete="off"
              enterKeyHint="send"
              placeholder={lang === 'en' ? 'Ask Kai about Kiet…' : 'Hỏi Kai về Kiệt…'}
              className="vision-tile h-10 min-w-0 flex-1 rounded-full px-4 text-sm text-pearl-ink outline-none placeholder:text-pearl-steel focus:border-pearl-cyan/60"
            />
            <button
              type="submit"
              disabled={pending || draft.trim() === ''}
              aria-label={lang === 'en' ? 'Send message' : 'Gửi câu hỏi'}
              className="cta-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-full disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        ) : null}

        <p className="mt-2.5 text-[11px] leading-snug text-pearl-steel">
          {ai
            ? lang === 'en'
              ? 'Typed questions are answered by Google Gemini using this portfolio. Avoid sharing private info.'
              : 'Câu hỏi bạn gõ được gửi tới Google Gemini dựa trên nội dung trang này. Không nhập thông tin riêng tư.'
            : lang === 'en'
              ? 'Instant answers from this portfolio. No data leaves your browser.'
              : 'Câu trả lời tức thì từ nội dung trang. Không gửi dữ liệu ra ngoài.'}
        </p>
      </div>
    </div>
  );
}

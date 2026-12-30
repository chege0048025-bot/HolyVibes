import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Info,
  Loader2,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { StudentTier } from '../types/holyVibe';
import { getOfflineStudyGuideReply } from '../utils/offlineStudyGuides';

interface StudyMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  references?: string[];
  createdAt: string;
}

interface BibleStudyCompanionViewProps {
  tier: StudentTier;
  onOpenInReader: (bookName: string, chapter: number) => void;
}

const STORAGE_KEY = 'holy_vibe_selah_study_history_v1';

const SUGGESTED_QUESTIONS = [
  'Explain Psalm 23 simply and how it applies to stress today.',
  'Who was Ruth and why is her story in Jesus’ family tree?',
  'What is the core message of the Book of James?',
  'Explain the Parable of the Prodigal Son and its historical context.',
  'What does Romans 8:28 actually mean—and what does it NOT mean?',
  'How do I build a consistent daily prayer habit as a busy student?',
  'How are the Old Testament and New Testament connected?',
  'Compare the perspectives Christians hold on Sabbath rest.',
];

function parseReaderLink(ref: string): { book: string; chapter: number } | null {
  const m = ref.trim().match(/^([1-3]\s+)?([A-Za-z]+)\s+(\d+)/);
  if (!m) return null;
  const bookRaw = `${m[1] ?? ''}${m[2]}`.trim();
  const normalized = bookRaw === 'Psalm' ? 'Psalms' : bookRaw;
  const chapter = Number(m[3]);
  if (!chapter || chapter < 1) return null;
  return { book: normalized, chapter };
}

function loadHistory(): StudyMessage[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as StudyMessage[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function BibleStudyCompanionView({ tier, onOpenInReader }: BibleStudyCompanionViewProps) {
  const [messages, setMessages] = useState<StudyMessage[]>(() => loadHistory());
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [aiStatus, setAiStatus] = useState<'checking' | 'ready' | 'unavailable'>('checking');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setAiStatus(data?.aiConfigured ? 'ready' : 'unavailable');
      })
      .catch(() => {
        if (active) setAiStatus('unavailable');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // Ignore storage errors gracefully.
    }
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  const askQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (question.length < 3 || loading) return;

    setErrorBanner('');
    const userMsg: StudyMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: question,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    if (aiStatus === 'unavailable') {
      const offline = getOfflineStudyGuideReply(question, tier);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: offline.answer,
          references: offline.references,
          createdAt: new Date().toISOString(),
        },
      ]);
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/bible-study', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          tier,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 503) setAiStatus('unavailable');
        const offline = getOfflineStudyGuideReply(question, tier);
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: offline.answer,
            references: offline.references,
            createdAt: new Date().toISOString(),
          },
        ]);
        return;
      }

      const reply: StudyMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: String(data?.answer ?? ''),
        references: Array.isArray(data?.references) ? data.references : [],
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, reply]);
      setAiStatus('ready');
    } catch {
      const offline = getOfflineStudyGuideReply(question, tier);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: offline.answer,
          references: offline.references,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = () => {
    setMessages([]);
    setErrorBanner('');
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-[28px] border border-[#EEE5F2] dark:border-white/10 bg-gradient-to-br from-[#3D1478] via-[#7515E8] to-[#D62BEA] p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5 text-[#F5BD43]" />
              HolyVibe AI Bible Study Companion
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold">Ask Selah</h2>
            <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
              Explore Scripture references, historical context, parables, and life applications grounded thoughtfully in the Bible.
            </p>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={clearHistory}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Chat
            </button>
          )}
        </div>
      </div>

      {/* Honest Offline Study Guides Banner */}
      {aiStatus === 'unavailable' && (
        <div className="rounded-[20px] border border-[#7515E8]/20 dark:border-[#C79BFF]/25 bg-[#F5EEFF] dark:bg-[#23183A] p-3.5 flex items-start gap-2.5 text-xs text-[#4B168D] dark:text-[#E7D8FF]">
          <BookOpen className="w-4 h-4 shrink-0 mt-0.5 text-[#7515E8] dark:text-[#C79BFF]" />
          <p className="leading-relaxed">
            <strong>Offline Study Guides Active</strong> — Ask Selah answers using HolyVibe&apos;s built-in, Scripture-grounded study guides anytime, even without internet or an API key.
          </p>
        </div>
      )}

      {/* Study Conversation Area */}
      <div className="rounded-[26px] border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 sm:p-5 space-y-4 min-h-[280px] max-h-[480px] overflow-y-auto">
          {messages.length === 0 ? (
            <div className="space-y-4">
              <div className="text-center space-y-1 py-2">
                <p className="font-display text-base font-extrabold text-[#171321] dark:text-white">
                  What would you like to study today?
                </p>
                <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">
                  Tap any starter prompt below or write your own Bible question.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void askQuestion(q)}
                    className="text-left rounded-2xl border border-[#EEE5F2] dark:border-white/10 bg-[#FAF7FD] dark:bg-white/5 hover:border-[#7515E8]/45 hover:bg-[#F3E8FF] dark:hover:bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-[#3C334B] dark:text-[#E2D8F0] transition cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] sm:max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2 ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA] text-white rounded-br-md'
                      : 'bg-[#F8F4FC] dark:bg-white/6 border border-[#EEE5F2] dark:border-white/10 text-[#2E263B] dark:text-[#EAE1F6] rounded-bl-md'
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.text}</p>
                  {msg.references && msg.references.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1.5 border-t border-[#E6DAF2] dark:border-white/10">
                      {msg.references.map((ref) => {
                        const target = parseReaderLink(ref);
                        return (
                          <button
                            key={ref}
                            type="button"
                            onClick={() => target && onOpenInReader(target.book, target.chapter)}
                            className="inline-flex items-center gap-1 rounded-full bg-white dark:bg-[#1B142C] border border-[#DFCFF0] dark:border-white/15 px-2.5 py-0.5 text-[11px] font-bold text-[#7515E8] dark:text-[#D8B4FE] hover:bg-[#F3E8FF] cursor-pointer"
                          >
                            <BookOpen className="w-3 h-3" />
                            {ref}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex items-center gap-2 text-xs font-semibold text-[#7515E8] dark:text-[#D8B4FE] px-1">
              <Loader2 className="w-4 h-4 animate-spin" />
              Selah is searching Scripture context…
            </div>
          )}

          {errorBanner && (
            <div className="rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorBanner}</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askQuestion(input);
          }}
          className="border-t border-[#EEE5F2] dark:border-white/10 bg-[#FCF9FE] dark:bg-[#161024] p-3 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about any verse, story, or theme..."
            aria-label="Ask Selah a Bible study question"
            className="flex-1 rounded-2xl border border-[#E5D7F0] dark:border-white/12 bg-white dark:bg-[#1F1733] px-3.5 py-2.5 text-sm text-[#171321] dark:text-white placeholder:text-[#968CA5] focus:outline-none focus:ring-2 focus:ring-[#7515E8]/40"
          />
          <button
            type="submit"
            disabled={loading || input.trim().length < 3}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#7515E8] to-[#D62BEA] px-4 py-2.5 text-sm font-bold text-white shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Ask</span>
          </button>
        </form>
      </div>

      {/* Responsible Study Disclaimer */}
      <div className="rounded-2xl border border-[#EEE5F2] dark:border-white/8 bg-[#FAF7FD] dark:bg-white/4 px-3.5 py-2.5 flex items-start gap-2 text-[11px] text-[#6D637D] dark:text-[#B8ADC9]">
        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#7515E8] dark:text-[#C79BFF]" />
        <p>
          Ask Selah is a digital Bible study assistant—not God, not an infallible authority, and not a substitute for Scripture itself, your local church, or a trusted pastor/mentor.
        </p>
      </div>
    </div>
  );
}

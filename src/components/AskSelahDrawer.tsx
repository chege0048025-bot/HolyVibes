import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Compass,
  HelpCircle,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { TIER_LIST } from '../data/content';
import type { StudentTier } from '../types/holyVibe';
import { getOfflineVerseStudyNotes } from '../utils/offlineStudyGuides';

interface StudyNotes {
  meaning: string;
  context: string;
  reflectionQuestion: string;
}

interface FollowUpMessage {
  id: string;
  role: 'user' | 'selah';
  text: string;
}

interface AskSelahDrawerProps {
  open: boolean;
  book: string;
  chapter: number;
  verseNumber: number;
  verseText: string;
  tier: StudentTier;
  onClose: () => void;
}

export function AskSelahDrawer({
  open,
  book,
  chapter,
  verseNumber,
  verseText,
  tier,
  onClose,
}: AskSelahDrawerProps) {
  const tierMeta = TIER_LIST.find((t) => t.id === tier) ?? TIER_LIST[1];
  const reference = `${book} ${chapter}:${verseNumber}`;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState<StudyNotes | null>(null);
  const [messages, setMessages] = useState<FollowUpMessage[]>([]);
  const [followUpInput, setFollowUpInput] = useState('');
  const [askingFollowUp, setAskingFollowUp] = useState(false);
  const [followUpError, setFollowUpError] = useState('');

  const lastLoadedKeyRef = useRef<string>('');
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const loadStudyNotes = useCallback(
    async (force = false) => {
      if (!book || !verseText) return;
      const key = `${book}-${chapter}-${verseNumber}-${tier}`;
      if (!force && lastLoadedKeyRef.current === key && (notes || error)) {
        return;
      }
      lastLoadedKeyRef.current = key;
      setLoading(true);
      setError('');
      setNotes(null);
      setMessages([]);
      setFollowUpError('');

      try {
        const res = await fetch('/api/explain-verse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            book,
            chapter,
            verseNumber,
            verseText,
            tier,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setNotes(getOfflineVerseStudyNotes(book, chapter, verseNumber, verseText, tier));
          return;
        }
        setNotes({
          meaning: String(data.meaning || ''),
          context: String(data.context || ''),
          reflectionQuestion: String(data.reflectionQuestion || ''),
        });
      } catch {
        setNotes(getOfflineVerseStudyNotes(book, chapter, verseNumber, verseText, tier));
      } finally {
        setLoading(false);
      }
    },
    [book, chapter, verseNumber, verseText, tier, notes, error]
  );

  useEffect(() => {
    if (open) {
      void loadStudyNotes(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, book, chapter, verseNumber, tier]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, askingFollowUp]);

  const handleAskFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = followUpInput.trim();
    if (!trimmed || askingFollowUp) return;

    setFollowUpInput('');
    setFollowUpError('');
    const userMsg: FollowUpMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setAskingFollowUp(true);

    try {
      const res = await fetch('/api/explain-verse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          book,
          chapter,
          verseNumber,
          verseText,
          tier,
          followUpQuestion: trimmed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const offline = getOfflineVerseStudyNotes(book, chapter, verseNumber, verseText, tier, trimmed);
        setMessages((prev) => [
          ...prev,
          {
            id: `s-${Date.now()}`,
            role: 'selah',
            text: offline.answer || offline.meaning,
          },
        ]);
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `s-${Date.now()}`,
          role: 'selah',
          text: String(data.answer || 'Let us reflect further on this passage together.'),
        },
      ]);
    } catch {
      const offline = getOfflineVerseStudyNotes(book, chapter, verseNumber, verseText, tier, trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `s-${Date.now()}`,
          role: 'selah',
          text: offline.answer || offline.meaning,
        },
      ]);
    } finally {
      setAskingFollowUp(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`Ask Selah about ${reference}`}
            className="w-full max-w-md h-full bg-[#FFF9F6] dark:bg-[#110C1D] border-l border-[#EEE5F2] dark:border-white/12 shadow-2xl flex flex-col"
          >
            {/* Header */}
            <header className="px-5 py-4 border-b border-[#EEE5F2] dark:border-white/10 flex items-center justify-between gap-3 shrink-0 bg-white/85 dark:bg-[#1B142C]/85 backdrop-blur-md">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[13px] bg-gradient-to-br from-[#7515E8] to-[#D62BEA] text-white shadow-sm">
                  <Sparkles className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-extrabold text-[#171321] dark:text-white truncate">
                    Ask Selah AI
                  </h2>
                  <p className="text-xs text-[#7515E8] dark:text-[#C79BFF] font-medium truncate">
                    {reference} · {tierMeta.name} ({tierMeta.translation})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Ask Selah drawer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
              {/* Selected Verse card */}
              <div className="rounded-[22px] border border-[#E6D7F3] dark:border-[#7515E8]/35 bg-[#F5EEFF] dark:bg-[#7515E8]/16 p-4 space-y-1.5">
                <p className="text-xs font-bold text-[#7515E8] dark:text-[#D4B3FF]">
                  Selected Verse · {reference}
                </p>
                <blockquote className="font-scripture text-base leading-relaxed text-[#171321] dark:text-[#F8F4FF]">
                  “{verseText}”
                </blockquote>
              </div>

              {loading && (
                <div className="rounded-[22px] border border-[#EEE5F2] dark:border-white/10 bg-white dark:bg-[#1B142C] p-6 text-center space-y-3">
                  <Loader2 className="h-6 w-6 animate-spin text-[#7515E8] mx-auto" />
                  <p className="text-sm font-semibold text-[#171321] dark:text-white">
                    Selah is preparing your study notes...
                  </p>
                  <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">
                    Tailoring meaning and historical context for {tierMeta.name}
                  </p>
                </div>
              )}

              {error && !loading && (
                <div className="rounded-[22px] border border-[#F5BD43]/45 bg-[#FFF7DF] dark:bg-[#F5BD43]/12 p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="h-5 w-5 text-[#C27803] dark:text-[#FFD97D] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-[#784A00] dark:text-[#FFE39F]">
                        Live AI study notes unavailable
                      </p>
                      <p className="text-xs leading-relaxed text-[#784A00]/90 dark:text-[#FFE39F]/85">
                        {error}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void loadStudyNotes(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F5BD43]/25 px-3.5 py-1.5 text-xs font-bold text-[#784A00] dark:text-[#FFE39F] hover:bg-[#F5BD43]/35 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Try Again
                  </button>
                </div>
              )}

              {notes && !loading && (
                <div className="space-y-3.5">
                  <section className="rounded-[22px] bg-white dark:bg-[#1B142C] border border-[#EEE5F2] dark:border-white/10 p-4 space-y-1.5">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#FF8A32] flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5" />
                      Plain-English Meaning
                    </h3>
                    <p className="text-sm leading-relaxed text-[#2C233A] dark:text-[#EFE9F9]">
                      {notes.meaning}
                    </p>
                  </section>

                  <section className="rounded-[22px] bg-white dark:bg-[#1B142C] border border-[#EEE5F2] dark:border-white/10 p-4 space-y-1.5">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#7515E8] dark:text-[#C79BFF] flex items-center gap-1.5">
                      <Compass className="h-3.5 w-3.5" />
                      Historical & Cultural Context
                    </h3>
                    <p className="text-sm leading-relaxed text-[#2C233A] dark:text-[#EFE9F9]">
                      {notes.context}
                    </p>
                  </section>

                  <section className="rounded-[22px] bg-[#E8FBF3] dark:bg-[#10B981]/14 border border-[#10B981]/30 p-4 space-y-1.5">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#067A55] dark:text-[#6EE7B7] flex items-center gap-1.5">
                      <HelpCircle className="h-3.5 w-3.5" />
                      Reflect Today
                    </h3>
                    <p className="text-sm font-medium leading-relaxed text-[#064E3B] dark:text-[#D1FAE5]">
                      {notes.reflectionQuestion}
                    </p>
                  </section>
                </div>
              )}

              {/* Follow-up conversation thread */}
              {messages.length > 0 && (
                <div className="pt-2 space-y-2.5 border-t border-[#EEE5F2] dark:border-white/10">
                  <p className="text-xs font-bold text-[#777180] dark:text-[#B8ADC9]">
                    Follow-Up Study Chat
                  </p>
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-[18px] px-4 py-2.5 text-sm leading-relaxed ${
                        m.role === 'user'
                          ? 'ml-8 hv-gradient-purple text-white'
                          : 'mr-6 bg-white dark:bg-[#1B142C] border border-[#EEE5F2] dark:border-white/10 text-[#171321] dark:text-[#F4EEFF]'
                      }`}
                    >
                      {m.text}
                    </div>
                  ))}
                  {askingFollowUp && (
                    <div className="mr-6 rounded-[18px] bg-white dark:bg-[#1B142C] border border-[#EEE5F2] dark:border-white/10 px-4 py-2.5 text-xs text-[#777180] dark:text-[#B8ADC9] flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#7515E8]" />
                      Selah is thinking...
                    </div>
                  )}
                </div>
              )}

              {followUpError && (
                <p className="text-xs text-[#FF8A32]">{followUpError}</p>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Follow-up input */}
            <form
              onSubmit={(e) => void handleAskFollowUp(e)}
              className="p-4 border-t border-[#EEE5F2] dark:border-white/10 bg-white/90 dark:bg-[#1B142C]/90 flex items-center gap-2 shrink-0"
            >
              <label htmlFor="selah-followup-input" className="sr-only">
                Ask a follow-up question about {reference}
              </label>
              <input
                id="selah-followup-input"
                type="text"
                value={followUpInput}
                onChange={(e) => setFollowUpInput(e.target.value)}
                placeholder={`Ask a follow-up about ${reference}...`}
                maxLength={350}
                className="flex-1 rounded-full border border-[#E6D7F3] dark:border-white/15 bg-[#F5EEFF]/55 dark:bg-[#110C1D] px-4 py-2.5 text-sm text-[#171321] dark:text-white placeholder:text-[#9689A8] focus:outline-none focus:ring-2 focus:ring-[#7515E8]"
              />
              <button
                type="submit"
                disabled={askingFollowUp || !followUpInput.trim()}
                aria-label="Send follow-up question"
                className="hv-gradient-purple inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white hover:opacity-95 transition-all disabled:opacity-50 cursor-pointer"
              >
                {askingFollowUp ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </form>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

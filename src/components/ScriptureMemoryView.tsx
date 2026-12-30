import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  Puzzle,
  Repeat2,
  RotateCcw,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  maskVerseWords,
  matchesMemoryWord,
  MEMORY_VERSES,
  type MemoryVerse,
} from '../data/memoryVerses';
import type { MemoryReviewRecord } from '../types/holyVibe';
import {
  checkArrangedOrder,
  computeMemoryStats,
  isVerseDueForReview,
  scrambleChunks,
  splitVerseForArrange,
  type MemoryRating,
} from '../utils/memoryLab';

type LabMode = 'cards' | 'missing' | 'recall' | 'arrange';

interface ScriptureMemoryViewProps {
  memorizedIds: string[];
  reviewRecords?: Record<string, MemoryReviewRecord>;
  dailyGoal?: number;
  onRateVerse?: (verseId: string, rating: MemoryRating) => void;
  onChangeDailyGoal?: (goal: number) => void;
  onToggleMemorized: (verseId: string, reference: string) => void;
  onCelebrate: () => void;
}

const HIDE_LEVELS: readonly { value: 0 | 25 | 50 | 75 | 100; label: string }[] = [
  { value: 0, label: 'Read' },
  { value: 25, label: '25%' },
  { value: 50, label: '50%' },
  { value: 75, label: '75%' },
  { value: 100, label: 'All' },
];

export function ScriptureMemoryView({
  memorizedIds,
  reviewRecords = {},
  dailyGoal = 2,
  onRateVerse,
  onChangeDailyGoal,
  onToggleMemorized,
  onCelebrate,
}: ScriptureMemoryViewProps) {
  const [selectedVerseId, setSelectedVerseId] = useState<string>(MEMORY_VERSES[0].id);
  const [labMode, setLabMode] = useState<LabMode>('cards');
  const [cardFlipped, setCardFlipped] = useState(false);
  const [hideLevel, setHideLevel] = useState<0 | 25 | 50 | 75 | 100>(25);
  const [revealedIndices, setRevealedIndices] = useState<number[]>([]);
  const [fillMode, setFillMode] = useState(true);
  const [guesses, setGuesses] = useState<Record<number, string>>({});
  const [recallInput, setRecallInput] = useState('');
  const [arrangePicked, setArrangePicked] = useState<number[]>([]);
  const [arrangeSeed, setArrangeSeed] = useState(1);
  const [repeatCount, setRepeatCount] = useState(0);

  const verse: MemoryVerse =
    MEMORY_VERSES.find((v) => v.id === selectedVerseId) ?? MEMORY_VERSES[0];

  const isMemorized = memorizedIds.includes(verse.id);
  const currentRecord = reviewRecords[verse.id];
  const stats = useMemo(
    () => computeMemoryStats(reviewRecords, MEMORY_VERSES.length),
    [reviewRecords]
  );

  const tokens = useMemo(
    () => maskVerseWords(verse.text, labMode === 'recall' ? 100 : hideLevel),
    [verse.text, hideLevel, labMode]
  );
  const hiddenTokens = tokens.filter((t) => t.isHidden);

  const solvedCount = useMemo(() => {
    return hiddenTokens.filter(
      (t) =>
        revealedIndices.includes(t.index) ||
        (fillMode && matchesMemoryWord(guesses[t.index] || '', t.cleanWord))
    ).length;
  }, [fillMode, guesses, hiddenTokens, revealedIndices]);

  const expectedChunks = useMemo(() => splitVerseForArrange(verse.text), [verse.text]);
  const scrambledPool = useMemo(
    () =>
      scrambleChunks(
        expectedChunks,
        arrangeSeed + verse.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
      ),
    [expectedChunks, arrangeSeed, verse.id]
  );
  const pickedChunks = arrangePicked.map((i) => scrambledPool[i]);
  const arrangeComplete = arrangePicked.length === expectedChunks.length;
  const arrangeCorrect = arrangeComplete && checkArrangedOrder(expectedChunks, pickedChunks);

  const recallAccuracy = useMemo(() => {
    if (!recallInput.trim()) return 0;
    const expectedWords = verse.text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter(Boolean);
    const typedWords = recallInput
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter(Boolean);
    if (expectedWords.length === 0) return 0;
    let hits = 0;
    expectedWords.forEach((word, idx) => {
      if (typedWords[idx] === word || (idx < typedWords.length && typedWords.includes(word))) {
        hits += 1;
      }
    });
    return Math.min(100, Math.round((hits / expectedWords.length) * 100));
  }, [recallInput, verse.text]);

  const progressPct = Math.round((memorizedIds.length / Math.max(1, MEMORY_VERSES.length)) * 100);

  const handleSelectVerse = (id: string) => {
    setSelectedVerseId(id);
    setCardFlipped(false);
    setRevealedIndices([]);
    setGuesses({});
    setRecallInput('');
    setArrangePicked([]);
    setRepeatCount(0);
  };

  const handleChangeHideLevel = (level: 0 | 25 | 50 | 75 | 100) => {
    setHideLevel(level);
    setRevealedIndices([]);
    setGuesses({});
  };

  const handleRate = (rating: MemoryRating) => {
    if (onRateVerse) {
      onRateVerse(verse.id, rating);
    }
    if (rating === 'easy' && !isMemorized) {
      onCelebrate();
      onToggleMemorized(verse.id, verse.reference);
    }
  };

  return (
    <div className="space-y-5">
      {/* Mastery Progress Header */}
      <section className="rounded-[28px] hv-gradient-hero text-white p-6 sm:p-7 shadow-[0_20px_42px_-16px_rgba(117,21,232,0.45)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#F5BD43] inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Scripture Memory Lab · Spaced Repetition
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold">
              Hide God’s Word in Your Heart
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-white/82">
              Flashcards, missing words, free recall, and verse arranging with gentle review scheduling.
            </p>
          </div>
          <div className="flex items-center gap-4 tabular-nums">
            <div className="text-right">
              <p className="font-display text-2xl font-extrabold text-white">
                {stats.accuracyPct}%
              </p>
              <p className="text-[11px] text-white/75">Accuracy</p>
            </div>
            <div className="text-right">
              <p className="font-display text-3xl font-extrabold text-[#F5BD43]">
                {memorizedIds.length}/{MEMORY_VERSES.length}
              </p>
              <p className="text-[11px] text-white/75">{stats.dueCount} due today</p>
            </div>
          </div>
        </div>

        <div className="h-2.5 w-full rounded-full bg-white/18 overflow-hidden">
          <motion.div
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="h-full rounded-full bg-gradient-to-r from-[#F5BD43] via-[#FF8A32] to-[#6EE7B7]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <Target className="h-3.5 w-3.5 text-[#FDE68A]" />
            <span>Daily goal:</span>
            {[1, 2, 3, 5].map((goal) => (
              <button
                key={goal}
                type="button"
                onClick={() => onChangeDailyGoal?.(goal)}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold cursor-pointer ${
                  dailyGoal === goal
                    ? 'bg-white text-[#4B168D]'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                {goal}/day
              </button>
            ))}
          </div>
          {currentRecord && (
            <span className="text-[11px] text-white/80">
              Next review in {currentRecord.intervalDays}d · {currentRecord.attemptCount} reviews
            </span>
          )}
        </div>
      </section>

      {/* Main Lab */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-8 rounded-[28px] hv-card p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-[#7515E8] dark:text-[#C79BFF]">
                {verse.theme} · {verse.translation} · <span className="capitalize">{verse.difficulty}</span>
              </p>
              <h3 className="mt-0.5 font-display text-2xl font-extrabold text-[#171321] dark:text-white">
                {verse.reference}
              </h3>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!isMemorized) onCelebrate();
                onToggleMemorized(verse.id, verse.reference);
              }}
              aria-pressed={isMemorized}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                isMemorized
                  ? 'bg-[#10B981] text-white shadow-sm'
                  : 'bg-[#F5EEFF] dark:bg-white/10 text-[#4B168D] dark:text-[#E9D5FF] hover:bg-[#7515E8] hover:text-white'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {isMemorized ? 'Memorised' : 'Mark Memorised (+35 XP)'}
            </button>
          </div>

          {/* 4 Mode Switcher */}
          <div className="flex flex-wrap gap-2 pb-3 border-b border-[#EEE5F2] dark:border-white/10">
            {(
              [
                { id: 'cards', label: 'Memory Cards', icon: Layers },
                { id: 'missing', label: 'Missing Word', icon: EyeOff },
                { id: 'recall', label: 'Recall', icon: Repeat2 },
                { id: 'arrange', label: 'Arrange Verse', icon: Puzzle },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setLabMode(m.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer border ${
                    labMode === m.id
                      ? 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA] text-white border-transparent'
                      : 'bg-[#FAF6FD] dark:bg-white/5 border-[#EEE5F2] dark:border-white/10 text-[#6B617A] dark:text-[#C8BCDC]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* Mode 1: Flashcard */}
          {labMode === 'cards' && (
            <button
              type="button"
              onClick={() => setCardFlipped((f) => !f)}
              className="w-full min-h-[210px] rounded-[24px] hv-gradient-pastel border border-[#E6D7F5] dark:border-white/12 p-7 text-center flex flex-col items-center justify-center gap-3 cursor-pointer transition-transform active:scale-[0.99]"
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#7515E8] dark:text-[#F5BD43]">
                {cardFlipped ? 'Tap to hide verse' : 'Tap card to reveal verse'}
              </span>
              {cardFlipped ? (
                <p className="font-scripture text-lg sm:text-xl leading-relaxed text-[#171321] dark:text-white">
                  “{verse.text}”
                </p>
              ) : (
                <div className="space-y-1.5">
                  <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#171321] dark:text-white">
                    {verse.reference}
                  </p>
                  <p className="text-xs text-[#6B617A] dark:text-[#C8BCDC]">
                    Try reciting it aloud before flipping!
                  </p>
                </div>
              )}
            </button>
          )}

          {/* Mode 2: Missing Word */}
          {labMode === 'missing' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-full border border-[#EEE5F2] dark:border-white/10 bg-[#FAF6FD] dark:bg-[#140E22] p-1 gap-0.5">
                  {HIDE_LEVELS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleChangeHideLevel(opt.value)}
                      className={`rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer ${
                        hideLevel === opt.value
                          ? 'bg-[#7515E8] text-white'
                          : 'text-[#777180] dark:text-[#B8ADC9]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFillMode((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border cursor-pointer ${
                      fillMode
                        ? 'border-[#D62BEA] bg-[#FCE8F6] dark:bg-[#D62BEA]/20 text-[#9D174D] dark:text-[#F5D0FE]'
                        : 'border-[#EEE5F2] dark:border-white/12 text-[#6B617A] dark:text-[#C8BCDC]'
                    }`}
                  >
                    {fillMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {fillMode ? 'Type Mode' : 'Tap Reveal'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRevealedIndices([]);
                      setGuesses({});
                    }}
                    aria-label="Reset blanks"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#EEE5F2] dark:border-white/12 text-[#777180] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="rounded-[24px] bg-[#FAF6FD] dark:bg-[#140E22] border border-[#EEE5F2] dark:border-white/10 p-5 sm:p-6">
                <p className="font-scripture text-lg sm:text-xl leading-[2.25] text-[#171321] dark:text-[#F8F4FF] flex flex-wrap gap-x-1.5 gap-y-2 items-baseline">
                  {tokens.map((tok) => {
                    if (!tok.isHidden) return <span key={tok.index}>{tok.raw}</span>;
                    const isRevealed = revealedIndices.includes(tok.index);
                    const guessVal = guesses[tok.index] || '';
                    const isCorrect = matchesMemoryWord(guessVal, tok.cleanWord);
                    if (fillMode && !isRevealed) {
                      return (
                        <span key={tok.index} className="inline-flex items-baseline gap-0.5">
                          <input
                            type="text"
                            value={guessVal}
                            onChange={(e) =>
                              setGuesses((prev) => ({ ...prev, [tok.index]: e.target.value }))
                            }
                            aria-label={`Missing word ${tok.index + 1}`}
                            style={{ width: `${Math.max(4, tok.cleanWord.length + 1)}ch` }}
                            className={`rounded-lg border px-1.5 py-0.5 text-center font-sans text-sm font-bold outline-none ${
                              isCorrect
                                ? 'border-[#10B981] bg-[#E9FBF3] dark:bg-[#143328] text-[#047857] dark:text-[#6EE7B7]'
                                : 'border-[#C4B5FD] dark:border-white/25 bg-white dark:bg-[#1F1733] text-[#171321] dark:text-white'
                            }`}
                          />
                          {tok.trailingPunctuation && <span>{tok.trailingPunctuation}</span>}
                        </span>
                      );
                    }
                    return (
                      <button
                        key={tok.index}
                        type="button"
                        onClick={() =>
                          setRevealedIndices((prev) =>
                            prev.includes(tok.index)
                              ? prev.filter((i) => i !== tok.index)
                              : [...prev, tok.index]
                          )
                        }
                        className={`rounded-lg px-2 py-0.5 font-sans text-sm font-bold border cursor-pointer ${
                          isRevealed
                            ? 'bg-[#E9FBF3] dark:bg-[#143328]/70 border-[#10B981]/50 text-[#047857] dark:text-[#6EE7B7]'
                            : 'bg-[#EADBFB] dark:bg-[#7515E8]/35 border-[#C4B5FD] text-transparent select-none'
                        }`}
                      >
                        {tok.cleanWord}
                        {tok.trailingPunctuation}
                      </button>
                    );
                  })}
                </p>
              </div>
              {hiddenTokens.length > 0 && (
                <p className="text-xs font-bold tabular-nums text-[#7515E8] dark:text-[#C79BFF]">
                  {solvedCount}/{hiddenTokens.length} recalled
                </p>
              )}
            </div>
          )}

          {/* Mode 3: Full Recall */}
          {labMode === 'recall' && (
            <div className="space-y-3">
              <p className="text-xs text-[#6B617A] dark:text-[#C8BCDC]">
                Type as much of <strong>{verse.reference}</strong> from memory as you can:
              </p>
              <textarea
                rows={4}
                value={recallInput}
                onChange={(e) => setRecallInput(e.target.value)}
                placeholder="Start typing the verse from memory..."
                className="w-full rounded-[18px] border border-[#E4D8EE] dark:border-white/15 bg-[#FAF6FD] dark:bg-[#140E22] p-4 font-scripture text-base text-[#171321] dark:text-white outline-none focus:ring-2 focus:ring-[#7515E8]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#7515E8] dark:text-[#F5BD43] tabular-nums">
                  Match Score: {recallAccuracy}%
                </span>
                <button
                  type="button"
                  onClick={() => setCardFlipped((f) => !f)}
                  className="font-bold text-[#6B617A] dark:text-[#C8BCDC] hover:text-[#7515E8] cursor-pointer"
                >
                  {cardFlipped ? 'Hide Answer' : 'Peek Original Verse'}
                </button>
              </div>
              {cardFlipped && (
                <p className="rounded-[16px] hv-gradient-pastel p-3.5 font-scripture italic text-sm text-[#171321] dark:text-white">
                  “{verse.text}”
                </p>
              )}
            </div>
          )}

          {/* Mode 4: Arrange Verse */}
          {labMode === 'arrange' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#6B617A] dark:text-[#C8BCDC]">
                  Tap phrases in order to rebuild <strong>{verse.reference}</strong>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setArrangePicked([]);
                    setArrangeSeed((s) => s + 1);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#7515E8] dark:text-[#F5BD43] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" /> Shuffle
                </button>
              </div>

              {/* Drop zone */}
              <div className="min-h-[88px] rounded-[20px] border-2 border-dashed border-[#D8B4FE] dark:border-white/20 bg-[#FAF6FD] dark:bg-[#140E22] p-3.5 flex flex-wrap gap-2">
                {arrangePicked.length === 0 ? (
                  <span className="text-xs text-[#9C93AA] m-auto">Your arranged verse appears here...</span>
                ) : (
                  arrangePicked.map((poolIdx, pos) => (
                    <button
                      key={`${poolIdx}-${pos}`}
                      type="button"
                      onClick={() =>
                        setArrangePicked((prev) => prev.filter((_, i) => i !== pos))
                      }
                      className={`rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer ${
                        arrangeComplete && arrangeCorrect
                          ? 'bg-[#10B981] text-white'
                          : 'bg-[#7515E8] text-white'
                      }`}
                    >
                      {scrambledPool[poolIdx]}
                    </button>
                  ))
                )}
              </div>

              {/* Word bank */}
              <div className="flex flex-wrap gap-2">
                {scrambledPool.map((chunk, idx) => {
                  const used = arrangePicked.includes(idx);
                  return (
                    <button
                      key={`${idx}-${chunk}`}
                      type="button"
                      disabled={used}
                      onClick={() => setArrangePicked((prev) => [...prev, idx])}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition-all cursor-pointer ${
                        used
                          ? 'opacity-30 border-[#EEE5F2] dark:border-white/10 cursor-default'
                          : 'bg-white dark:bg-[#23193C] border-[#D8B4FE] dark:border-white/15 text-[#171321] dark:text-white hover:border-[#7515E8]'
                      }`}
                    >
                      {chunk}
                    </button>
                  );
                })}
              </div>

              {arrangeComplete && (
                <div
                  className={`rounded-[16px] p-3 text-xs font-bold ${
                    arrangeCorrect
                      ? 'bg-[#E9FBF3] dark:bg-[#143328] text-[#047857] dark:text-[#6EE7B7]'
                      : 'bg-[#FFF7ED] dark:bg-[#3A2212] text-[#C2410C] dark:text-[#FDBA74]'
                  }`}
                >
                  {arrangeCorrect
                    ? 'Exact match! Tap “Easy” or “Good” below to schedule your next review.'
                    : 'Close! Tap any purple phrase above to swap and try again.'}
                </div>
              )}
            </div>
          )}

          {/* Spaced Repetition Rating Bar */}
          {onRateVerse && (
            <div className="pt-3 border-t border-[#EEE5F2] dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#777180] dark:text-[#B8ADC9]">
                How well did you remember this?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleRate('again')}
                  className="rounded-full bg-[#FEF2F2] dark:bg-[#3B1822] px-3.5 py-1.5 text-xs font-bold text-[#DC2626] dark:text-[#FCA5A5] cursor-pointer"
                >
                  Again (1d)
                </button>
                <button
                  type="button"
                  onClick={() => handleRate('good')}
                  className="rounded-full bg-[#F5EEFF] dark:bg-[#7515E8]/25 px-3.5 py-1.5 text-xs font-bold text-[#4B168D] dark:text-[#E9D5FF] cursor-pointer"
                >
                  Good
                </button>
                <button
                  type="button"
                  onClick={() => handleRate('easy')}
                  className="rounded-full bg-[#E9FBF3] dark:bg-[#143328] px-3.5 py-1.5 text-xs font-bold text-[#047857] dark:text-[#6EE7B7] cursor-pointer"
                >
                  Easy ✓
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#777180] dark:text-[#B8ADC9]">
            <p>
              <strong>Heart Takeaway:</strong> {verse.takeaway}
            </p>
            <button
              type="button"
              onClick={() => setRepeatCount((c) => c + 1)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0E5] dark:bg-[#3A2218] px-3.5 py-1.5 text-xs font-bold text-[#C2540A] dark:text-[#FFB37A] cursor-pointer"
            >
              <Repeat2 className="h-3.5 w-3.5" />
              Repeated {repeatCount}x
            </button>
          </div>
        </section>

        {/* Review Library Sidebar */}
        <aside className="lg:col-span-4 rounded-[28px] hv-card p-5 space-y-3 max-h-[560px] overflow-y-auto">
          <h3 className="font-display text-sm font-extrabold text-[#171321] dark:text-white">
            Verse Library ({MEMORY_VERSES.length})
          </h3>
          <div className="space-y-2">
            {MEMORY_VERSES.map((item) => {
              const active = item.id === verse.id;
              const done = memorizedIds.includes(item.id);
              const due = isVerseDueForReview(reviewRecords[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectVerse(item.id)}
                  className={`w-full rounded-[18px] border p-3 text-left transition-all cursor-pointer flex items-start justify-between gap-2 ${
                    active
                      ? 'border-[#7515E8] bg-[#F5EEFF] dark:bg-[#7515E8]/22'
                      : 'border-[#EEE5F2] dark:border-white/10 hover:border-[#D6AEFF]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-display text-xs font-extrabold text-[#171321] dark:text-white truncate">
                      {item.reference}
                    </p>
                    <p className="text-[11px] text-[#777180] dark:text-[#B8ADC9] truncate">
                      {item.theme} · {item.difficulty}
                      {due && !done ? ' · Due' : ''}
                    </p>
                  </div>
                  {done && <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />}
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}

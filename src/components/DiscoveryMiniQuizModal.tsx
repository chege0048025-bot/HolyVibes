import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, CheckCircle2, RotateCcw, Sparkles, Trophy, X, XCircle } from 'lucide-react';
import { buildDiscoveryMiniQuiz, type DiscoveryQuizKind } from '../utils/discoveryQuiz';
import { playCorrectChime, playVictoryFanfare, playWrongThud } from '../lib/soundFX';

interface DiscoveryMiniQuizModalProps {
  kind: DiscoveryQuizKind;
  open: boolean;
  onClose: () => void;
  onFinishQuiz?: (summary: { kind: DiscoveryQuizKind; correct: number; total: number }) => void;
}

const QUIZ_META: Record<
  DiscoveryQuizKind,
  { title: string; subtitle: string; gradient: string }
> = {
  people: {
    title: 'Bible People Mini-Quiz',
    subtitle: '5 quick clues on kings, prophets, women of faith & apostles',
    gradient: 'from-[#7515E8] via-[#B51CE9] to-[#D62BEA]',
  },
  geography: {
    title: 'Bible Atlas Mini-Quiz',
    subtitle: '5 quick questions on biblical cities, mountains & regions',
    gradient: 'from-[#2B1456] via-[#5418A6] to-[#FF8A32]',
  },
  timeline: {
    title: 'Timeline & Eras Mini-Quiz',
    subtitle: '5 quick checks on eras and chronological order',
    gradient: 'from-[#4F46E5] via-[#7515E8] to-[#10B981]',
  },
};

export function DiscoveryMiniQuizModal({
  kind,
  open,
  onClose,
  onFinishQuiz,
}: DiscoveryMiniQuizModalProps) {
  const [seed, setSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const questions = useMemo(() => {
    void seed;
    return buildDiscoveryMiniQuiz(kind, 5);
  }, [kind, seed]);

  const meta = QUIZ_META[kind];
  const current = questions[index];

  const handleRestart = () => {
    setSeed((s) => s + 1);
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  };

  const handleChoose = (optIdx: number) => {
    if (selected !== null || !current) return;
    setSelected(optIdx);
    const isRight = optIdx === current.correctIndex;
    if (isRight) {
      setScore((s) => s + 1);
      playCorrectChime();
    } else {
      playWrongThud();
    }
  };

  const handleNext = () => {
    if (index + 1 >= questions.length) {
      setFinished(true);
      playVictoryFanfare();
      onFinishQuiz?.({ kind, correct: score, total: questions.length });
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
    }
  };

  const handleClose = () => {
    handleRestart();
    onClose();
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={meta.title}
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#110C1D]/76 backdrop-blur-sm overflow-y-auto"
        onClick={handleClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 14 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg rounded-[30px] overflow-hidden bg-white dark:bg-[#1B142C] border border-[#EEE5F2] dark:border-white/12 shadow-2xl"
        >
          <div className={`relative bg-gradient-to-br ${meta.gradient} p-5 sm:p-6 text-white`}>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close mini-quiz"
              className="absolute top-4 right-4 inline-flex h-9 w-9 min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/25 hover:bg-black/45 text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/90">
              <Sparkles className="h-3.5 w-3.5" />
              Interactive Mini-Quiz
            </p>
            <h3 className="mt-1 font-display text-xl sm:text-2xl font-extrabold pr-10">
              {meta.title}
            </h3>
            <p className="mt-0.5 text-xs text-white/85">{meta.subtitle}</p>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {finished ? (
              <div className="text-center space-y-4 py-4">
                <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-[22px] bg-[#FFF4DC] dark:bg-[#F59E0B]/20 text-[#D97706] dark:text-[#FCD34D]">
                  <Trophy className="h-8 w-8" />
                </span>
                <div>
                  <h4 className="font-display text-2xl font-extrabold text-[#171321] dark:text-white">
                    {score} / {questions.length} Correct
                  </h4>
                  <p className="mt-1 text-xs sm:text-sm text-[#6B617A] dark:text-[#C8BCDC]">
                    {score === questions.length
                      ? 'Flawless run! You really know your Scripture story.'
                      : score >= 3
                      ? 'Solid work! Keep exploring to lock in even more insight.'
                      : 'Great warm-up! Try again for a higher score.'}
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center gap-1.5 rounded-full hv-gradient-cta min-h-[44px] px-5 py-2.5 text-xs sm:text-sm font-bold text-white cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Play Another Set
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E4D8EE] dark:border-white/15 min-h-[44px] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#4B168D] dark:text-[#E9D5FF] cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : current ? (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-[#7515E8] dark:text-[#C79BFF] tabular-nums">
                    <span>
                      Question {index + 1} of {questions.length}
                    </span>
                    <span>Score: {score}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EFE5F8] dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#7515E8] via-[#D62BEA] to-[#FF8A32] transition-all duration-300"
                      style={{ width: `${((index + (selected !== null ? 1 : 0)) / questions.length) * 100}%` }}
                    />
                  </div>
                </div>

                <p className="font-display text-base sm:text-lg font-bold text-[#171321] dark:text-white leading-snug">
                  {current.prompt}
                </p>

                <div className="space-y-2.5">
                  {current.options.map((opt, optIdx) => {
                    const isPicked = selected === optIdx;
                    const isCorrect = optIdx === current.correctIndex;
                    let cls =
                      'border-[#E5DAF0] dark:border-white/12 bg-[#FAF6FD] dark:bg-white/[0.04] text-[#171321] dark:text-white hover:border-[#7515E8]';
                    if (selected !== null) {
                      if (isCorrect) {
                        cls =
                          'border-[#10B981] bg-[#E8FBF3] dark:bg-[#10B981]/20 text-[#065F46] dark:text-[#A7F3D0]';
                      } else if (isPicked && !isCorrect) {
                        cls =
                          'border-[#F97316] bg-[#FFF0E5] dark:bg-[#F97316]/20 text-[#9A3412] dark:text-[#FED7AA]';
                      } else {
                        cls =
                          'border-[#EEE5F2] dark:border-white/8 bg-[#FAF6FD]/50 dark:bg-white/[0.02] text-[#8B8198] dark:text-[#988FA6]';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={selected !== null}
                        onClick={() => handleChoose(optIdx)}
                        className={`w-full rounded-[18px] border p-3.5 min-h-[48px] text-left text-xs sm:text-sm font-semibold transition-all flex items-center justify-between gap-2.5 cursor-pointer disabled:cursor-default ${cls}`}
                      >
                        <span>{opt}</span>
                        {selected !== null && isCorrect && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                        )}
                        {selected !== null && isPicked && !isCorrect && (
                          <XCircle className="h-4 w-4 shrink-0 text-[#F97316]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {selected !== null && (
                  <div className="rounded-[20px] bg-[#F5EEFF] dark:bg-[#7515E8]/18 border border-[#E6D7F3] dark:border-[#9E5CFF]/25 p-4 space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#7515E8] dark:text-[#D8B4FE]">
                      {current.reference}
                    </p>
                    <p className="text-xs leading-relaxed text-[#2C233A] dark:text-[#F1EAFF]">
                      {current.explanation}
                    </p>
                    <div className="pt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={handleNext}
                        className="inline-flex items-center gap-1.5 rounded-full hv-gradient-cta min-h-[44px] px-5 py-2 text-xs font-bold text-white cursor-pointer"
                      >
                        {index + 1 >= questions.length ? 'See Results' : 'Next Question'}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : null}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

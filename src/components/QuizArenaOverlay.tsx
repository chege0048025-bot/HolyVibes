import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  Flame,
  RotateCcw,
  ScrollText,
  Shield,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { playCorrectChime, playVictoryFanfare, playWrongThud } from '../lib/soundFX';
import type {
  ArenaQuestion,
  PowerUpType,
  QuestRegion,
  TriviaSessionSummary,
} from '../types/holyVibe';
import {
  getWisdomScrollEliminations,
  POWER_UPS,
  QUESTION_TIMER_SECONDS,
  resolveTriviaAnswer,
} from '../utils/triviaEngine';

interface QuizArenaOverlayProps {
  topic: string;
  questRegion?: QuestRegion;
  questions: ArenaQuestion[];
  source: 'gemini' | 'fallback';
  sourceNotice?: string;
  timerSeconds?: number;
  timed?: boolean;
  sessionId?: string;
  availableTalents: number;
  freePowerUpReady: boolean;
  onSpendTalents: (cost: number, usedFreeCharge: boolean) => void;
  onFinishSession: (
    summary: TriviaSessionSummary & { sessionId?: string; timed?: boolean }
  ) => {
    unlockedNextRegionTitle?: string;
    rhythmBonusEarned?: boolean;
  };
  onReplay: () => void;
  onExit: () => void;
  onCelebrate: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function QuizArenaOverlay({
  topic,
  questRegion,
  questions,
  source,
  sourceNotice,
  timerSeconds = QUESTION_TIMER_SECONDS,
  timed = true,
  sessionId,
  availableTalents,
  freePowerUpReady,
  onSpendTalents,
  onFinishSession,
  onReplay,
  onExit,
  onCelebrate,
}: QuizArenaOverlayProps) {
  const [index, setIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(timerSeconds);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);

  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalXp, setTotalXp] = useState(0);
  const [totalTalentsEarned, setTotalTalentsEarned] = useState(0);

  // Per-match power-up state (each usable once per match)
  const [usedPowerUps, setUsedPowerUps] = useState<Record<PowerUpType, boolean>>({
    wisdom_scroll: false,
    shield_of_faith: false,
    double_talents: false,
  });
  const [hasUsedFreeCharge, setHasUsedFreeCharge] = useState(!freePowerUpReady);
  const [eliminatedOptions, setEliminatedOptions] = useState<number[]>([]);
  const [shieldActive, setShieldActive] = useState(false);
  const [doubleActive, setDoubleActive] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<{
    isCorrect: boolean;
    xpEarned: number;
    talentsEarned: number;
    shieldSaved: boolean;
    doubleApplied: boolean;
  } | null>(null);

  const [summary, setSummary] = useState<TriviaSessionSummary | null>(null);

  const currentQ = questions[index];
  const answered = selectedIndex !== null || timedOut;
  const progressPercent = Math.round(((index + (answered ? 1 : 0)) / Math.max(1, questions.length)) * 100);
  const timerPercent = Math.max(0, Math.min(100, (timeLeft / Math.max(1, timerSeconds)) * 100));

  const finalizeChoice = useCallback(
    (choice: number | null) => {
      if (answered || !currentQ) return;

      const resolution = resolveTriviaAnswer({
        selectedIndex: choice,
        correctIndex: currentQ.correctIndex,
        baseXp: currentQ.xpReward,
        baseTalents: currentQ.talentReward,
        currentStreak: streak,
        shieldActive,
        doubleActive,
        timeRemainingSeconds: timeLeft,
      });

      if (choice === null) {
        setTimedOut(true);
      } else {
        setSelectedIndex(choice);
      }

      setStreak(resolution.nextStreak);
      setBestStreak((prev) => Math.max(prev, resolution.nextStreak));
      if (resolution.isCorrect) {
        setCorrectCount((prev) => prev + 1);
        playCorrectChime();
        onCelebrate();
      } else {
        playWrongThud();
      }
      setTotalXp((prev) => prev + resolution.xpEarned);
      setTotalTalentsEarned((prev) => prev + resolution.talentsEarned);

      if (resolution.shieldConsumed) {
        setShieldActive(false);
      }
      setDoubleActive(false);

      setLastFeedback({
        isCorrect: resolution.isCorrect,
        xpEarned: resolution.xpEarned,
        talentsEarned: resolution.talentsEarned,
        shieldSaved: resolution.shieldConsumed,
        doubleApplied: resolution.doubleApplied,
      });
    },
    [answered, currentQ, doubleActive, onCelebrate, shieldActive, streak, timeLeft]
  );

  // Countdown timer (only active when timed mode is enabled)
  useEffect(() => {
    if (!timed || answered || summary || !currentQ) return;
    if (timeLeft <= 0) {
      finalizeChoice(null);
      return;
    }
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [answered, currentQ, finalizeChoice, summary, timeLeft, timed]);

  const handleNext = useCallback(() => {
    if (index + 1 >= questions.length) {
      const questBonusXp = questRegion ? questRegion.xpBonus : 0;
      const questBonusTalents = questRegion ? questRegion.talentBonus : 0;
      const finalSummary: TriviaSessionSummary = {
        topic,
        questRegionId: questRegion?.id,
        totalQuestions: questions.length,
        correctCount,
        bestStreak,
        earnedXp: totalXp + questBonusXp,
        earnedTalents: totalTalentsEarned + questBonusTalents,
        source,
      };
      const outcome = onFinishSession({ ...finalSummary, sessionId, timed });
      setSummary({
        ...finalSummary,
        unlockedNextRegionTitle: outcome.unlockedNextRegionTitle,
        rhythmBonusEarned: outcome.rhythmBonusEarned,
      });
      playVictoryFanfare();
      onCelebrate();
      return;
    }

    setIndex((prev) => prev + 1);
    setSelectedIndex(null);
    setTimedOut(false);
    setTimeLeft(timerSeconds);
    setEliminatedOptions([]);
    setLastFeedback(null);
    setDoubleActive(false);
  }, [
    bestStreak,
    correctCount,
    index,
    onCelebrate,
    onFinishSession,
    questRegion,
    questions.length,
    sessionId,
    source,
    timed,
    timerSeconds,
    topic,
    totalTalentsEarned,
    totalXp,
  ]);

  // Keyboard shortcuts: 1-4 to pick options, Enter/Space for next
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (summary) return;
      if (!answered && ['1', '2', '3', '4'].includes(e.key)) {
        const optIdx = Number(e.key) - 1;
        if (!eliminatedOptions.includes(optIdx)) {
          finalizeChoice(optIdx);
        }
      } else if (answered && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'Escape') {
        onExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [answered, eliminatedOptions, finalizeChoice, handleNext, onExit, summary]);

  const handleActivatePowerUp = (id: PowerUpType, talentCost: number) => {
    if (answered || usedPowerUps[id] || !currentQ) return;
    const useFree = !hasUsedFreeCharge;
    if (!useFree && availableTalents < talentCost) return;

    onSpendTalents(useFree ? 0 : talentCost, useFree);
    if (useFree) setHasUsedFreeCharge(true);

    setUsedPowerUps((prev) => ({ ...prev, [id]: true }));

    if (id === 'wisdom_scroll') {
      const toEliminate = getWisdomScrollEliminations(currentQ.correctIndex, 4);
      setEliminatedOptions(toEliminate);
    } else if (id === 'shield_of_faith') {
      setShieldActive(true);
    } else if (id === 'double_talents') {
      setDoubleActive(true);
    }
  };

  // End-of-round celebration screen
  if (summary) {
    const accuracy = Math.round((summary.correctCount / Math.max(1, summary.totalQuestions)) * 100);
    return (
      <div
        className="fixed inset-0 z-50 overflow-y-auto hv-ambient-bg text-[#171321] dark:text-[#F8F4FF] flex items-center justify-center p-5"
        role="dialog"
        aria-modal="true"
        aria-label="Quest Complete Summary"
      >
        <div className="w-full max-w-lg rounded-[32px] hv-card-elevated p-8 text-center space-y-6">
          <div className="mx-auto inline-flex h-20 w-20 items-center justify-center rounded-[24px] hv-gradient-gold text-white shadow-[0_14px_28px_-10px_rgba(245,189,67,0.55)]">
            <Trophy className="h-10 w-10" />
          </div>

          <div>
            <p className="text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF]">
              {questRegion ? `Region ${questRegion.order} Complete` : 'Trivia Complete'} · {summary.topic}
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#171321] dark:text-white">
              {accuracy >= 80 ? 'Outstanding Run!' : accuracy >= 50 ? 'Well Played!' : 'Keep Growing!'}
            </h1>
            <p className="mt-1.5 text-sm text-[#777180] dark:text-[#B8ADC9]">
              You answered {summary.correctCount} of {summary.totalQuestions} questions accurately ({accuracy}%).
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 py-4 border-y border-[#EEE5F2] dark:border-white/10">
            <div>
              <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">XP Earned</p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#7515E8] dark:text-[#C79BFF]">
                +{summary.earnedXp}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">Talents</p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#E59D12] dark:text-[#F5BD43]">
                +{summary.earnedTalents}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#777180] dark:text-[#B8ADC9]">Best Streak</p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#FF8A32]">
                {summary.bestStreak}x
              </p>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <p className="text-[#10B981] font-semibold">
              Daily Rhythm Step 3 (Play Trivia) marked complete!
            </p>
            {summary.rhythmBonusEarned && (
              <p className="text-[#E59D12] dark:text-[#F5BD43] font-semibold">
                All 3 Daily Rhythm steps finished — bonus +40 XP &amp; +30 Talents unlocked!
              </p>
            )}
            {summary.unlockedNextRegionTitle && (
              <p className="text-[#7515E8] dark:text-[#C79BFF] font-semibold">
                New Region Unlocked: {summary.unlockedNextRegionTitle}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex items-center justify-center gap-2 rounded-full hv-pill-secondary px-5 py-3.5 text-sm font-bold hover:bg-[#F5EEFF] dark:hover:bg-[#2A1F47] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Play Again
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center justify-center gap-2 rounded-full hv-gradient-cta px-5 py-3.5 text-sm font-bold text-white transition-all cursor-pointer"
            >
              Back to Challenges
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const timerUrgent = timeLeft <= 6;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col hv-ambient-bg text-[#171321] dark:text-[#F8F4FF]"
      role="dialog"
      aria-modal="true"
      aria-label="Quiz Arena"
    >
      {/* Top Distraction-Free Header */}
      <header className="shrink-0 border-b border-[#EEE5F2] dark:border-white/10 bg-white/88 dark:bg-[#171126]/90 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-4">
          <button
            type="button"
            onClick={onExit}
            aria-label="Exit quiz arena"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span className="text-slate-600 dark:text-slate-300 truncate">
                {questRegion ? questRegion.title : topic} · Q{index + 1}/{questions.length}
              </span>
              <span className="tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                {source === 'gemini' ? 'AI Generated' : 'Curated Bank'}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 tabular-nums">
            {streak >= 2 && (
              <span className="hidden sm:inline-flex items-center gap-1 text-xs font-extrabold text-orange-500">
                <Flame className="h-4 w-4 fill-orange-500/30" />
                {streak}x Streak!
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-amber-600 dark:text-amber-400">
              <Coins className="h-4 w-4 text-amber-500" />
              {availableTalents}
            </span>
          </div>
        </div>

        {/* Smooth 20s countdown timer bar */}
        <div className="h-1.5 w-full bg-slate-200/70 dark:bg-white/5 overflow-hidden">
          <div
            className={`h-full transition-all duration-1000 linear ${
              timerUrgent ? 'bg-orange-500' : 'bg-amber-500'
            }`}
            style={{ width: `${timerPercent}%` }}
          />
        </div>
      </header>

      {/* Scrollable Main Arena */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Status bar for timer + active power-ups */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
            <div className="flex items-center gap-3">
              <span
                className={`tabular-nums ${
                  timed && timerUrgent ? 'text-orange-500 font-extrabold' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {!timed ? 'Untimed Study Mode' : answered ? 'Paused' : `${timeLeft}s remaining`}
              </span>
              {shieldActive && (
                <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-300">
                  <Shield className="h-3.5 w-3.5" /> Shield Ready
                </span>
              )}
              {doubleActive && (
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" /> 2x Rewards Active
                </span>
              )}
            </div>
            {streak >= 2 && (
              <span className="sm:hidden inline-flex items-center gap-1 text-orange-500 font-extrabold">
                <Flame className="h-3.5 w-3.5 fill-orange-500/30" />
                {streak}x Streak!
              </span>
            )}
          </div>

          {sourceNotice && index === 0 && (
            <p className="text-xs text-slate-500 dark:text-slate-400">{sourceNotice}</p>
          )}

          {/* Question card */}
          <div className="rounded-[28px] hv-card p-6 sm:p-8">
            <h2 className="font-display text-xl sm:text-2xl lg:text-[28px] font-extrabold leading-snug text-[#171321] dark:text-white">
              {currentQ.question}
            </h2>

            <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {currentQ.options.map((opt, optIdx) => {
                const isEliminated = eliminatedOptions.includes(optIdx);
                const isPicked = selectedIndex === optIdx;
                const isCorrectOpt = optIdx === currentQ.correctIndex;

                let styleClass =
                  'bg-[#FAF6FD] dark:bg-white/[0.04] border-[#EEE5F2] dark:border-white/12 text-[#171321] dark:text-[#F8F4FF] hover:border-[#7515E8] hover:bg-[#F5EEFF] dark:hover:bg-[#7515E8]/15';

                if (isEliminated && !answered) {
                  styleClass =
                    'opacity-35 line-through border-dashed border-[#DDD1E8] dark:border-white/10 bg-[#FAF6FD] dark:bg-white/[0.02] text-[#9C93AA] cursor-not-allowed';
                } else if (answered) {
                  if (isCorrectOpt) {
                    styleClass =
                      'bg-[#10B981]/14 border-[#10B981] text-[#064E3B] dark:text-[#D1FAE5] shadow-[0_0_24px_rgba(16,185,129,0.22)]';
                  } else if (isPicked) {
                    styleClass =
                      'bg-rose-500/12 border-rose-400 text-rose-900 dark:text-rose-100';
                  } else {
                    styleClass =
                      'opacity-50 border-[#EEE5F2] dark:border-white/8 bg-[#FAF6FD]/50 dark:bg-white/[0.02] text-[#777180] dark:text-[#B8ADC9]';
                  }
                }

                return (
                  <button
                    key={`${currentQ.id}-opt-${optIdx}`}
                    type="button"
                    disabled={answered || isEliminated}
                    onClick={() => finalizeChoice(optIdx)}
                    className={`rounded-[22px] border-2 p-4 text-left transition-all flex items-center gap-3.5 min-h-[64px] ${
                      answered || isEliminated ? 'cursor-default' : 'cursor-pointer active:scale-[0.98]'
                    } ${styleClass}`}
                  >
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[11px] bg-[#7515E8]/10 dark:bg-white/10 text-[#4B168D] dark:text-[#E9D5FF] text-xs font-extrabold">
                      {OPTION_LETTERS[optIdx]}
                    </span>
                    <span className="flex-1 text-sm sm:text-base font-semibold leading-snug">
                      {opt}
                    </span>
                    {answered && isCorrectOpt && (
                      <CheckCircle2 className="h-5 w-5 text-[#10B981] shrink-0" />
                    )}
                    {answered && isPicked && !isCorrectOpt && (
                      <XCircle className="h-5 w-5 text-rose-500 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Instant Feedback & Scripture Explanation Card */}
          {answered && lastFeedback && (
            <section
              className={`rounded-[24px] border p-5 sm:p-6 transition-all ${
                lastFeedback.isCorrect
                  ? 'bg-[#10B981]/10 border-[#10B981]/40'
                  : 'bg-rose-500/8 border-rose-400/35'
              }`}
              aria-live="polite"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold">
                    <span
                      className={
                        lastFeedback.isCorrect
                          ? 'text-[#047857] dark:text-[#6EE7B7]'
                          : 'text-rose-700 dark:text-rose-300'
                      }
                    >
                      {lastFeedback.isCorrect
                        ? 'Correct! Well done.'
                        : timedOut
                        ? 'Time is up — here is the Scripture truth.'
                        : 'Not quite — here is the Scripture truth.'}
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-[#777180] dark:text-[#C8BCDC]">
                      +{lastFeedback.xpEarned} XP
                      {lastFeedback.talentsEarned > 0 ? ` · +${lastFeedback.talentsEarned} Talents` : ''}
                    </span>
                    {lastFeedback.shieldSaved && (
                      <span className="text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF]">
                        · Shield protected your streak!
                      </span>
                    )}
                    {lastFeedback.doubleApplied && (
                      <span className="text-xs font-semibold text-[#E59D12] dark:text-[#F5BD43]">
                        · 2x Applied!
                      </span>
                    )}
                  </div>

                  <p className="text-sm leading-relaxed text-[#171321] dark:text-[#F8F4FF]">
                    {currentQ.explanation}
                  </p>
                  <p className="text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF] inline-flex items-center gap-1.5 pt-1">
                    <BookOpen className="h-3.5 w-3.5" />
                    <span className="font-scripture italic">{currentQ.scriptureRef}</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center justify-center gap-2 rounded-full hv-gradient-cta px-6 py-3.5 text-sm font-bold text-white transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {index + 1 >= questions.length ? 'See Results' : 'Next Question'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </section>
          )}
        </div>
      </main>

      {/* Bottom 3 Spiritual Power-Ups Bar */}
      <footer className="shrink-0 border-t border-[#EEE5F2] dark:border-white/10 bg-white/92 dark:bg-[#171126]/95 backdrop-blur-xl">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-3">
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            {POWER_UPS.map((pu) => {
              const used = usedPowerUps[pu.id];
              const isFreeNext = !hasUsedFreeCharge && !used;
              const canAfford = isFreeNext || availableTalents >= pu.talentCost;
              const disabled = used || answered || !canAfford;

              const Icon =
                pu.id === 'wisdom_scroll'
                  ? ScrollText
                  : pu.id === 'shield_of_faith'
                  ? Shield
                  : Sparkles;

              return (
                <button
                  key={pu.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleActivatePowerUp(pu.id, pu.talentCost)}
                  className={`rounded-[18px] border px-2.5 sm:px-3.5 py-2.5 text-left transition-all flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2.5 ${
                    used
                      ? 'opacity-40 border-[#EEE5F2] dark:border-white/10 bg-[#FAF6FD] dark:bg-white/[0.02] cursor-not-allowed'
                      : answered || !canAfford
                      ? 'opacity-55 border-[#EEE5F2] dark:border-white/10 bg-[#FAF6FD] dark:bg-white/[0.03] cursor-not-allowed'
                      : 'border-[#E4D8EE] dark:border-white/15 bg-[#FAF6FD] dark:bg-white/[0.05] hover:border-[#7515E8] hover:bg-[#F5EEFF] dark:hover:bg-[#7515E8]/20 cursor-pointer'
                  }`}
                >
                  <Icon className="h-4 w-4 text-[#7515E8] dark:text-[#C79BFF] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] sm:text-xs font-bold truncate text-[#171321] dark:text-white">
                      {pu.label}
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-[#777180] dark:text-[#B8ADC9] truncate tabular-nums">
                      {used ? 'Used' : isFreeNext ? 'Free daily' : `${pu.talentCost} Talents`}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </footer>
    </div>
  );
}

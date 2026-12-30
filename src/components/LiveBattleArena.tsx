import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  Trophy,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { playCorrectChime, playWrongThud } from '../lib/soundFX';
import type { MultiplayerRoom, RoomPlayer, UserProfile } from '../types/holyVibe';
import {
  COUNTDOWN_MS,
  rankPlayersByScore,
  REVEAL_MS,
} from '../utils/multiplayer';
import { AvatarBadge } from './AvatarBadge';

interface LiveBattleArenaProps {
  room: MultiplayerRoom;
  currentUser: UserProfile;
  onSubmitAnswer: (questionIndex: number, choiceIndex: number | null) => void;
  onAdvanceFirestorePhase?: (
    nextPhase: 'question' | 'reveal' | 'finished',
    nextQuestionIndex?: number
  ) => void;
  onExit: () => void;
  onCelebrate: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function LiveBattleArena({
  room,
  currentUser,
  onSubmitAnswer,
  onAdvanceFirestorePhase,
  onExit,
  onCelebrate,
}: LiveBattleArenaProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [leaderboardOpen, setLeaderboardOpen] = useState(true);
  const lastCelebratedRevealRef = useRef<string>('');
  const advancedPhaseKeyRef = useRef<string>('');

  // High-frequency local display clock derived strictly from authoritative phaseEndsAt
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 100);
    return () => window.clearInterval(id);
  }, []);

  const currentQ = room.questions[room.currentQuestionIndex];
  const selfPlayer = room.players.find((p) => p.uid === currentUser.uid);
  const hasAnsweredCurrent = selfPlayer?.lastAnsweredIndex === room.currentQuestionIndex;
  const rankedPlayers = useMemo(() => rankPlayersByScore(room.players), [room.players]);

  const remainingMs = Math.max(0, room.phaseEndsAt - nowMs);
  const remainingSeconds = Math.ceil(remainingMs / 1000);

  // Celebrate personal correct answers (and chime on right/wrong) on reveal
  useEffect(() => {
    if (room.battlePhase === 'reveal') {
      const key = `${room.matchId}-${room.currentQuestionIndex}`;
      if (lastCelebratedRevealRef.current !== key) {
        lastCelebratedRevealRef.current = key;
        if (selfPlayer?.lastAnswerCorrect) {
          playCorrectChime();
          onCelebrate();
        } else {
          playWrongThud();
        }
      }
    }
  }, [onCelebrate, room.battlePhase, room.currentQuestionIndex, room.matchId, selfPlayer?.lastAnswerCorrect]);

  // Firestore host-coordinated phase expiration fallback (Express SSE uses authoritative server timers)
  useEffect(() => {
    if (room.syncTransport !== 'firestore' || !onAdvanceFirestorePhase) return;
    if (room.hostUid !== currentUser.uid) return;
    if (remainingMs > 0 || room.phaseEndsAt <= 0) return;

    const phaseKey = `${room.matchId}-${room.battlePhase}-${room.currentQuestionIndex}`;
    if (advancedPhaseKeyRef.current === phaseKey) return;
    advancedPhaseKeyRef.current = phaseKey;

    if (room.battlePhase === 'countdown') {
      onAdvanceFirestorePhase('question', 0);
    } else if (room.battlePhase === 'question') {
      onAdvanceFirestorePhase('reveal');
    } else if (room.battlePhase === 'reveal') {
      if (room.currentQuestionIndex + 1 >= room.questions.length) {
        onAdvanceFirestorePhase('finished');
      } else {
        onAdvanceFirestorePhase('question', room.currentQuestionIndex + 1);
      }
    }
  }, [
    currentUser.uid,
    onAdvanceFirestorePhase,
    remainingMs,
    room.battlePhase,
    room.currentQuestionIndex,
    room.hostUid,
    room.matchId,
    room.phaseEndsAt,
    room.questions.length,
    room.syncTransport,
  ]);

  // Keyboard shortcuts 1-4 during active question
  useEffect(() => {
    if (room.battlePhase !== 'question' || hasAnsweredCurrent || !currentQ) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (['1', '2', '3', '4'].includes(e.key)) {
        onSubmitAnswer(room.currentQuestionIndex, Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentQ, hasAnsweredCurrent, onSubmitAnswer, room.battlePhase, room.currentQuestionIndex]);

  // === 3-2-1 "GET READY!" COUNTDOWN ===
  if (room.battlePhase === 'countdown') {
    const countdownNum = Math.min(3, Math.max(1, Math.ceil(remainingMs / 1000)));
    const ringProgress = Math.max(0, Math.min(1, remainingMs / COUNTDOWN_MS));
    const playerOne = room.players[0];
    const playerTwo = room.players[1];

    return (
      <div
        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FAF8F5] dark:bg-[#0F172A] text-slate-900 dark:text-white p-6"
        role="dialog"
        aria-modal="true"
        aria-label="Live Battle Countdown"
      >
        <div className="w-full max-w-md text-center space-y-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-500">
            {room.mode === 'group' ? 'Group Arena' : '1v1 Live Duel'} · {room.topic}
          </p>

          <div className="relative mx-auto h-40 w-40 flex items-center justify-center">
            <svg className="h-40 w-40 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="currentColor"
                strokeWidth="7"
                className="text-slate-200 dark:text-white/10"
              />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 52}`}
                strokeDashoffset={`${2 * Math.PI * 52 * (1 - ringProgress)}`}
              />
            </svg>
            <span
              data-testid="battle-countdown-number"
              className="absolute text-6xl font-black tabular-nums text-amber-500"
            >
              {countdownNum}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Get Ready!</h1>

          {room.mode === 'duel' && playerOne && playerTwo ? (
            <div className="flex items-center justify-center gap-6 pt-2">
              <div className="flex flex-col items-center gap-2">
                <AvatarBadge avatarId={playerOne.avatarEmoji} size="lg" />
                <span className="text-sm font-bold truncate max-w-[110px]">
                  {playerOne.displayName}
                </span>
              </div>
              <span className="text-lg font-black text-orange-500">VS</span>
              <div className="flex flex-col items-center gap-2">
                <AvatarBadge avatarId={playerTwo.avatarEmoji} size="lg" />
                <span className="text-sm font-bold truncate max-w-[110px]">
                  {playerTwo.displayName}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {room.players.length} believers competing · {room.questionCount} questions · {room.timePerQuestion}s each
            </p>
          )}
        </div>
      </div>
    );
  }

  if (!currentQ) return null;

  const isReveal = room.battlePhase === 'reveal';
  const totalPhaseMs = isReveal ? REVEAL_MS : room.timePerQuestion * 1000;
  const timerPercent = Math.max(0, Math.min(100, (remainingMs / Math.max(1, totalPhaseMs)) * 100));
  const timerUrgent = !isReveal && remainingSeconds <= 5;
  const progressPercent = Math.round(
    ((room.currentQuestionIndex + (isReveal ? 1 : 0)) / Math.max(1, room.questions.length)) * 100
  );

  // Score bar scaling for 1v1 Duel
  const duelMaxScore = Math.max(150, ...rankedPlayers.map((p) => p.score));

  const renderPlayerStatus = (player: RoomPlayer) => {
    const answered = player.lastAnsweredIndex === room.currentQuestionIndex;
    if (isReveal) {
      return player.lastAnswerCorrect ? (
        <span className="text-[11px] font-bold text-emerald-500 tabular-nums">
          +{player.lastPointsAwarded} pts
        </span>
      ) : (
        <span className="text-[11px] font-semibold text-orange-500">Missed</span>
      );
    }
    return answered ? (
      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-500">
        Answered! <Zap className="h-3 w-3 fill-amber-500" />
      </span>
    ) : (
      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
        Thinking...
      </span>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#FAF8F5] dark:bg-[#0F172A] text-slate-900 dark:text-slate-100"
      role="dialog"
      aria-modal="true"
      aria-label="Live Battle Arena"
    >
      {/* Header + Live Scoreboard */}
      <header className="shrink-0 border-b border-slate-200/80 dark:border-white/8 bg-white/90 dark:bg-[#162032]/90 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-3 pb-2.5 space-y-3">
          {/* Top metadata row */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExit}
              aria-label="Leave live battle"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-xs font-semibold mb-1">
                <span className="truncate text-slate-700 dark:text-slate-200">
                  {room.mode === 'group' ? 'Group Arena' : '1v1 Live Duel'} · Q{room.currentQuestionIndex + 1}/{room.questions.length}
                </span>
                <span
                  className={`tabular-nums shrink-0 inline-flex items-center gap-1 ${
                    isReveal
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : timerUrgent
                      ? 'text-orange-500 font-extrabold'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  {isReveal ? `Next in ${remainingSeconds}s` : `${remainingSeconds}s`}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <span className="hidden sm:inline-flex items-center gap-1 text-xs font-extrabold tabular-nums text-amber-600 dark:text-amber-400 shrink-0">
              <Trophy className="h-4 w-4" />
              {selfPlayer?.score ?? 0}
            </span>
          </div>

          {/* 1v1 DUEL SCOREBOARD */}
          {room.mode === 'duel' && room.players.length >= 1 && (
            <div className="grid grid-cols-2 gap-3 sm:gap-5">
              {room.players.slice(0, 2).map((player, idx) => {
                const isSelf = player.uid === currentUser.uid;
                const barWidth = Math.max(4, Math.round((player.score / duelMaxScore) * 100));
                const barColor = idx === 0 ? 'bg-amber-500' : 'bg-indigo-500';
                return (
                  <div
                    key={player.uid}
                    className={`rounded-xl border px-3 py-2 flex items-center gap-2.5 ${
                      isSelf
                        ? 'border-amber-500/35 bg-amber-500/5'
                        : 'border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03]'
                    }`}
                  >
                    <AvatarBadge avatarId={player.avatarEmoji} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold truncate text-slate-900 dark:text-white">
                          {player.displayName}
                          {isSelf ? ' (You)' : ''}
                        </span>
                        <span className="text-xs font-extrabold tabular-nums text-slate-900 dark:text-white shrink-0">
                          {player.score}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                      <div className="mt-1 flex items-center justify-between">
                        {renderPlayerStatus(player)}
                        {player.currentStreak >= 2 && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-orange-500">
                            <Flame className="h-3 w-3 fill-orange-500/30" />
                            {player.currentStreak}x
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* GROUP ARENA COLLAPSIBLE TOP-5 LEADERBOARD */}
          {room.mode === 'group' && (
            <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] overflow-hidden">
              <button
                type="button"
                onClick={() => setLeaderboardOpen((prev) => !prev)}
                className="w-full px-3.5 py-2 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Trophy className="h-3.5 w-3.5 text-amber-500" />
                  Live Top 5 ({room.players.length} Players)
                </span>
                {leaderboardOpen ? (
                  <ChevronUp className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                )}
              </button>
              {leaderboardOpen && (
                <div className="px-3.5 pb-2.5 flex flex-wrap gap-2">
                  {rankedPlayers.slice(0, 5).map((player, idx) => (
                    <div
                      key={player.uid}
                      className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs ${
                        player.uid === currentUser.uid
                          ? 'border-amber-500/50 bg-amber-500/10'
                          : 'border-slate-200/70 dark:border-white/10 bg-white/70 dark:bg-white/[0.03]'
                      }`}
                    >
                      <span className="font-black tabular-nums text-amber-500">#{idx + 1}</span>
                      <span className="font-semibold truncate max-w-[90px]">{player.displayName}</span>
                      <span className="font-extrabold tabular-nums">{player.score}</span>
                      {player.lastAnsweredIndex === room.currentQuestionIndex && !isReveal && (
                        <Zap className="h-3 w-3 text-amber-500 fill-amber-500" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Synchronized countdown bar */}
        <div className="h-1.5 w-full bg-slate-200/70 dark:bg-white/5 overflow-hidden">
          <div
            className={`h-full transition-all duration-100 linear ${
              isReveal
                ? 'bg-emerald-500'
                : timerUrgent
                ? 'bg-orange-500'
                : 'bg-amber-500'
            }`}
            style={{ width: `${timerPercent}%` }}
          />
        </div>
      </header>

      {/* Main Battle Area */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="rounded-3xl hv-card p-6 sm:p-8">
            <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              {currentQ.topic} · Up to 150 pts (100 base + 50 speed bonus)
            </p>
            <h2 className="mt-2 text-xl sm:text-2xl lg:text-3xl font-extrabold leading-snug text-slate-900 dark:text-white">
              {currentQ.question}
            </h2>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {currentQ.options.map((opt, optIdx) => {
                const isSelfChoice = hasAnsweredCurrent && selfPlayer?.lastAnswerChoice === optIdx;
                const isCorrectOpt = optIdx === currentQ.correctIndex;

                let styleClass =
                  'bg-slate-50 dark:bg-white/[0.04] border-slate-200 dark:border-white/10 text-slate-900 dark:text-slate-100 hover:border-amber-400 hover:bg-amber-500/[0.06]';

                if (isReveal) {
                  if (isCorrectOpt) {
                    styleClass =
                      'bg-emerald-500/15 border-emerald-500 text-emerald-900 dark:text-emerald-100 shadow-[0_0_24px_rgba(16,185,129,0.22)]';
                  } else if (isSelfChoice) {
                    styleClass =
                      'bg-orange-500/15 border-orange-500 text-orange-900 dark:text-orange-100';
                  } else {
                    styleClass =
                      'opacity-50 border-slate-200/70 dark:border-white/8 bg-slate-50/40 dark:bg-white/[0.02] text-slate-500 dark:text-slate-400';
                  }
                } else if (hasAnsweredCurrent) {
                  if (isSelfChoice) {
                    styleClass =
                      'bg-amber-500/15 border-amber-500 text-slate-900 dark:text-white ring-1 ring-amber-500/40';
                  } else {
                    styleClass =
                      'opacity-55 border-slate-200/70 dark:border-white/8 bg-slate-50/40 dark:bg-white/[0.02] text-slate-500 dark:text-slate-400';
                  }
                }

                return (
                  <button
                    key={`${currentQ.id}-opt-${optIdx}`}
                    type="button"
                    disabled={hasAnsweredCurrent || isReveal}
                    onClick={() => onSubmitAnswer(room.currentQuestionIndex, optIdx)}
                    className={`rounded-2xl border-2 p-4 text-left transition-all flex items-center gap-3.5 min-h-[60px] ${
                      hasAnsweredCurrent || isReveal
                        ? 'cursor-default'
                        : 'cursor-pointer active:scale-[0.99]'
                    } ${styleClass}`}
                  >
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-black/5 dark:bg-white/10 text-xs font-extrabold">
                      {OPTION_LETTERS[optIdx]}
                    </span>
                    <span className="flex-1 text-sm sm:text-base font-semibold leading-snug">
                      {opt}
                    </span>
                    {isReveal && isCorrectOpt && (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                    )}
                    {isReveal && isSelfChoice && !isCorrectOpt && (
                      <XCircle className="h-5 w-5 text-orange-500 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Locked-in waiting state while other players think */}
          {!isReveal && hasAnsweredCurrent && (
            <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-center text-sm font-semibold text-amber-800 dark:text-amber-200">
              Answer locked in! Waiting for other players to finish...
            </div>
          )}

          {/* 4-second Scripture Reveal & Explanation Interstitial */}
          {isReveal && (
            <section
              data-testid="scripture-reveal-card"
              aria-live="polite"
              className="rounded-3xl border border-emerald-500/40 bg-emerald-500/10 p-6 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-extrabold">
                  {selfPlayer?.lastAnswerCorrect ? (
                    <span className="text-emerald-700 dark:text-emerald-300">
                      Spot on! +{selfPlayer.lastPointsAwarded} pts
                    </span>
                  ) : (
                    <span className="text-orange-700 dark:text-orange-300">
                      Scripture Reveal
                    </span>
                  )}
                </div>

                {room.fastestPlayerName && typeof room.fastestAnswerMs === 'number' && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                    <Zap className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    Fastest: {room.fastestPlayerName} ({(room.fastestAnswerMs / 1000).toFixed(1)}s)
                  </span>
                )}
              </div>

              <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                {currentQ.explanation}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <span className="inline-flex items-center gap-1.5 font-scripture italic font-semibold text-slate-700 dark:text-slate-200">
                  <BookOpen className="h-3.5 w-3.5 text-amber-500" />
                  {currentQ.scriptureRef}
                </span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {room.currentQuestionIndex + 1 >= room.questions.length
                    ? `Opening Victory Podium in ${remainingSeconds}s...`
                    : `Next question in ${remainingSeconds}s...`}
                </span>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

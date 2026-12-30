import { useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  Clock,
  KeyRound,
  Loader2,
  Lock,
  Play,
  Plus,
  Search,
  Shuffle,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { TIER_LIST } from '../data/content';
import { QUEST_REGIONS, TRIVIA_TOPICS } from '../data/triviaBank';
import type {
  ArenaQuestion,
  MultiplayerRoom,
  QuestRegion,
  QuizAttempt,
  RoomConfig,
  RoomEmoji,
  StudentTier,
  TriviaSessionSummary,
  UserProfile,
} from '../types/holyVibe';
import { normalizeRoomCode } from '../utils/multiplayer';
import { BIBLE_TRIVIA_CATEGORIES } from '../utils/prayerChallenges';
import {
  computeTriviaAnalytics,
  difficultyToTier,
  getWeeklyCompetitionInfo,
  tierToDifficulty,
  type QuizDifficulty,
} from '../utils/triviaAnalytics';
import {
  appendCmsBatch,
  loadMergedQuestionBank,
  loadRemovedBuiltinIds,
  removeQuestionById,
  restoreAllBuiltins,
  upsertCmsQuestion,
} from '../lib/questionStore';
import type { BankQuestion } from '../types/questionBank';
import {
  bankQuestionToArenaQuestion,
  selectBankQuestionsForMode,
} from '../utils/questionBank';
import { isRegionUnlocked, selectFallbackQuestions } from '../utils/triviaEngine';
import { ContentManagerView } from './ContentManagerView';
import { CreateChallengeModal } from './CreateChallengeModal';
import { LiveBattleArena } from './LiveBattleArena';
import { LiveWaitingLobby } from './LiveWaitingLobby';
import { MatchmakingModal } from './MatchmakingModal';
import { QuestionBankBrowser } from './QuestionBankBrowser';
import { QuizArenaOverlay } from './QuizArenaOverlay';
import { VictoryPodium } from './VictoryPodium';

interface ArenaViewProps {
  profile: UserProfile;
  quizHistory?: QuizAttempt[];
  multiplayerRoom: MultiplayerRoom | null;
  showCreateModal: boolean;
  onSetShowCreateModal: (open: boolean) => void;
  pendingQuickTopic?: string | null;
  onClearPendingQuickTopic?: () => void;
  isRoomBusy: boolean;
  isRematching: boolean;
  roomError: string;
  matchmakingOpen: boolean;
  matchmakingElapsed: number;
  isStartingBot: boolean;
  onCreateRoom: (config: RoomConfig) => void;
  onJoinRoomCode: (code: string) => void;
  onFindOpponent: () => void;
  onPlayVsBot: () => void;
  onCancelMatchmaking: () => void;
  onToggleReady: () => void;
  onSendEmoji: (emoji: RoomEmoji) => void;
  onStartLiveRoom: () => void;
  onSubmitBattleAnswer: (questionIndex: number, choiceIndex: number | null) => void;
  onAdvanceFirestorePhase: (
    nextPhase: 'question' | 'reveal' | 'finished',
    nextQuestionIndex?: number
  ) => void;
  onAwardMatchRewards: (matchId: string, xp: number, talents: number, didWin?: boolean) => void;
  onRematchRoom: () => void;
  onLeaveRoom: () => void;
  onNotify: (msg: string) => void;
  onSpendTalents: (cost: number) => void;
  onCompleteTriviaSession: (
    summary: TriviaSessionSummary & {
      sessionId?: string;
      difficulty?: QuizDifficulty;
      timed?: boolean;
    }
  ) => {
    unlockedNextRegionTitle?: string;
    rhythmBonusEarned?: boolean;
  };
  onCelebrate: () => void;
}

interface ActiveQuizState {
  sessionId: string;
  topic: string;
  tier: StudentTier;
  difficulty: QuizDifficulty;
  timed: boolean;
  count: 5 | 10 | 15;
  questRegion?: QuestRegion;
  questions: ArenaQuestion[];
  source: 'gemini' | 'fallback';
  sourceNotice?: string;
}

const NODE_OFFSETS = [
  'sm:translate-x-0',
  'sm:translate-x-8',
  'sm:translate-x-14',
  'sm:translate-x-6',
  'sm:-translate-x-6',
  'sm:-translate-x-14',
  'sm:-translate-x-5',
];

export function ArenaView({
  profile,
  quizHistory = [],
  multiplayerRoom,
  showCreateModal,
  onSetShowCreateModal,
  pendingQuickTopic,
  onClearPendingQuickTopic,
  isRoomBusy,
  isRematching,
  roomError,
  matchmakingOpen,
  matchmakingElapsed,
  isStartingBot,
  onCreateRoom,
  onJoinRoomCode,
  onFindOpponent,
  onPlayVsBot,
  onCancelMatchmaking,
  onToggleReady,
  onSendEmoji,
  onStartLiveRoom,
  onSubmitBattleAnswer,
  onAdvanceFirestorePhase,
  onAwardMatchRewards,
  onRematchRoom,
  onLeaveRoom,
  onNotify,
  onSpendTalents,
  onCompleteTriviaSession,
  onCelebrate,
}: ArenaViewProps) {
  const tierMeta = TIER_LIST.find((t) => t.id === profile.tier) ?? TIER_LIST[1];
  const completedQuests = profile.completedQuests ?? [];
  const analytics = computeTriviaAnalytics(quizHistory);
  const weeklyCup = getWeeklyCompetitionInfo();

  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [topic, setTopic] = useState<string>('Full Bible');
  const [tier, setTier] = useState<StudentTier>(profile.tier);
  const [difficulty, setDifficulty] = useState<QuizDifficulty>(tierToDifficulty(profile.tier));
  const [timedMode, setTimedMode] = useState<boolean>(true);
  const [count, setCount] = useState<5 | 10 | 15>(5);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [launchError, setLaunchError] = useState('');
  const [activeQuiz, setActiveQuiz] = useState<ActiveQuizState | null>(null);
  const [freeChargeUsedSession, setFreeChargeUsedSession] = useState(false);
  const [arenaTab, setArenaTab] = useState<'play' | 'bank' | 'cms'>('play');
  const [bankQuestions, setBankQuestions] = useState<BankQuestion[]>([]);
  const [removedBuiltinCount, setRemovedBuiltinCount] = useState(0);

  const refreshQuestionBank = async () => {
    const merged = await loadMergedQuestionBank();
    setBankQuestions(merged);
    setRemovedBuiltinCount(loadRemovedBuiltinIds().length);
  };

  useEffect(() => {
    void refreshQuestionBank();
  }, []);

  const launchBankQuestions = (
    selected: BankQuestion[],
    label: string,
    nextDifficulty?: QuizDifficulty
  ) => {
    if (selected.length === 0) return;
    const resolvedDifficulty = nextDifficulty ?? difficulty;
    const sessionId = `bank-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const converted = selected.map(bankQuestionToArenaQuestion);
    const quizCount: 5 | 10 | 15 = converted.length >= 15 ? 15 : converted.length >= 10 ? 10 : 5;
    setActiveQuiz({
      sessionId,
      topic: label,
      tier: difficultyToTier(resolvedDifficulty),
      difficulty: resolvedDifficulty,
      timed: timedMode,
      count: quizCount,
      questions: converted,
      source: 'fallback',
      sourceNotice: `Playing ${converted.length} verified questions from the HolyVibe Question Bank.`,
    });
  };

  const launchTriviaSession = async (params: {
    topic: string;
    tier: StudentTier;
    difficulty?: QuizDifficulty;
    timed?: boolean;
    count: 5 | 10 | 15;
    questRegion?: QuestRegion;
    loadingId: string;
  }) => {
    const resolvedDifficulty = params.difficulty ?? tierToDifficulty(params.tier);
    const resolvedTimed = params.timed ?? true;
    const sessionId = `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    setLoadingKey(params.loadingId);
    setLaunchError('');
    try {
      const res = await fetch('/api/generate-trivia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: params.topic,
          tier: params.tier,
          count: params.count,
        }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data?.questions) || data.questions.length === 0) {
        const fallback = selectFallbackQuestions(params.topic, params.tier, params.count);
        setActiveQuiz({
          sessionId,
          topic: params.topic,
          tier: params.tier,
          difficulty: resolvedDifficulty,
          timed: resolvedTimed,
          count: params.count,
          questRegion: params.questRegion,
          questions: fallback,
          source: 'fallback',
          sourceNotice: 'Playing from the curated quest bank.',
        });
        return;
      }

      setActiveQuiz({
        sessionId,
        topic: params.topic,
        tier: params.tier,
        difficulty: resolvedDifficulty,
        timed: resolvedTimed,
        count: params.count,
        questRegion: params.questRegion,
        questions: data.questions as ArenaQuestion[],
        source: data.source === 'gemini' ? 'gemini' : 'fallback',
        sourceNotice: typeof data.notice === 'string' ? data.notice : undefined,
      });
    } catch {
      const fallback = selectFallbackQuestions(params.topic, params.tier, params.count);
      setActiveQuiz({
        sessionId,
        topic: params.topic,
        tier: params.tier,
        difficulty: resolvedDifficulty,
        timed: resolvedTimed,
        count: params.count,
        questRegion: params.questRegion,
        questions: fallback,
        source: 'fallback',
        sourceNotice: 'Offline mode — playing from the curated quest bank.',
      });
    } finally {
      setLoadingKey(null);
    }
  };

  // Support launching a specific daily challenge topic from Home
  useEffect(() => {
    if (!pendingQuickTopic) return;
    onClearPendingQuickTopic?.();
    void launchTriviaSession({
      topic: pendingQuickTopic,
      tier: profile.tier,
      count: 5,
      loadingId: 'daily-challenge',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQuickTopic]);

  if (multiplayerRoom && (multiplayerRoom.status === 'finished' || multiplayerRoom.battlePhase === 'finished')) {
    return (
      <VictoryPodium
        room={multiplayerRoom}
        currentUser={profile}
        isRematching={isRematching}
        onAwardMatchRewards={onAwardMatchRewards}
        onRematch={onRematchRoom}
        onExit={onLeaveRoom}
        onCelebrate={onCelebrate}
      />
    );
  }

  if (multiplayerRoom && multiplayerRoom.status === 'playing') {
    return (
      <LiveBattleArena
        room={multiplayerRoom}
        currentUser={profile}
        onSubmitAnswer={onSubmitBattleAnswer}
        onAdvanceFirestorePhase={onAdvanceFirestorePhase}
        onExit={onLeaveRoom}
        onCelebrate={onCelebrate}
      />
    );
  }

  if (activeQuiz) {
    return (
      <QuizArenaOverlay
        topic={activeQuiz.topic}
        questRegion={activeQuiz.questRegion}
        questions={activeQuiz.questions}
        source={activeQuiz.source}
        sourceNotice={activeQuiz.sourceNotice}
        timed={activeQuiz.timed}
        sessionId={activeQuiz.sessionId}
        availableTalents={profile.talents}
        freePowerUpReady={!freeChargeUsedSession}
        onSpendTalents={(cost, usedFree) => {
          if (usedFree) setFreeChargeUsedSession(true);
          if (cost > 0) onSpendTalents(cost);
        }}
        onFinishSession={(s) =>
          onCompleteTriviaSession({
            ...s,
            sessionId: activeQuiz.sessionId,
            difficulty: activeQuiz.difficulty,
            timed: activeQuiz.timed,
          })
        }
        onReplay={() => {
          const replayTarget = activeQuiz;
          setActiveQuiz(null);
          void launchTriviaSession({
            topic: replayTarget.topic,
            tier: replayTarget.tier,
            difficulty: replayTarget.difficulty,
            timed: replayTarget.timed,
            count: replayTarget.count,
            questRegion: replayTarget.questRegion,
            loadingId: 'replay',
          });
        }}
        onExit={() => setActiveQuiz(null)}
        onCelebrate={onCelebrate}
      />
    );
  }

  if (multiplayerRoom && multiplayerRoom.status === 'waiting') {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF]">
            Challenges · Live Multiplayer
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171321] dark:text-white">
            Live Waiting Lobby
          </h1>
        </div>

        <LiveWaitingLobby
          room={multiplayerRoom}
          currentUser={profile}
          onToggleReady={onToggleReady}
          onSendEmoji={onSendEmoji}
          onStartMatch={onStartLiveRoom}
          onLeave={onLeaveRoom}
          onNotify={onNotify}
          startError={roomError}
        />
      </div>
    );
  }

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeRoomCode(joinCodeInput);
    if (clean.length < 4) return;
    onJoinRoomCode(clean);
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="space-y-3">
        <div>
          <p className="text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF]">
            Challenges &amp; Trivia · {tierMeta.name} ({tierMeta.translation})
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171321] dark:text-white">
            Bible Trivia &amp; Live Duels
          </h1>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-[18px] border border-[#EEE5F2] dark:border-white/10 bg-white/90 dark:bg-[#1B142C] p-1 shadow-xs max-w-full overflow-x-auto"
          role="tablist"
          aria-label="Arena sections"
        >
          {(
            [
              { id: 'play', label: 'Play Arena' },
              {
                id: 'bank',
                label: bankQuestions.length > 0 ? `Question Bank (${bankQuestions.length})` : 'Question Bank',
              },
              { id: 'cms', label: 'Content Manager' },
            ] as const
          ).map((tab) => {
            const active = arenaTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setArenaTab(tab.id)}
                className={`min-h-[44px] rounded-[13px] px-3.5 py-2 text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition ${
                  active
                    ? 'bg-gradient-to-r from-[#7515E8] to-[#D62BEA] text-white shadow-sm'
                    : 'text-[#6F6580] dark:text-[#C0B4D3] hover:bg-[#F5EEFF] dark:hover:bg-white/6'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {arenaTab === 'bank' && (
        <QuestionBankBrowser
          questions={bankQuestions}
          onPracticeQuestions={(selected, label) => launchBankQuestions(selected, label)}
        />
      )}

      {arenaTab === 'cms' && (
        <ContentManagerView
          questions={bankQuestions}
          removedBuiltinCount={removedBuiltinCount}
          onAddQuestion={(q) => {
            upsertCmsQuestion(q);
            void refreshQuestionBank();
          }}
          onImportBatch={(qs) => {
            appendCmsBatch(qs);
            void refreshQuestionBank();
          }}
          onRemoveQuestion={(id, isBuiltin) => {
            removeQuestionById(id, isBuiltin);
            void refreshQuestionBank();
          }}
          onRestoreBuiltins={() => {
            restoreAllBuiltins();
            void refreshQuestionBank();
          }}
          onNotify={onNotify}
        />
      )}

      {arenaTab === 'play' && (
      <>
      {/* 3-card Multiplayer Hub */}
      <section aria-labelledby="multiplayer-hub-title" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="multiplayer-hub-title" className="font-display text-sm font-bold text-[#4E4658] dark:text-[#D5C9E6]">
            Live Multiplayer
          </h2>
          {roomError && (
            <p role="alert" className="text-xs font-semibold text-rose-500">
              {roomError}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Create Private Challenge */}
          <button
            type="button"
            disabled={isRoomBusy}
            onClick={() => onSetShowCreateModal(true)}
            className="group rounded-[26px] hv-gradient-hero text-white p-6 text-left shadow-[0_18px_38px_-14px_rgba(117,21,232,0.45)] hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between disabled:opacity-60"
          >
            <div>
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-[16px] bg-white/18 text-white">
                <Plus className="h-6 w-6" />
              </span>
              <h3 className="mt-4 font-display text-lg font-extrabold">
                Create Private Challenge
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-white/82">
                Host a 1v1 Duel or Group Arena (up to 30 players) with custom topic, tier, and timer.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#F5BD43]">
              <Users className="h-4 w-4" />
              Configure Room
            </span>
          </button>

          {/* Card 2: Join with Code */}
          <div className="rounded-[26px] hv-card p-6 flex flex-col justify-between">
            <div>
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-[16px] bg-[#F2E9FF] dark:bg-[#2C1B49] text-[#7515E8] dark:text-[#C79BFF]">
                <KeyRound className="h-6 w-6" />
              </span>
              <h3 className="mt-4 font-display text-lg font-extrabold text-[#171321] dark:text-white">
                Join with Code
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#777180] dark:text-[#B8ADC9]">
                Enter your friend’s 6-character room code to jump straight into their lobby.
              </p>
            </div>

            <form onSubmit={handleJoinSubmit} className="mt-4 flex items-center gap-2">
              <input
                type="text"
                inputMode="text"
                maxLength={6}
                aria-label="Room code"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(normalizeRoomCode(e.target.value))}
                placeholder="VIBE42"
                className="min-w-0 flex-1 rounded-[16px] border border-[#E4D8EE] dark:border-white/15 bg-[#FAF6FD] dark:bg-[#140E22] px-3 py-2.5 text-sm font-mono font-bold tracking-widest uppercase text-[#171321] dark:text-white placeholder:text-[#A39AB0] focus:outline-none focus:ring-2 focus:ring-[#7515E8]"
              />
              <button
                type="submit"
                disabled={isRoomBusy || normalizeRoomCode(joinCodeInput).length < 4}
                className="shrink-0 rounded-full bg-[#7515E8] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#5E10BC] transition-colors cursor-pointer disabled:opacity-50"
              >
                {isRoomBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Join'}
              </button>
            </form>
          </div>

          {/* Card 3: Find Live Opponent */}
          <button
            type="button"
            disabled={isRoomBusy}
            onClick={onFindOpponent}
            className="group rounded-[26px] hv-card p-6 text-left hover:border-[#FF8A32]/60 hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between disabled:opacity-60"
          >
            <div>
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-[16px] bg-[#FFF0E5] dark:bg-[#3A2218] text-[#FF8A32]">
                {isRoomBusy ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <Swords className="h-6 w-6" />
                )}
              </span>
              <h3 className="mt-4 font-display text-lg font-extrabold text-[#171321] dark:text-white">
                Find Live Opponent
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#777180] dark:text-[#B8ADC9]">
                Random 1v1 matchmaking pairs you with an open duel room or launches Selah Bot.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#FF8A32]">
              <Search className="h-4 w-4" />
              Start Matchmaking
            </span>
          </button>
        </div>
      </section>

      {/* Weekly Community Challenge & Quick Random Quiz Strip */}
      <section className="rounded-[26px] hv-gradient-pastel border border-[#E9D7F7] dark:border-white/12 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] hv-gradient-gold text-white shadow-sm">
            <Trophy className="h-6 w-6" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#7515E8] dark:text-[#C79BFF]">
              {weeklyCup.weekLabel}
            </p>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-[#171321] dark:text-white">
              Community Focus: {weeklyCup.topic}
            </h2>
            <p className="text-xs text-[#6B617A] dark:text-[#C8BCDC]">
              Join friends this week to master {weeklyCup.topic} across {weeklyCup.goalQuestions} questions.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={Boolean(loadingKey)}
            onClick={() =>
              void launchTriviaSession({
                topic: weeklyCup.topic,
                tier: profile.tier,
                difficulty,
                timed: true,
                count: 5,
                loadingId: 'weekly-cup',
              })
            }
            className="rounded-full hv-gradient-cta px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
          >
            Play Weekly Cup
          </button>
          <button
            type="button"
            disabled={Boolean(loadingKey)}
            onClick={() => {
              const randomTopic = TRIVIA_TOPICS[Math.floor(Math.random() * TRIVIA_TOPICS.length)];
              void launchTriviaSession({
                topic: randomTopic,
                tier: difficultyToTier(difficulty),
                difficulty,
                timed: timedMode,
                count: 5,
                loadingId: 'random-quiz',
              });
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-[#23193C] border border-[#E4D8EE] dark:border-white/12 px-4 py-2 text-xs font-bold text-[#4B168D] dark:text-[#E9D5FF] cursor-pointer disabled:opacity-60"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Random Quiz
          </button>
        </div>
      </section>

      {/* 15 Bible Competition Modes Grid */}
      <section aria-labelledby="categories-heading" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="categories-heading" className="font-display text-lg font-bold text-[#171321] dark:text-white">
            Competition Modes &amp; Challenges
          </h2>
          <span className="text-xs text-[#777180] dark:text-[#B8ADC9]">
            {BIBLE_TRIVIA_CATEGORIES.length} official modes
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {BIBLE_TRIVIA_CATEGORIES.map((cat) => {
            const busy = loadingKey === `cat-${cat.id}`;
            return (
              <button
                key={cat.id}
                type="button"
                disabled={Boolean(loadingKey)}
                onClick={() => {
                  if (bankQuestions.length > 0) {
                    const picked = selectBankQuestionsForMode(
                      bankQuestions,
                      cat.id,
                      cat.id === 'expert-tournament' ? 10 : 5,
                      cat.id === 'expert-tournament' ? 'all' : 'all'
                    );
                    if (picked.length >= 5) {
                      launchBankQuestions(
                        picked,
                        cat.label,
                        cat.id === 'expert-tournament' ? 'expert' : difficulty
                      );
                      return;
                    }
                  }
                  void launchTriviaSession({
                    topic: cat.topicQuery,
                    tier: profile.tier,
                    count: 5,
                    loadingId: `cat-${cat.id}`,
                  });
                }}
                className={`rounded-[22px] ${cat.tintClass} border border-white/80 dark:border-white/10 p-3.5 text-left transition-all hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer disabled:opacity-60 flex flex-col justify-between min-h-[82px] shadow-[0_8px_20px_-14px_rgba(75,22,141,0.18)]`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-display text-xs sm:text-[13px] font-bold leading-snug">
                    {cat.label}
                  </span>
                  {busy && <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0 mt-0.5" />}
                </div>
                <span className="mt-1.5 text-[11px] opacity-80 truncate">{cat.description}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main 2-column layout: Winding Adventure Map + Custom AI Trivia Generator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <section
          className="lg:col-span-7 rounded-[28px] hv-card p-6 sm:p-8"
          aria-labelledby="adventure-map-title"
        >
          <div className="flex items-center justify-between gap-3 mb-6">
            <div>
              <h2 id="adventure-map-title" className="font-display text-xl font-bold text-[#171321] dark:text-white">
                Solo Quest Map
              </h2>
              <p className="mt-0.5 text-xs text-[#777180] dark:text-[#B8ADC9]">
                Complete each 5-question region to unlock the next era of Scripture.
              </p>
            </div>
            <span className="text-xs font-bold tabular-nums text-[#10B981] shrink-0">
              {completedQuests.length}/{QUEST_REGIONS.length} Cleared
            </span>
          </div>

          <div className="relative flex flex-col items-center gap-3.5 py-2">
            <div
              aria-hidden="true"
              className="pointer-events-none hidden sm:block absolute top-10 bottom-10 left-1/2 -translate-x-1/2 w-1 rounded-full bg-[#EEE5F2] dark:bg-white/10"
            />

            {QUEST_REGIONS.map((region, idx) => {
              const unlocked = isRegionUnlocked(idx, completedQuests);
              const completed = completedQuests.includes(region.id);
              const isCurrent = unlocked && !completed;
              const isLoading = loadingKey === region.id;
              const offsetClass = NODE_OFFSETS[idx % NODE_OFFSETS.length];

              return (
                <button
                  key={region.id}
                  type="button"
                  disabled={!unlocked || Boolean(loadingKey)}
                  onClick={() =>
                    void launchTriviaSession({
                      topic: region.topic,
                      tier: profile.tier,
                      count: 5,
                      questRegion: region,
                      loadingId: region.id,
                    })
                  }
                  className={`relative z-10 w-full max-w-sm rounded-[22px] border p-4 text-left transition-all flex items-center gap-4 ${offsetClass} ${
                    completed
                      ? 'bg-[#E9FBF3] dark:bg-[#143328]/60 border-[#10B981]/35 hover:border-[#10B981] cursor-pointer'
                      : isCurrent
                      ? 'bg-white dark:bg-[#23193C] border-[#7515E8] ring-2 ring-[#7515E8]/22 shadow-[0_14px_30px_-14px_rgba(117,21,232,0.34)] hover:-translate-y-0.5 cursor-pointer'
                      : 'bg-[#FAF6FD] dark:bg-white/[0.02] border-[#EEE5F2] dark:border-white/8 opacity-65 cursor-not-allowed'
                  }`}
                >
                  <span
                    className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] font-extrabold text-sm tabular-nums ${
                      completed
                        ? 'bg-[#10B981] text-white'
                        : isCurrent
                        ? 'hv-gradient-cta text-white'
                        : 'bg-[#EEE5F2] dark:bg-white/10 text-[#777180] dark:text-[#B8ADC9]'
                    }`}
                  >
                    {isLoading ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : completed ? (
                      <Check className="h-6 w-6 stroke-[2.5]" />
                    ) : unlocked ? (
                      <Play className="h-5 w-5 fill-current ml-0.5" />
                    ) : (
                      <Lock className="h-4 w-4" />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-bold text-[#171321] dark:text-white truncate">
                      {region.order}. {region.title}
                    </p>
                    <p className="text-xs text-[#777180] dark:text-[#B8ADC9] truncate">
                      {region.subtitle}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold tabular-nums text-[#7515E8] dark:text-[#C79BFF]">
                      {completed
                        ? 'Replay · 5 Questions'
                        : unlocked
                        ? `5 Questions · +${region.xpBonus} XP Bonus`
                        : 'Complete previous region to unlock'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Custom AI Trivia Generator */}
        <section
          className="lg:col-span-5 rounded-[28px] hv-card p-6 sm:p-7 space-y-5 lg:sticky lg:top-24"
          aria-labelledby="custom-generator-title"
        >
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7515E8] dark:text-[#C79BFF]">
              <Sparkles className="h-4 w-4" />
              Smart Trivia Builder
            </div>
            <h2 id="custom-generator-title" className="mt-1 font-display text-xl font-bold text-[#171321] dark:text-white">
              Custom Quest Generator
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#777180] dark:text-[#B8ADC9]">
              Pick any Bible book or theme, adjust depth, and choose your round length.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="trivia-topic" className="block text-xs font-semibold text-[#4E4658] dark:text-[#D5C9E6] mb-1.5">
                Topic or Book
              </label>
              <select
                id="trivia-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-[16px] border border-[#E4D8EE] dark:border-white/15 bg-[#FAF6FD] dark:bg-[#140E22] px-3.5 py-2.5 text-sm font-medium text-[#171321] dark:text-[#F8F4FF] focus:outline-none focus:ring-2 focus:ring-[#7515E8]"
              >
                {TRIVIA_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#4E4658] dark:text-[#D5C9E6] mb-1.5">
                Difficulty Level
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { id: 'beginner', label: 'Beginner', sub: 'Explorer' },
                    { id: 'intermediate', label: 'Intermediate', sub: 'Trailblazer' },
                    { id: 'advanced', label: 'Advanced', sub: 'Scholar' },
                    { id: 'expert', label: 'Expert', sub: 'Deep Study' },
                  ] as const
                ).map((d) => {
                  const active = difficulty === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setDifficulty(d.id);
                        setTier(difficultyToTier(d.id));
                      }}
                      className={`rounded-[16px] border px-2 py-2.5 text-center transition-all cursor-pointer ${
                        active
                          ? 'border-[#7515E8] bg-[#F5EEFF] dark:bg-[#7515E8]/25 text-[#4B168D] dark:text-[#E9D5FF] font-bold'
                          : 'border-[#EEE5F2] dark:border-white/10 text-[#777180] dark:text-[#B8ADC9] hover:bg-[#FAF6FD] dark:hover:bg-white/5'
                      }`}
                    >
                      <p className="text-xs font-semibold">{d.label}</p>
                      <p className="text-[10px] opacity-75">{d.sub}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-[16px] border border-[#EEE5F2] dark:border-white/10 bg-[#FAF6FD] dark:bg-white/[0.03] px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#171321] dark:text-white">
                <Clock className="h-4 w-4 text-[#FF8A32]" />
                <span>Timed Challenge (20s/Q)</span>
              </div>
              <button
                type="button"
                aria-pressed={timedMode}
                onClick={() => setTimedMode((prev) => !prev)}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  timedMode
                    ? 'bg-[#FF8A32] text-white'
                    : 'bg-[#EEE5F2] dark:bg-white/12 text-[#6B617A] dark:text-[#C8BCDC]'
                }`}
              >
                {timedMode ? 'Timed On' : 'Untimed'}
              </button>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#4E4658] dark:text-[#D5C9E6] mb-1.5">
                Question Count
              </p>
              <div className="grid grid-cols-3 gap-2">
                {([5, 10, 15] as const).map((n) => {
                  const active = count === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setCount(n)}
                      className={`rounded-[16px] border py-2.5 text-sm font-bold tabular-nums transition-all cursor-pointer ${
                        active
                          ? 'border-[#7515E8] bg-[#7515E8] text-white'
                          : 'border-[#EEE5F2] dark:border-white/10 text-[#4E4658] dark:text-[#D5C9E6] hover:bg-[#FAF6FD] dark:hover:bg-white/5'
                      }`}
                    >
                      {n} Qs
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {launchError && <p className="text-xs text-rose-500">{launchError}</p>}

          <button
            type="button"
            disabled={Boolean(loadingKey)}
            onClick={() =>
              void launchTriviaSession({
                topic,
                tier,
                difficulty,
                timed: timedMode,
                count,
                loadingId: 'custom',
              })
            }
            className="w-full inline-flex items-center justify-center gap-2 rounded-full hv-gradient-cta px-5 py-3.5 text-sm font-bold text-white active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
          >
            {loadingKey === 'custom' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Preparing Quest...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Launch {count}-Question Quest
              </>
            )}
          </button>

          <p className="text-[11px] leading-relaxed text-[#777180] dark:text-[#B8ADC9]">
            Includes Wisdom Scroll, Shield of Faith, and Double Talents power-ups—your first charge each match is free.
          </p>
        </section>
      </div>

      {/* Personal Performance Analytics & Challenge History */}
      <section className="rounded-[28px] hv-card p-6 sm:p-7 space-y-5" aria-labelledby="analytics-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7515E8] dark:text-[#C79BFF]">
              <BarChart3 className="h-4 w-4" />
              Personal Performance Analytics
            </p>
            <h2 id="analytics-heading" className="mt-0.5 font-display text-xl font-extrabold text-[#171321] dark:text-white">
              Your Trivia Stats &amp; History
            </h2>
          </div>
          {analytics.topCategory && (
            <span className="rounded-full bg-[#E9FBF3] dark:bg-[#143328] px-3 py-1 text-xs font-bold text-[#047857] dark:text-[#6EE7B7]">
              Top Topic: {analytics.topCategory}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-[20px] bg-[#FAF6FD] dark:bg-white/[0.04] border border-[#EEE5F2] dark:border-white/10 p-4">
            <p className="text-[11px] font-semibold text-[#777180] dark:text-[#B8ADC9]">Rounds Played</p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#171321] dark:text-white">
              {analytics.totalAttempts}
            </p>
          </div>
          <div className="rounded-[20px] bg-[#FAF6FD] dark:bg-white/[0.04] border border-[#EEE5F2] dark:border-white/10 p-4">
            <p className="text-[11px] font-semibold text-[#777180] dark:text-[#B8ADC9]">Accuracy</p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#10B981]">
              {analytics.overallAccuracyPct}%
            </p>
          </div>
          <div className="rounded-[20px] bg-[#FAF6FD] dark:bg-white/[0.04] border border-[#EEE5F2] dark:border-white/10 p-4">
            <p className="text-[11px] font-semibold text-[#777180] dark:text-[#B8ADC9]">Questions Answered</p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#7515E8] dark:text-[#C79BFF]">
              {analytics.totalQuestions}
            </p>
          </div>
          <div className="rounded-[20px] bg-[#FAF6FD] dark:bg-white/[0.04] border border-[#EEE5F2] dark:border-white/10 p-4">
            <p className="text-[11px] font-semibold text-[#777180] dark:text-[#B8ADC9]">Best Combo</p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#FF8A32]">
              {analytics.bestStreak}x
            </p>
          </div>
        </div>

        {analytics.recentAttempts.length === 0 ? (
          <p className="text-xs text-[#777180] dark:text-[#B8ADC9] py-2">
            Complete a Solo Quest, Category Quiz, or Weekly Cup round to start tracking your accuracy and challenge history.
          </p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
            <div className="space-y-2.5">
              <h3 className="font-display text-sm font-bold text-[#171321] dark:text-white">
                Category Breakdown
              </h3>
              {analytics.categoryBreakdown.slice(0, 5).map((cat) => (
                <div key={cat.topic} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-[#4E4658] dark:text-[#D9CFE8] truncate">{cat.topic}</span>
                    <span className="tabular-nums text-[#7515E8] dark:text-[#C79BFF]">
                      {cat.accuracyPct}% ({cat.correctCount}/{cat.totalQuestions})
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#EEE5F2] dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#7515E8] to-[#10B981]"
                      style={{ width: `${cat.accuracyPct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2.5">
              <h3 className="font-display text-sm font-bold text-[#171321] dark:text-white">
                Recent Challenge History
              </h3>
              <div className="space-y-2">
                {analytics.recentAttempts.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[16px] bg-[#FAF6FD] dark:bg-white/[0.03] border border-[#EEE5F2] dark:border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#171321] dark:text-white truncate">{item.topic}</p>
                      <p className="text-[11px] text-[#777180] dark:text-[#B8ADC9] capitalize">
                        {item.difficulty} · {item.timed ? 'Timed' : 'Untimed'} · +{item.earnedXp} XP
                      </p>
                    </div>
                    <span className="font-extrabold tabular-nums text-[#10B981] shrink-0">
                      {item.correctCount}/{item.totalQuestions}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
      </>
      )}

      <CreateChallengeModal
        open={showCreateModal}
        defaultTier={profile.tier}
        isCreating={isRoomBusy}
        error={roomError}
        onClose={() => onSetShowCreateModal(false)}
        onCreate={onCreateRoom}
      />

      <MatchmakingModal
        open={matchmakingOpen}
        elapsedSeconds={matchmakingElapsed}
        isStartingBot={isStartingBot}
        onPlayVsBot={onPlayVsBot}
        onCancel={onCancelMatchmaking}
      />
    </div>
  );
}

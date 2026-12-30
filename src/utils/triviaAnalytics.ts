import type { QuizAttempt, StudentTier } from '../types/holyVibe';

export type QuizDifficulty = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export function difficultyToTier(difficulty: QuizDifficulty): StudentTier {
  if (difficulty === 'beginner') return 'explorer';
  if (difficulty === 'advanced' || difficulty === 'expert') return 'scholar';
  return 'trailblazer';
}

export function tierToDifficulty(tier: StudentTier): QuizDifficulty {
  if (tier === 'explorer') return 'beginner';
  if (tier === 'scholar') return 'advanced';
  return 'intermediate';
}

export interface CategoryStat {
  topic: string;
  attempts: number;
  totalQuestions: number;
  correctCount: number;
  accuracyPct: number;
}

export interface TriviaAnalyticsSummary {
  totalAttempts: number;
  totalQuestions: number;
  totalCorrect: number;
  overallAccuracyPct: number;
  bestStreak: number;
  topCategory: string | null;
  categoryBreakdown: CategoryStat[];
  recentAttempts: QuizAttempt[];
}

export function computeTriviaAnalytics(history: QuizAttempt[]): TriviaAnalyticsSummary {
  if (history.length === 0) {
    return {
      totalAttempts: 0,
      totalQuestions: 0,
      totalCorrect: 0,
      overallAccuracyPct: 0,
      bestStreak: 0,
      topCategory: null,
      categoryBreakdown: [],
      recentAttempts: [],
    };
  }

  let totalQuestions = 0;
  let totalCorrect = 0;
  let bestStreak = 0;

  const byTopic = new Map<string, { attempts: number; totalQ: number; correct: number }>();

  for (const item of history) {
    totalQuestions += Math.max(0, item.totalQuestions);
    totalCorrect += Math.max(0, item.correctCount);
    bestStreak = Math.max(bestStreak, item.bestStreak || 0);

    const key = item.topic || 'Full Bible';
    const prev = byTopic.get(key) ?? { attempts: 0, totalQ: 0, correct: 0 };
    byTopic.set(key, {
      attempts: prev.attempts + 1,
      totalQ: prev.totalQ + Math.max(0, item.totalQuestions),
      correct: prev.correct + Math.max(0, item.correctCount),
    });
  }

  const categoryBreakdown: CategoryStat[] = Array.from(byTopic.entries())
    .map(([topic, stat]) => ({
      topic,
      attempts: stat.attempts,
      totalQuestions: stat.totalQ,
      correctCount: stat.correct,
      accuracyPct: stat.totalQ > 0 ? Math.round((stat.correct / stat.totalQ) * 100) : 0,
    }))
    .sort((a, b) => b.accuracyPct - a.accuracyPct || b.attempts - a.attempts);

  const recentAttempts = [...history]
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
    .slice(0, 8);

  return {
    totalAttempts: history.length,
    totalQuestions,
    totalCorrect,
    overallAccuracyPct: totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0,
    bestStreak,
    topCategory: categoryBreakdown[0]?.topic ?? null,
    categoryBreakdown,
    recentAttempts,
  };
}

/**
 * Prevents duplicate XP/talent payouts if a quiz summary or rematch fires twice.
 */
export function hasAlreadyRewardedSession(
  rewardedIds: string[],
  sessionId: string
): boolean {
  if (!sessionId) return false;
  return rewardedIds.includes(sessionId);
}

export function getWeeklyCompetitionInfo(date: Date = new Date()): {
  weekLabel: string;
  topic: string;
  goalQuestions: number;
} {
  const startOfYear = new Date(date.getFullYear(), 0, 1);
  const weekNum = Math.max(
    1,
    Math.ceil(((date.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getDay() + 1) / 7)
  );
  const topics = [
    'The 4 Gospels',
    'Heroes of Faith',
    'Psalms & Proverbs',
    'Miracles of Jesus',
    'Acts & Epistles',
    'Genesis',
  ];
  return {
    weekLabel: `Week ${weekNum} Community Cup`,
    topic: topics[weekNum % topics.length],
    goalQuestions: 15,
  };
}

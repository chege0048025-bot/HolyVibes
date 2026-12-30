import type { MemoryReviewRecord } from '../types/holyVibe';

export type MemoryRating = 'again' | 'good' | 'easy';

export function computeNextMemoryReview(
  existing: MemoryReviewRecord | undefined,
  verseId: string,
  rating: MemoryRating,
  now: Date = new Date()
): MemoryReviewRecord {
  const prevReps = existing?.repetitions ?? 0;
  const prevInterval = existing?.intervalDays ?? 1;
  const prevEase = existing?.easeFactor ?? 2.5;
  const prevCorrect = existing?.correctCount ?? 0;
  const prevAttempts = existing?.attemptCount ?? 0;

  let repetitions = prevReps;
  let intervalDays = prevInterval;
  let easeFactor = prevEase;
  const isCorrect = rating !== 'again';

  if (rating === 'again') {
    repetitions = 0;
    intervalDays = 1;
    easeFactor = Math.max(1.3, prevEase - 0.2);
  } else if (rating === 'good') {
    repetitions = prevReps + 1;
    intervalDays = repetitions === 1 ? 1 : repetitions === 2 ? 3 : Math.round(prevInterval * prevEase);
    easeFactor = Math.max(1.3, prevEase);
  } else {
    repetitions = prevReps + 1;
    intervalDays = repetitions === 1 ? 3 : Math.round(prevInterval * prevEase * 1.3);
    easeFactor = Math.min(3.0, prevEase + 0.15);
  }

  const nextDate = new Date(now.getTime() + intervalDays * 86_400_000);
  return {
    verseId,
    repetitions,
    intervalDays,
    easeFactor: Math.round(easeFactor * 100) / 100,
    nextReviewIso: nextDate.toISOString(),
    lastReviewedIso: now.toISOString(),
    correctCount: prevCorrect + (isCorrect ? 1 : 0),
    attemptCount: prevAttempts + 1,
  };
}

export function isVerseDueForReview(
  record: MemoryReviewRecord | undefined,
  now: Date = new Date()
): boolean {
  if (!record) return true;
  const dueTime = new Date(record.nextReviewIso).getTime();
  if (Number.isNaN(dueTime)) return true;
  return dueTime <= now.getTime();
}

export function splitVerseForArrange(text: string): string[] {
  const words = text
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  if (words.length <= 10) return words;
  // Group longer verses into short natural 2-word chunks for phone-friendly arranging.
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += 2) {
    chunks.push(words.slice(i, i + 2).join(' '));
  }
  return chunks;
}

export function scrambleChunks(chunks: string[], seed = 1): string[] {
  const copy = [...chunks];
  let s = seed || 1;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = Math.floor((s / 4294967296) * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  // Ensure order differs from solution when possible
  if (copy.length > 1 && copy.every((val, idx) => val === chunks[idx])) {
    [copy[0], copy[copy.length - 1]] = [copy[copy.length - 1], copy[0]];
  }
  return copy;
}

export function checkArrangedOrder(expected: string[], selected: string[]): boolean {
  if (expected.length !== selected.length) return false;
  return expected.every((chunk, idx) => chunk === selected[idx]);
}

export function computeMemoryStats(records: Record<string, MemoryReviewRecord>, totalVerses: number, now: Date = new Date()) {
  const list = Object.values(records);
  const totalAttempts = list.reduce((sum, r) => sum + (r.attemptCount || 0), 0);
  const totalCorrect = list.reduce((sum, r) => sum + (r.correctCount || 0), 0);
  const accuracyPct = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
  const dueCount = Math.max(0, totalVerses - list.filter((r) => !isVerseDueForReview(r, now)).length);
  return {
    reviewedVerses: list.length,
    totalAttempts,
    accuracyPct,
    dueCount,
  };
}

export type VerseDueStatus = 'overdue' | 'due_today' | 'new' | 'scheduled';
export type HomeMemoryDeckMode = 'all' | 'overdue' | 'saved';

export interface HomeMemoryQueueItem<T extends { id: string; reference: string; theme: string }> {
  verse: T;
  record?: MemoryReviewRecord;
  status: VerseDueStatus;
  daysOverdue: number;
}

function toLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getVerseDueStatus(
  record: MemoryReviewRecord | undefined,
  now: Date = new Date()
): { status: VerseDueStatus; daysOverdue: number } {
  if (!record) {
    return { status: 'new', daysOverdue: 0 };
  }
  const dueTime = new Date(record.nextReviewIso).getTime();
  if (Number.isNaN(dueTime)) {
    return { status: 'due_today', daysOverdue: 0 };
  }
  const nowTime = now.getTime();
  if (dueTime > nowTime) {
    return { status: 'scheduled', daysOverdue: 0 };
  }
  const diffDays = Math.floor((nowTime - dueTime) / 86_400_000);
  const dueDayKey = toLocalDayKey(new Date(dueTime));
  const todayKey = toLocalDayKey(now);
  if (diffDays >= 1 || dueDayKey < todayKey) {
    return { status: 'overdue', daysOverdue: Math.max(1, diffDays) };
  }
  return { status: 'due_today', daysOverdue: 0 };
}

export function computeReviewedTodayCount(
  records: Record<string, MemoryReviewRecord>,
  now: Date = new Date()
): number {
  const todayKey = toLocalDayKey(now);
  return Object.values(records).filter((r) => {
    if (!r.lastReviewedIso) return false;
    const d = new Date(r.lastReviewedIso);
    if (Number.isNaN(d.getTime())) return false;
    return toLocalDayKey(d) === todayKey;
  }).length;
}

export function buildHomeMemoryQueue<T extends { id: string; reference: string; theme: string }>(
  verses: T[],
  records: Record<string, MemoryReviewRecord>,
  options: {
    mode: HomeMemoryDeckMode;
    theme?: string;
    savedVerseRefs?: string[];
  },
  now: Date = new Date()
): {
  items: HomeMemoryQueueItem<T>[];
  overdueCount: number;
  dueTodayCount: number;
  newCount: number;
  reviewedToday: number;
} {
  const savedSet = new Set((options.savedVerseRefs ?? []).map((r) => r.toLowerCase()));
  const enriched: HomeMemoryQueueItem<T>[] = verses.map((verse) => {
    const record = records[verse.id];
    const { status, daysOverdue } = getVerseDueStatus(record, now);
    return { verse, record, status, daysOverdue };
  });

  const overdueCount = enriched.filter((i) => i.status === 'overdue').length;
  const dueTodayCount = enriched.filter((i) => i.status === 'due_today').length;
  const newCount = enriched.filter((i) => i.status === 'new').length;
  const reviewedToday = computeReviewedTodayCount(records, now);

  let filtered = enriched;
  if (options.theme && options.theme !== 'All') {
    filtered = filtered.filter((i) => i.verse.theme === options.theme);
  }
  if (options.mode === 'overdue') {
    filtered = filtered.filter((i) => i.status === 'overdue' || i.status === 'due_today');
  } else if (options.mode === 'saved') {
    filtered = filtered.filter((i) => savedSet.has(i.verse.reference.toLowerCase()));
  }

  const rank: Record<VerseDueStatus, number> = {
    overdue: 0,
    due_today: 1,
    new: 2,
    scheduled: 3,
  };

  filtered.sort((a, b) => {
    if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
    if (a.status === 'overdue' && b.status === 'overdue') {
      return b.daysOverdue - a.daysOverdue;
    }
    return 0;
  });

  return {
    items: filtered,
    overdueCount,
    dueTodayCount,
    newCount,
    reviewedToday,
  };
}


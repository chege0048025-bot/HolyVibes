import assert from 'node:assert/strict';
import test from 'node:test';
import type { MemoryReviewRecord } from '../types/holyVibe';
import {
  buildHomeMemoryQueue,
  computeReviewedTodayCount,
  getVerseDueStatus,
} from './memoryLab';

const SAMPLE_VERSES = [
  { id: 'v1', reference: 'Psalm 23:1', theme: 'Peace' },
  { id: 'v2', reference: 'Proverbs 3:5', theme: 'Wisdom' },
  { id: 'v3', reference: 'John 3:16', theme: 'Love' },
  { id: 'v4', reference: 'Philippians 4:13', theme: 'Strength' },
];

const NOW = new Date('2026-12-30T12:00:00.000Z');

function makeRecord(
  verseId: string,
  nextReviewIso: string,
  lastReviewedIso = '2026-12-25T10:00:00.000Z'
): MemoryReviewRecord {
  return {
    verseId,
    repetitions: 1,
    intervalDays: 1,
    easeFactor: 2.5,
    nextReviewIso,
    lastReviewedIso,
    correctCount: 1,
    attemptCount: 1,
  };
}

test('getVerseDueStatus classifies overdue, due_today, new, and scheduled accurately', () => {
  assert.deepEqual(getVerseDueStatus(undefined, NOW), { status: 'new', daysOverdue: 0 });

  const overdueRec = makeRecord('v1', '2026-12-27T12:00:00.000Z');
  assert.deepEqual(getVerseDueStatus(overdueRec, NOW), { status: 'overdue', daysOverdue: 3 });

  const dueTodayRec = makeRecord('v2', '2026-12-30T08:00:00.000Z');
  assert.deepEqual(getVerseDueStatus(dueTodayRec, NOW), { status: 'due_today', daysOverdue: 0 });

  const futureRec = makeRecord('v3', '2027-01-02T12:00:00.000Z');
  assert.deepEqual(getVerseDueStatus(futureRec, NOW), { status: 'scheduled', daysOverdue: 0 });
});

test('buildHomeMemoryQueue prioritizes most overdue verses first and counts reviewed today', () => {
  const records: Record<string, MemoryReviewRecord> = {
    v1: makeRecord('v1', '2026-12-28T12:00:00.000Z'), // 2 days overdue
    v2: makeRecord('v2', '2026-12-25T12:00:00.000Z'), // 5 days overdue
    v3: makeRecord('v3', '2027-01-03T12:00:00.000Z', '2026-12-30T09:00:00.000Z'), // reviewed today, scheduled
  };

  const result = buildHomeMemoryQueue(SAMPLE_VERSES, records, { mode: 'all' }, NOW);
  assert.equal(result.overdueCount, 2);
  assert.equal(result.dueTodayCount, 0);
  assert.equal(result.newCount, 1);
  assert.equal(result.reviewedToday, 1);
  assert.deepEqual(
    result.items.map((i) => i.verse.id),
    ['v2', 'v1', 'v4', 'v3']
  );

  const overdueOnly = buildHomeMemoryQueue(SAMPLE_VERSES, records, { mode: 'overdue' }, NOW);
  assert.deepEqual(
    overdueOnly.items.map((i) => i.verse.id),
    ['v2', 'v1']
  );
});

test('buildHomeMemoryQueue respects saved refs and theme filters', () => {
  const records: Record<string, MemoryReviewRecord> = {};
  const saved = buildHomeMemoryQueue(
    SAMPLE_VERSES,
    records,
    { mode: 'saved', savedVerseRefs: ['john 3:16'] },
    NOW
  );
  assert.deepEqual(
    saved.items.map((i) => i.verse.id),
    ['v3']
  );

  const themed = buildHomeMemoryQueue(
    SAMPLE_VERSES,
    records,
    { mode: 'all', theme: 'Wisdom' },
    NOW
  );
  assert.deepEqual(
    themed.items.map((i) => i.verse.id),
    ['v2']
  );
});

test('computeReviewedTodayCount ignores reviews from previous days', () => {
  const records: Record<string, MemoryReviewRecord> = {
    v1: makeRecord('v1', '2027-01-01T00:00:00.000Z', '2026-12-30T07:15:00.000Z'),
    v2: makeRecord('v2', '2027-01-01T00:00:00.000Z', '2026-12-29T23:59:59.000Z'),
  };
  assert.equal(computeReviewedTodayCount(records, NOW), 1);
});

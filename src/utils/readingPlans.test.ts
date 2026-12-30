import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getReadingPlanStats,
  STUDENT_READING_PLANS,
  toggleReadingPlanDay,
} from '../data/readingPlans.ts';
import {
  getOfflineStudyGuideReply,
  getOfflineVerseStudyNotes,
} from './offlineStudyGuides.ts';

test('student reading plans contain 9 rich themed plans with complete daily guides', () => {
  assert.equal(STUDENT_READING_PLANS.length, 9);
  for (const plan of STUDENT_READING_PLANS) {
    assert.equal(plan.days.length, plan.durationDays, `Plan ${plan.id} days count mismatch`);
    for (const day of plan.days) {
      assert.ok(day.title.length > 3);
      assert.ok(day.book.length > 2);
      assert.ok(day.chapter >= 1);
      assert.ok(day.summary.length > 20);
      assert.ok(day.reflectionQuestion.length > 10);
      assert.ok(day.prayerPrompt.length > 10);
    }
  }
});

test('toggleReadingPlanDay and getReadingPlanStats compute completion accurately', () => {
  const plan = STUDENT_READING_PLANS[0];
  let progress = toggleReadingPlanDay({}, plan.id, 1);
  progress = toggleReadingPlanDay(progress, plan.id, 2);
  let stats = getReadingPlanStats(plan, progress);
  assert.equal(stats.completedCount, 2);
  assert.equal(stats.nextDay, 3);
  assert.equal(stats.isCompleted, false);

  progress = toggleReadingPlanDay(progress, plan.id, 2);
  stats = getReadingPlanStats(plan, progress);
  assert.equal(stats.completedCount, 1);
  assert.equal(stats.nextDay, 2);
});

test('offline study guides match student topics and provide tier-aware verse notes', () => {
  const anxietyReply = getOfflineStudyGuideReply('How does Psalm 23 help with stress?', 'trailblazer');
  assert.ok(anxietyReply.references.length >= 2);
  assert.ok(anxietyReply.answer.toLowerCase().includes('shepherd'));

  const verseNotes = getOfflineVerseStudyNotes(
    'Philippians',
    4,
    6,
    'Do not be anxious about anything, but in everything by prayer...',
    'scholar'
  );
  assert.ok(verseNotes.meaning.length > 20);
  assert.ok(verseNotes.context.length > 15);
  assert.ok(verseNotes.reflectionQuestion.length > 15);
});

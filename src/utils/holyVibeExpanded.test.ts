import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { BIBLE_BOOKS_META } from '../data/bibleBooksMeta';
import { BIBLE_PEOPLE, BIBLE_PERSON_CATEGORIES, getCharacterOfTheDay } from '../data/biblePeople';
import { EXTRA_BIBLE_STORIES } from '../data/bibleStoriesExtra';
import {
  BIBLE_CHARACTER_PROFILES,
  BIBLE_TIMELINE_EVENTS,
  TIMELINE_ERAS,
} from '../data/bibleTimeline';
import { DAILY_INSPIRATIONS, getDailyInspiration } from '../data/dailyInspiration';
import {
  DEVOTIONAL_CATEGORIES,
  DEVOTIONALS,
  getDailyDevotional,
  MONTHLY_DEVOTIONAL_PLAN,
  WEEKLY_DEVOTIONAL_PLAN,
} from '../data/devotionals';
import { LIVING_WORD_TOPICS } from '../data/livingWord';
import { maskVerseWords, matchesMemoryWord, MEMORY_VERSES } from '../data/memoryVerses';
import { BIBLE_BOOKS_66 } from './bible';
import { CURATED_GUIDED_OUTLINES, GUIDED_PRAYER_FOCUSES } from './journey';
import {
  checkArrangedOrder,
  computeMemoryStats,
  computeNextMemoryReview,
  isVerseDueForReview,
  scrambleChunks,
  splitVerseForArrange,
} from './memoryLab';
import {
  DEFAULT_NOTIFICATION_REMINDERS,
  normalizeNotificationPrefs,
  shouldFireReminder,
} from './notifications';
import {
  computeTriviaAnalytics,
  difficultyToTier,
  getWeeklyCompetitionInfo,
  hasAlreadyRewardedSession,
  tierToDifficulty,
} from './triviaAnalytics';

function readStoryMetadata() {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'src/data/bibleStories.ts'), 'utf8');
  const idMatches = Array.from(src.matchAll(/id:\s*'((?:ot|nt)-[a-z0-9-]+)'/g)).map((m) => m[1]);
  const otIds = idMatches.filter((id) => id.startsWith('ot-'));
  const ntIds = idMatches.filter((id) => id.startsWith('nt-'));
  return { src, idMatches, otIds, ntIds };
}

test('Bible Stories includes all 23 unique stories (10 OT + 13 NT)', () => {
  const { idMatches, otIds, ntIds } = readStoryMetadata();
  assert.equal(idMatches.length, 23);
  assert.equal(otIds.length, 10);
  assert.equal(ntIds.length, 13);
  assert.equal(new Set(idMatches).size, 23);
});

test('Timeline events and character profiles link to existing story IDs across 11 eras', () => {
  const { idMatches } = readStoryMetadata();
  const storyIds = new Set([...idMatches, ...EXTRA_BIBLE_STORIES.map((s) => s.id)]);
  assert.equal(TIMELINE_ERAS.length, 11);
  assert.ok(BIBLE_TIMELINE_EVENTS.length >= 12);
  for (const ev of BIBLE_TIMELINE_EVENTS) {
    if (ev.linkedStoryId) {
      assert.ok(
        storyIds.has(ev.linkedStoryId),
        `Timeline event ${ev.id} references unknown linkedStoryId ${ev.linkedStoryId}`
      );
    }
  }
  assert.ok(BIBLE_CHARACTER_PROFILES.length >= 8);
  for (const ch of BIBLE_CHARACTER_PROFILES) {
    if (ch.linkedStoryId) {
      assert.ok(
        storyIds.has(ch.linkedStoryId),
        `Character ${ch.id} references unknown linkedStoryId ${ch.linkedStoryId}`
      );
    }
  }
});

test('Scripture Memory masking and word matching behave deterministically', () => {
  assert.equal(MEMORY_VERSES.length, 12);
  const sample = 'Your word is a lamp to my feet, and a light for my path.';
  const readMode = maskVerseWords(sample, 0);
  assert.equal(readMode.filter((t) => t.isHidden).length, 0);

  const allHidden = maskVerseWords(sample, 100);
  assert.equal(allHidden.filter((t) => t.isHidden).length, allHidden.length);

  const halfHidden = maskVerseWords(sample, 50);
  const hiddenCount = halfHidden.filter((t) => t.isHidden).length;
  assert.ok(hiddenCount > 0 && hiddenCount < halfHidden.length);

  assert.equal(matchesMemoryWord('Feet,', 'feet'), true);
  assert.equal(matchesMemoryWord('PATH', 'path'), true);
  assert.equal(matchesMemoryWord('light', 'lamp'), false);
});

test('Daily Inspiration rotates deterministically and links to valid memory verses', () => {
  const memoryIds = new Set(MEMORY_VERSES.map((v) => v.id));
  assert.ok(DAILY_INSPIRATIONS.length >= 10);
  for (const entry of DAILY_INSPIRATIONS) {
    assert.ok(memoryIds.has(entry.memoryVerseId), `Daily inspiration ${entry.id} links invalid verse ${entry.memoryVerseId}`);
  }
  const d1 = getDailyInspiration(new Date('2026-03-10T10:00:00Z'));
  const d1Again = getDailyInspiration(new Date('2026-03-10T22:00:00Z'));
  assert.equal(d1.id, d1Again.id);
});

test('Guided Prayer Room includes all 12 themes with curated outlines', () => {
  assert.equal(GUIDED_PRAYER_FOCUSES.length, 12);
  for (const focus of GUIDED_PRAYER_FOCUSES) {
    const outline = CURATED_GUIDED_OUTLINES[focus.id];
    assert.ok(outline, `Missing curated outline for ${focus.id}`);
    assert.ok(outline.adoration.length > 0);
    assert.ok(outline.surrender.length > 0);
    assert.ok(outline.thanksgiving.length > 0);
  }
});

test('Trivia analytics computes accuracy, breakdown, and duplicate-reward guard', () => {
  assert.equal(difficultyToTier('beginner'), 'explorer');
  assert.equal(difficultyToTier('intermediate'), 'trailblazer');
  assert.equal(difficultyToTier('advanced'), 'scholar');
  assert.equal(tierToDifficulty('scholar'), 'advanced');

  assert.equal(hasAlreadyRewardedSession(['s-1', 's-2'], 's-1'), true);
  assert.equal(hasAlreadyRewardedSession(['s-1', 's-2'], 's-3'), false);

  const weekly = getWeeklyCompetitionInfo(new Date('2026-04-15T12:00:00Z'));
  assert.ok(weekly.weekLabel.includes('Community Cup'));

  const summary = computeTriviaAnalytics([
    {
      id: 'a1',
      sessionId: 's-1',
      topic: 'Genesis',
      difficulty: 'beginner',
      timed: true,
      totalQuestions: 5,
      correctCount: 4,
      accuracyPct: 80,
      bestStreak: 3,
      earnedXp: 100,
      earnedTalents: 20,
      completedAt: '2026-04-10T10:00:00Z',
      mode: 'solo',
    },
    {
      id: 'a2',
      sessionId: 's-2',
      topic: 'The 4 Gospels',
      difficulty: 'intermediate',
      timed: false,
      totalQuestions: 5,
      correctCount: 5,
      accuracyPct: 100,
      bestStreak: 5,
      earnedXp: 120,
      earnedTalents: 25,
      completedAt: '2026-04-12T10:00:00Z',
      mode: 'daily',
    },
  ]);

  assert.equal(summary.totalAttempts, 2);
  assert.equal(summary.totalQuestions, 10);
  assert.equal(summary.totalCorrect, 9);
  assert.equal(summary.overallAccuracyPct, 90);
  assert.equal(summary.bestStreak, 5);
  assert.equal(summary.topCategory, 'The 4 Gospels');
});

test('Notification reminders normalize defaults and block duplicate same-day sends', () => {
  assert.equal(DEFAULT_NOTIFICATION_REMINDERS.length, 5);
  const prefs = normalizeNotificationPrefs(null, true);
  assert.equal(prefs.reminders.find((r) => r.id === 'prayer')?.enabled, true);

  const bibleRem = prefs.reminders.find((r) => r.id === 'bible')!;
  assert.equal(shouldFireReminder(bibleRem, '08:00', '2026-04-15', {}), true);
  assert.equal(
    shouldFireReminder(bibleRem, '08:00', '2026-04-15', { bible: '2026-04-15' }),
    false
  );
  assert.equal(shouldFireReminder(bibleRem, '09:00', '2026-04-15', {}), false);
});

test('Expanded Bible stories, People, and 66-Book Explorer data are complete and consistent', () => {
  const { idMatches } = readStoryMetadata();
  const extraIds = EXTRA_BIBLE_STORIES.map((s) => s.id);
  assert.equal(extraIds.length, 18);
  const allStoryIds = new Set([...idMatches, ...extraIds]);
  assert.equal(allStoryIds.size, 41);

  assert.equal(BIBLE_PERSON_CATEGORIES.length, 8);
  assert.equal(BIBLE_PEOPLE.length, 20);
  for (const person of BIBLE_PEOPLE) {
    for (const sid of person.relatedStoryIds) {
      assert.ok(allStoryIds.has(sid), `Person ${person.id} references unknown story ${sid}`);
    }
  }
  const cotd = getCharacterOfTheDay(new Date('2026-07-04T09:00:00Z'));
  assert.equal(cotd.id, getCharacterOfTheDay(new Date('2026-07-04T21:00:00Z')).id);

  assert.equal(BIBLE_BOOKS_META.length, 66);
  assert.deepEqual(
    BIBLE_BOOKS_META.map((b) => b.name),
    BIBLE_BOOKS_66.map((b) => b.name)
  );
});

test('Daily Devotionals and Living the Word cover all requested categories', () => {
  assert.equal(DEVOTIONAL_CATEGORIES.length, 16);
  assert.equal(DEVOTIONALS.length, 18);
  assert.equal(WEEKLY_DEVOTIONAL_PLAN.length, 7);
  assert.equal(MONTHLY_DEVOTIONAL_PLAN.length, 18);
  const d = getDailyDevotional(new Date('2026-08-01T08:00:00Z'));
  assert.equal(d.id, getDailyDevotional(new Date('2026-08-01T20:00:00Z')).id);

  assert.equal(LIVING_WORD_TOPICS.length, 18);
  for (const topic of LIVING_WORD_TOPICS) {
    assert.ok(topic.actionChallenge.length > 10);
    assert.ok(topic.passages.length >= 1);
    assert.ok(topic.passages[0].text.length > 10);
    assert.ok(topic.passages[0].reference.length > 3);
  }
});

test('Memory Lab spaced repetition and arrange-verse helpers work deterministically', () => {
  const now = new Date('2026-05-01T12:00:00Z');
  const firstGood = computeNextMemoryReview(undefined, 'v1', 'good', now);
  assert.equal(firstGood.repetitions, 1);
  assert.equal(firstGood.intervalDays, 1);
  assert.equal(firstGood.correctCount, 1);
  assert.equal(isVerseDueForReview(firstGood, now), false);

  const secondEasy = computeNextMemoryReview(firstGood, 'v1', 'easy', new Date('2026-05-02T13:00:00Z'));
  assert.equal(secondEasy.repetitions, 2);
  assert.ok(secondEasy.intervalDays >= 3);

  const resetAgain = computeNextMemoryReview(secondEasy, 'v1', 'again', now);
  assert.equal(resetAgain.repetitions, 0);
  assert.equal(resetAgain.intervalDays, 1);

  const chunks = splitVerseForArrange('The Lord is my shepherd I shall not want');
  const scrambled = scrambleChunks(chunks, 7);
  assert.equal(scrambled.length, chunks.length);
  assert.equal(checkArrangedOrder(chunks, chunks), true);
  assert.equal(checkArrangedOrder(chunks, scrambled), false);

  const stats = computeMemoryStats({ v1: firstGood }, 12, now);
  assert.equal(stats.reviewedVerses, 1);
  assert.equal(stats.accuracyPct, 100);
  assert.equal(stats.dueCount, 11);

  assert.equal(difficultyToTier('expert'), 'scholar');
});

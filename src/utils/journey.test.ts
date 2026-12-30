import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeSquadStats,
  evaluateAchievements,
  generateSquadCode,
  getCuratedGuidedOutline,
  getFaithImpactProgress,
  getLeagueDivision,
  GUIDED_PRAYER_FOCUSES,
  normalizeSquadCode,
} from './journey.ts';

test('getLeagueDivision maps weekly XP to Bronze through Kingdom Crown', () => {
  assert.equal(getLeagueDivision(0).id, 'bronze');
  assert.equal(getLeagueDivision(199).id, 'bronze');
  assert.equal(getLeagueDivision(200).id, 'silver');
  assert.equal(getLeagueDivision(450).id, 'gold');
  assert.equal(getLeagueDivision(800).id, 'emerald');
  assert.equal(getLeagueDivision(1300).id, 'kingdom-crown');
  assert.equal(getLeagueDivision(2500).nextDivisionXp, null);
});

test('evaluateAchievements unlocks expected badges and computes partial progress', () => {
  const list = evaluateAchievements({
    streakCount: 7,
    completedBooks: ['Genesis'],
    completedQuests: ['creation'],
    completedChapters: ['genesis-1', 'john-1'],
    prayersOffered: 3,
    answeredPrayersCount: 1,
    wallPrayedCount: 2,
    duelWins: 4,
    weeklyXp: 650,
    completedStoriesCount: 5,
    exploredBooksCount: 3,
    memorizedVersesCount: 3,
    completedDevotionalsCount: 3,
    triviaQuestionsAnswered: 10,
    livingActionsCount: 3,
  });

  assert.equal(list.length, 9);
  const byId = Object.fromEntries(list.map((a) => [a.id, a]));
  assert.equal(byId['first-steps'].unlocked, true);
  assert.equal(byId['word-seeker'].unlocked, true);
  assert.equal(byId['bible-explorer'].unlocked, false);
  assert.equal(byId['bible-explorer'].current, 3);
  assert.equal(byId['bible-explorer'].progressPct, 60);
  assert.equal(byId['prayerful-heart'].unlocked, true);
  assert.equal(byId['scripture-keeper'].unlocked, true);
  assert.equal(byId['bible-scholar'].unlocked, false);
  assert.equal(byId['bible-scholar'].current, 10);
  assert.equal(byId['faithful-seven'].unlocked, true);
  assert.equal(byId['story-discoverer'].unlocked, true);
  assert.equal(byId['wisdom-seeker'].unlocked, true);
});

test('getFaithImpactProgress computes sponsored bibles and next milestone accurately', () => {
  const low = getFaithImpactProgress(250);
  assert.equal(low.completedCount, 0);
  assert.equal(low.biblesSponsored, 0);
  assert.equal(low.nextMilestone.id, 'devotional-pack');
  assert.equal(low.talentsToNext, 250);
  assert.equal(low.progressPct, 50);

  const mid = getFaithImpactProgress(1200);
  assert.equal(mid.completedCount, 2);
  assert.equal(mid.biblesSponsored, 1);
  assert.equal(mid.nextMilestone.id, 'study-kit');
  assert.equal(mid.talentsToNext, 1300);

  const top = getFaithImpactProgress(6000);
  assert.equal(top.progressPct, 100);
  assert.equal(top.talentsToNext, 0);
  assert.equal(top.biblesSponsored, 6);
});

test('generateSquadCode produces clean 6-character uppercase alphanumeric codes', () => {
  const code = generateSquadCode();
  assert.equal(code.length, 6);
  assert.match(code, /^[A-Z0-9]{6}$/);
  assert.equal(normalizeSquadCode(' vibe 42 '), 'VIBE42');
});

test('computeSquadStats totals weekly XP and computes average/top streak', () => {
  const stats = computeSquadStats([
    { uid: 'a', displayName: 'Maya', avatarEmoji: '🌿', weeklyXp: 420, streakCount: 6 },
    { uid: 'b', displayName: 'Noah', avatarEmoji: '🔥', weeklyXp: 380, streakCount: 12 },
  ]);
  assert.equal(stats.totalWeeklyXp, 800);
  assert.equal(stats.topStreak, 12);
  assert.equal(stats.averageStreak, 9);
  assert.equal(stats.memberCount, 2);

  assert.equal(computeSquadStats([]).totalWeeklyXp, 0);
});

test('all 12 guided prayer focuses have complete curated 3-part outlines', () => {
  assert.equal(GUIDED_PRAYER_FOCUSES.length, 12);
  for (const id of [
    'morning-prayer',
    'evening-prayer',
    'repentance',
    'exam-focus',
    'peace-anxiety',
    'morning-gratitude',
    'friends-family',
  ]) {
    assert.ok(GUIDED_PRAYER_FOCUSES.some((f) => f.id === id));
  }
  for (const focus of GUIDED_PRAYER_FOCUSES) {
    const outline = getCuratedGuidedOutline(focus.id);
    assert.ok(outline.title.length > 5);
    assert.ok(outline.adoration.length > 20);
    assert.ok(outline.surrender.length > 20);
    assert.ok(outline.thanksgiving.length > 20);
    assert.ok(outline.scriptureRef.length > 3);
  }
});

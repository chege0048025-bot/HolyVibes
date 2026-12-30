import assert from 'node:assert/strict';
import test from 'node:test';
import { BIBLICAL_LOCATIONS, GEOGRAPHY_REGIONS } from '../data/bibleGeography';
import { BATCH_001_OLD_TESTAMENT } from '../data/questionBank/batch001';
import { BATCH_002_NEW_TESTAMENT } from '../data/questionBank/batch002';
import { BATCH_003_DISCOVERY_AND_LIVING } from '../data/questionBank/batch003';
import { BATCH_004_EXPANSION_PACK } from '../data/questionBank/batch004';
import { BATCH_005_CENTENNIAL } from '../data/questionBank/batch005';
import { getLegacyFallbackAsBankQuestions } from '../data/questionBank';
import { QUESTION_CATEGORIES_50, QUESTION_FORMATS_18 } from '../types/questionBank';
import { BIBLE_TRIVIA_CATEGORIES } from './prayerChallenges';
import {
  bankQuestionToArenaQuestion,
  computeQuestionBankStats,
  isValidScriptureReference,
  parseQuestionsCsv,
  parseQuestionsJson,
  queryQuestions,
  selectBankQuestionsForMode,
  validateAndDeduplicateBatch,
  validateQuestion,
} from './questionBank';

function loadAllSync() {
  return [
    ...BATCH_001_OLD_TESTAMENT,
    ...BATCH_002_NEW_TESTAMENT,
    ...BATCH_003_DISCOVERY_AND_LIVING,
    ...BATCH_004_EXPANSION_PACK,
    ...BATCH_005_CENTENNIAL,
    ...getLegacyFallbackAsBankQuestions(),
  ];
}

test('question bank schema defines exactly 50 categories and 18 question formats', () => {
  assert.equal(QUESTION_CATEGORIES_50.length, 50);
  assert.equal(new Set(QUESTION_CATEGORIES_50).size, 50);
  assert.equal(QUESTION_FORMATS_18.length, 18);
  assert.equal(new Set(QUESTION_FORMATS_18).size, 18);
});

test('all built-in question batches pass validation with zero duplicates and full coverage', () => {
  const all = loadAllSync();
  const preview = validateAndDeduplicateBatch(all, []);
  assert.equal(preview.rejected.length, 0, JSON.stringify(preview.rejected));
  assert.equal(preview.duplicates.length, 0, JSON.stringify(preview.duplicates));
  assert.equal(preview.accepted.length, all.length);

  const stats = computeQuestionBankStats(preview.accepted);
  assert.equal(stats.coveredCategoriesCount, 50);
  assert.equal(stats.coveredFormatsCount, 18);
  for (const level of [1, 2, 3, 4, 5] as const) {
    assert.ok(stats.byDifficultyLevel[level] >= 1, `Missing difficulty level ${level}`);
  }
});

test('validateQuestion rejects invalid references and mismatched answers', () => {
  const bad = validateQuestion({
    id: 'bad-1',
    category: 'Gospel of John',
    book: 'John',
    reference: 'NotARef',
    difficultyLevel: 2,
    type: 'multiple_choice',
    question: 'Who is the Good Shepherd?',
    options: ['Jesus', 'Saul', 'Ahab', 'Pilate'],
    correctAnswer: 'MissingOption',
    explanation: 'Too short',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.length >= 2);
  assert.equal(isValidScriptureReference('1 Corinthians 13:4-7'), true);
  assert.equal(isValidScriptureReference('Genesis 1:1'), true);
  assert.equal(isValidScriptureReference('12345'), false);
});

test('duplicate detector catches exact and paraphrased near-duplicate questions', () => {
  const existing = [BATCH_001_OLD_TESTAMENT[0]];
  const preview = validateAndDeduplicateBatch(
    [
      { ...BATCH_001_OLD_TESTAMENT[0], id: 'dup-exact' },
      {
        ...BATCH_001_OLD_TESTAMENT[0],
        id: 'dup-near',
        question: 'Complete the opening verse of the Bible: In the beginning God created the heavens and the ___',
      },
    ],
    existing
  );
  assert.equal(preview.accepted.length, 0);
  assert.equal(preview.duplicates.length, 2);
});

test('queryQuestions filters by category, level, search text, and paginates accurately', () => {
  const all = loadAllSync();
  const page1 = queryQuestions(all, { difficultyLevel: 2, page: 1, pageSize: 10 });
  assert.equal(page1.items.length, 10);
  assert.ok(page1.totalPages >= 2);
  assert.ok(page1.items.every((q) => q.difficultyLevel === 2));

  const searchRes = queryQuestions(all, { search: 'Jericho', page: 1, pageSize: 20 });
  assert.ok(searchRes.total >= 1);
  assert.ok(
    searchRes.items.some((q) => q.question.toLowerCase().includes('jericho') || q.tags.includes('jericho'))
  );
});

test('CSV and JSON parsers import valid rows and report malformed inputs', () => {
  const jsonOk = parseQuestionsJson(JSON.stringify([{ id: 'j1', question: 'Test question?' }]));
  assert.equal(jsonOk.error, undefined);
  assert.equal(jsonOk.rows.length, 1);

  const jsonBad = parseQuestionsJson('{broken');
  assert.ok(jsonBad.error);

  const csvOk = parseQuestionsCsv(
    'id,category,book,reference,difficultyLevel,type,question,options,correctAnswer,explanation,context,tags\n' +
      'c1,Psalms,Psalms,Psalm 23:1,1,complete_scripture,"The Lord is my ___.","shepherd|king|pilot|baker",shepherd,"God cares gently like a loving shepherd for His flock.","Famous psalm.","psalm|comfort"'
  );
  assert.equal(csvOk.error, undefined);
  assert.equal(csvOk.rows.length, 1);
  assert.deepEqual(csvOk.rows[0].options, ['shepherd', 'king', 'pilot', 'baker']);
});

test('every one of the 15 competition modes draws valid ArenaQuestion items', () => {
  const all = loadAllSync();
  for (const mode of BIBLE_TRIVIA_CATEGORIES) {
    const picked = selectBankQuestionsForMode(all, mode.id, 5, 'all', () => 0.42);
    assert.equal(picked.length, 5, `Mode ${mode.id} did not return 5 questions`);
    for (const bq of picked) {
      const aq = bankQuestionToArenaQuestion(bq);
      assert.ok(aq.options[aq.correctIndex] === bq.correctAnswer);
    }
  }
});

test('bibleGeography contains distinct valid locations within map viewport', () => {
  assert.ok(BIBLICAL_LOCATIONS.length >= 16);
  const ids = new Set(BIBLICAL_LOCATIONS.map((l) => l.id));
  assert.equal(ids.size, BIBLICAL_LOCATIONS.length);
  const regionSet = new Set<string>(GEOGRAPHY_REGIONS);
  for (const loc of BIBLICAL_LOCATIONS) {
    assert.ok(regionSet.has(loc.region), `Invalid region: ${loc.region}`);
    assert.ok(loc.mapX >= 0 && loc.mapX <= 800, `mapX out of bounds for ${loc.id}`);
    assert.ok(loc.mapY >= 0 && loc.mapY <= 420, `mapY out of bounds for ${loc.id}`);
    assert.ok(loc.scriptureRefs.length >= 1);
    assert.ok(loc.keyEvents.length >= 1);
  }
});

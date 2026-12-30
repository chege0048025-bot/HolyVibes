import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BIBLE_BOOKS_66,
  buildChapterSpeechText,
  findCatalogBook,
  formatVerseReference,
  isValidBookAndChapter,
  makeChapterKey,
  makeVerseHighlightId,
} from '../utils/bible.ts';
import { getPreloadedChapter, QUICK_JUMP_CHAPTERS } from '../data/bibleLibrary.ts';

test('catalog contains all 66 canonical books (39 OT + 27 NT)', () => {
  assert.equal(BIBLE_BOOKS_66.length, 66);
  const ot = BIBLE_BOOKS_66.filter((b) => b.testament === 'Old');
  const nt = BIBLE_BOOKS_66.filter((b) => b.testament === 'New');
  assert.equal(ot.length, 39);
  assert.equal(nt.length, 27);
});

test('all 13 requested key chapters are preloaded with readable verses', () => {
  assert.equal(QUICK_JUMP_CHAPTERS.length, 13);
  for (const item of QUICK_JUMP_CHAPTERS) {
    const ch = getPreloadedChapter(item.book, item.chapter);
    assert.ok(ch, `Expected preloaded chapter for ${item.book} ${item.chapter}`);
    assert.ok(ch.verses.length >= 6, `Expected at least 6 verses in ${item.book} ${item.chapter}`);
  }
});

test('validation and key formatting helpers behave accurately', () => {
  assert.equal(findCatalogBook('Psalms')?.chapters, 150);
  assert.equal(isValidBookAndChapter('Genesis', 1), true);
  assert.equal(isValidBookAndChapter('Genesis', 51), false);
  assert.equal(isValidBookAndChapter('UnknownBook', 1), false);
  assert.equal(makeChapterKey('1 Corinthians', 13), '1-corinthians-13');
  assert.equal(makeVerseHighlightId('John', 3, 16), 'john-3-v16');
  assert.equal(formatVerseReference('Philippians', 4, 13), 'Philippians 4:13');
});

test('buildChapterSpeechText outputs clean spoken narration string', () => {
  const ps23 = getPreloadedChapter('Psalms', 23)!;
  const spoken = buildChapterSpeechText(ps23);
  assert.ok(spoken.includes('Psalms chapter 23'));
  assert.ok(spoken.includes('Yahweh is my shepherd'));
});

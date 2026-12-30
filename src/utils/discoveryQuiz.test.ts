import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDiscoveryMiniQuiz } from './discoveryQuiz.ts';

function seededRng(seed = 42) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

test('buildDiscoveryMiniQuiz generates valid 5-question quizzes for People, Geography, and Timeline', () => {
  for (const kind of ['people', 'geography', 'timeline'] as const) {
    const questions = buildDiscoveryMiniQuiz(kind, 5, seededRng(13));
    assert.equal(questions.length, 5, `Expected 5 ${kind} questions`);
    for (const q of questions) {
      assert.ok(q.prompt.length > 15);
      assert.equal(q.options.length, 4);
      assert.equal(new Set(q.options).size, 4);
      assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
      assert.ok(q.explanation.length > 10);
      assert.ok(q.reference.length > 2);
    }
  }
});

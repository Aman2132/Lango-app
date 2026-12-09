import assert from "node:assert/strict";
import test from "node:test";
import { buildQuizSession, QUIZ_CATEGORIES } from "../src/lib/quizBank.ts";

test("all 5 quiz categories build valid non-empty sessions", () => {
  assert.equal(QUIZ_CATEGORIES.length, 5);

  for (const cat of QUIZ_CATEGORIES) {
    const questions = buildQuizSession(cat.id, 6);
    assert.ok(questions.length >= 5, `${cat.id} should have >= 5 questions`);

    const ids = new Set(questions.map((q) => q.id));
    assert.equal(ids.size, questions.length, `${cat.id} IDs must be unique`);

    for (const q of questions) {
      assert.equal(q.category, cat.id);
      assert.ok(q.prompt.length > 5);
      assert.ok(q.explanation.length > 5);
      assert.ok(q.xp > 0);
      if (cat.id !== "speak-challenge") {
        assert.ok(q.options && q.options.length >= 3);
        assert.ok(q.options.includes(q.correctAnswer));
      } else {
        assert.ok(q.expectedSpeech && q.expectedSpeech.length > 5);
      }
    }
  }
});

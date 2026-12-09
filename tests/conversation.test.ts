import assert from "node:assert/strict";
import test from "node:test";
import {
  generateLocalTutorReply,
  getScenarioById,
  SCENARIOS,
} from "../src/lib/conversationEngine.ts";
import { analyzeConversationSpeech } from "../src/lib/pronunciation.ts";

test("all 6 conversation scenarios have valid openings and suggestions", () => {
  assert.equal(SCENARIOS.length, 6);
  for (const s of SCENARIOS) {
    assert.ok(s.openingLine.length > 10);
    assert.ok(s.suggestedReplies.length >= 2);
    assert.equal(getScenarioById(s.id).id, s.id);
  }
});

test("generateLocalTutorReply produces encouraging reply ending with a question", () => {
  const report = analyzeConversationSpeech("I am agree this is good", 0.92);
  const result = generateLocalTutorReply(
    "free",
    "I am agree this is good",
    1,
    report,
  );
  assert.ok(result.reply.includes("I agree"));
  assert.ok(result.reply.includes("?"));
  assert.ok(result.followUpHint.length > 5);
});

test("coffee scenario reacts naturally to questions", () => {
  const result = generateLocalTutorReply(
    "coffee",
    "What is your most popular drink?",
    0,
  );
  assert.ok(result.reply.toLowerCase().includes("latte"));
  assert.ok(result.reply.includes("?"));
});

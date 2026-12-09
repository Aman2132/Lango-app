import assert from "node:assert/strict";
import test from "node:test";
import {
  analyzeConversationSpeech,
  analyzeShadowingAttempt,
  detectGrammarTips,
} from "../src/lib/pronunciation.ts";

test("analyzeShadowingAttempt scores exact match at 100%", () => {
  const report = analyzeShadowingAttempt(
    "I think three thousand people saw the show.",
    "I think three thousand people saw the show",
  );
  assert.equal(report.score, 100);
  assert.equal(report.clarityLabel, "Crystal Clear");
  assert.ok(report.words.every((w) => w.status === "correct"));
});

test("analyzeShadowingAttempt flags close phonetic substitutions (sink vs think, tree vs three)", () => {
  const report = analyzeShadowingAttempt(
    "I think three thousand people saw the show.",
    "I sink tree thousand people saw the show",
  );
  assert.ok(report.score < 100 && report.score >= 70);
  const thinkWord = report.words.find((w) => w.expected === "think");
  const threeWord = report.words.find((w) => w.expected === "three");
  assert.equal(thinkWord?.status, "close");
  assert.equal(threeWord?.status, "close");
  assert.ok(report.flaggedTrickyWords.includes("think"));
  assert.ok(report.flaggedTrickyWords.includes("three"));
});

test("analyzeConversationSpeech detects tricky ESL words and grammar slips", () => {
  const report = analyzeConversationSpeech(
    "I am agree we should discuss about comfortable clothes on Wednesday",
    0.9,
  );
  assert.ok(report.flaggedTrickyWords.includes("comfortable"));
  assert.ok(report.flaggedTrickyWords.includes("clothes"));
  assert.ok(report.flaggedTrickyWords.includes("wednesday"));
  assert.ok(report.grammarTips.length >= 2);
  assert.ok(report.naturalRephrase?.includes("I agree"));
  assert.ok(!report.naturalRephrase?.toLowerCase().includes("discuss about"));
});

test("detectGrammarTips catches common past-tense and third-person errors", () => {
  const past = detectGrammarTips("I didn't went to the store yesterday night");
  assert.equal(past.grammarTips.length, 2);
  assert.ok(past.naturalRephrase?.includes("didn't go"));
  assert.ok(past.naturalRephrase?.includes("last night"));

  const thirdPerson = detectGrammarTips("He go to school every morning");
  assert.equal(thirdPerson.grammarTips.length, 1);
  assert.equal(thirdPerson.naturalRephrase, "He goes to school every morning");
});

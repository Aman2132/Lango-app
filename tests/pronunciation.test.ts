import assert from "node:assert/strict";
import test from "node:test";
import { generateChatReport } from "../src/lib/chatReport.ts";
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

test("detectGrammarTips catches expanded spoken grammar mistakes", () => {
  const missingAm = detectGrammarTips("I going to office");
  assert.ok(missingAm.naturalRephrase?.includes("I am going"));

  const extraAm = detectGrammarTips("I am live in London");
  assert.ok(extraAm.naturalRephrase?.includes("I live"));

  const havePast = detectGrammarTips("I have went there");
  assert.ok(havePast.naturalRephrase?.includes("have gone"));

  const subjVerb = detectGrammarTips("She don't like coffee");
  assert.ok(subjVerb.naturalRephrase?.includes("She doesn't"));

  const article = detectGrammarTips("I ate a apple");
  assert.ok(article.naturalRephrase?.includes("an apple"));

  const homePrep = detectGrammarTips("I want to go to home");
  assert.ok(homePrep.naturalRephrase?.includes("go home"));

  const duration = detectGrammarTips("I have lived here since 3 years");
  assert.ok(duration.naturalRephrase?.includes("for 3 years"));
});

test("analyzeConversationSpeech marks contextual, alternative, and segment pronunciation issues", () => {
  const contextual = analyzeConversationSpeech("I sink so");
  const thinkEntry = contextual.words.find((w) => w.expected === "think");
  assert.equal(thinkEntry?.status, "missed");
  assert.equal(thinkEntry?.spoken, "sink");

  const withAlt = analyzeConversationSpeech(
    "I bought a boat today",
    undefined,
    ["I bought a coat today"],
  );
  const boatEntry = withAlt.words.find((w) => w.expected === "boat");
  assert.equal(boatEntry?.status, "close");

  const withSeg = analyzeConversationSpeech(
    "Hello morning friend",
    0.9,
    [],
    [
      { segment: "Hello", confidence: 0.96 },
      { segment: "morning", confidence: 0.48 },
      { segment: "friend", confidence: 0.92 },
    ],
  );
  const morningEntry = withSeg.words.find((w) => w.expected === "morning");
  assert.equal(morningEntry?.status, "missed");
});

test("generateChatReport computes scores, CEFR band, corrections, and pronunciation watchlist", () => {
  const msg1Report = analyzeConversationSpeech("I sink I am live here since 3 years");
  const msg2Report = analyzeConversationSpeech("We visited a comfortable restaurant yesterday");
  const report = generateChatReport([
    {
      id: "t1",
      role: "tutor",
      text: "Hey there! Tell me about where you live.",
      timestamp: 1,
    },
    {
      id: "u1",
      role: "user",
      text: "I sink I am live here since 3 years",
      timestamp: 2,
      report: msg1Report,
    },
    {
      id: "u2",
      role: "user",
      text: "We visited a comfortable restaurant yesterday",
      timestamp: 3,
      report: msg2Report,
    },
  ]);

  assert.equal(report.turnsCount, 2);
  assert.ok(report.totalWords >= 12);
  assert.ok(["A2", "B1", "B2", "C1"].includes(report.cefrLevel));
  assert.equal(report.corrections.length, 1);
  assert.ok(report.pronunciationFocus.some((p) => p.word === "think" && p.status === "missed"));
  assert.ok(report.pronunciationFocus.some((p) => p.word === "comfortable"));
  assert.ok(report.strengths.length >= 1);
  assert.ok(report.nextSteps.length >= 1);
});

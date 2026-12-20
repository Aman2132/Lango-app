import type {
  CefrLevel,
  ChatCorrectionItem,
  ChatMessage,
  ChatPronunciationItem,
  ChatSessionReport,
} from "../types/lango.ts";
import { tokenizeWords } from "./pronunciation.ts";

function scoreToCefr(score: number): { level: CefrLevel; label: string } {
  if (score >= 88) return { level: "C1", label: "Advanced Fluency" };
  if (score >= 75) return { level: "B2", label: "Upper Intermediate" };
  if (score >= 60) return { level: "B1", label: "Intermediate" };
  return { level: "A2", label: "Elementary" };
}

function buildVerdict(
  turnsCount: number,
  overallScore: number,
  correctionsCount: number,
  missedCount: number,
): string {
  if (turnsCount === 0) {
    return "Speak a few sentences in Talk to unlock your personalized English report.";
  }
  if (overallScore >= 88 && correctionsCount === 0 && missedCount === 0) {
    return "Excellent spoken English! Your sentences sounded natural, clear, and well-structured.";
  }
  if (overallScore >= 75) {
    return "Strong conversational flow. Polish the highlighted grammar tweaks and sound tips below to sound even more native.";
  }
  if (overallScore >= 60) {
    return "Good communication! Focus on the corrected sentence patterns and tap each pronunciation word to hear it slowly.";
  }
  return "Nice effort speaking out loud. Practice the corrected phrases below at slow speed to build smooth muscle memory.";
}

const SEVERITY_RANK: Record<ChatPronunciationItem["status"], number> = {
  missed: 0,
  close: 1,
  tip: 2,
  correct: 3,
};

/**
 * Computes a comprehensive English coaching report from the active chat timeline,
 * aggregating grammar corrections, mispronounced/tricky words, CEFR band, and strengths.
 */
export function generateChatReport(messages: ChatMessage[]): ChatSessionReport {
  const userMessages = messages.filter((m) => m.role === "user");
  const turnsCount = userMessages.length;

  if (turnsCount === 0) {
    return {
      overallScore: 0,
      cefrLevel: "B1",
      cefrLabel: "Ready to Assess",
      verdict: buildVerdict(0, 0, 0, 0),
      grammarScore: 0,
      pronunciationScore: 0,
      fluencyScore: 0,
      turnsCount: 0,
      totalWords: 0,
      uniqueWords: 0,
      avgWordsPerTurn: 0,
      corrections: [],
      pronunciationFocus: [],
      strengths: [],
      nextSteps: [
        "Open the mic and answer Lango's question in a full sentence.",
        "Speak at least 2–3 turns so Lango can score grammar, pronunciation, and fluency.",
      ],
    };
  }

  let totalWords = 0;
  const uniqueSet = new Set<string>();
  const corrections: ChatCorrectionItem[] = [];
  let totalGrammarIssues = 0;
  let totalPronScore = 0;
  let missedOrCloseCount = 0;

  const pronMap = new Map<string, ChatPronunciationItem>();

  for (const msg of userMessages) {
    const tokens = tokenizeWords(msg.text);
    totalWords += tokens.length;
    for (const t of tokens) uniqueSet.add(t);

    const report = msg.report;
    if (report) {
      totalPronScore += report.score;

      if (report.grammarTips.length > 0) {
        totalGrammarIssues += report.grammarTips.length;
        corrections.push({
          id: msg.id,
          originalSentence: msg.text,
          correctedSentence:
            report.naturalRephrase ??
            report.grammarTips.map((g) => g.corrected).join(" / "),
          tips: report.grammarTips,
        });
      }

      for (const w of report.words) {
        if (w.status === "correct") continue;
        if (w.status === "missed" || w.status === "close") {
          missedOrCloseCount += 1;
        }
        const key = w.expected.toLowerCase();
        const existing = pronMap.get(key);
        const tip =
          w.tip ??
          `Practice saying "${w.expected}" clearly and stress the main vowel.`;

        if (existing) {
          existing.count += 1;
          if (SEVERITY_RANK[w.status] < SEVERITY_RANK[existing.status]) {
            existing.status = w.status;
            existing.heard = w.spoken !== w.expected ? w.spoken : existing.heard;
            existing.tip = tip;
          }
          if (!existing.ipa && w.ipa) existing.ipa = w.ipa;
          if (!existing.syllables && w.syllables) {
            existing.syllables = w.syllables;
          }
        } else {
          pronMap.set(key, {
            word: w.expected,
            heard: w.spoken && w.spoken !== w.expected ? w.spoken : undefined,
            status: w.status,
            ipa: w.ipa,
            syllables: w.syllables,
            tip,
            count: 1,
          });
        }
      }
    } else {
      totalPronScore += 88;
    }
  }

  const avgWordsPerTurn = Math.round((totalWords / turnsCount) * 10) / 10;
  const uniqueWords = uniqueSet.size;
  const lexicalRatio = totalWords > 0 ? uniqueWords / totalWords : 0;

  // Component scores in [45, 99]
  const grammarScore = Math.max(
    45,
    Math.min(
      99,
      Math.round(97 - (totalGrammarIssues / turnsCount) * 16),
    ),
  );

  const avgPronRaw = totalPronScore / turnsCount;
  const pronunciationScore = Math.max(
    45,
    Math.min(
      99,
      Math.round(avgPronRaw - (missedOrCloseCount / turnsCount) * 2),
    ),
  );

  // Fluency reflects sentence length richness + vocabulary diversity + turn count.
  const lengthComponent = Math.min(1, avgWordsPerTurn / 9) * 34;
  const diversityComponent = Math.min(1, lexicalRatio / 0.78) * 16;
  const engagementComponent = Math.min(1, turnsCount / 4) * 8;
  const fluencyScore = Math.max(
    48,
    Math.min(99, Math.round(41 + lengthComponent + diversityComponent + engagementComponent)),
  );

  const overallScore = Math.round(
    grammarScore * 0.35 + pronunciationScore * 0.38 + fluencyScore * 0.27,
  );
  const { level: cefrLevel, label: cefrLabel } = scoreToCefr(overallScore);

  const pronunciationFocus = Array.from(pronMap.values())
    .sort((a, b) => {
      const rankDiff = SEVERITY_RANK[a.status] - SEVERITY_RANK[b.status];
      if (rankDiff !== 0) return rankDiff;
      return b.count - a.count;
    })
    .slice(0, 12);

  const strengths: string[] = [];
  if (grammarScore >= 85) {
    strengths.push("Accurate sentence structure with very few grammar slips.");
  }
  if (pronunciationScore >= 84) {
    strengths.push("Clear word pronunciation that speech recognition understood smoothly.");
  }
  if (avgWordsPerTurn >= 7) {
    strengths.push(`Expressive answers averaging ${avgWordsPerTurn} words per turn.`);
  }
  if (lexicalRatio >= 0.7 && uniqueWords >= 12) {
    strengths.push(`Good vocabulary variety (${uniqueWords} unique words used).`);
  }
  if (turnsCount >= 4) {
    strengths.push(`Consistent speaking momentum across ${turnsCount} turns.`);
  }
  if (strengths.length === 0) {
    strengths.push("Great habit practicing aloud — every spoken turn builds confidence.");
  }

  const nextSteps: string[] = [];
  if (corrections.length > 0) {
    const first = corrections[0];
    nextSteps.push(
      `Say the corrected phrase aloud twice: "${first.correctedSentence}"`,
    );
  }
  const urgentPron = pronunciationFocus.filter(
    (p) => p.status === "missed" || p.status === "close",
  );
  if (urgentPron.length > 0) {
    nextSteps.push(
      `Practice ${urgentPron
        .slice(0, 3)
        .map((w) => `"${w.word}"`)
        .join(", ")} at 0.68x slow speed below.`,
    );
  } else if (pronunciationFocus.length > 0) {
    nextSteps.push(
      `Shadow tricky words like "${pronunciationFocus[0].word}" (${pronunciationFocus[0].syllables ?? "slowly"}) in Accent Lab.`,
    );
  }
  if (avgWordsPerTurn < 6) {
    nextSteps.push(
      "Try adding 'because...' or one extra detail to stretch your answers past 7 words.",
    );
  }
  if (nextSteps.length === 0) {
    nextSteps.push("Try a harder scenario like Job Interview or Tech & Culture!");
  }

  return {
    overallScore,
    cefrLevel,
    cefrLabel,
    verdict: buildVerdict(
      turnsCount,
      overallScore,
      corrections.length,
      urgentPron.length,
    ),
    grammarScore,
    pronunciationScore,
    fluencyScore,
    turnsCount,
    totalWords,
    uniqueWords,
    avgWordsPerTurn,
    corrections,
    pronunciationFocus,
    strengths,
    nextSteps,
  };
}

import type {
  AccentId,
  ChatMessage,
  ConversationScenario,
  GrammarTip,
  PronunciationReport,
  ScenarioId,
} from "../types/lango.ts";

export const SCENARIOS: ConversationScenario[] = [
  {
    id: "free",
    title: "Free Chat",
    subtitle: "Casual daily English about your life & ideas",
    icon: "chatbubbles-outline",
    level: "Beginner",
    openingLine:
      "Hey there! I'm Lango, your English speaking partner. How has your day been going so far?",
    suggestedReplies: [
      "My day has been pretty busy, honestly.",
      "I just finished work and I'm relaxing now.",
      "I want to practice speaking more naturally.",
    ],
  },
  {
    id: "coffee",
    title: "Coffee Shop",
    subtitle: "Order drinks, customize & small talk",
    icon: "cafe-outline",
    level: "Beginner",
    openingLine:
      "Welcome to Lango Roast! What can I get started for you today — hot or iced?",
    suggestedReplies: [
      "Could I get a medium iced latte with oat milk?",
      "I'd love a cappuccino and a chocolate croissant.",
      "What's your most popular drink here?",
    ],
  },
  {
    id: "interview",
    title: "Job Interview",
    subtitle: "Answer confidently with clear structure",
    icon: "briefcase-outline",
    level: "Intermediate",
    openingLine:
      "Thanks for joining today! To kick us off, tell me a little about yourself and what excites you about this role.",
    suggestedReplies: [
      "I have three years of experience building mobile apps.",
      "I love solving tricky problems with small teams.",
      "I'm looking for a role where I can grow my leadership skills.",
    ],
  },
  {
    id: "travel",
    title: "Airport & Travel",
    subtitle: "Check-in, directions & hotel requests",
    icon: "airplane-outline",
    level: "Beginner",
    openingLine:
      "Good morning! Welcome to the check-in desk. Where are you flying today, and would you prefer a window or aisle seat?",
    suggestedReplies: [
      "I'm flying to London, and an aisle seat would be great.",
      "Do I have time to grab a coffee before boarding?",
      "Could you confirm which gate my flight leaves from?",
    ],
  },
  {
    id: "friends",
    title: "Making Friends",
    subtitle: "Weekend plans, hobbies & movies",
    icon: "people-outline",
    level: "Intermediate",
    openingLine:
      "So good to finally catch up! Do you have anything fun planned for this weekend?",
    suggestedReplies: [
      "I'm thinking about watching a movie on Saturday.",
      "Probably going for a long walk if the weather stays nice.",
      "Not yet! Do you want to grab dinner together?",
    ],
  },
  {
    id: "debate",
    title: "Tech & Culture",
    subtitle: "Share opinions and defend your view",
    icon: "bulb-outline",
    level: "Advanced",
    openingLine:
      "Here is a fun question: do you think AI voice coaches will replace traditional classrooms, or just support them?",
    suggestedReplies: [
      "I think they're great for daily practice, though teachers still matter.",
      "Honestly, speaking without fear of judgment helps learners improve faster.",
      "It depends on how motivated the student is.",
    ],
  },
];

export function getScenarioById(id: ScenarioId): ConversationScenario {
  return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
}

export interface TutorReplyResult {
  reply: string;
  naturalRephrase?: string;
  grammarTips?: GrammarTip[];
  followUpHint: string;
}

function buildEncouragingNote(report?: PronunciationReport): string {
  if (!report) return "";
  if (report.grammarTips.length > 0) {
    const first = report.grammarTips[0];
    return `Quick tip: instead of "${first.original}", try "${first.corrected}". `;
  }
  if (report.flaggedTrickyWords.length > 0) {
    const word = report.flaggedTrickyWords[0];
    return `Nice use of "${word}"! `;
  }
  return "";
}

function pickFollowUpByTopic(
  scenarioId: ScenarioId,
  lower: string,
  turnIndex: number,
): { reply: string; hint: string } {
  if (lower.includes("?") || /\b(what|why|how|where|when|who)\b/.test(lower)) {
    if (scenarioId === "coffee") {
      return {
        reply:
          "Great question! Our honey cinnamon latte is the crowd favorite today. Would you like it with regular milk or oat milk?",
        hint: "Try answering with 'I'll go with...' or 'Could you make it...'",
      };
    }
    if (scenarioId === "travel") {
      return {
        reply:
          "You're at Gate B12, just five minutes past security. Boarding starts in thirty minutes — are you checking any luggage today?",
        hint: "Try 'Just a carry-on' or 'Yes, one checked bag.'",
      };
    }
  }

  switch (scenarioId) {
    case "coffee": {
      const steps = [
        {
          reply:
            "Got it! Would you like to add any flavor shot or grab a warm pastry to go with that?",
          hint: "Practice polite requests: 'Yes, could I also have...'",
        },
        {
          reply:
            "Awesome choice. What name should I put on the cup, and are you staying here or taking it to go?",
          hint: "Try saying 'For [your name], to go please!'",
        },
        {
          reply:
            "Your drink will be ready at the end of the bar in two minutes! Doing anything fun after this?",
          hint: "Share one plan using 'After this, I'm going to...'",
        },
      ];
      return steps[turnIndex % steps.length];
    }

    case "interview": {
      const steps = [
        {
          reply:
            "That's a strong background. Can you tell me about a tough challenge you solved recently and how you handled it?",
          hint: "Use the STAR structure: 'Last month, we faced... so I...'",
        },
        {
          reply:
            "I like how clearly you explained that. How do you usually handle tight deadlines when priorities shift?",
          hint: "Try starting with 'Usually, I prioritize by...'",
        },
        {
          reply:
            "Makes total sense. What kind of team culture helps you do your best work?",
          hint: "Use words like 'collaborative', 'transparent', or 'fast-paced'.",
        },
      ];
      return steps[turnIndex % steps.length];
    }

    case "travel": {
      const steps = [
        {
          reply:
            "Perfect, I've got you booked right there. Is this trip for vacation, work, or visiting family?",
          hint: "Answer with 'I'm traveling for...' and add one detail.",
        },
        {
          reply:
            "Sounds exciting! Have you already planned which neighborhood or landmark you'll visit first?",
          hint: "Try 'First, I'm hoping to visit...'",
        },
        {
          reply:
            "Here's your boarding pass! Do you need directions to the lounge or baggage drop?",
          hint: "Practice asking: 'Could you point me toward...?'",
        },
      ];
      return steps[turnIndex % steps.length];
    }

    case "friends": {
      const steps = [
        {
          reply:
            "Oh, that sounds like a great plan! What kind of movies or food are you usually in the mood for?",
          hint: "Try 'I'm really into...' or 'Lately I've been enjoying...'",
        },
        {
          reply:
            "Count me in! What time works best for you — early evening or later around seven?",
          hint: "Practice natural time phrases like 'Around seven works great for me.'",
        },
        {
          reply:
            "Awesome! By the way, have you tried any new hobbies or books lately?",
          hint: "Share something you recently started!",
        },
      ];
      return steps[turnIndex % steps.length];
    }

    case "debate": {
      const steps = [
        {
          reply:
            "That's a thoughtful point. Still, what do you think learners lose if they only practice with software instead of real people?",
          hint: "Try 'On one hand... however, real conversations...'",
        },
        {
          reply:
            "True — low-pressure speaking builds real confidence. How many minutes a day do you think someone needs to actually change their accent?",
          hint: "Give an estimate and explain why: 'Even fifteen minutes helps because...'",
        },
        {
          reply:
            "Well argued! If you could design the ideal English class, what's the first thing you'd change?",
          hint: "Use conditional phrasing: 'If I could change one thing, I would...'",
        },
      ];
      return steps[turnIndex % steps.length];
    }

    default: {
      if (/\b(tired|busy|stress|hard|long)\b/.test(lower)) {
        return {
          reply:
            "It sounds like you've had quite a full schedule! What helps you unwind and recharge after a busy day?",
          hint: "Try 'To unwind, I usually...' or 'I like to take a walk...'",
        };
      }
      if (/\b(good|great|happy|awesome|nice|relax|fun)\b/.test(lower)) {
        return {
          reply:
            "Love hearing that! What was the highlight of your day or week so far?",
          hint: "Describe one moment using past tense: 'The highlight was when...'",
        };
      }
      if (/\b(english|accent|pronunciation|practice|speak|learn)\b/.test(lower)) {
        return {
          reply:
            "Practicing out loud every single day is the fastest way to build muscle memory! Which English sound feels trickiest for you right now?",
          hint: "Try mentioning 'TH sounds', 'R and L', or 'speaking faster'.",
        };
      }
      const steps = [
        {
          reply:
            "Interesting! Tell me a bit more about that — what made you decide on it?",
          hint: "Expand your answer with 'because...' or 'for example...'",
        },
        {
          reply:
            "That makes a lot of sense. What's something you're looking forward to this week?",
          hint: "Remember: 'I'm looking forward to + -ing'!",
        },
        {
          reply:
            "I enjoy chatting with you! If you could travel anywhere tomorrow to practice English, where would you go?",
          hint: "Try 'If I could go anywhere, I'd visit...'",
        },
      ];
      return steps[turnIndex % steps.length];
    }
  }
}

/**
 * Generates an encouraging, responsive offline English tutor reply that
 * acknowledges the user's speech and keeps the conversation moving.
 */
export function generateLocalTutorReply(
  scenarioId: ScenarioId,
  userText: string,
  turnIndex: number,
  report?: PronunciationReport,
): TutorReplyResult {
  const lower = userText.toLowerCase();
  const coachNote = buildEncouragingNote(report);
  const { reply, hint } = pickFollowUpByTopic(scenarioId, lower, turnIndex);

  return {
    reply: `${coachNote}${reply}`,
    naturalRephrase: report?.naturalRephrase,
    grammarTips: report?.grammarTips,
    followUpHint: hint,
  };
}

/**
 * Optional Gemini-powered live conversational tutor. Falls back seamlessly to
 * `generateLocalTutorReply` if no key is configured or the request fails.
 */
export async function generateTutorReply(params: {
  apiKey?: string;
  scenario: ConversationScenario;
  history: ChatMessage[];
  userText: string;
  accent: AccentId;
  turnIndex: number;
  report?: PronunciationReport;
}): Promise<TutorReplyResult> {
  const { apiKey, scenario, history, userText, accent, turnIndex, report } = params;
  const trimmedKey = apiKey?.trim();
  if (!trimmedKey) {
    return generateLocalTutorReply(scenario.id, userText, turnIndex, report);
  }

  const accentLabel =
    accent === "en-GB"
      ? "British English"
      : accent === "en-AU"
        ? "Australian English"
        : accent === "en-CA"
          ? "Canadian English"
          : "American English";

  const recentTurns = history
    .slice(-6)
    .map((m) => `${m.role === "tutor" ? "Tutor" : "Learner"}: ${m.text}`)
    .join("\n");

  const systemPrompt = [
    `You are Lango, a warm, encouraging ${accentLabel} speaking coach in a "${scenario.title}" roleplay.`,
    `Keep your spoken reply natural, concise (2-3 sentences max), and always end with a question.`,
    `If the learner made ANY grammar, tense, article, preposition, or phrasing error, ALWAYS return the corrected full sentence in "naturalRephrase" and specific items in "grammarTips".`,
    `Respond ONLY with JSON: {"reply": string, "naturalRephrase": string | null, "grammarTips": [{"original": string, "corrected": string, "explanation": string}], "followUpHint": string}.`,
    `Recent dialogue:\n${recentTurns}\nLearner just said: "${userText}"`,
  ].join("\n\n");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(trimmedKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: systemPrompt }] }],
          generationConfig: {
            temperature: 0.7,
            responseMimeType: "application/json",
          },
        }),
      },
    );

    if (!res.ok) {
      return generateLocalTutorReply(scenario.id, userText, turnIndex, report);
    }

    const payload = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return generateLocalTutorReply(scenario.id, userText, turnIndex, report);
    }

    const parsed = JSON.parse(rawText) as Partial<TutorReplyResult>;
    if (!parsed.reply) {
      return generateLocalTutorReply(scenario.id, userText, turnIndex, report);
    }

    const mergedTips: GrammarTip[] = [
      ...(report?.grammarTips ?? []),
      ...(Array.isArray(parsed.grammarTips)
        ? parsed.grammarTips.filter(
            (g): g is GrammarTip =>
              Boolean(g?.original && g?.corrected && g?.explanation) &&
              !(report?.grammarTips ?? []).some(
                (existing) =>
                  existing.original.toLowerCase() === g.original.toLowerCase(),
              ),
          )
        : []),
    ];

    return {
      reply: parsed.reply,
      naturalRephrase: parsed.naturalRephrase || report?.naturalRephrase,
      grammarTips: mergedTips,
      followUpHint:
        parsed.followUpHint || "Respond in a full sentence with one extra detail.",
    };
  } catch {
    return generateLocalTutorReply(scenario.id, userText, turnIndex, report);
  } finally {
    clearTimeout(timer);
  }
}

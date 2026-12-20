import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  PronunciationReport,
  QuizCategory,
  TrickyWord,
  UserProgress,
  UserSettings,
} from "../types/lango.ts";
import { TRICKY_WORD_DICTIONARY } from "./pronunciation.ts";

const SETTINGS_KEY = "lango:settings:v1";
const PROGRESS_KEY = "lango:progress:v1";

export const DEFAULT_SETTINGS: UserSettings = {
  accent: "en-US",
  voiceId: null,
  speechRate: 0.92,
  autoListen: true,
  geminiApiKey: "",
  themeMode: "dark",
};

export const DEFAULT_PROGRESS: UserProgress = {
  xp: 0,
  streakDays: 0,
  lastPracticeDate: null,
  conversationsCompleted: 0,
  drillsCompleted: 0,
  quizzesCompleted: 0,
  averagePronunciationScore: 0,
  scoreSamples: 0,
  trickyWords: [],
  quizBestScores: {},
};

export function getLocalDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getYesterdayDateString(date = new Date()): string {
  const prev = new Date(date);
  prev.setDate(prev.getDate() - 1);
  return getLocalDateString(prev);
}

/** Computes updated daily streak when the user completes a practice action today. */
export function advanceStreak(
  currentStreak: number,
  lastDate: string | null,
  today = getLocalDateString(),
): { streakDays: number; lastPracticeDate: string } {
  if (lastDate === today) {
    return {
      streakDays: Math.max(1, currentStreak),
      lastPracticeDate: today,
    };
  }
  if (lastDate === getYesterdayDateString()) {
    return {
      streakDays: currentStreak + 1,
      lastPracticeDate: today,
    };
  }
  return {
    streakDays: 1,
    lastPracticeDate: today,
  };
}

/** Merges newly flagged tricky words into the persistent user bank. */
export function mergeTrickyWords(
  existing: TrickyWord[],
  flaggedWords: string[],
  now = Date.now(),
): TrickyWord[] {
  if (flaggedWords.length === 0) return existing;
  const map = new Map<string, TrickyWord>(
    existing.map((item) => [item.word.toLowerCase(), item]),
  );

  for (const rawWord of flaggedWords) {
    const key = rawWord.toLowerCase();
    const dict = TRICKY_WORD_DICTIONARY[key];
    if (!dict) continue;
    const prev = map.get(key);
    if (prev) {
      map.set(key, {
        ...prev,
        timesPracticed: prev.timesPracticed + 1,
        lastSeen: now,
      });
    } else {
      map.set(key, {
        word: key,
        ipa: dict.ipa,
        syllables: dict.syllables,
        tip: dict.tip,
        timesPracticed: 1,
        mastered: false,
        lastSeen: now,
      });
    }
  }

  return Array.from(map.values())
    .sort((a, b) => b.lastSeen - a.lastSeen)
    .slice(0, 40);
}

/** Computes updated progress after a spoken conversation turn or shadowing drill. */
export function applySpeechPracticeProgress(
  progress: UserProgress,
  report: PronunciationReport,
  kind: "conversation" | "drill",
  xpEarned: number,
): UserProgress {
  const { streakDays, lastPracticeDate } = advanceStreak(
    progress.streakDays,
    progress.lastPracticeDate,
  );
  const nextSamples = progress.scoreSamples + 1;
  const nextAvg = Math.round(
    (progress.averagePronunciationScore * progress.scoreSamples + report.score) /
      nextSamples,
  );

  return {
    ...progress,
    xp: progress.xp + xpEarned,
    streakDays,
    lastPracticeDate,
    conversationsCompleted:
      progress.conversationsCompleted + (kind === "conversation" ? 1 : 0),
    drillsCompleted: progress.drillsCompleted + (kind === "drill" ? 1 : 0),
    averagePronunciationScore: nextAvg,
    scoreSamples: nextSamples,
    trickyWords: mergeTrickyWords(
      progress.trickyWords,
      report.flaggedTrickyWords,
    ),
  };
}

/** Computes updated progress after completing a quiz session. */
export function applyQuizProgress(
  progress: UserProgress,
  category: QuizCategory,
  percentScore: number,
  xpEarned: number,
): UserProgress {
  const { streakDays, lastPracticeDate } = advanceStreak(
    progress.streakDays,
    progress.lastPracticeDate,
  );
  const prevBest = progress.quizBestScores[category] ?? 0;
  return {
    ...progress,
    xp: progress.xp + xpEarned,
    streakDays,
    lastPracticeDate,
    quizzesCompleted: progress.quizzesCompleted + 1,
    quizBestScores: {
      ...progress.quizBestScores,
      [category]: Math.max(prevBest, percentScore),
    },
  };
}

export function getLevelLabel(xp: number): {
  title: string;
  level: number;
  nextLevelXp: number;
} {
  if (xp >= 1200) {
    return { title: "Accent Master", level: 4, nextLevelXp: 2000 };
  }
  if (xp >= 550) {
    return { title: "Fluent Conversationalist", level: 3, nextLevelXp: 1200 };
  }
  if (xp >= 200) {
    return { title: "Confident Speaker", level: 2, nextLevelXp: 550 };
  }
  return { title: "Beginner Explorer", level: 1, nextLevelXp: 200 };
}

export async function loadSettings(): Promise<UserSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    if (!parsed.themeMode) {
      const upgraded: UserSettings = {
        ...DEFAULT_SETTINGS,
        ...parsed,
        autoListen: true,
        themeMode: "dark",
      };
      void saveSettings(upgraded);
      return upgraded;
    }
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage write failure.
  }
}

export async function loadProgress(): Promise<UserProgress> {
  try {
    const raw = await AsyncStorage.getItem(PROGRESS_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    return { ...DEFAULT_PROGRESS, ...(JSON.parse(raw) as Partial<UserProgress>) };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export async function saveProgress(progress: UserProgress): Promise<void> {
  try {
    await AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage write failure.
  }
}

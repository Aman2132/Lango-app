export type ThemeMode = "dark" | "light";

export type AccentId = "en-US" | "en-GB" | "en-AU" | "en-CA";

export interface AccentProfile {
  id: AccentId;
  label: string;
  shortLabel: string;
  flag: string;
  description: string;
  signatureTraits: string[];
  sampleSentence: string;
}

export interface VoiceOption {
  identifier: string;
  name: string;
  language: string;
  quality?: string;
}

export type ScenarioId =
  | "free"
  | "coffee"
  | "interview"
  | "travel"
  | "friends"
  | "debate";

export interface ConversationScenario {
  id: ScenarioId;
  title: string;
  subtitle: string;
  icon: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  openingLine: string;
  suggestedReplies: string[];
}

export type WordFeedbackStatus = "correct" | "close" | "missed" | "tip";

export interface WordFeedback {
  spoken: string;
  expected: string;
  status: WordFeedbackStatus;
  ipa?: string;
  syllables?: string;
  tip?: string;
}

export interface GrammarTip {
  original: string;
  corrected: string;
  explanation: string;
}

export interface PronunciationReport {
  score: number;
  clarityLabel: "Crystal Clear" | "Good Flow" | "Keep Practicing";
  words: WordFeedback[];
  tips: string[];
  grammarTips: GrammarTip[];
  naturalRephrase?: string;
  flaggedTrickyWords: string[];
}

export type CefrLevel = "A2" | "B1" | "B2" | "C1";

export interface SpeechWordSegment {
  segment: string;
  confidence: number;
}

export interface ChatCorrectionItem {
  id: string;
  originalSentence: string;
  correctedSentence: string;
  tips: GrammarTip[];
}

export interface ChatPronunciationItem {
  word: string;
  heard?: string;
  status: WordFeedbackStatus;
  ipa?: string;
  syllables?: string;
  tip: string;
  count: number;
}

export interface ChatSessionReport {
  overallScore: number;
  cefrLevel: CefrLevel;
  cefrLabel: string;
  verdict: string;
  grammarScore: number;
  pronunciationScore: number;
  fluencyScore: number;
  turnsCount: number;
  totalWords: number;
  uniqueWords: number;
  avgWordsPerTurn: number;
  corrections: ChatCorrectionItem[];
  pronunciationFocus: ChatPronunciationItem[];
  strengths: string[];
  nextSteps: string[];
}

export interface ChatMessage {
  id: string;
  role: "tutor" | "user";
  text: string;
  timestamp: number;
  audioUri?: string;
  report?: PronunciationReport;
  naturalRephrase?: string;
  followUpHint?: string;
}

export type DrillCategory =
  | "all"
  | "th"
  | "r-l"
  | "v-w"
  | "silent"
  | "linking"
  | "vowels";

export interface AccentDrill {
  id: string;
  category: Exclude<DrillCategory, "all">;
  categoryLabel: string;
  title: string;
  phrase: string;
  stressGuide: string;
  ipa: string;
  difficulty: "Easy" | "Medium" | "Challenge";
  focusSound: string;
  mouthTip: string;
  accentNotes: Record<AccentId, string>;
}

export type QuizCategory =
  | "minimal-pairs"
  | "pronunciation-traps"
  | "natural-english"
  | "idioms"
  | "speak-challenge";

export interface QuizCategoryMeta {
  id: QuizCategory;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  softColor: string;
}

export interface QuizQuestion {
  id: string;
  category: QuizCategory;
  prompt: string;
  speakText?: string;
  options?: string[];
  correctAnswer: string;
  expectedSpeech?: string;
  explanation: string;
  ipa?: string;
  xp: number;
}

export interface TrickyWord {
  word: string;
  ipa: string;
  syllables: string;
  tip: string;
  timesPracticed: number;
  mastered: boolean;
  lastSeen: number;
}

export interface UserSettings {
  accent: AccentId;
  voiceId: string | null;
  speechRate: number;
  autoListen: boolean;
  geminiApiKey: string;
  themeMode: ThemeMode;
}

export interface UserProgress {
  xp: number;
  streakDays: number;
  lastPracticeDate: string | null;
  conversationsCompleted: number;
  drillsCompleted: number;
  quizzesCompleted: number;
  averagePronunciationScore: number;
  scoreSamples: number;
  trickyWords: TrickyWord[];
  quizBestScores: Partial<Record<QuizCategory, number>>;
}

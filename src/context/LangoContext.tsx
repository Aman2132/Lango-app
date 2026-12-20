import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { getThemeColors, type ThemeColors } from "../theme/tokens.ts";
import type {
  AccentId,
  PronunciationReport,
  QuizCategory,
  UserProgress,
  UserSettings,
  VoiceOption,
} from "../types/lango.ts";
import {
  getEnglishVoicesAsync,
  pickBestVoiceForAccent,
  speakText,
  stopSpeaking,
} from "../lib/speechService.ts";
import {
  applyQuizProgress,
  applySpeechPracticeProgress,
  DEFAULT_PROGRESS,
  DEFAULT_SETTINGS,
  loadProgress,
  loadSettings,
  saveProgress,
  saveSettings,
} from "../lib/storage.ts";

interface LangoContextValue {
  ready: boolean;
  settings: UserSettings;
  progress: UserProgress;
  voices: VoiceOption[];
  activeVoice: VoiceOption | undefined;
  isSpeaking: boolean;
  colors: ThemeColors;
  isDark: boolean;
  toggleTheme: () => void;
  refreshVoices: () => Promise<VoiceOption[]>;
  updateSettings: (patch: Partial<UserSettings>) => void;
  setAccent: (accent: AccentId) => void;
  speak: (
    text: string,
    override?: { rate?: number; voiceId?: string | null; onDone?: () => void },
  ) => Promise<void>;
  stopSpeech: () => Promise<void>;
  recordSpeechPractice: (
    report: PronunciationReport,
    kind: "conversation" | "drill",
    xpEarned: number,
  ) => void;
  recordQuizResult: (
    category: QuizCategory,
    percentScore: number,
    xpEarned: number,
  ) => void;
  toggleWordMastered: (word: string) => void;
  clearTrickyWords: () => void;
  resetAllProgress: () => void;
}

const LangoContext = createContext<LangoContextValue | null>(null);

export function LangoProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [progress, setProgress] = useState<UserProgress>(DEFAULT_PROGRESS);
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const refreshVoices = useCallback(async () => {
    const list = await getEnglishVoicesAsync();
    setVoices(list);
    return list;
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [loadedSettings, loadedProgress, loadedVoices] = await Promise.all([
        loadSettings(),
        loadProgress(),
        getEnglishVoicesAsync(),
      ]);
      if (!mounted) return;
      setSettings(loadedSettings);
      setProgress(loadedProgress);
      setVoices(loadedVoices);
      setReady(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const activeVoice = useMemo(
    () => pickBestVoiceForAccent(voices, settings.accent, settings.voiceId),
    [voices, settings.accent, settings.voiceId],
  );

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void saveSettings(next);
      return next;
    });
  }, []);

  const isDark = settings.themeMode !== "light";
  const colors = useMemo(
    () => getThemeColors(settings.themeMode ?? "dark"),
    [settings.themeMode],
  );

  const toggleTheme = useCallback(() => {
    setSettings((prev) => {
      const next: UserSettings = {
        ...prev,
        themeMode: prev.themeMode === "light" ? "dark" : "light",
      };
      void saveSettings(next);
      return next;
    });
  }, []);

  const setAccent = useCallback(
    (accent: AccentId) => {
      const bestForAccent = pickBestVoiceForAccent(voices, accent, null);
      updateSettings({
        accent,
        voiceId: bestForAccent?.identifier ?? null,
      });
    },
    [voices, updateSettings],
  );

  const speak = useCallback(
    async (
      text: string,
      override?: { rate?: number; voiceId?: string | null; onDone?: () => void },
    ) => {
      const voiceToUse =
        override?.voiceId !== undefined
          ? override.voiceId
          : (activeVoice?.identifier ?? null);

      await speakText(text, {
        accent: settings.accent,
        voiceId: voiceToUse,
        rate: override?.rate ?? settings.speechRate,
        onStart: () => setIsSpeaking(true),
        onDone: () => {
          setIsSpeaking(false);
          override?.onDone?.();
        },
        onStopped: () => setIsSpeaking(false),
        onError: () => {
          setIsSpeaking(false);
          override?.onDone?.();
        },
      });
    },
    [activeVoice?.identifier, settings.accent, settings.speechRate],
  );

  const stopSpeech = useCallback(async () => {
    await stopSpeaking();
    setIsSpeaking(false);
  }, []);

  const recordSpeechPractice = useCallback(
    (
      report: PronunciationReport,
      kind: "conversation" | "drill",
      xpEarned: number,
    ) => {
      setProgress((prev) => {
        const next = applySpeechPracticeProgress(prev, report, kind, xpEarned);
        void saveProgress(next);
        return next;
      });
    },
    [],
  );

  const recordQuizResult = useCallback(
    (category: QuizCategory, percentScore: number, xpEarned: number) => {
      setProgress((prev) => {
        const next = applyQuizProgress(prev, category, percentScore, xpEarned);
        void saveProgress(next);
        return next;
      });
    },
    [],
  );

  const toggleWordMastered = useCallback((word: string) => {
    setProgress((prev) => {
      const next: UserProgress = {
        ...prev,
        trickyWords: prev.trickyWords.map((item) =>
          item.word.toLowerCase() === word.toLowerCase()
            ? { ...item, mastered: !item.mastered }
            : item,
        ),
      };
      void saveProgress(next);
      return next;
    });
  }, []);

  const clearTrickyWords = useCallback(() => {
    setProgress((prev) => {
      const next = { ...prev, trickyWords: [] };
      void saveProgress(next);
      return next;
    });
  }, []);

  const resetAllProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
    void saveProgress(DEFAULT_PROGRESS);
  }, []);

  const value = useMemo<LangoContextValue>(
    () => ({
      ready,
      settings,
      progress,
      voices,
      activeVoice,
      isSpeaking,
      colors,
      isDark,
      toggleTheme,
      refreshVoices,
      updateSettings,
      setAccent,
      speak,
      stopSpeech,
      recordSpeechPractice,
      recordQuizResult,
      toggleWordMastered,
      clearTrickyWords,
      resetAllProgress,
    }),
    [
      ready,
      settings,
      progress,
      voices,
      activeVoice,
      isSpeaking,
      colors,
      isDark,
      toggleTheme,
      refreshVoices,
      updateSettings,
      setAccent,
      speak,
      stopSpeech,
      recordSpeechPractice,
      recordQuizResult,
      toggleWordMastered,
      clearTrickyWords,
      resetAllProgress,
    ],
  );

  return (
    <LangoContext.Provider value={value}>{children}</LangoContext.Provider>
  );
}

export function useLango(): LangoContextValue {
  const ctx = useContext(LangoContext);
  if (!ctx) {
    throw new Error("useLango must be used inside LangoProvider");
  }
  return ctx;
}

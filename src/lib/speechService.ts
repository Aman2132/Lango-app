import * as IntentLauncher from "expo-intent-launcher";
import * as Speech from "expo-speech";
import { Platform } from "react-native";
import type { AccentId, VoiceOption } from "../types/lango.ts";

/** Returns installed English TTS voices sorted with Enhanced/neural voices first. */
export async function getEnglishVoicesAsync(): Promise<VoiceOption[]> {
  try {
    const raw = await Speech.getAvailableVoicesAsync();
    const english = raw.filter((v) =>
      v.language?.toLowerCase().startsWith("en"),
    );

    const scoreVoice = (v: Speech.Voice): number => {
      let score = 0;
      const quality = String(v.quality ?? "").toLowerCase();
      const name = `${v.name} ${v.identifier}`.toLowerCase();
      if (quality.includes("enhanced")) score += 4;
      if (name.includes("neural") || name.includes("natural") || name.includes("wavenet")) {
        score += 3;
      }
      if (name.includes("network")) score += 2;
      if (name.includes("local")) score += 1;
      return score;
    };

    return english
      .sort((a, b) => scoreVoice(b) - scoreVoice(a) || a.name.localeCompare(b.name))
      .map((v) => ({
        identifier: v.identifier,
        name: v.name || v.identifier,
        language: v.language,
        quality: v.quality ? String(v.quality) : undefined,
      }));
  } catch {
    return [];
  }
}

/** Selects the preferred voice if installed, or the closest match for the target accent. */
export function pickBestVoiceForAccent(
  voices: VoiceOption[],
  accent: AccentId,
  preferredVoiceId: string | null,
): VoiceOption | undefined {
  if (preferredVoiceId) {
    const exact = voices.find((v) => v.identifier === preferredVoiceId);
    if (exact) return exact;
  }

  const normalizedAccent = accent.toLowerCase().replace("_", "-");
  const localeMatch = voices.find(
    (v) => v.language.toLowerCase().replace("_", "-") === normalizedAccent,
  );
  if (localeMatch) return localeMatch;

  const prefixMatch = voices.find((v) =>
    v.language.toLowerCase().startsWith("en"),
  );
  return prefixMatch;
}

export interface SpeakOptions {
  accent: AccentId;
  voiceId?: string | null;
  rate?: number;
  pitch?: number;
  onStart?: () => void;
  onDone?: () => void;
  onStopped?: () => void;
  onError?: () => void;
}

/** Stops any in-flight speech and speaks `text` cleanly with the chosen voice. */
export async function speakText(
  text: string,
  options: SpeakOptions,
): Promise<void> {
  const cleaned = text.trim();
  if (!cleaned) return;

  try {
    await Speech.stop();
  } catch {
    // Ignore stop errors when idle.
  }

  Speech.speak(cleaned, {
    language: options.accent,
    voice: options.voiceId ?? undefined,
    rate: options.rate ?? 0.95,
    pitch: options.pitch ?? 1.0,
    onStart: options.onStart,
    onDone: options.onDone,
    onStopped: options.onStopped,
    onError: () => options.onError?.(),
  });
}

/** Safely stops active speech synthesis. */
export async function stopSpeaking(): Promise<void> {
  try {
    await Speech.stop();
  } catch {
    // Ignore if speech engine isn't active.
  }
}

export interface VoiceDownloadResult {
  opened: boolean;
  message: string;
}

/**
 * Opens Android's native TTS voice-pack downloader so the user can install
 * higher-quality neural English voices (US, UK, AU, CA) from Google Speech Services.
 */
export async function openAndroidVoiceDownloader(): Promise<VoiceDownloadResult> {
  if (Platform.OS !== "android") {
    return {
      opened: false,
      message:
        "Voice pack downloads use Android's native TTS settings. On web/iOS, your browser or system voices are ready automatically.",
    };
  }

  try {
    await IntentLauncher.startActivityAsync(
      "android.speech.tts.engine.INSTALL_TTS_DATA",
    );
    return {
      opened: true,
      message:
        "Opened Android Speech Voice Downloader. Download an English voice, then tap 'Refresh Voices' in Lango!",
    };
  } catch {
    try {
      await IntentLauncher.startActivityAsync("com.android.settings.TTS_SETTINGS");
      return {
        opened: true,
        message:
          "Opened Android Text-to-Speech settings. Select Google Speech Recognition & Synthesis and tap Refresh Voices when done.",
      };
    } catch {
      return {
        opened: false,
        message:
          "Could not open Android TTS settings directly. Open System Settings -> Accessibility -> Text-to-speech output to install voices.",
      };
    }
  }
}

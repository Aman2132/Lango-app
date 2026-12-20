import { useCallback, useEffect, useRef, useState } from "react";
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from "expo-speech-recognition";
import type { AccentId, SpeechWordSegment } from "../types/lango.ts";

export interface SpeechCaptureResult {
  transcript: string;
  confidence: number;
  alternatives: string[];
  segments?: SpeechWordSegment[];
  audioUri?: string;
}

export type SpeechSessionEndReason =
  | "result"
  | "no-speech"
  | "aborted"
  | "error";

interface UseSpeechCaptureOptions {
  lang: AccentId;
  persistAudio?: boolean;
  silentOnNoSpeech?: boolean;
  onFinalResult: (result: SpeechCaptureResult) => void;
  onSessionEnd?: (reason: SpeechSessionEndReason) => void;
}

/**
 * Shared hook wrapping `expo-speech-recognition` with platform availability checks,
 * permission handling, live interim transcript + volume metering, optional audio recording,
 * and continuous live-conversation session lifecycle hooks.
 */
export function useSpeechCapture({
  lang,
  persistAudio = true,
  silentOnNoSpeech = false,
  onFinalResult,
  onSessionEnd,
}: UseSpeechCaptureOptions) {
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [volume, setVolume] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [recognitionAvailable, setRecognitionAvailable] = useState(() => {
    try {
      return ExpoSpeechRecognitionModule.isRecognitionAvailable();
    } catch {
      return false;
    }
  });

  const activeSessionRef = useRef(false);
  const hadFinalResultRef = useRef(false);
  const latestAudioUriRef = useRef<string | undefined>(undefined);
  const pendingResultRef = useRef<Omit<SpeechCaptureResult, "audioUri"> | null>(
    null,
  );
  const flushedRef = useRef(false);
  const onFinalRef = useRef(onFinalResult);
  const onSessionEndRef = useRef(onSessionEnd);
  const silentOnNoSpeechRef = useRef(silentOnNoSpeech);

  useEffect(() => {
    onFinalRef.current = onFinalResult;
  }, [onFinalResult]);

  useEffect(() => {
    onSessionEndRef.current = onSessionEnd;
  }, [onSessionEnd]);

  useEffect(() => {
    silentOnNoSpeechRef.current = silentOnNoSpeech;
  }, [silentOnNoSpeech]);

  const flushIfReady = useCallback(() => {
    if (flushedRef.current || !pendingResultRef.current) return;
    flushedRef.current = true;
    hadFinalResultRef.current = true;
    const payload: SpeechCaptureResult = {
      ...pendingResultRef.current,
      audioUri: latestAudioUriRef.current,
    };
    pendingResultRef.current = null;
    latestAudioUriRef.current = undefined;
    onFinalRef.current(payload);
  }, []);

  useSpeechRecognitionEvent("start", () => {
    if (!activeSessionRef.current) return;
    setIsListening(true);
    setErrorMessage(null);
  });

  useSpeechRecognitionEvent("volumechange", (event) => {
    if (!activeSessionRef.current) return;
    setVolume(typeof event.value === "number" ? event.value : 0);
  });

  useSpeechRecognitionEvent("result", (event) => {
    if (!activeSessionRef.current) return;
    const primary = event.results?.[0];
    const transcript = primary?.transcript?.trim() ?? "";
    if (!transcript) return;

    setInterimTranscript(transcript);
    if (event.isFinal) {
      const segments: SpeechWordSegment[] | undefined =
        Array.isArray(primary?.segments) && primary.segments.length > 0
          ? primary.segments
              .filter((s) => Boolean(s?.segment?.trim()))
              .map((s) => ({
                segment: s.segment.trim(),
                confidence:
                  typeof s.confidence === "number" ? s.confidence : -1,
              }))
          : undefined;
      pendingResultRef.current = {
        transcript,
        confidence:
          typeof primary?.confidence === "number" && primary.confidence >= 0
            ? primary.confidence
            : 0.88,
        alternatives: (event.results ?? [])
          .slice(1, 4)
          .map((r) => r.transcript?.trim())
          .filter((t): t is string => Boolean(t)),
        segments,
      };
      // If audio recording isn't persisting, emit immediately; otherwise wait briefly for audioend.
      if (!persistAudio || !ExpoSpeechRecognitionModule.supportsRecording()) {
        flushIfReady();
      }
    }
  });

  useSpeechRecognitionEvent("audioend", (event) => {
    if (!activeSessionRef.current) return;
    if (event?.uri) {
      latestAudioUriRef.current = event.uri;
    }
    flushIfReady();
  });

  useSpeechRecognitionEvent("end", () => {
    if (!activeSessionRef.current) return;
    flushIfReady();
    const gotResult = hadFinalResultRef.current;
    activeSessionRef.current = false;
    setIsListening(false);
    setVolume(0);
    setInterimTranscript("");
    onSessionEndRef.current?.(gotResult ? "result" : "no-speech");
  });

  useSpeechRecognitionEvent("error", (event) => {
    if (!activeSessionRef.current) return;
    activeSessionRef.current = false;
    setIsListening(false);
    setVolume(0);
    setInterimTranscript("");

    if (
      event.error === "no-speech" ||
      event.error === "speech-timeout" ||
      event.error === "busy" ||
      event.error === "too-many-requests"
    ) {
      if (!silentOnNoSpeechRef.current) {
        setErrorMessage(
          "Didn't catch any speech. Tap the mic and speak clearly.",
        );
      }
      onSessionEndRef.current?.("no-speech");
    } else if (event.error === "aborted") {
      onSessionEndRef.current?.("aborted");
    } else if (event.error === "not-allowed") {
      setErrorMessage(
        "Microphone permission is required. Enable Mic access in Settings or use keyboard input.",
      );
      onSessionEndRef.current?.("error");
    } else if (
      event.error === "service-not-allowed" ||
      event.error === "language-not-supported"
    ) {
      setRecognitionAvailable(false);
      setErrorMessage(
        "Live speech recognition isn't available on this device/browser. You can still type or tap quick replies below!",
      );
      onSessionEndRef.current?.("error");
    } else {
      setErrorMessage(
        event.message || "Speech recognition paused. Please try again.",
      );
      onSessionEndRef.current?.("error");
    }
  });

  const startListening = useCallback(async () => {
    setErrorMessage(null);
    setInterimTranscript("");
    pendingResultRef.current = null;
    latestAudioUriRef.current = undefined;
    flushedRef.current = false;
    hadFinalResultRef.current = false;

    try {
      const available = ExpoSpeechRecognitionModule.isRecognitionAvailable();
      setRecognitionAvailable(available);
      if (!available) {
        setErrorMessage(
          "Speech recognizer is unavailable here — use the keyboard or quick replies below.",
        );
        return false;
      }

      const existingPermission =
        await ExpoSpeechRecognitionModule.getPermissionsAsync();
      const permission = existingPermission.granted
        ? existingPermission
        : await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        setErrorMessage(
          "Microphone permission denied. Grant mic permission or type below.",
        );
        return false;
      }

      const canPersist =
        persistAudio && ExpoSpeechRecognitionModule.supportsRecording();

      activeSessionRef.current = true;
      ExpoSpeechRecognitionModule.start({
        lang,
        interimResults: true,
        maxAlternatives: 3,
        continuous: false,
        addsPunctuation: true,
        volumeChangeEventOptions: {
          enabled: true,
          intervalMillis: 90,
        },
        ...(canPersist
          ? {
              recordingOptions: {
                persist: true,
              },
            }
          : {}),
      });
      return true;
    } catch {
      activeSessionRef.current = false;
      setIsListening(false);
      setErrorMessage(
        "Could not start microphone here. Try typing your response below.",
      );
      return false;
    }
  }, [lang, persistAudio]);

  const stopListening = useCallback(() => {
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch {
      activeSessionRef.current = false;
      setIsListening(false);
      setVolume(0);
    }
  }, []);

  const abortListening = useCallback(() => {
    activeSessionRef.current = false;
    pendingResultRef.current = null;
    latestAudioUriRef.current = undefined;
    flushedRef.current = false;
    hadFinalResultRef.current = false;
    setIsListening(false);
    setVolume(0);
    setInterimTranscript("");
    try {
      ExpoSpeechRecognitionModule.abort();
    } catch {
      // Ignore abort errors when idle.
    }
  }, []);

  const clearError = useCallback(() => setErrorMessage(null), []);

  useEffect(() => {
    return () => {
      if (activeSessionRef.current) {
        activeSessionRef.current = false;
        try {
          ExpoSpeechRecognitionModule.abort();
        } catch {
          // Ignore unmount abort errors.
        }
      }
    };
  }, []);

  return {
    isListening,
    interimTranscript,
    volume,
    errorMessage,
    recognitionAvailable,
    startListening,
    stopListening,
    abortListening,
    clearError,
  };
}

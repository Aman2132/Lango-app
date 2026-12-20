import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  LiveVoiceOrb,
  type LiveVoiceMode,
} from "../../components/LiveVoiceOrb";
import { PronunciationCard } from "../../components/PronunciationCard";
import { RecordedAudioButton } from "../../components/RecordedAudioButton";
import { VoiceQuickBar } from "../../components/VoiceQuickBar";
import { useLango } from "../../context/LangoContext";
import {
  useSpeechCapture,
  type SpeechSessionEndReason,
} from "../../hooks/useSpeechCapture";
import {
  generateTutorReply,
  getScenarioById,
  SCENARIOS,
} from "../../lib/conversationEngine";
import { analyzeConversationSpeech } from "../../lib/pronunciation";
import {
  getThemeShadows,
  RADII,
  SPACING,
  type ThemeColors,
} from "../../theme/tokens";
import type { ChatMessage, ScenarioId } from "../../types/lango";

const COACH_AVATAR = require("../../../assets/images/lango-coach-avatar.png");
const MAX_CONSECUTIVE_SILENCE = 8;

function createOpeningMessage(scenarioId: ScenarioId): ChatMessage {
  const scenario = getScenarioById(scenarioId);
  return {
    id: `tutor-init-${Date.now()}`,
    role: "tutor",
    text: scenario.openingLine,
    timestamp: Date.now(),
    followUpHint: scenario.suggestedReplies[0],
  };
}

export default function TalkScreen() {
  const {
    settings,
    isSpeaking,
    colors,
    isDark,
    speak,
    stopSpeech,
    updateSettings,
    recordSpeechPractice,
  } = useLango();

  const shadows = useMemo(
    () => getThemeShadows(isDark ? "dark" : "light"),
    [isDark],
  );
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  const [scenarioId, setScenarioId] = useState<ScenarioId>("free");
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createOpeningMessage("free"),
  ]);
  const [isThinking, setIsThinking] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [typedInput, setTypedInput] = useState("");
  const [standbyPaused, setStandbyPaused] = useState(false);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scenario = getScenarioById(scenarioId);

  // Refs for synchronous checks across async speech callbacks & timers.
  const messagesRef = useRef(messages);
  const scenarioIdRef = useRef(scenarioId);
  const autoListenRef = useRef(settings.autoListen);
  const showKeyboardRef = useRef(showKeyboard);
  const standbyPausedRef = useRef(standbyPaused);
  const isFocusedRef = useRef(false);
  const isThinkingRef = useRef(isThinking);
  const isSpeakingRef = useRef(isSpeaking);
  const hasGreetedRef = useRef(false);
  const consecutiveSilenceRef = useRef(0);
  const autoListenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startListeningRef = useRef<() => Promise<boolean>>(async () => false);
  const abortListeningRef = useRef<() => void>(() => {});
  const speakRef = useRef(speak);
  const stopSpeechRef = useRef(stopSpeech);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    scenarioIdRef.current = scenarioId;
  }, [scenarioId]);

  useEffect(() => {
    autoListenRef.current = settings.autoListen;
  }, [settings.autoListen]);

  useEffect(() => {
    showKeyboardRef.current = showKeyboard;
  }, [showKeyboard]);

  useEffect(() => {
    standbyPausedRef.current = standbyPaused;
  }, [standbyPaused]);

  useEffect(() => {
    isThinkingRef.current = isThinking;
  }, [isThinking]);

  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    speakRef.current = speak;
  }, [speak]);

  useEffect(() => {
    stopSpeechRef.current = stopSpeech;
  }, [stopSpeech]);

  const clearAutoListenTimer = useCallback(() => {
    if (autoListenTimerRef.current) {
      clearTimeout(autoListenTimerRef.current);
      autoListenTimerRef.current = null;
    }
  }, []);

  const scheduleAutoListen = useCallback(
    (delayMs = 260) => {
      clearAutoListenTimer();
      autoListenTimerRef.current = setTimeout(() => {
        autoListenTimerRef.current = null;
        if (
          isFocusedRef.current &&
          autoListenRef.current &&
          !standbyPausedRef.current &&
          !showKeyboardRef.current &&
          !isThinkingRef.current &&
          !isSpeakingRef.current
        ) {
          void startListeningRef.current();
        }
      }, delayMs);
    },
    [clearAutoListenTimer],
  );

  const handleUserSpeechOrText = useCallback(
    async (
      rawText: string,
      meta?: { confidence?: number; alternatives?: string[]; audioUri?: string },
    ) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;

      clearAutoListenTimer();
      abortListeningRef.current();

      const report = analyzeConversationSpeech(
        cleaned,
        meta?.confidence,
        meta?.alternatives ?? [],
      );
      const userTurnCount =
        messagesRef.current.filter((m) => m.role === "user").length + 1;

      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        text: cleaned,
        timestamp: Date.now(),
        audioUri: meta?.audioUri,
        report,
      };

      const nextHistory = [...messagesRef.current, userMessage];
      setMessages(nextHistory);
      recordSpeechPractice(report, "conversation", 18);
      setIsThinking(true);
      isThinkingRef.current = true;

      const tutorResult = await generateTutorReply({
        apiKey: settings.geminiApiKey,
        scenario: getScenarioById(scenarioIdRef.current),
        history: nextHistory,
        userText: cleaned,
        accent: settings.accent,
        turnIndex: userTurnCount,
        report,
      });

      const tutorMessage: ChatMessage = {
        id: `tutor-${Date.now()}`,
        role: "tutor",
        text: tutorResult.reply,
        timestamp: Date.now(),
        naturalRephrase: tutorResult.naturalRephrase,
        followUpHint: tutorResult.followUpHint,
      };

      setMessages((prev) => [...prev, tutorMessage]);
      setIsThinking(false);
      isThinkingRef.current = false;

      if (!isFocusedRef.current) return;

      await speakRef.current(tutorResult.reply, {
        onDone: () => {
          scheduleAutoListen(240);
        },
      });
    },
    [
      clearAutoListenTimer,
      recordSpeechPractice,
      scheduleAutoListen,
      settings.accent,
      settings.geminiApiKey,
    ],
  );

  const handleSessionEnd = useCallback(
    (reason: SpeechSessionEndReason) => {
      if (reason !== "no-speech") return;
      if (
        !isFocusedRef.current ||
        !autoListenRef.current ||
        standbyPausedRef.current ||
        showKeyboardRef.current ||
        isThinkingRef.current ||
        isSpeakingRef.current
      ) {
        return;
      }

      consecutiveSilenceRef.current += 1;
      if (consecutiveSilenceRef.current <= MAX_CONSECUTIVE_SILENCE) {
        scheduleAutoListen(380);
      } else {
        setStandbyPaused(true);
      }
    },
    [scheduleAutoListen],
  );

  const {
    isListening,
    interimTranscript,
    volume,
    errorMessage,
    recognitionAvailable,
    startListening,
    stopListening,
    abortListening,
    clearError,
  } = useSpeechCapture({
    lang: settings.accent,
    persistAudio: true,
    silentOnNoSpeech: true,
    onFinalResult: (result) => {
      consecutiveSilenceRef.current = 0;
      setStandbyPaused(false);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      void handleUserSpeechOrText(result.transcript, {
        confidence: result.confidence,
        alternatives: result.alternatives,
        audioUri: result.audioUri,
      });
    },
    onSessionEnd: handleSessionEnd,
  });

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  useEffect(() => {
    abortListeningRef.current = abortListening;
  }, [abortListening]);

  // Claude-style live voice lifecycle: greet and listen on entry, release mic on blur.
  useFocusEffect(
    useCallback(() => {
      isFocusedRef.current = true;
      consecutiveSilenceRef.current = 0;

      if (autoListenRef.current && !showKeyboardRef.current && !standbyPausedRef.current) {
        if (!hasGreetedRef.current) {
          hasGreetedRef.current = true;
          const openingLine = messagesRef.current[0]?.text;
          if (openingLine) {
            autoListenTimerRef.current = setTimeout(() => {
              autoListenTimerRef.current = null;
              if (!isFocusedRef.current) return;
              void speakRef.current(openingLine, {
                onDone: () => {
                  scheduleAutoListen(240);
                },
              });
            }, 300);
          } else {
            scheduleAutoListen(300);
          }
        } else {
          scheduleAutoListen(300);
        }
      }

      return () => {
        isFocusedRef.current = false;
        clearAutoListenTimer();
        abortListeningRef.current();
        void stopSpeechRef.current();
      };
    }, [clearAutoListenTimer, scheduleAutoListen]),
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 90);
    return () => clearTimeout(timer);
  }, [messages.length, isThinking, interimTranscript]);

  const replayAudioSafely = async (text: string, rate?: number) => {
    clearAutoListenTimer();
    abortListening();
    await speak(text, {
      rate,
      onDone: () => {
        scheduleAutoListen(240);
      },
    });
  };

  const switchScenario = (nextId: ScenarioId) => {
    clearAutoListenTimer();
    abortListening();
    void stopSpeech();
    clearError();
    consecutiveSilenceRef.current = 0;
    setStandbyPaused(false);
    setScenarioId(nextId);
    const opening = createOpeningMessage(nextId);
    setMessages([opening]);
    void speak(opening.text, {
      onDone: () => {
        scheduleAutoListen(240);
      },
    });
  };

  const handleOrbPress = async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    clearAutoListenTimer();
    clearError();

    // Barge-in: interrupt Lango while speaking and immediately listen to the user.
    if (isSpeaking) {
      await stopSpeech();
      consecutiveSilenceRef.current = 0;
      setStandbyPaused(false);
      scheduleAutoListen(160);
      return;
    }

    if (isListening) {
      if (interimTranscript.trim()) {
        stopListening();
      } else {
        setStandbyPaused(true);
        abortListening();
      }
      return;
    }

    consecutiveSilenceRef.current = 0;
    setStandbyPaused(false);
    setShowKeyboard(false);
    if (!settings.autoListen) {
      updateSettings({ autoListen: true });
    }
    const started = await startListening();
    if (!started && !recognitionAvailable) {
      setShowKeyboard(true);
    }
  };

  const handleToggleKeyboard = () => {
    setShowKeyboard((prev) => {
      const next = !prev;
      if (next) {
        clearAutoListenTimer();
        abortListening();
      } else if (autoListenRef.current && !standbyPausedRef.current) {
        scheduleAutoListen(260);
      }
      return next;
    });
  };

  const handleToggleLive = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isLiveActive) {
      clearAutoListenTimer();
      abortListening();
      setStandbyPaused(true);
      updateSettings({ autoListen: false });
    } else {
      consecutiveSilenceRef.current = 0;
      setStandbyPaused(false);
      setShowKeyboard(false);
      updateSettings({ autoListen: true });
      if (!isSpeaking && !isThinking) {
        scheduleAutoListen(180);
      }
    }
  };

  const handleSubmitTyped = () => {
    const trimmed = typedInput.trim();
    if (!trimmed) return;
    setTypedInput("");
    void handleUserSpeechOrText(trimmed);
  };

  const isLiveActive = settings.autoListen && !standbyPaused;
  const orbMode: LiveVoiceMode = isThinking
    ? "thinking"
    : isSpeaking
      ? "speaking"
      : isListening
        ? "listening"
        : isLiveActive
          ? "ready"
          : "paused";

  const statusColor =
    orbMode === "listening"
      ? colors.primary
      : orbMode === "speaking"
        ? colors.indigo
        : orbMode === "thinking"
          ? colors.warning
          : colors.inkSoft;

  const statusLabel =
    orbMode === "listening"
      ? "Listening"
      : orbMode === "speaking"
        ? "Speaking"
        : orbMode === "thinking"
          ? "Thinking"
          : orbMode === "ready"
            ? "Live"
            : "Paused";

  const lastTutorMessage = [...messages]
    .reverse()
    .find((m) => m.role === "tutor");

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Top Coach Header */}
        <View style={styles.header}>
          <View style={styles.coachRow}>
            <View style={styles.avatarRing}>
              <Image source={COACH_AVATAR} style={styles.coachAvatar} />
            </View>
            <View style={styles.coachMeta}>
              <View style={styles.coachTitleRow}>
                <Text style={styles.coachTitle}>Lango Live</Text>
                <View style={styles.statusPill}>
                  <View
                    style={[styles.statusDot, { backgroundColor: statusColor }]}
                  />
                  <Text style={[styles.statusLabel, { color: statusColor }]}>
                    {statusLabel}
                  </Text>
                </View>
              </View>
              <Text style={styles.coachSub} numberOfLines={1}>
                {scenario.subtitle}
              </Text>
            </View>
            <Pressable
              onPress={() => switchScenario(scenarioId)}
              style={({ pressed }) => [
                styles.resetBtn,
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Restart conversation"
            >
              <Ionicons name="refresh" size={18} color={colors.ink} />
            </Pressable>
          </View>

          <VoiceQuickBar />

          {/* Scenario Picker */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scenarioScroll}
          >
            {SCENARIOS.map((item) => {
              const active = item.id === scenarioId;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => switchScenario(item.id)}
                  style={[
                    styles.scenarioChip,
                    active && styles.scenarioChipActive,
                  ]}
                >
                  <Ionicons
                    name={item.icon as keyof typeof Ionicons.glyphMap}
                    size={14}
                    color={active ? colors.onPrimary : colors.inkMuted}
                  />
                  <Text
                    style={[
                      styles.scenarioText,
                      active && styles.scenarioTextActive,
                    ]}
                  >
                    {item.title}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Conversation Timeline */}
        <ScrollView
          ref={scrollRef}
          style={styles.timeline}
          contentContainerStyle={styles.timelineContent}
          showsVerticalScrollIndicator={false}
        >
          {messages.map((msg) => {
            const isTutor = msg.role === "tutor";
            return (
              <View
                key={msg.id}
                style={[
                  styles.bubbleWrap,
                  isTutor ? styles.bubbleLeft : styles.bubbleRight,
                ]}
              >
                {isTutor ? (
                  <View
                    style={[styles.bubble, styles.tutorBubble, shadows.card]}
                  >
                    <Text style={styles.bubbleText}>{msg.text}</Text>

                    <View style={styles.bubbleActions}>
                      <Pressable
                        onPress={() => void replayAudioSafely(msg.text)}
                        style={styles.listenPill}
                      >
                        <Ionicons
                          name="volume-high"
                          size={14}
                          color={colors.primaryText}
                        />
                        <Text style={styles.listenPillText}>Play</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => void replayAudioSafely(msg.text, 0.7)}
                        style={styles.listenPill}
                      >
                        <Ionicons
                          name="hourglass-outline"
                          size={14}
                          color={colors.primaryText}
                        />
                        <Text style={styles.listenPillText}>Slow</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <LinearGradient
                    colors={colors.userBubbleGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[styles.bubble, styles.userBubble, shadows.card]}
                  >
                    <Text style={[styles.bubbleText, styles.userBubbleText]}>
                      {msg.text}
                    </Text>

                    <View style={styles.bubbleActions}>
                      <Pressable
                        onPress={() => void replayAudioSafely(msg.text, 0.88)}
                        style={styles.userListenPill}
                      >
                        <Ionicons
                          name="volume-medium"
                          size={14}
                          color={colors.onPrimary}
                        />
                        <Text style={styles.userListenText}>Hear Native</Text>
                      </Pressable>
                      {msg.audioUri && (
                        <RecordedAudioButton uri={msg.audioUri} />
                      )}
                    </View>
                  </LinearGradient>
                )}

                {!isTutor && msg.report && (
                  <PronunciationCard report={msg.report} compact />
                )}
              </View>
            );
          })}

          {isThinking && (
            <View style={[styles.bubbleWrap, styles.bubbleLeft]}>
              <View
                style={[styles.bubble, styles.tutorBubble, styles.thinkingRow]}
              >
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.thinkingText}>Lango is replying...</Text>
              </View>
            </View>
          )}
        </ScrollView>

        {errorMessage && (
          <View style={styles.errorBanner}>
            <Ionicons
              name="information-circle"
              size={16}
              color={colors.warning}
            />
            <Text style={styles.errorText}>{errorMessage}</Text>
            <Pressable onPress={clearError}>
              <Ionicons name="close" size={16} color={colors.inkMuted} />
            </Pressable>
          </View>
        )}

        {/* Quick Reply Ideas */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.suggestionsRow}
        >
          {lastTutorMessage?.followUpHint && (
            <View style={styles.hintChip}>
              <Ionicons name="bulb" size={13} color={colors.accent} />
              <Text style={styles.hintChipText}>
                {lastTutorMessage.followUpHint}
              </Text>
            </View>
          )}
          {scenario.suggestedReplies.map((reply) => (
            <Pressable
              key={reply}
              onPress={() => void handleUserSpeechOrText(reply)}
              style={({ pressed }) => [
                styles.replyChip,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.replyChipText}>{reply}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Optional Keyboard Input */}
        {showKeyboard && (
          <View style={styles.inputBar}>
            <TextInput
              value={typedInput}
              onChangeText={setTypedInput}
              placeholder="Type in English to check grammar & hear reply..."
              placeholderTextColor={colors.inkSoft}
              style={styles.textInput}
              onSubmitEditing={handleSubmitTyped}
              returnKeyType="send"
            />
            <Pressable onPress={handleSubmitTyped} style={styles.sendBtn}>
              <Ionicons name="send" size={18} color={colors.onPrimary} />
            </Pressable>
          </View>
        )}

        {/* Interactive 3D Globe & Voice Wavelength Stage */}
        <LiveVoiceOrb
          mode={orbMode}
          volume={volume}
          interimTranscript={interimTranscript}
          isLiveEnabled={isLiveActive}
          showKeyboard={showKeyboard}
          onPressOrb={() => void handleOrbPress()}
          onToggleKeyboard={handleToggleKeyboard}
          onToggleLive={handleToggleLive}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function createStyles(colors: ThemeColors, isDark: boolean) {
  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    flex: {
      flex: 1,
    },
    header: {
      backgroundColor: colors.bgElevated,
      paddingHorizontal: SPACING.lg,
      paddingTop: SPACING.sm,
      paddingBottom: SPACING.sm + 2,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      gap: SPACING.sm,
    },
    coachRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: SPACING.sm + 2,
    },
    avatarRing: {
      padding: 2,
      borderRadius: 24,
      borderWidth: 1.5,
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    coachAvatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
    },
    coachMeta: {
      flex: 1,
      gap: 2,
    },
    coachTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    coachTitle: {
      fontSize: 17,
      fontWeight: "800",
      color: colors.ink,
      letterSpacing: -0.2,
    },
    statusPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADII.pill,
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    statusDot: {
      width: 7,
      height: 7,
      borderRadius: 3.5,
    },
    statusLabel: {
      fontSize: 11,
      fontWeight: "700",
    },
    coachSub: {
      fontSize: 12,
      color: colors.inkMuted,
    },
    resetBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    scenarioScroll: {
      gap: 8,
      paddingVertical: 2,
    },
    scenarioChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADII.pill,
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    scenarioChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    scenarioText: {
      fontSize: 12.5,
      fontWeight: "700",
      color: colors.inkMuted,
    },
    scenarioTextActive: {
      color: colors.onPrimary,
    },
    timeline: {
      flex: 1,
    },
    timelineContent: {
      padding: SPACING.lg,
      paddingBottom: SPACING.md,
      gap: SPACING.md,
    },
    bubbleWrap: {
      maxWidth: "92%",
    },
    bubbleLeft: {
      alignSelf: "flex-start",
    },
    bubbleRight: {
      alignSelf: "flex-end",
      width: "92%",
    },
    bubble: {
      borderRadius: RADII.lg,
      padding: SPACING.md,
      gap: SPACING.sm,
    },
    tutorBubble: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      borderTopLeftRadius: 6,
    },
    userBubble: {
      borderTopRightRadius: 6,
    },
    bubbleText: {
      fontSize: 15,
      lineHeight: 22,
      color: colors.ink,
      fontWeight: "500",
    },
    userBubbleText: {
      color: colors.onPrimary,
    },
    bubbleActions: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    listenPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: colors.primarySoft,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: RADII.pill,
    },
    listenPillText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.primaryText,
    },
    userListenPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: "rgba(255, 255, 255, 0.2)",
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: RADII.pill,
    },
    userListenText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.onPrimary,
    },
    thinkingRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    thinkingText: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.inkMuted,
    },
    errorBanner: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: colors.warningSoft,
      borderWidth: 1,
      borderColor: colors.warningBorder,
      marginHorizontal: SPACING.lg,
      marginBottom: SPACING.xs,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm,
      borderRadius: RADII.sm,
    },
    errorText: {
      flex: 1,
      fontSize: 12,
      fontWeight: "600",
      color: colors.warningText,
    },
    suggestionsRow: {
      paddingHorizontal: SPACING.lg,
      paddingVertical: 6,
      gap: 8,
      maxHeight: 46,
    },
    hintChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: colors.accentSoft,
      borderWidth: 1,
      borderColor: isDark ? "rgba(251,146,60,0.3)" : "#FDBA74",
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: RADII.pill,
    },
    hintChipText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.accentText,
    },
    replyChip: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: RADII.pill,
    },
    replyChipText: {
      fontSize: 12.5,
      fontWeight: "600",
      color: colors.ink,
    },
    inputBar: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: SPACING.lg,
      paddingBottom: SPACING.xs,
      paddingTop: 2,
    },
    textInput: {
      flex: 1,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      borderRadius: RADII.pill,
      paddingHorizontal: 15,
      paddingVertical: 10,
      fontSize: 14,
      color: colors.ink,
    },
    sendBtn: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    pressed: {
      opacity: 0.85,
    },
  });
}

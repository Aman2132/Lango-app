import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PronunciationCard } from "../../components/PronunciationCard";
import { RecordedAudioButton } from "../../components/RecordedAudioButton";
import { VoiceQuickBar } from "../../components/VoiceQuickBar";
import { VoiceWaveVisualizer } from "../../components/VoiceWaveVisualizer";
import { useLango } from "../../context/LangoContext";
import { useSpeechCapture } from "../../hooks/useSpeechCapture";
import {
  generateTutorReply,
  getScenarioById,
  SCENARIOS,
} from "../../lib/conversationEngine";
import { analyzeConversationSpeech } from "../../lib/pronunciation";
import { COLORS, RADII, SHADOWS, SPACING } from "../../theme/tokens";
import type { ChatMessage, ScenarioId } from "../../types/lango";

const COACH_AVATAR = require("../../../assets/images/lango-coach-avatar.png");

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
    speak,
    stopSpeech,
    updateSettings,
    recordSpeechPractice,
  } = useLango();

  const [scenarioId, setScenarioId] = useState<ScenarioId>("free");
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createOpeningMessage("free"),
  ]);
  const [isThinking, setIsThinking] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [typedInput, setTypedInput] = useState("");

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scenario = getScenarioById(scenarioId);
  const messagesRef = useRef(messages);
  const autoListenRef = useRef(settings.autoListen);
  const startListeningRef = useRef<() => Promise<boolean>>(async () => false);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    autoListenRef.current = settings.autoListen;
  }, [settings.autoListen]);

  const handleUserSpeechOrText = useCallback(
    async (
      rawText: string,
      meta?: { confidence?: number; alternatives?: string[]; audioUri?: string },
    ) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;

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

      const tutorResult = await generateTutorReply({
        apiKey: settings.geminiApiKey,
        scenario: getScenarioById(scenarioId),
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

      await speak(tutorResult.reply, {
        onDone: () => {
          if (autoListenRef.current) {
            void startListeningRef.current();
          }
        },
      });
    },
    [
      recordSpeechPractice,
      scenarioId,
      settings.accent,
      settings.geminiApiKey,
      speak,
    ],
  );

  const {
    isListening,
    interimTranscript,
    volume,
    errorMessage,
    recognitionAvailable,
    startListening,
    stopListening,
    clearError,
  } = useSpeechCapture({
    lang: settings.accent,
    persistAudio: true,
    onFinalResult: (result) => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      void handleUserSpeechOrText(result.transcript, {
        confidence: result.confidence,
        alternatives: result.alternatives,
        audioUri: result.audioUri,
      });
    },
  });

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  useEffect(() => {
    const timer = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 100);
    return () => clearTimeout(timer);
  }, [messages.length, isThinking, interimTranscript]);

  const switchScenario = (nextId: ScenarioId) => {
    void stopSpeech();
    if (isListening) stopListening();
    clearError();
    setScenarioId(nextId);
    const opening = createOpeningMessage(nextId);
    setMessages([opening]);
    void speak(opening.text);
  };

  const handleMicPress = async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (isSpeaking) {
      await stopSpeech();
    }
    if (isListening) {
      stopListening();
      return;
    }
    const started = await startListening();
    if (!started && !recognitionAvailable) {
      setShowKeyboard(true);
    }
  };

  const handleSubmitTyped = () => {
    const trimmed = typedInput.trim();
    if (!trimmed) return;
    setTypedInput("");
    void handleUserSpeechOrText(trimmed);
  };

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
            <Image source={COACH_AVATAR} style={styles.coachAvatar} />
            <View style={styles.coachMeta}>
              <View style={styles.coachTitleRow}>
                <Text style={styles.coachTitle}>Lango Live Coach</Text>
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: isListening
                        ? COLORS.accent
                        : isSpeaking
                          ? COLORS.primary
                          : COLORS.success,
                    },
                  ]}
                />
                <Text style={styles.statusLabel}>
                  {isListening
                    ? "Listening..."
                    : isSpeaking
                      ? "Speaking"
                      : isThinking
                        ? "Thinking..."
                        : "Ready"}
                </Text>
              </View>
              <Text style={styles.coachSub}>{scenario.subtitle}</Text>
            </View>
            <Pressable
              onPress={() => switchScenario(scenarioId)}
              style={styles.resetBtn}
              accessibilityLabel="Restart conversation"
            >
              <Ionicons name="refresh" size={18} color={COLORS.ink} />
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
                    color={active ? COLORS.surface : COLORS.inkMuted}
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
                <View
                  style={[
                    styles.bubble,
                    isTutor ? styles.tutorBubble : styles.userBubble,
                    SHADOWS.card,
                  ]}
                >
                  <Text
                    style={[
                      styles.bubbleText,
                      !isTutor && styles.userBubbleText,
                    ]}
                  >
                    {msg.text}
                  </Text>

                  <View style={styles.bubbleActions}>
                    {isTutor ? (
                      <>
                        <Pressable
                          onPress={() => void speak(msg.text)}
                          style={styles.listenPill}
                        >
                          <Ionicons
                            name="volume-high"
                            size={14}
                            color={COLORS.primaryDark}
                          />
                          <Text style={styles.listenPillText}>Play</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => void speak(msg.text, { rate: 0.7 })}
                          style={styles.listenPill}
                        >
                          <Ionicons
                            name="hourglass-outline"
                            size={14}
                            color={COLORS.primaryDark}
                          />
                          <Text style={styles.listenPillText}>Slow</Text>
                        </Pressable>
                      </>
                    ) : (
                      <>
                        <Pressable
                          onPress={() => void speak(msg.text, { rate: 0.88 })}
                          style={styles.userListenPill}
                        >
                          <Ionicons
                            name="volume-medium"
                            size={14}
                            color={COLORS.surface}
                          />
                          <Text style={styles.userListenText}>
                            Hear Native
                          </Text>
                        </Pressable>
                        {msg.audioUri && (
                          <RecordedAudioButton uri={msg.audioUri} />
                        )}
                      </>
                    )}
                  </View>
                </View>

                {!isTutor && msg.report && (
                  <PronunciationCard report={msg.report} compact />
                )}
              </View>
            );
          })}

          {isThinking && (
            <View style={[styles.bubbleWrap, styles.bubbleLeft]}>
              <View style={[styles.bubble, styles.tutorBubble, styles.thinkingRow]}>
                <ActivityIndicator size="small" color={COLORS.primary} />
                <Text style={styles.thinkingText}>Lango is replying...</Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Live Transcript / Error / Suggested Replies */}
        {(isListening || Boolean(interimTranscript)) && (
          <View style={styles.liveBanner}>
            <VoiceWaveVisualizer
              active={isListening}
              mode="listening"
              volume={volume}
            />
            <Text style={styles.liveText} numberOfLines={2}>
              {interimTranscript || "Listening — speak English naturally..."}
            </Text>
          </View>
        )}

        {errorMessage && (
          <View style={styles.errorBanner}>
            <Ionicons
              name="information-circle"
              size={16}
              color={COLORS.warning}
            />
            <Text style={styles.errorText}>{errorMessage}</Text>
            <Pressable onPress={clearError}>
              <Ionicons name="close" size={16} color={COLORS.inkMuted} />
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
              <Ionicons name="bulb" size={13} color={COLORS.accent} />
              <Text style={styles.hintChipText}>
                {lastTutorMessage.followUpHint}
              </Text>
            </View>
          )}
          {scenario.suggestedReplies.map((reply) => (
            <Pressable
              key={reply}
              onPress={() => void handleUserSpeechOrText(reply)}
              style={styles.replyChip}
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
              placeholderTextColor={COLORS.inkSoft}
              style={styles.textInput}
              onSubmitEditing={handleSubmitTyped}
              returnKeyType="send"
            />
            <Pressable onPress={handleSubmitTyped} style={styles.sendBtn}>
              <Ionicons name="send" size={18} color={COLORS.surface} />
            </Pressable>
          </View>
        )}

        {/* Bottom Voice Dock */}
        <View style={styles.dock}>
          <Pressable
            onPress={() => setShowKeyboard((v) => !v)}
            style={styles.dockSideBtn}
          >
            <Ionicons
              name={showKeyboard ? "chevron-down" : "keypad-outline"}
              size={20}
              color={COLORS.inkMuted}
            />
            <Text style={styles.dockSideLabel}>
              {showKeyboard ? "Hide" : "Type"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => void handleMicPress()}
            style={({ pressed }) => [
              styles.micBtn,
              isListening ? styles.micBtnListening : styles.micBtnIdle,
              SHADOWS.floating,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name={isListening ? "stop" : "mic"}
              size={26}
              color={COLORS.surface}
            />
            <Text style={styles.micBtnText}>
              {isListening ? "Tap to Stop" : "Tap to Speak"}
            </Text>
          </Pressable>

          <View style={styles.autoCol}>
            <Switch
              value={settings.autoListen}
              onValueChange={(val) => updateSettings({ autoListen: val })}
              trackColor={{ false: COLORS.border, true: COLORS.primarySoft }}
              thumbColor={settings.autoListen ? COLORS.primary : "#F8FAFC"}
            />
            <Text style={styles.dockSideLabel}>Hands-Free</Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  flex: {
    flex: 1,
  },
  header: {
    backgroundColor: COLORS.bg,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.sm,
  },
  coachRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm + 2,
  },
  coachAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  coachMeta: {
    flex: 1,
  },
  coachTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  coachTitle: {
    fontSize: 16.5,
    fontWeight: "800",
    color: COLORS.ink,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.inkMuted,
  },
  coachSub: {
    fontSize: 12,
    color: COLORS.inkSoft,
  },
  resetBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  scenarioScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  scenarioChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  scenarioChipActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  scenarioText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.inkMuted,
  },
  scenarioTextActive: {
    color: COLORS.surface,
  },
  timeline: {
    flex: 1,
  },
  timelineContent: {
    padding: SPACING.lg,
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
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderTopLeftRadius: 6,
  },
  userBubble: {
    backgroundColor: COLORS.primary,
    borderTopRightRadius: 6,
  },
  bubbleText: {
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.ink,
    fontWeight: "500",
  },
  userBubbleText: {
    color: COLORS.surface,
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
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  listenPillText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primaryDark,
  },
  userListenPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primaryDark,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  userListenText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.surface,
  },
  thinkingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  thinkingText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.inkMuted,
  },
  liveBanner: {
    backgroundColor: COLORS.accentSoft,
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.xs,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.md,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
  },
  liveText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: "600",
    color: COLORS.ink,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.warningSoft,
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
    color: "#92400E",
  },
  suggestionsRow: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: 6,
    gap: 8,
    maxHeight: 48,
  },
  hintChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.accentSoft,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADII.pill,
  },
  hintChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#9A3412",
  },
  replyChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.pill,
  },
  replyChipText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.ink,
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.sm,
  },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.pill,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 14,
    color: COLORS.ink,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  dock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 2,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.md,
  },
  dockSideBtn: {
    alignItems: "center",
    justifyContent: "center",
    width: 64,
    gap: 2,
  },
  dockSideLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.inkMuted,
  },
  micBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: RADII.pill,
  },
  micBtnIdle: {
    backgroundColor: COLORS.primary,
  },
  micBtnListening: {
    backgroundColor: COLORS.accent,
  },
  micBtnText: {
    fontSize: 15.5,
    fontWeight: "800",
    color: COLORS.surface,
  },
  autoCol: {
    alignItems: "center",
    justifyContent: "center",
    width: 70,
  },
  pressed: {
    opacity: 0.88,
  },
});

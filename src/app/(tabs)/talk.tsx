import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChatReportModal } from "../../components/ChatReportModal";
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
import { generateChatReport } from "../../lib/chatReport";
import {
  generateTutorReply,
  getScenarioById,
  SCENARIOS,
} from "../../lib/conversationEngine";
import {
  analyzeConversationSpeech,
  tokenizeWords,
} from "../../lib/pronunciation";
import {
  getThemeShadows,
  RADII,
  SPACING,
  type ThemeColors,
} from "../../theme/tokens";
import type {
  ChatMessage,
  ScenarioId,
  SpeechWordSegment,
  WordFeedback,
} from "../../types/lango";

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

/** Matches display tokens to analyzer WordFeedback for clean inline highlighting. */
function buildFeedbackLookup(
  words: WordFeedback[],
): Map<string, WordFeedback> {
  const map = new Map<string, WordFeedback>();
  for (const w of words) {
    if (w.status === "correct") continue;
    const spokenKey = w.spoken?.toLowerCase();
    const expectedKey = w.expected?.toLowerCase();
    if (spokenKey && spokenKey !== "—") map.set(spokenKey, w);
    if (expectedKey) map.set(expectedKey, w);
  }
  return map;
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
  const [showIdeas, setShowIdeas] = useState(false);
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [typedInput, setTypedInput] = useState("");
  const [standbyPaused, setStandbyPaused] = useState(false);
  const [expandedDetailsId, setExpandedDetailsId] = useState<string | null>(
    null,
  );
  const [selectedWordInfo, setSelectedWordInfo] = useState<{
    messageId: string;
    feedback: WordFeedback;
  } | null>(null);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scenario = getScenarioById(scenarioId);

  const chatReport = useMemo(() => generateChatReport(messages), [messages]);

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
      meta?: {
        confidence?: number;
        alternatives?: string[];
        segments?: SpeechWordSegment[];
        audioUri?: string;
      },
    ) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;

      clearAutoListenTimer();
      abortListeningRef.current();
      setShowIdeas(false);

      const report = analyzeConversationSpeech(
        cleaned,
        meta?.confidence,
        meta?.alternatives ?? [],
        meta?.segments ?? [],
      );
      const userTurnCount =
        messagesRef.current.filter((m) => m.role === "user").length + 1;
      const userMsgId = `user-${Date.now()}`;

      const userMessage: ChatMessage = {
        id: userMsgId,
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

      // Merge any AI-detected grammar corrections back onto the user's message report.
      setMessages((prev) => {
        const updated = prev.map((m) => {
          if (m.id !== userMsgId || !m.report) return m;
          const mergedTips =
            tutorResult.grammarTips && tutorResult.grammarTips.length > 0
              ? tutorResult.grammarTips
              : m.report.grammarTips;
          const mergedRephrase =
            tutorResult.naturalRephrase || m.report.naturalRephrase;
          if (
            mergedTips === m.report.grammarTips &&
            mergedRephrase === m.report.naturalRephrase
          ) {
            return m;
          }
          return {
            ...m,
            report: {
              ...m.report,
              grammarTips: mergedTips,
              naturalRephrase: mergedRephrase,
            },
          };
        });
        return [...updated, tutorMessage];
      });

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
        segments: result.segments,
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

      if (
        autoListenRef.current &&
        !showKeyboardRef.current &&
        !standbyPausedRef.current
      ) {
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
    setShowSetupModal(false);
    setShowIdeas(false);
    setSelectedWordInfo(null);
    setExpandedDetailsId(null);
    setScenarioId(nextId);
    const opening = createOpeningMessage(nextId);
    setMessages([opening]);
    void speak(opening.text, {
      onDone: () => {
        scheduleAutoListen(240);
      },
    });
  };

  const handleOpenReport = () => {
    clearAutoListenTimer();
    abortListening();
    void stopSpeech();
    setShowReportModal(true);
  };

  const handleCloseReport = () => {
    setShowReportModal(false);
    if (autoListenRef.current && !standbyPausedRef.current && !showKeyboardRef.current) {
      scheduleAutoListen(260);
    }
  };

  const handleOrbPress = async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    clearAutoListenTimer();
    clearError();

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

  const toggleSelectedWord = (messageId: string, feedback: WordFeedback) => {
    setSelectedWordInfo((prev) =>
      prev?.messageId === messageId &&
      prev.feedback.expected === feedback.expected
        ? null
        : { messageId, feedback },
    );
    void replayAudioSafely(feedback.expected, 0.72);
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

  const lastTutorMessage = [...messages]
    .reverse()
    .find((m) => m.role === "tutor");

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Ultra-Clean 1-Row Top Bar (reclaims >150px for the chat) */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.avatarRing}>
              <Image source={COACH_AVATAR} style={styles.coachAvatar} />
              <View
                style={[styles.avatarStatusDot, { backgroundColor: statusColor }]}
              />
            </View>
            <Pressable
              onPress={() => setShowSetupModal(true)}
              style={({ pressed }) => [
                styles.scenarioDropdown,
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Change scenario and voice"
            >
              <Text style={styles.scenarioDropdownText} numberOfLines={1}>
                {scenario.title}
              </Text>
              <Ionicons
                name="chevron-down"
                size={13}
                color={colors.inkMuted}
              />
            </Pressable>
          </View>

          <View style={styles.headerRight}>
            <Pressable
              onPress={handleOpenReport}
              style={({ pressed }) => [
                styles.reportPill,
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Open English chat report"
            >
              <Ionicons
                name="stats-chart"
                size={13}
                color={colors.primaryText}
              />
              <Text style={styles.reportPillText}>
                {chatReport.turnsCount > 0
                  ? `${chatReport.overallScore}%`
                  : "Report"}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setShowIdeas((v) => !v)}
              style={({ pressed }) => [
                styles.iconBtn,
                showIdeas && styles.iconBtnActive,
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Toggle reply ideas"
            >
              <Ionicons
                name={showIdeas ? "bulb" : "bulb-outline"}
                size={17}
                color={showIdeas ? colors.accent : colors.inkMuted}
              />
            </Pressable>

            <Pressable
              onPress={() => switchScenario(scenarioId)}
              style={({ pressed }) => [
                styles.iconBtn,
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Restart conversation"
            >
              <Ionicons name="refresh" size={17} color={colors.inkMuted} />
            </Pressable>
          </View>
        </View>

        {/* Full-Height Conversation Timeline */}
        <ScrollView
          ref={scrollRef}
          style={styles.timeline}
          contentContainerStyle={styles.timelineContent}
          showsVerticalScrollIndicator={false}
        >
          {messages.map((msg) => {
            const isTutor = msg.role === "tutor";
            if (isTutor) {
              return (
                <View
                  key={msg.id}
                  style={[styles.bubbleWrap, styles.bubbleLeft]}
                >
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
                          size={13}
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
                          size={13}
                          color={colors.primaryText}
                        />
                        <Text style={styles.listenPillText}>Slow</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            }

            // User bubble with inline pronunciation highlighting & sleek correction card
            const report = msg.report;
            const feedbackLookup = report
              ? buildFeedbackLookup(report.words)
              : new Map<string, WordFeedback>();
            const displayWords = msg.text.split(/(\s+)/);
            const urgentPronWords = (report?.words ?? []).filter(
              (w) => w.status === "missed" || w.status === "close",
            );
            const hasGrammarFix = Boolean(
              report && report.grammarTips.length > 0 && report.naturalRephrase,
            );
            const activeWord =
              selectedWordInfo?.messageId === msg.id
                ? selectedWordInfo.feedback
                : null;
            const detailsOpen = expandedDetailsId === msg.id;

            return (
              <View
                key={msg.id}
                style={[styles.bubbleWrap, styles.bubbleRight]}
              >
                <LinearGradient
                  colors={colors.userBubbleGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[styles.bubble, styles.userBubble, shadows.card]}
                >
                  <Text style={styles.userBubbleText}>
                    {displayWords.map((part, idx) => {
                      if (/^\s+$/.test(part)) {
                        return <Text key={idx}>{part}</Text>;
                      }
                      const norm = tokenizeWords(part)[0];
                      const fb = norm ? feedbackLookup.get(norm) : undefined;
                      if (!fb) {
                        return <Text key={idx}>{part}</Text>;
                      }
                      const markStyle =
                        fb.status === "missed"
                          ? styles.inlineMissed
                          : fb.status === "close"
                            ? styles.inlineClose
                            : styles.inlineTip;
                      return (
                        <Text
                          key={idx}
                          onPress={() => toggleSelectedWord(msg.id, fb)}
                          style={[styles.inlineMarkedBase, markStyle]}
                        >
                          {part}
                        </Text>
                      );
                    })}
                  </Text>

                  <View style={styles.userFooterRow}>
                    {report && (
                      <View style={styles.inlineScorePill}>
                        <Text style={styles.inlineScoreText}>
                          {report.score}%
                        </Text>
                      </View>
                    )}

                    <Pressable
                      onPress={() => void replayAudioSafely(msg.text, 0.88)}
                      style={styles.userListenPill}
                    >
                      <Ionicons
                        name="volume-medium"
                        size={13}
                        color={colors.onPrimary}
                      />
                      <Text style={styles.userListenText}>Native</Text>
                    </Pressable>

                    {msg.audioUri && (
                      <RecordedAudioButton uri={msg.audioUri} label="Me" />
                    )}

                    {report && (
                      <Pressable
                        onPress={() =>
                          setExpandedDetailsId(detailsOpen ? null : msg.id)
                        }
                        style={styles.userListenPill}
                      >
                        <Text style={styles.userListenText}>
                          {detailsOpen ? "Less" : "Details"}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                </LinearGradient>

                {/* Direct Grammar Correction Card */}
                {hasGrammarFix && report?.naturalRephrase && (
                  <View style={styles.correctionStrip}>
                    <View style={styles.correctionTop}>
                      <View style={styles.correctionBadge}>
                        <Ionicons
                          name="checkmark-circle"
                          size={13}
                          color={colors.successText}
                        />
                        <Text style={styles.correctionBadgeText}>
                          Better English
                        </Text>
                      </View>
                      <Pressable
                        onPress={() =>
                          void replayAudioSafely(report.naturalRephrase!, 0.88)
                        }
                        style={styles.correctionListenBtn}
                      >
                        <Ionicons
                          name="volume-high"
                          size={13}
                          color={colors.successText}
                        />
                        <Text style={styles.correctionListenText}>Listen</Text>
                      </Pressable>
                    </View>
                    <Text style={styles.correctionSentence}>
                      “{report.naturalRephrase}”
                    </Text>
                    {report.grammarTips[0]?.explanation && (
                      <Text style={styles.correctionExplain}>
                        {report.grammarTips[0].explanation}
                      </Text>
                    )}
                  </View>
                )}

                {/* Compact 1-Line Pronunciation Alert Pill */}
                {urgentPronWords.length > 0 && !activeWord && (
                  <Pressable
                    onPress={() =>
                      toggleSelectedWord(msg.id, urgentPronWords[0])
                    }
                    style={[
                      styles.pronAlertStrip,
                      urgentPronWords[0].status === "missed"
                        ? styles.pronAlertMissed
                        : styles.pronAlertClose,
                    ]}
                  >
                    <Ionicons
                      name="alert-circle"
                      size={14}
                      color={
                        urgentPronWords[0].status === "missed"
                          ? colors.dangerText
                          : colors.warningText
                      }
                    />
                    <Text
                      style={[
                        styles.pronAlertText,
                        {
                          color:
                            urgentPronWords[0].status === "missed"
                              ? colors.dangerText
                              : colors.warningText,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      Pronunciation: tap “{urgentPronWords[0].expected}”
                      {urgentPronWords.length > 1
                        ? ` (+${urgentPronWords.length - 1})`
                        : ""}{" "}
                      to fix
                    </Text>
                    <Ionicons
                      name="volume-high-outline"
                      size={14}
                      color={
                        urgentPronWords[0].status === "missed"
                          ? colors.dangerText
                          : colors.warningText
                      }
                    />
                  </Pressable>
                )}

                {/* Tapped Word Pronunciation Inspector */}
                {activeWord && (
                  <View style={styles.wordInspector}>
                    <View style={styles.wordInspectorTop}>
                      <View style={styles.wordInspectorMeta}>
                        <Text style={styles.wordInspectorWord}>
                          {activeWord.expected}
                        </Text>
                        {activeWord.syllables && (
                          <Text style={styles.wordInspectorSyl}>
                            {activeWord.syllables}
                          </Text>
                        )}
                        {activeWord.ipa && (
                          <Text style={styles.wordInspectorIpa}>
                            {activeWord.ipa}
                          </Text>
                        )}
                      </View>
                      <Pressable
                        onPress={() => setSelectedWordInfo(null)}
                        hitSlop={8}
                      >
                        <Ionicons
                          name="close"
                          size={15}
                          color={colors.inkSoft}
                        />
                      </Pressable>
                    </View>
                    {activeWord.spoken &&
                      activeWord.spoken !== activeWord.expected &&
                      activeWord.spoken !== "—" && (
                        <Text style={styles.wordInspectorHeard}>
                          Heard as “{activeWord.spoken}”
                        </Text>
                      )}
                    <Text style={styles.wordInspectorTip}>
                      {activeWord.tip ??
                        `Practice saying "${activeWord.expected}" slowly.`}
                    </Text>
                    <View style={styles.wordInspectorActions}>
                      <Pressable
                        onPress={() =>
                          void replayAudioSafely(activeWord.expected, 0.65)
                        }
                        style={styles.miniPlayBtn}
                      >
                        <Ionicons
                          name="hourglass-outline"
                          size={12}
                          color={colors.primaryText}
                        />
                        <Text style={styles.miniPlayText}>0.65x</Text>
                      </Pressable>
                      <Pressable
                        onPress={() =>
                          void replayAudioSafely(activeWord.expected, 0.95)
                        }
                        style={styles.miniPlayBtn}
                      >
                        <Ionicons
                          name="volume-medium"
                          size={13}
                          color={colors.primaryText}
                        />
                        <Text style={styles.miniPlayText}>Normal</Text>
                      </Pressable>
                    </View>
                  </View>
                )}

                {/* Full PronunciationCard only when expanded */}
                {detailsOpen && report && (
                  <PronunciationCard report={report} compact />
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
              size={15}
              color={colors.warning}
            />
            <Text style={styles.errorText}>{errorMessage}</Text>
            <Pressable onPress={clearError}>
              <Ionicons name="close" size={15} color={colors.inkMuted} />
            </Pressable>
          </View>
        )}

        {/* On-Demand Reply Ideas (hidden by default so chat stays uncluttered) */}
        {showIdeas && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.suggestionsRow}
          >
            {lastTutorMessage?.followUpHint && (
              <View style={styles.hintChip}>
                <Ionicons name="bulb" size={12} color={colors.accent} />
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
        )}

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

        {/* Sleek Interactive 3D Globe & Voice Wavelength Stage */}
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

        {/* Scenario & Voice Setup Modal */}
        <Modal
          visible={showSetupModal}
          animationType="fade"
          transparent
          onRequestClose={() => setShowSetupModal(false)}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setShowSetupModal(false)}
          >
            <Pressable
              style={[styles.setupSheet, shadows.card]}
              onPress={() => {}}
            >
              <View style={styles.setupHeader}>
                <Text style={styles.setupTitle}>Conversation Setup</Text>
                <Pressable
                  onPress={() => setShowSetupModal(false)}
                  hitSlop={8}
                >
                  <Ionicons name="close" size={20} color={colors.inkMuted} />
                </Pressable>
              </View>

              <VoiceQuickBar />

              <Text style={styles.setupSectionLabel}>Choose Scenario</Text>
              <View style={styles.setupGrid}>
                {SCENARIOS.map((item) => {
                  const active = item.id === scenarioId;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => switchScenario(item.id)}
                      style={[
                        styles.setupCard,
                        active && styles.setupCardActive,
                      ]}
                    >
                      <View style={styles.setupCardTop}>
                        <Ionicons
                          name={item.icon as keyof typeof Ionicons.glyphMap}
                          size={18}
                          color={active ? colors.onPrimary : colors.primary}
                        />
                        <Text
                          style={[
                            styles.setupLevel,
                            active && { color: "rgba(255,255,255,0.8)" },
                          ]}
                        >
                          {item.level}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.setupCardTitle,
                          active && { color: colors.onPrimary },
                        ]}
                      >
                        {item.title}
                      </Text>
                      <Text
                        style={[
                          styles.setupCardSub,
                          active && { color: "rgba(255,255,255,0.85)" },
                        ]}
                        numberOfLines={2}
                      >
                        {item.subtitle}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </Pressable>
          </Pressable>
        </Modal>

        {/* Full Chat English Report Modal */}
        <ChatReportModal
          visible={showReportModal}
          report={chatReport}
          onClose={handleCloseReport}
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
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: colors.bgElevated,
      paddingHorizontal: SPACING.md + 2,
      paddingVertical: 9,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      gap: SPACING.sm,
    },
    headerLeft: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
    },
    avatarRing: {
      position: "relative",
      padding: 1.5,
      borderRadius: 20,
      borderWidth: 1.5,
      borderColor: colors.primary,
    },
    coachAvatar: {
      width: 32,
      height: 32,
      borderRadius: 16,
    },
    avatarStatusDot: {
      position: "absolute",
      right: -1,
      bottom: -1,
      width: 10,
      height: 10,
      borderRadius: 5,
      borderWidth: 1.5,
      borderColor: colors.bgElevated,
    },
    scenarioDropdown: {
      flexShrink: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      borderRadius: RADII.pill,
      paddingHorizontal: 11,
      paddingVertical: 6,
    },
    scenarioDropdownText: {
      fontSize: 13.5,
      fontWeight: "700",
      color: colors.ink,
    },
    headerRight: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    reportPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: isDark ? "rgba(20,184,166,0.35)" : "#99F6E4",
      borderRadius: RADII.pill,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    reportPillText: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.primaryText,
    },
    iconBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    iconBtnActive: {
      backgroundColor: colors.accentSoft,
      borderColor: colors.accent,
    },
    timeline: {
      flex: 1,
    },
    timelineContent: {
      paddingHorizontal: SPACING.md + 2,
      paddingTop: SPACING.md,
      paddingBottom: SPACING.md,
      gap: SPACING.md,
    },
    bubbleWrap: {
      maxWidth: "88%",
    },
    bubbleLeft: {
      alignSelf: "flex-start",
    },
    bubbleRight: {
      alignSelf: "flex-end",
      maxWidth: "90%",
    },
    bubble: {
      borderRadius: RADII.lg,
      paddingHorizontal: SPACING.md + 2,
      paddingVertical: SPACING.sm + 3,
      gap: 7,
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
      fontSize: 15,
      lineHeight: 23,
      color: colors.onPrimary,
      fontWeight: "500",
    },
    inlineMarkedBase: {
      fontWeight: "800",
    },
    inlineMissed: {
      backgroundColor: "rgba(239, 68, 68, 0.38)",
      textDecorationLine: "underline",
      color: "#FEE2E2",
    },
    inlineClose: {
      backgroundColor: "rgba(245, 158, 11, 0.35)",
      textDecorationLine: "underline",
      color: "#FEF3C7",
    },
    inlineTip: {
      textDecorationLine: "underline",
      color: "#CCFBF1",
    },
    bubbleActions: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
    },
    userFooterRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      gap: 6,
      marginTop: 2,
    },
    inlineScorePill: {
      backgroundColor: "rgba(0, 0, 0, 0.22)",
      borderRadius: RADII.pill,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    inlineScoreText: {
      fontSize: 11,
      fontWeight: "800",
      color: "#FFFFFF",
    },
    listenPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: colors.primarySoft,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: RADII.pill,
    },
    listenPillText: {
      fontSize: 11.5,
      fontWeight: "700",
      color: colors.primaryText,
    },
    userListenPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: "rgba(255, 255, 255, 0.18)",
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: RADII.pill,
    },
    userListenText: {
      fontSize: 11.5,
      fontWeight: "700",
      color: colors.onPrimary,
    },
    correctionStrip: {
      marginTop: 6,
      backgroundColor: colors.successSoft,
      borderWidth: 1,
      borderColor: colors.successBorder,
      borderRadius: RADII.md,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm,
      gap: 3,
    },
    correctionTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    correctionBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    correctionBadgeText: {
      fontSize: 11,
      fontWeight: "800",
      color: colors.successText,
      textTransform: "uppercase",
      letterSpacing: 0.4,
    },
    correctionListenBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      backgroundColor: isDark ? "rgba(34,197,94,0.16)" : "#FFFFFF",
      borderRadius: RADII.pill,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    correctionListenText: {
      fontSize: 11,
      fontWeight: "700",
      color: colors.successText,
    },
    correctionSentence: {
      fontSize: 13.5,
      fontWeight: "800",
      color: colors.ink,
      lineHeight: 19,
    },
    correctionExplain: {
      fontSize: 11.5,
      color: colors.inkMuted,
      lineHeight: 16,
    },
    pronAlertStrip: {
      marginTop: 5,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      borderRadius: RADII.pill,
      borderWidth: 1,
      paddingHorizontal: 11,
      paddingVertical: 5,
      alignSelf: "flex-end",
    },
    pronAlertMissed: {
      backgroundColor: colors.dangerSoft,
      borderColor: colors.dangerBorder,
    },
    pronAlertClose: {
      backgroundColor: colors.warningSoft,
      borderColor: colors.warningBorder,
    },
    pronAlertText: {
      fontSize: 11.5,
      fontWeight: "700",
      flexShrink: 1,
    },
    wordInspector: {
      marginTop: 6,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      borderRadius: RADII.md,
      padding: SPACING.sm + 2,
      gap: 4,
    },
    wordInspectorTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    wordInspectorMeta: {
      flex: 1,
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      gap: 6,
    },
    wordInspectorWord: {
      fontSize: 14,
      fontWeight: "800",
      color: colors.ink,
      textTransform: "capitalize",
    },
    wordInspectorSyl: {
      fontSize: 11.5,
      fontWeight: "700",
      color: colors.accentText,
    },
    wordInspectorIpa: {
      fontSize: 11.5,
      fontWeight: "600",
      color: colors.indigoText,
    },
    wordInspectorHeard: {
      fontSize: 11.5,
      fontWeight: "600",
      color: colors.warningText,
    },
    wordInspectorTip: {
      fontSize: 12,
      lineHeight: 17,
      color: colors.inkMuted,
    },
    wordInspectorActions: {
      flexDirection: "row",
      gap: 6,
      marginTop: 2,
    },
    miniPlayBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: colors.primarySoft,
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: RADII.pill,
    },
    miniPlayText: {
      fontSize: 11,
      fontWeight: "700",
      color: colors.primaryText,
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
      marginHorizontal: SPACING.md + 2,
      marginBottom: 4,
      paddingHorizontal: SPACING.md,
      paddingVertical: 7,
      borderRadius: RADII.sm,
    },
    errorText: {
      flex: 1,
      fontSize: 12,
      fontWeight: "600",
      color: colors.warningText,
    },
    suggestionsRow: {
      paddingHorizontal: SPACING.md + 2,
      paddingVertical: 6,
      gap: 8,
      maxHeight: 44,
    },
    hintChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: colors.accentSoft,
      borderWidth: 1,
      borderColor: isDark ? "rgba(251,146,60,0.3)" : "#FDBA74",
      paddingHorizontal: 11,
      paddingVertical: 5,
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
      paddingVertical: 5,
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
      paddingHorizontal: SPACING.md + 2,
      paddingBottom: 6,
      paddingTop: 2,
    },
    textInput: {
      flex: 1,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      borderRadius: RADII.pill,
      paddingHorizontal: 14,
      paddingVertical: 9,
      fontSize: 14,
      color: colors.ink,
    },
    sendBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: "rgba(0, 0, 0, 0.58)",
      justifyContent: "center",
      padding: SPACING.lg,
    },
    setupSheet: {
      backgroundColor: colors.bgElevated,
      borderRadius: RADII.xl,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      padding: SPACING.lg,
      gap: SPACING.md,
    },
    setupHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    setupTitle: {
      fontSize: 18,
      fontWeight: "800",
      color: colors.ink,
    },
    setupSectionLabel: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.inkMuted,
      textTransform: "uppercase",
      letterSpacing: 0.6,
    },
    setupGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    setupCard: {
      width: "48.4%",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADII.md,
      padding: SPACING.sm + 3,
      gap: 4,
    },
    setupCardActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    setupCardTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    setupLevel: {
      fontSize: 10.5,
      fontWeight: "700",
      color: colors.inkSoft,
    },
    setupCardTitle: {
      fontSize: 13.5,
      fontWeight: "800",
      color: colors.ink,
    },
    setupCardSub: {
      fontSize: 11,
      lineHeight: 15,
      color: colors.inkMuted,
    },
    pressed: {
      opacity: 0.84,
    },
  });
}

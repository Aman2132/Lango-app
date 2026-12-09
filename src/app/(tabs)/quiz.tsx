import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PronunciationCard } from "../../components/PronunciationCard";
import { VoiceWaveVisualizer } from "../../components/VoiceWaveVisualizer";
import { useLango } from "../../context/LangoContext";
import { useSpeechCapture } from "../../hooks/useSpeechCapture";
import { analyzeShadowingAttempt } from "../../lib/pronunciation";
import {
  buildQuizSession,
  getQuizCategoryMeta,
  QUIZ_CATEGORIES,
} from "../../lib/quizBank";
import { COLORS, RADII, SHADOWS, SPACING } from "../../theme/tokens";
import type {
  PronunciationReport,
  QuizCategory,
  QuizQuestion,
} from "../../types/lango";

export default function QuizScreen() {
  const { progress, settings, speak, stopSpeech, recordQuizResult } =
    useLango();

  const [activeCategory, setActiveCategory] = useState<QuizCategory | null>(
    null,
  );
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [speakReport, setSpeakReport] = useState<PronunciationReport | null>(
    null,
  );
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [earnedXp, setEarnedXp] = useState(0);
  const [finished, setFinished] = useState(false);

  const currentQuestion = questions[index];

  const {
    isListening,
    interimTranscript,
    volume,
    errorMessage,
    startListening,
    stopListening,
    clearError,
  } = useSpeechCapture({
    lang: settings.accent,
    persistAudio: false,
    onFinalResult: (result) => {
      if (!currentQuestion?.expectedSpeech) return;
      const report = analyzeShadowingAttempt(
        currentQuestion.expectedSpeech,
        result.transcript,
        result.alternatives,
      );
      setSpeakReport(report);
      const passed = report.score >= 70;
      setSelectedOption(passed ? "__passed__" : "__try__");
      if (passed) {
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        setCorrectCount((c) => c + 1);
        setEarnedXp((x) => x + currentQuestion.xp + (nextCombo >= 2 ? 10 : 0));
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      } else {
        setCombo(0);
        setEarnedXp((x) => x + 8);
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Warning,
        );
      }
    },
  });

  const startQuiz = (category: QuizCategory) => {
    const session = buildQuizSession(category, 6);
    setActiveCategory(category);
    setQuestions(session);
    setIndex(0);
    setSelectedOption(null);
    setSpeakReport(null);
    setCorrectCount(0);
    setCombo(0);
    setEarnedXp(0);
    setFinished(false);
    clearError();

    const first = session[0];
    if (first?.speakText && category === "minimal-pairs") {
      void speak(first.speakText, { rate: 0.85 });
    }
  };

  const handleSelectOption = (option: string) => {
    if (!currentQuestion || selectedOption !== null) return;
    setSelectedOption(option);
    const isCorrect = option === currentQuestion.correctAnswer;
    if (isCorrect) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setCorrectCount((c) => c + 1);
      setEarnedXp((x) => x + currentQuestion.xp + (nextCombo >= 2 ? 5 : 0));
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      setCombo(0);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
    if (currentQuestion.speakText) {
      void speak(currentQuestion.speakText, { rate: 0.88 });
    }
  };

  const handleNext = () => {
    void stopSpeech();
    if (isListening) stopListening();
    if (index + 1 >= questions.length) {
      const pct = questions.length
        ? Math.round((correctCount / questions.length) * 100)
        : 0;
      if (activeCategory) {
        recordQuizResult(activeCategory, pct, earnedXp);
      }
      setFinished(true);
      return;
    }

    const nextIdx = index + 1;
    setIndex(nextIdx);
    setSelectedOption(null);
    setSpeakReport(null);
    clearError();
    const nextQ = questions[nextIdx];
    if (nextQ?.speakText && activeCategory === "minimal-pairs") {
      void speak(nextQ.speakText, { rate: 0.85 });
    }
  };

  const exitQuiz = () => {
    void stopSpeech();
    if (isListening) stopListening();
    setActiveCategory(null);
    setFinished(false);
  };

  if (!activeCategory) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hubHeader}>
            <View>
              <Text style={styles.pageTitle}>Fun English Quizzes</Text>
              <Text style={styles.pageSub}>
                Train your ear, sharpen vocabulary, and earn XP
              </Text>
            </View>
            <View style={styles.xpPill}>
              <Ionicons name="trophy" size={15} color={COLORS.accent} />
              <Text style={styles.xpPillText}>
                {progress.quizzesCompleted} done
              </Text>
            </View>
          </View>

          {QUIZ_CATEGORIES.map((cat) => {
            const best = progress.quizBestScores[cat.id];
            return (
              <Pressable
                key={cat.id}
                onPress={() => startQuiz(cat.id)}
                style={({ pressed }) => [
                  styles.catCard,
                  SHADOWS.card,
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.catIconBox,
                    { backgroundColor: cat.softColor },
                  ]}
                >
                  <Ionicons
                    name={cat.icon as keyof typeof Ionicons.glyphMap}
                    size={24}
                    color={cat.color}
                  />
                </View>
                <View style={styles.catInfo}>
                  <Text style={styles.catTitle}>{cat.title}</Text>
                  <Text style={styles.catSub}>{cat.subtitle}</Text>
                </View>
                <View style={styles.catRight}>
                  {typeof best === "number" ? (
                    <View style={styles.bestBadge}>
                      <Text style={styles.bestBadgeText}>Best {best}%</Text>
                    </View>
                  ) : (
                    <View style={styles.playBadge}>
                      <Text style={styles.playBadgeText}>Play</Text>
                    </View>
                  )}
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={COLORS.inkSoft}
                  />
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    );
  }

  const meta = getQuizCategoryMeta(activeCategory);

  if (finished) {
    const percent = questions.length
      ? Math.round((correctCount / questions.length) * 100)
      : 0;
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.summaryWrap}>
          <View style={[styles.summaryCard, SHADOWS.card]}>
            <View style={styles.trophyCircle}>
              <Ionicons name="trophy" size={44} color={COLORS.accent} />
            </View>
            <Text style={styles.summaryTitle}>
              {percent >= 80
                ? "Outstanding!"
                : percent >= 50
                  ? "Solid Practice!"
                  : "Keep Going!"}
            </Text>
            <Text style={styles.summarySub}>
              You scored {correctCount} out of {questions.length} ({percent}%)
              in {meta.title}.
            </Text>

            <View style={styles.summaryStats}>
              <View style={styles.summaryStatBox}>
                <Text style={styles.summaryStatVal}>+{earnedXp}</Text>
                <Text style={styles.summaryStatLbl}>XP Earned</Text>
              </View>
              <View style={styles.summaryStatBox}>
                <Text style={styles.summaryStatVal}>{percent}%</Text>
                <Text style={styles.summaryStatLbl}>Accuracy</Text>
              </View>
            </View>

            <Pressable
              onPress={() => startQuiz(activeCategory)}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Play Another Round</Text>
            </Pressable>
            <Pressable onPress={exitQuiz} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>All Quiz Modes</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (!currentQuestion) return null;

  const progressPct = ((index + 1) / questions.length) * 100;
  const answered = selectedOption !== null;
  const isSpeakRound = currentQuestion.category === "speak-challenge";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Arena Header */}
        <View style={styles.arenaTop}>
          <Pressable onPress={exitQuiz} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color={COLORS.ink} />
          </Pressable>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${progressPct}%`, backgroundColor: meta.color },
              ]}
            />
          </View>
          <View style={styles.comboPill}>
            <Ionicons name="flame" size={14} color={COLORS.accent} />
            <Text style={styles.comboText}>
              {combo >= 2 ? `${combo}x!` : `${index + 1}/${questions.length}`}
            </Text>
          </View>
        </View>

        <View style={[styles.questionCard, SHADOWS.card]}>
          <Text style={[styles.catTag, { color: meta.color }]}>
            {meta.title}
          </Text>
          <Text style={styles.questionPrompt}>{currentQuestion.prompt}</Text>

          {currentQuestion.speakText && (
            <View style={styles.audioRow}>
              <Pressable
                onPress={() =>
                  void speak(currentQuestion.speakText!, { rate: 0.88 })
                }
                style={styles.audioBtn}
              >
                <Ionicons
                  name="volume-high"
                  size={18}
                  color={COLORS.surface}
                />
                <Text style={styles.audioBtnText}>
                  {isSpeakRound ? "Hear Example" : "Play Audio"}
                </Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  void speak(currentQuestion.speakText!, { rate: 0.65 })
                }
                style={styles.slowAudioBtn}
              >
                <Ionicons
                  name="hourglass-outline"
                  size={17}
                  color={COLORS.primaryDark}
                />
                <Text style={styles.slowAudioText}>Slow</Text>
              </Pressable>
            </View>
          )}

          {isSpeakRound ? (
            <View style={styles.speakArea}>
              <Text style={styles.targetSentence}>
                “{currentQuestion.expectedSpeech}”
              </Text>
              {currentQuestion.ipa && (
                <Text style={styles.ipaLabel}>{currentQuestion.ipa}</Text>
              )}

              <Pressable
                onPress={() => {
                  if (isListening) stopListening();
                  else void startListening();
                }}
                style={[
                  styles.speakMicBtn,
                  isListening && styles.speakMicActive,
                ]}
              >
                <Ionicons
                  name={isListening ? "stop" : "mic"}
                  size={22}
                  color={COLORS.surface}
                />
                <Text style={styles.speakMicText}>
                  {isListening ? "Stop Recording" : "Speak Sentence Aloud"}
                </Text>
              </Pressable>

              {(isListening || Boolean(interimTranscript)) && (
                <View style={styles.liveSpeakBox}>
                  <VoiceWaveVisualizer
                    active={isListening}
                    mode="listening"
                    volume={volume}
                  />
                  <Text style={styles.interimText}>
                    {interimTranscript || "Listening..."}
                  </Text>
                </View>
              )}

              {errorMessage && (
                <Text style={styles.errorText}>{errorMessage}</Text>
              )}

              {!answered && (
                <Pressable
                  onPress={() => {
                    setSelectedOption("__skipped__");
                    setEarnedXp((x) => x + 5);
                  }}
                  style={styles.quietBtn}
                >
                  <Text style={styles.quietBtnText}>
                    Can&apos;t speak right now? Practiced silently →
                  </Text>
                </Pressable>
              )}

              {speakReport && <PronunciationCard report={speakReport} />}
            </View>
          ) : (
            <View style={styles.optionsList}>
              {currentQuestion.options?.map((option) => {
                const isSelected = selectedOption === option;
                const isRight = option === currentQuestion.correctAnswer;
                const showCorrect = answered && isRight;
                const showWrong = answered && isSelected && !isRight;

                return (
                  <Pressable
                    key={option}
                    onPress={() => handleSelectOption(option)}
                    disabled={answered}
                    style={[
                      styles.optionCard,
                      showCorrect && styles.optionCorrect,
                      showWrong && styles.optionWrong,
                    ]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        showCorrect && styles.optionTextCorrect,
                        showWrong && styles.optionTextWrong,
                      ]}
                    >
                      {option}
                    </Text>
                    {showCorrect && (
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color={COLORS.success}
                      />
                    )}
                    {showWrong && (
                      <Ionicons
                        name="close-circle"
                        size={20}
                        color={COLORS.danger}
                      />
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}

          {answered && (
            <View style={styles.explainBox}>
              <View style={styles.explainHeader}>
                <Ionicons name="bulb" size={16} color={COLORS.primaryDark} />
                <Text style={styles.explainTitle}>Coach Explanation</Text>
                {currentQuestion.ipa && (
                  <Text style={styles.explainIpa}>{currentQuestion.ipa}</Text>
                )}
              </View>
              <Text style={styles.explainText}>
                {currentQuestion.explanation}
              </Text>
              <Pressable onPress={handleNext} style={styles.nextBtn}>
                <Text style={styles.nextBtnText}>
                  {index + 1 >= questions.length
                    ? "See Results"
                    : "Next Question"}
                </Text>
                <Ionicons
                  name="arrow-forward"
                  size={18}
                  color={COLORS.surface}
                />
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
    gap: SPACING.md,
  },
  hubHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.ink,
  },
  pageSub: {
    fontSize: 13.5,
    color: COLORS.inkMuted,
  },
  xpPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  xpPillText: {
    fontSize: 12.5,
    fontWeight: "800",
    color: COLORS.accent,
  },
  catCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.md,
  },
  catIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  catInfo: {
    flex: 1,
    gap: 2,
  },
  catTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.ink,
  },
  catSub: {
    fontSize: 12.5,
    lineHeight: 17,
    color: COLORS.inkMuted,
  },
  catRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  bestBadge: {
    backgroundColor: COLORS.successSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  bestBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.success,
  },
  playBadge: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  playBadgeText: {
    fontSize: 11.5,
    fontWeight: "800",
    color: COLORS.primaryDark,
  },
  pressed: {
    opacity: 0.88,
  },
  arenaTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  progressTrack: {
    flex: 1,
    height: 10,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceMuted,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: RADII.pill,
  },
  comboPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.accentSoft,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  comboText: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.accent,
  },
  questionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.md,
  },
  catTag: {
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  questionPrompt: {
    fontSize: 19,
    fontWeight: "800",
    color: COLORS.ink,
    lineHeight: 26,
  },
  audioRow: {
    flexDirection: "row",
    gap: 8,
  },
  audioBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.pill,
  },
  audioBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.surface,
  },
  slowAudioBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: RADII.pill,
  },
  slowAudioText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primaryDark,
  },
  optionsList: {
    gap: SPACING.sm,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.bg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    padding: SPACING.md,
  },
  optionCorrect: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.success,
  },
  optionWrong: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: COLORS.danger,
  },
  optionText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.ink,
  },
  optionTextCorrect: {
    color: "#15803D",
  },
  optionTextWrong: {
    color: "#B91C1C",
  },
  speakArea: {
    gap: SPACING.sm + 2,
  },
  targetSentence: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.ink,
    backgroundColor: COLORS.bg,
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    lineHeight: 25,
  },
  ipaLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.indigo,
  },
  speakMicBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: RADII.md,
  },
  speakMicActive: {
    backgroundColor: COLORS.accent,
  },
  speakMicText: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.surface,
  },
  liveSpeakBox: {
    backgroundColor: COLORS.accentSoft,
    borderRadius: RADII.md,
    padding: SPACING.sm + 2,
    alignItems: "center",
    gap: 4,
  },
  interimText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: COLORS.ink,
  },
  errorText: {
    fontSize: 12.5,
    color: COLORS.warning,
    fontWeight: "600",
  },
  quietBtn: {
    alignSelf: "center",
    paddingVertical: 4,
  },
  quietBtnText: {
    fontSize: 12.5,
    color: COLORS.inkSoft,
    textDecorationLine: "underline",
  },
  explainBox: {
    backgroundColor: "#F0FDFA",
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: "#99F6E4",
    gap: SPACING.sm,
  },
  explainHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  explainTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.primaryDark,
  },
  explainIpa: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.indigo,
    marginLeft: "auto",
  },
  explainText: {
    fontSize: 13.5,
    lineHeight: 19,
    color: COLORS.ink,
  },
  nextBtn: {
    backgroundColor: COLORS.navy,
    borderRadius: RADII.md,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 4,
  },
  nextBtnText: {
    fontSize: 14.5,
    fontWeight: "800",
    color: COLORS.surface,
  },
  summaryWrap: {
    flex: 1,
    justifyContent: "center",
    padding: SPACING.lg,
  },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: SPACING.xl,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.md,
  },
  trophyCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: COLORS.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.ink,
  },
  summarySub: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    color: COLORS.inkMuted,
  },
  summaryStats: {
    flexDirection: "row",
    gap: SPACING.md,
    width: "100%",
  },
  summaryStatBox: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderRadius: RADII.md,
    padding: SPACING.md,
    alignItems: "center",
  },
  summaryStatVal: {
    fontSize: 22,
    fontWeight: "800",
    color: COLORS.primaryDark,
  },
  summaryStatLbl: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.inkSoft,
  },
  primaryBtn: {
    width: "100%",
    backgroundColor: COLORS.primary,
    borderRadius: RADII.md,
    paddingVertical: 14,
    alignItems: "center",
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.surface,
  },
  secondaryBtn: {
    width: "100%",
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.md,
    paddingVertical: 13,
    alignItems: "center",
  },
  secondaryBtnText: {
    fontSize: 14.5,
    fontWeight: "700",
    color: COLORS.ink,
  },
});

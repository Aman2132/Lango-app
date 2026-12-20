import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useMemo } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLango } from "../context/LangoContext";
import {
  getThemeShadows,
  RADII,
  SPACING,
  type ThemeColors,
} from "../theme/tokens";
import type { ChatSessionReport } from "../types/lango";

interface ChatReportModalProps {
  visible: boolean;
  report: ChatSessionReport;
  onClose: () => void;
}

function ScoreBar({
  label,
  score,
  gradient,
  colors,
  styles,
}: {
  label: string;
  score: number;
  gradient: readonly [string, string];
  colors: ThemeColors;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={styles.barRow}>
      <View style={styles.barMeta}>
        <Text style={styles.barLabel}>{label}</Text>
        <Text style={[styles.barValue, { color: colors.ink }]}>{score}%</Text>
      </View>
      <View style={styles.barTrack}>
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.barFill, { width: `${Math.max(4, score)}%` }]}
        />
      </View>
    </View>
  );
}

/**
 * Full-screen/sheet production English Coaching Report summarizing the current
 * chat session: CEFR band, component scores, grammar fixes, pronunciation watchlist,
 * strengths, and actionable next steps.
 */
export function ChatReportModal({
  visible,
  report,
  onClose,
}: ChatReportModalProps) {
  const { colors, isDark, speak } = useLango();
  const shadows = useMemo(
    () => getThemeShadows(isDark ? "dark" : "light"),
    [isDark],
  );
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>English Chat Report</Text>
            <Text style={styles.subtitle}>
              Live assessment from your current conversation
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [
              styles.closeBtn,
              pressed && styles.pressed,
            ]}
            accessibilityLabel="Close report"
          >
            <Ionicons name="close" size={20} color={colors.ink} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {report.turnsCount === 0 ? (
            <View style={[styles.emptyCard, shadows.card]}>
              <View style={styles.emptyIcon}>
                <Ionicons name="mic-outline" size={32} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No spoken turns yet</Text>
              <Text style={styles.emptyText}>{report.verdict}</Text>
              <Pressable onPress={onClose} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Start Speaking</Text>
              </Pressable>
            </View>
          ) : (
            <>
              {/* Gradient Hero Score Card */}
              <LinearGradient
                colors={colors.heroGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.heroCard, shadows.card]}
              >
                <View style={styles.heroTop}>
                  <View style={styles.scoreCircle}>
                    <Text style={styles.scoreBig}>{report.overallScore}</Text>
                    <Text style={styles.scoreUnit}>/ 100</Text>
                  </View>

                  <View style={styles.heroInfo}>
                    <View style={styles.cefrBadge}>
                      <Ionicons name="sparkles" size={12} color="#5EEAD4" />
                      <Text style={styles.cefrText}>
                        {report.cefrLevel} · {report.cefrLabel}
                      </Text>
                    </View>
                    <Text style={styles.verdictText}>{report.verdict}</Text>
                  </View>
                </View>

                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statVal}>{report.turnsCount}</Text>
                    <Text style={styles.statLbl}>Turns</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statVal}>{report.totalWords}</Text>
                    <Text style={styles.statLbl}>Words</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statVal}>{report.uniqueWords}</Text>
                    <Text style={styles.statLbl}>Unique</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statVal}>{report.avgWordsPerTurn}</Text>
                    <Text style={styles.statLbl}>Avg/Turn</Text>
                  </View>
                </View>
              </LinearGradient>

              {/* Component Score Bars */}
              <View style={[styles.sectionCard, shadows.card]}>
                <Text style={styles.sectionTitle}>Skill Breakdown</Text>
                <ScoreBar
                  label="Grammar Accuracy"
                  score={report.grammarScore}
                  gradient={["#10B981", "#2DD4BF"]}
                  colors={colors}
                  styles={styles}
                />
                <ScoreBar
                  label="Pronunciation Clarity"
                  score={report.pronunciationScore}
                  gradient={["#38BDF8", "#818CF8"]}
                  colors={colors}
                  styles={styles}
                />
                <ScoreBar
                  label="Fluency & Vocabulary"
                  score={report.fluencyScore}
                  gradient={["#F59E0B", "#FB923C"]}
                  colors={colors}
                  styles={styles}
                />
              </View>

              {/* Grammar Corrections */}
              <View style={[styles.sectionCard, shadows.card]}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>
                    Grammar Corrections ({report.corrections.length})
                  </Text>
                  <Ionicons
                    name="checkmark-done-circle"
                    size={18}
                    color={colors.successText}
                  />
                </View>
                {report.corrections.length === 0 ? (
                  <Text style={styles.cleanText}>
                    Clean grammar across all spoken turns — great control!
                  </Text>
                ) : (
                  report.corrections.map((item) => (
                    <View key={item.id} style={styles.correctionCard}>
                      <Text style={styles.origText}>
                        {item.originalSentence}
                      </Text>
                      <Text style={styles.fixedText}>
                        {item.correctedSentence}
                      </Text>
                      {item.tips.slice(0, 2).map((t, idx) => (
                        <Text key={idx} style={styles.explainText}>
                          • {t.explanation}
                        </Text>
                      ))}
                      <Pressable
                        onPress={() =>
                          void speak(item.correctedSentence, { rate: 0.88 })
                        }
                        style={styles.audioPill}
                      >
                        <Ionicons
                          name="volume-high"
                          size={14}
                          color={colors.primaryText}
                        />
                        <Text style={styles.audioPillText}>
                          Hear Corrected Sentence
                        </Text>
                      </Pressable>
                    </View>
                  ))
                )}
              </View>

              {/* Pronunciation Watchlist */}
              <View style={[styles.sectionCard, shadows.card]}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>
                    Pronunciation Watchlist ({report.pronunciationFocus.length})
                  </Text>
                  <Ionicons name="mic" size={18} color={colors.accent} />
                </View>
                {report.pronunciationFocus.length === 0 ? (
                  <Text style={styles.cleanText}>
                    Every word came through crisply with no flagged sounds.
                  </Text>
                ) : (
                  report.pronunciationFocus.map((item) => {
                    const isMissed = item.status === "missed";
                    const isClose = item.status === "close";
                    const badgeBg = isMissed
                      ? colors.dangerSoft
                      : isClose
                        ? colors.warningSoft
                        : colors.indigoSoft;
                    const badgeColor = isMissed
                      ? colors.dangerText
                      : isClose
                        ? colors.warningText
                        : colors.indigoText;
                    const badgeText = isMissed
                      ? "Mispronounced"
                      : isClose
                        ? "Unclear"
                        : "Pro Tip";

                    return (
                      <View key={item.word} style={styles.pronCard}>
                        <View style={styles.pronTop}>
                          <View style={styles.pronWordGroup}>
                            <Text style={styles.pronWord}>{item.word}</Text>
                            {item.syllables && (
                              <Text style={styles.pronSyllables}>
                                {item.syllables}
                              </Text>
                            )}
                            {item.ipa && (
                              <Text style={styles.pronIpa}>{item.ipa}</Text>
                            )}
                          </View>
                          <View
                            style={[
                              styles.statusBadge,
                              { backgroundColor: badgeBg },
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusBadgeText,
                                { color: badgeColor },
                              ]}
                            >
                              {badgeText}
                            </Text>
                          </View>
                        </View>
                        {item.heard && (
                          <Text style={styles.heardNote}>
                            Heard as “{item.heard}”
                          </Text>
                        )}
                        <Text style={styles.pronTip}>{item.tip}</Text>
                        <View style={styles.pronActions}>
                          <Pressable
                            onPress={() =>
                              void speak(item.word, { rate: 0.68 })
                            }
                            style={styles.audioPill}
                          >
                            <Ionicons
                              name="hourglass-outline"
                              size={13}
                              color={colors.primaryText}
                            />
                            <Text style={styles.audioPillText}>0.68x Slow</Text>
                          </Pressable>
                          <Pressable
                            onPress={() =>
                              void speak(item.word, { rate: 0.95 })
                            }
                            style={styles.audioPill}
                          >
                            <Ionicons
                              name="play"
                              size={13}
                              color={colors.primaryText}
                            />
                            <Text style={styles.audioPillText}>Play</Text>
                          </Pressable>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>

              {/* Strengths & Next Steps */}
              <View style={[styles.sectionCard, shadows.card]}>
                <Text style={styles.sectionTitle}>Strengths</Text>
                {report.strengths.map((s, idx) => (
                  <View key={idx} style={styles.bulletRow}>
                    <Ionicons
                      name="checkmark-circle"
                      size={16}
                      color={colors.successText}
                      style={styles.bulletIcon}
                    />
                    <Text style={styles.bulletText}>{s}</Text>
                  </View>
                ))}

                <Text style={[styles.sectionTitle, { marginTop: SPACING.sm }]}>
                  Next Steps
                </Text>
                {report.nextSteps.map((step, idx) => (
                  <View key={idx} style={styles.bulletRow}>
                    <Ionicons
                      name="arrow-forward-circle"
                      size={16}
                      color={colors.primaryText}
                      style={styles.bulletIcon}
                    />
                    <Text style={styles.bulletText}>{step}</Text>
                  </View>
                ))}
              </View>

              <Pressable onPress={onClose} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Back to Live Chat</Text>
              </Pressable>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function createStyles(colors: ThemeColors, isDark: boolean) {
  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.bgElevated,
    },
    title: {
      fontSize: 20,
      fontWeight: "800",
      color: colors.ink,
    },
    subtitle: {
      fontSize: 12.5,
      color: colors.inkMuted,
    },
    closeBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      alignItems: "center",
      justifyContent: "center",
    },
    scrollContent: {
      padding: SPACING.lg,
      paddingBottom: SPACING.xxl,
      gap: SPACING.md,
    },
    emptyCard: {
      backgroundColor: colors.surface,
      borderRadius: RADII.xl,
      padding: SPACING.xl,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      alignItems: "center",
      gap: SPACING.md,
      marginTop: SPACING.xl,
    },
    emptyIcon: {
      width: 68,
      height: 68,
      borderRadius: 34,
      backgroundColor: colors.primarySoft,
      alignItems: "center",
      justifyContent: "center",
    },
    emptyTitle: {
      fontSize: 18,
      fontWeight: "800",
      color: colors.ink,
    },
    emptyText: {
      fontSize: 13.5,
      lineHeight: 20,
      textAlign: "center",
      color: colors.inkMuted,
    },
    heroCard: {
      borderRadius: RADII.xl,
      padding: SPACING.lg,
      borderWidth: 1,
      borderColor: isDark ? "rgba(94, 234, 212, 0.28)" : "rgba(13, 148, 136, 0.25)",
      gap: SPACING.md,
    },
    heroTop: {
      flexDirection: "row",
      alignItems: "center",
      gap: SPACING.md,
    },
    scoreCircle: {
      width: 78,
      height: 78,
      borderRadius: 39,
      backgroundColor: "rgba(255,255,255,0.12)",
      borderWidth: 2,
      borderColor: "#2DD4BF",
      alignItems: "center",
      justifyContent: "center",
    },
    scoreBig: {
      fontSize: 26,
      fontWeight: "800",
      color: "#FFFFFF",
      lineHeight: 28,
    },
    scoreUnit: {
      fontSize: 10.5,
      fontWeight: "700",
      color: "#99F6E4",
    },
    heroInfo: {
      flex: 1,
      gap: 6,
    },
    cefrBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      alignSelf: "flex-start",
      backgroundColor: "rgba(20,184,166,0.22)",
      borderWidth: 1,
      borderColor: "rgba(94,234,212,0.35)",
      borderRadius: RADII.pill,
      paddingHorizontal: 9,
      paddingVertical: 3,
    },
    cefrText: {
      fontSize: 11.5,
      fontWeight: "800",
      color: "#5EEAD4",
    },
    verdictText: {
      fontSize: 13,
      lineHeight: 18,
      color: "#E2E8F0",
      fontWeight: "500",
    },
    statsRow: {
      flexDirection: "row",
      gap: 8,
    },
    statBox: {
      flex: 1,
      backgroundColor: "rgba(255,255,255,0.08)",
      borderRadius: RADII.md,
      paddingVertical: 8,
      alignItems: "center",
    },
    statVal: {
      fontSize: 16,
      fontWeight: "800",
      color: "#FFFFFF",
    },
    statLbl: {
      fontSize: 10.5,
      fontWeight: "600",
      color: "#CBD5E1",
      marginTop: 1,
    },
    sectionCard: {
      backgroundColor: colors.surface,
      borderRadius: RADII.lg,
      padding: SPACING.md + 2,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      gap: SPACING.sm + 2,
    },
    sectionHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    sectionTitle: {
      fontSize: 15.5,
      fontWeight: "800",
      color: colors.ink,
    },
    barRow: {
      gap: 5,
    },
    barMeta: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    barLabel: {
      fontSize: 12.5,
      fontWeight: "700",
      color: colors.inkMuted,
    },
    barValue: {
      fontSize: 12.5,
      fontWeight: "800",
    },
    barTrack: {
      height: 8,
      borderRadius: RADII.pill,
      backgroundColor: colors.surfaceMuted,
      overflow: "hidden",
    },
    barFill: {
      height: "100%",
      borderRadius: RADII.pill,
    },
    cleanText: {
      fontSize: 13,
      color: colors.successText,
      fontWeight: "600",
    },
    correctionCard: {
      backgroundColor: colors.bgElevated,
      borderRadius: RADII.md,
      padding: SPACING.md,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 5,
    },
    origText: {
      fontSize: 13,
      color: colors.dangerText,
      textDecorationLine: "line-through",
    },
    fixedText: {
      fontSize: 14.5,
      fontWeight: "800",
      color: colors.successText,
    },
    explainText: {
      fontSize: 12,
      lineHeight: 17,
      color: colors.inkMuted,
    },
    pronCard: {
      backgroundColor: colors.bgElevated,
      borderRadius: RADII.md,
      padding: SPACING.md,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 5,
    },
    pronTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    pronWordGroup: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 6,
    },
    pronWord: {
      fontSize: 15,
      fontWeight: "800",
      color: colors.ink,
      textTransform: "capitalize",
    },
    pronSyllables: {
      fontSize: 11.5,
      fontWeight: "700",
      color: colors.accentText,
    },
    pronIpa: {
      fontSize: 11.5,
      fontWeight: "600",
      color: colors.indigoText,
    },
    statusBadge: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: RADII.pill,
    },
    statusBadgeText: {
      fontSize: 10.5,
      fontWeight: "800",
    },
    heardNote: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.warningText,
    },
    pronTip: {
      fontSize: 12.5,
      lineHeight: 18,
      color: colors.inkMuted,
    },
    pronActions: {
      flexDirection: "row",
      gap: 8,
      marginTop: 2,
    },
    audioPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      alignSelf: "flex-start",
      backgroundColor: colors.primarySoft,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: RADII.pill,
      marginTop: 2,
    },
    audioPillText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.primaryText,
    },
    bulletRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
    },
    bulletIcon: {
      marginTop: 2,
    },
    bulletText: {
      flex: 1,
      fontSize: 13,
      lineHeight: 19,
      color: colors.ink,
    },
    primaryBtn: {
      backgroundColor: colors.primary,
      borderRadius: RADII.md,
      paddingVertical: 14,
      paddingHorizontal: SPACING.xl,
      alignItems: "center",
      width: "100%",
    },
    primaryBtnText: {
      fontSize: 15,
      fontWeight: "800",
      color: colors.onPrimary,
    },
    pressed: {
      opacity: 0.85,
    },
  });
}

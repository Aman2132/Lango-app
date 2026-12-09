import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLango } from "../context/LangoContext";
import { COLORS, RADII, SPACING } from "../theme/tokens";
import type { PronunciationReport, WordFeedback } from "../types/lango";

interface PronunciationCardProps {
  report: PronunciationReport;
  compact?: boolean;
}

const WORD_STATUS_COLORS = {
  correct: {
    bg: COLORS.successSoft,
    border: "#BBF7D0",
    text: "#15803D",
  },
  close: {
    bg: COLORS.warningSoft,
    border: "#FDE68A",
    text: "#B45309",
  },
  missed: {
    bg: COLORS.dangerSoft,
    border: "#FECACA",
    text: "#B91C1C",
  },
  tip: {
    bg: COLORS.indigoSoft,
    border: "#C7D2FE",
    text: COLORS.indigo,
  },
} as const;

/**
 * Displays pronunciation score, interactive word-by-word coaching chips,
 * IPA + syllable breakdown on tap, and grammar/natural phrasing tips.
 */
export function PronunciationCard({
  report,
  compact = false,
}: PronunciationCardProps) {
  const { speak } = useLango();
  const [selectedWord, setSelectedWord] = useState<WordFeedback | null>(() => {
    const firstInteresting = report.words.find((w) => w.status !== "correct");
    return firstInteresting ?? null;
  });

  const scoreColor =
    report.score >= 85
      ? COLORS.success
      : report.score >= 68
        ? COLORS.warning
        : COLORS.danger;

  const scoreBg =
    report.score >= 85
      ? COLORS.successSoft
      : report.score >= 68
        ? COLORS.warningSoft
        : COLORS.dangerSoft;

  return (
    <View style={[styles.card, compact && styles.cardCompact]}>
      <View style={styles.headerRow}>
        <View style={[styles.scoreBadge, { backgroundColor: scoreBg }]}>
          <Text style={[styles.scoreNumber, { color: scoreColor }]}>
            {report.score}%
          </Text>
          <Text style={[styles.scoreLabel, { color: scoreColor }]}>
            {report.clarityLabel}
          </Text>
        </View>
        <Text style={styles.tapHint}>Tap any word to hear & fix</Text>
      </View>

      <View style={styles.wordWrap}>
        {report.words.map((item, idx) => {
          const palette = WORD_STATUS_COLORS[item.status];
          const isSelected =
            selectedWord?.expected === item.expected &&
            selectedWord?.status === item.status;
          return (
            <Pressable
              key={`${item.expected}-${idx}`}
              onPress={() => {
                setSelectedWord(item);
                void speak(item.expected, { rate: 0.78 });
              }}
              style={[
                styles.wordChip,
                {
                  backgroundColor: palette.bg,
                  borderColor: isSelected ? COLORS.ink : palette.border,
                },
              ]}
            >
              <Text style={[styles.wordText, { color: palette.text }]}>
                {item.expected}
              </Text>
              {item.status !== "correct" && (
                <Ionicons
                  name={
                    item.status === "tip"
                      ? "school-outline"
                      : item.status === "close"
                        ? "alert-circle-outline"
                        : "close-circle-outline"
                  }
                  size={12}
                  color={palette.text}
                />
              )}
            </Pressable>
          );
        })}
      </View>

      {selectedWord && (
        <View style={styles.inspector}>
          <View style={styles.inspectorTop}>
            <View style={styles.inspectorTitleWrap}>
              <Text style={styles.inspectorWord}>{selectedWord.expected}</Text>
              {selectedWord.syllables && (
                <Text style={styles.inspectorSyllables}>
                  {selectedWord.syllables}
                </Text>
              )}
              {selectedWord.ipa && (
                <Text style={styles.inspectorIpa}>{selectedWord.ipa}</Text>
              )}
            </View>
            <View style={styles.audioBtns}>
              <Pressable
                onPress={() => void speak(selectedWord.expected, { rate: 0.65 })}
                style={styles.miniAudioBtn}
              >
                <Ionicons name="hourglass-outline" size={13} color={COLORS.primary} />
                <Text style={styles.miniAudioText}>0.65x</Text>
              </Pressable>
              <Pressable
                onPress={() => void speak(selectedWord.expected, { rate: 0.95 })}
                style={styles.miniAudioBtn}
              >
                <Ionicons name="volume-medium" size={14} color={COLORS.primary} />
                <Text style={styles.miniAudioText}>Normal</Text>
              </Pressable>
            </View>
          </View>
          <Text style={styles.inspectorTip}>
            {selectedWord.tip ??
              (selectedWord.status === "correct"
                ? `Nice! "${selectedWord.expected}" sounded clear.`
                : `Practice saying "${selectedWord.expected}" slowly, stressing the main vowel.`)}
          </Text>
        </View>
      )}

      {report.grammarTips.length > 0 && (
        <View style={styles.grammarBox}>
          <View style={styles.grammarHeader}>
            <Ionicons name="sparkles" size={14} color={COLORS.primaryDark} />
            <Text style={styles.grammarTitle}>Natural English Polish</Text>
          </View>
          {report.grammarTips.map((g, i) => (
            <View key={i} style={styles.grammarRow}>
              <Text style={styles.grammarDiff}>
                <Text style={styles.strikeText}>{g.original}</Text>
                {"  →  "}
                <Text style={styles.fixedText}>{g.corrected}</Text>
              </Text>
              <Text style={styles.grammarExplain}>{g.explanation}</Text>
            </View>
          ))}
          {report.naturalRephrase && (
            <Pressable
              onPress={() => void speak(report.naturalRephrase!, { rate: 0.9 })}
              style={styles.rephrasePill}
            >
              <Ionicons name="volume-high" size={14} color={COLORS.primaryDark} />
              <Text style={styles.rephraseText}>
                Say: “{report.naturalRephrase}”
              </Text>
            </Pressable>
          )}
        </View>
      )}

      {report.tips.length > 0 && (
        <View style={styles.tipList}>
          {report.tips.slice(0, 2).map((tip, i) => (
            <View key={i} style={styles.tipRow}>
              <Ionicons
                name="bulb-outline"
                size={14}
                color={COLORS.accent}
                style={styles.tipIcon}
              />
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    marginTop: SPACING.sm,
    gap: SPACING.sm,
  },
  cardCompact: {
    padding: SPACING.sm + 2,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: SPACING.sm,
  },
  scoreBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  scoreNumber: {
    fontSize: 13,
    fontWeight: "800",
  },
  scoreLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  tapHint: {
    fontSize: 11,
    color: COLORS.inkSoft,
  },
  wordWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  wordChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  wordText: {
    fontSize: 13,
    fontWeight: "600",
  },
  inspector: {
    backgroundColor: COLORS.bg,
    borderRadius: RADII.sm,
    padding: SPACING.sm + 2,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  inspectorTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  inspectorTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  inspectorWord: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.ink,
  },
  inspectorSyllables: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.accent,
  },
  inspectorIpa: {
    fontSize: 12,
    color: COLORS.indigo,
    fontWeight: "600",
  },
  audioBtns: {
    flexDirection: "row",
    gap: 6,
  },
  miniAudioBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  miniAudioText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.primaryDark,
  },
  inspectorTip: {
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.inkMuted,
  },
  grammarBox: {
    backgroundColor: "#F0FDFA",
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: "#99F6E4",
    padding: SPACING.sm + 2,
    gap: 6,
  },
  grammarHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  grammarTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.primaryDark,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  grammarRow: {
    gap: 2,
  },
  grammarDiff: {
    fontSize: 13,
    color: COLORS.ink,
  },
  strikeText: {
    textDecorationLine: "line-through",
    color: COLORS.danger,
  },
  fixedText: {
    fontWeight: "700",
    color: COLORS.success,
  },
  grammarExplain: {
    fontSize: 12,
    color: COLORS.inkMuted,
    lineHeight: 17,
  },
  rephrasePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: "#99F6E4",
  },
  rephraseText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.primaryDark,
  },
  tipList: {
    gap: 4,
  },
  tipRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
  },
  tipIcon: {
    marginTop: 2,
  },
  tipText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.inkMuted,
  },
});

import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PronunciationCard } from "../../components/PronunciationCard";
import { RecordedAudioButton } from "../../components/RecordedAudioButton";
import { VoiceWaveVisualizer } from "../../components/VoiceWaveVisualizer";
import { useLango } from "../../context/LangoContext";
import { useSpeechCapture } from "../../hooks/useSpeechCapture";
import { ACCENT_DRILLS, ACCENT_PROFILES } from "../../lib/accentDrills";
import { analyzeShadowingAttempt } from "../../lib/pronunciation";
import { openAndroidVoiceDownloader } from "../../lib/speechService";
import { COLORS, RADII, SHADOWS, SPACING } from "../../theme/tokens";
import type { DrillCategory, PronunciationReport } from "../../types/lango";

const CATEGORIES: { id: DrillCategory; label: string }[] = [
  { id: "all", label: "All Drills" },
  { id: "th", label: "TH Sounds" },
  { id: "r-l", label: "R vs L" },
  { id: "v-w", label: "V vs W" },
  { id: "silent", label: "Silent Letters" },
  { id: "linking", label: "Connected Speech" },
  { id: "vowels", label: "Vowels" },
];

export default function AccentStudioScreen() {
  const {
    settings,
    activeVoice,
    isSpeaking,
    setAccent,
    speak,
    stopSpeech,
    refreshVoices,
    recordSpeechPractice,
  } = useLango();

  const [category, setCategory] = useState<DrillCategory>("all");
  const [drillIndex, setDrillIndex] = useState(0);
  const [lastReport, setLastReport] = useState<PronunciationReport | null>(
    null,
  );
  const [lastSpoken, setLastSpoken] = useState("");
  const [lastAudioUri, setLastAudioUri] = useState<string | undefined>(
    undefined,
  );
  const [downloadNote, setDownloadNote] = useState<string | null>(null);
  const [showManualTest, setShowManualTest] = useState(false);
  const [manualText, setManualText] = useState("");

  const filteredDrills = useMemo(
    () =>
      category === "all"
        ? ACCENT_DRILLS
        : ACCENT_DRILLS.filter((d) => d.category === category),
    [category],
  );

  const activeDrill =
    filteredDrills[drillIndex % Math.max(1, filteredDrills.length)] ??
    ACCENT_DRILLS[0];
  const activeProfile =
    ACCENT_PROFILES.find((a) => a.id === settings.accent) ?? ACCENT_PROFILES[0];

  const evaluateAttempt = (
    transcript: string,
    alternatives: string[] = [],
    audioUri?: string,
  ) => {
    const report = analyzeShadowingAttempt(
      activeDrill.phrase,
      transcript,
      alternatives,
    );
    setLastSpoken(transcript);
    setLastReport(report);
    setLastAudioUri(audioUri);
    const xp = report.score >= 75 ? 25 : 10;
    recordSpeechPractice(report, "drill", xp);
    void Haptics.notificationAsync(
      report.score >= 75
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Warning,
    );
  };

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
    persistAudio: true,
    onFinalResult: (result) => {
      evaluateAttempt(result.transcript, result.alternatives, result.audioUri);
    },
  });

  const handleCategoryChange = (nextCategory: DrillCategory) => {
    setCategory(nextCategory);
    setDrillIndex(0);
    setLastReport(null);
    setLastSpoken("");
    setLastAudioUri(undefined);
  };

  const handleNextDrill = (delta: number) => {
    const len = filteredDrills.length;
    setDrillIndex((prev) => (prev + delta + len) % len);
    setLastReport(null);
    setLastSpoken("");
    setLastAudioUri(undefined);
  };

  const handleDownloadVoices = async () => {
    const result = await openAndroidVoiceDownloader();
    setDownloadNote(result.message);
    await refreshVoices();
  };

  const handleShadowPress = async () => {
    if (isSpeaking) await stopSpeech();
    if (isListening) {
      stopListening();
      return;
    }
    clearError();
    await startListening();
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.pageTitle}>Accent Studio</Text>
        <Text style={styles.pageSub}>
          Choose your target English accent, listen closely, and shadow aloud
        </Text>

        {/* Target Accent Cards */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.accentRow}
        >
          {ACCENT_PROFILES.map((profile) => {
            const active = profile.id === settings.accent;
            return (
              <Pressable
                key={profile.id}
                onPress={() => {
                  setAccent(profile.id);
                  void speak(profile.sampleSentence, { rate: 0.92 });
                }}
                style={[
                  styles.accentCard,
                  active && styles.accentCardActive,
                  SHADOWS.card,
                ]}
              >
                <View style={styles.accentTop}>
                  <Text style={styles.accentFlag}>{profile.flag}</Text>
                  <Text
                    style={[
                      styles.accentShort,
                      active && styles.accentShortActive,
                    ]}
                  >
                    {profile.shortLabel}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.accentName,
                    active && styles.accentNameActive,
                  ]}
                >
                  {profile.label}
                </Text>
                <Text
                  style={[
                    styles.accentDesc,
                    active && styles.accentDescActive,
                  ]}
                  numberOfLines={2}
                >
                  {profile.description}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Voice Engine & Android Neural Voice Downloader */}
        <View style={[styles.voiceCard, SHADOWS.card]}>
          <View style={styles.voiceCardRow}>
            <View style={styles.voiceCardInfo}>
              <Text style={styles.voiceCardTitle}>
                Active Voice: {activeVoice?.name ?? "Device Default English"}
              </Text>
              <Text style={styles.voiceCardSub}>
                {activeProfile.signatureTraits[0]}
              </Text>
            </View>
            <Pressable
              onPress={() => void handleDownloadVoices()}
              style={styles.downloadBtn}
            >
              <Ionicons
                name="cloud-download-outline"
                size={16}
                color={COLORS.surface}
              />
              <Text style={styles.downloadBtnText}>Get Voices</Text>
            </Pressable>
          </View>
          {downloadNote && (
            <Text style={styles.downloadNote}>{downloadNote}</Text>
          )}
        </View>

        {/* Category Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catRow}
        >
          {CATEGORIES.map((cat) => {
            const active = cat.id === category;
            return (
              <Pressable
                key={cat.id}
                onPress={() => handleCategoryChange(cat.id)}
                style={[styles.catPill, active && styles.catPillActive]}
              >
                <Text
                  style={[styles.catText, active && styles.catTextActive]}
                >
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Shadowing Drill Card */}
        <View style={[styles.drillCard, SHADOWS.card]}>
          <View style={styles.drillTopRow}>
            <View style={styles.focusBadge}>
              <Text style={styles.focusBadgeText}>
                {activeDrill.categoryLabel} · {activeDrill.focusSound}
              </Text>
            </View>
            <Text style={styles.drillCounter}>
              {(drillIndex % filteredDrills.length) + 1} /{" "}
              {filteredDrills.length}
            </Text>
          </View>

          <Text style={styles.drillTitle}>{activeDrill.title}</Text>
          <Text style={styles.drillPhrase}>{activeDrill.phrase}</Text>
          <Text style={styles.stressGuide}>{activeDrill.stressGuide}</Text>
          <Text style={styles.ipaText}>{activeDrill.ipa}</Text>

          <View style={styles.tipBox}>
            <Text style={styles.tipBoxTitle}>Mouth & Tongue Tip</Text>
            <Text style={styles.tipBoxBody}>{activeDrill.mouthTip}</Text>
            <Text style={styles.accentNote}>
              {activeProfile.flag} {activeProfile.shortLabel} Note:{" "}
              {activeDrill.accentNotes[settings.accent]}
            </Text>
          </View>

          {/* Listen & Shadow Controls */}
          <View style={styles.controlsRow}>
            <Pressable
              onPress={() => void speak(activeDrill.phrase, { rate: 0.95 })}
              style={styles.listenBtn}
            >
              <Ionicons name="volume-high" size={18} color={COLORS.primaryDark} />
              <Text style={styles.listenBtnText}>Listen</Text>
            </Pressable>

            <Pressable
              onPress={() => void speak(activeDrill.phrase, { rate: 0.68 })}
              style={styles.listenBtn}
            >
              <Ionicons
                name="hourglass-outline"
                size={18}
                color={COLORS.primaryDark}
              />
              <Text style={styles.listenBtnText}>Slow 0.68x</Text>
            </Pressable>

            {lastAudioUri && (
              <RecordedAudioButton uri={lastAudioUri} label="My Voice" />
            )}
          </View>

          <Pressable
            onPress={() => void handleShadowPress()}
            style={({ pressed }) => [
              styles.shadowBtn,
              isListening && styles.shadowBtnListening,
              SHADOWS.floating,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name={isListening ? "stop-circle" : "mic"}
              size={22}
              color={COLORS.surface}
            />
            <Text style={styles.shadowBtnText}>
              {isListening ? "Stop & Score Attempt" : "Shadow & Score"}
            </Text>
          </Pressable>

          {(isListening || Boolean(interimTranscript)) && (
            <View style={styles.listeningBox}>
              <VoiceWaveVisualizer
                active={isListening}
                mode="listening"
                volume={volume}
              />
              <Text style={styles.interimText}>
                {interimTranscript || "Speak the sentence above clearly..."}
              </Text>
            </View>
          )}

          {errorMessage && (
            <Text style={styles.errorText}>{errorMessage}</Text>
          )}

          {/* Optional Practice Without Mic */}
          <Pressable
            onPress={() => setShowManualTest((v) => !v)}
            style={styles.manualToggle}
          >
            <Text style={styles.manualToggleText}>
              {showManualTest
                ? "Hide manual test input"
                : "Testing without a mic? Type what you said"}
            </Text>
          </Pressable>

          {showManualTest && (
            <View style={styles.manualRow}>
              <TextInput
                value={manualText}
                onChangeText={setManualText}
                placeholder="Type phrase attempt to check scoring..."
                placeholderTextColor={COLORS.inkSoft}
                style={styles.manualInput}
              />
              <Pressable
                onPress={() => {
                  if (!manualText.trim()) return;
                  evaluateAttempt(manualText.trim());
                  setManualText("");
                }}
                style={styles.manualCheckBtn}
              >
                <Text style={styles.manualCheckText}>Score</Text>
              </Pressable>
            </View>
          )}

          {lastReport && (
            <View style={styles.resultSection}>
              <Text style={styles.heardLabel}>
                Heard: <Text style={styles.heardText}>“{lastSpoken}”</Text>
              </Text>
              <PronunciationCard report={lastReport} />
            </View>
          )}

          {/* Prev / Next Navigation */}
          <View style={styles.navRow}>
            <Pressable
              onPress={() => handleNextDrill(-1)}
              style={styles.navBtn}
            >
              <Ionicons name="arrow-back" size={16} color={COLORS.ink} />
              <Text style={styles.navBtnText}>Previous</Text>
            </Pressable>
            <Pressable
              onPress={() => handleNextDrill(1)}
              style={styles.navBtn}
            >
              <Text style={styles.navBtnText}>Next Drill</Text>
              <Ionicons name="arrow-forward" size={16} color={COLORS.ink} />
            </Pressable>
          </View>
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
  pageTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.ink,
  },
  pageSub: {
    fontSize: 13.5,
    color: COLORS.inkMuted,
    marginTop: -6,
  },
  accentRow: {
    gap: SPACING.sm + 2,
    paddingVertical: 2,
  },
  accentCard: {
    width: 175,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  accentCardActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  accentTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  accentFlag: {
    fontSize: 22,
  },
  accentShort: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.inkSoft,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADII.pill,
  },
  accentShortActive: {
    backgroundColor: COLORS.primary,
    color: COLORS.surface,
  },
  accentName: {
    fontSize: 14.5,
    fontWeight: "800",
    color: COLORS.ink,
    marginTop: 2,
  },
  accentNameActive: {
    color: COLORS.surface,
  },
  accentDesc: {
    fontSize: 11.5,
    lineHeight: 16,
    color: COLORS.inkMuted,
  },
  accentDescActive: {
    color: "#CBD5E1",
  },
  voiceCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  voiceCardRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: SPACING.sm,
  },
  voiceCardInfo: {
    flex: 1,
    gap: 2,
  },
  voiceCardTitle: {
    fontSize: 13.5,
    fontWeight: "800",
    color: COLORS.ink,
  },
  voiceCardSub: {
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  downloadBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.indigo,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.pill,
  },
  downloadBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.surface,
  },
  downloadNote: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.indigo,
    backgroundColor: COLORS.indigoSoft,
    padding: SPACING.sm,
    borderRadius: RADII.sm,
  },
  catRow: {
    gap: 8,
  },
  catPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  catText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.inkMuted,
  },
  catTextActive: {
    color: COLORS.surface,
  },
  drillCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm + 2,
  },
  drillTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  focusBadge: {
    backgroundColor: COLORS.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  focusBadgeText: {
    fontSize: 11.5,
    fontWeight: "800",
    color: COLORS.accent,
  },
  drillCounter: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.inkSoft,
  },
  drillTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.inkMuted,
  },
  drillPhrase: {
    fontSize: 21,
    fontWeight: "800",
    color: COLORS.ink,
    lineHeight: 28,
  },
  stressGuide: {
    fontSize: 13.5,
    fontWeight: "700",
    color: COLORS.accent,
    lineHeight: 20,
  },
  ipaText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.indigo,
  },
  tipBox: {
    backgroundColor: COLORS.bg,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 5,
  },
  tipBoxTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.ink,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  tipBoxBody: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.inkMuted,
  },
  accentNote: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: "600",
    color: COLORS.primaryDark,
    marginTop: 2,
  },
  controlsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  listenBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.pill,
  },
  listenBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primaryDark,
  },
  shadowBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADII.md,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  shadowBtnListening: {
    backgroundColor: COLORS.accent,
  },
  shadowBtnText: {
    fontSize: 15.5,
    fontWeight: "800",
    color: COLORS.surface,
  },
  pressed: {
    opacity: 0.88,
  },
  listeningBox: {
    backgroundColor: COLORS.accentSoft,
    borderRadius: RADII.md,
    padding: SPACING.md,
    alignItems: "center",
    gap: 6,
  },
  interimText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.ink,
    textAlign: "center",
  },
  errorText: {
    fontSize: 12.5,
    color: COLORS.warning,
    fontWeight: "600",
  },
  manualToggle: {
    alignSelf: "center",
    paddingVertical: 2,
  },
  manualToggleText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.inkSoft,
    textDecorationLine: "underline",
  },
  manualRow: {
    flexDirection: "row",
    gap: 8,
  },
  manualInput: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  manualCheckBtn: {
    backgroundColor: COLORS.ink,
    borderRadius: RADII.sm,
    paddingHorizontal: 14,
    justifyContent: "center",
  },
  manualCheckText: {
    color: COLORS.surface,
    fontWeight: "700",
    fontSize: 13,
  },
  resultSection: {
    gap: 4,
  },
  heardLabel: {
    fontSize: 12.5,
    color: COLORS.inkMuted,
  },
  heardText: {
    fontWeight: "700",
    color: COLORS.ink,
  },
  navRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  navBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceMuted,
  },
  navBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.ink,
  },
});

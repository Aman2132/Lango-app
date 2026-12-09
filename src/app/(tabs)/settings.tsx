import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLango } from "../../context/LangoContext";
import { ACCENT_PROFILES } from "../../lib/accentDrills";
import { openAndroidVoiceDownloader } from "../../lib/speechService";
import { COLORS, RADII, SHADOWS, SPACING } from "../../theme/tokens";

const SPEED_OPTIONS = [
  { label: "0.70x Slow", value: 0.7 },
  { label: "0.85x Coach", value: 0.85 },
  { label: "0.95x Natural", value: 0.95 },
  { label: "1.12x Fast", value: 1.12 },
];

export default function VoiceSettingsScreen() {
  const {
    settings,
    progress,
    voices,
    activeVoice,
    updateSettings,
    setAccent,
    refreshVoices,
    speak,
    toggleWordMastered,
    clearTrickyWords,
    resetAllProgress,
  } = useLango();

  const [apiKeyDraft, setApiKeyDraft] = useState(settings.geminiApiKey);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [showAllVoices, setShowAllVoices] = useState(false);

  const filteredVoices = useMemo(() => {
    const accentNorm = settings.accent.toLowerCase();
    const matching = voices.filter((v) =>
      v.language.toLowerCase().replace("_", "-").startsWith(accentNorm),
    );
    const list = matching.length > 0 ? matching : voices;
    return showAllVoices ? list : list.slice(0, 8);
  }, [voices, settings.accent, showAllVoices]);

  const handleDownloadVoices = async () => {
    const res = await openAndroidVoiceDownloader();
    setStatusBanner(res.message);
  };

  const handleRefreshVoices = async () => {
    const list = await refreshVoices();
    setStatusBanner(`Found ${list.length} English voices on this device.`);
  };

  const handleSaveApiKey = () => {
    updateSettings({ geminiApiKey: apiKeyDraft.trim() });
    setStatusBanner(
      apiKeyDraft.trim()
        ? "Gemini AI coach key saved! Live AI replies enabled."
        : "Cleared Gemini key. Using built-in offline coach.",
    );
  };

  const handleResetProgress = () => {
    Alert.alert(
      "Reset Progress?",
      "This resets your XP, streak, quiz high scores, and tricky words.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: () => {
            resetAllProgress();
            setStatusBanner("Progress reset.");
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.pageTitle}>Voice & Settings</Text>
        <Text style={styles.pageSub}>
          Customize Lango&apos;s speaking voice, accent, speed, and AI coach
        </Text>

        {statusBanner && (
          <View style={styles.statusBox}>
            <Text style={styles.statusText}>{statusBanner}</Text>
            <Pressable onPress={() => setStatusBanner(null)}>
              <Ionicons name="close" size={16} color={COLORS.primaryDark} />
            </Pressable>
          </View>
        )}

        {/* Target Accent */}
        <View style={[styles.card, SHADOWS.card]}>
          <Text style={styles.cardTitle}>Target English Accent</Text>
          <View style={styles.accentGrid}>
            {ACCENT_PROFILES.map((a) => {
              const selected = a.id === settings.accent;
              return (
                <Pressable
                  key={a.id}
                  onPress={() => setAccent(a.id)}
                  style={[
                    styles.accentChip,
                    selected && styles.accentChipActive,
                  ]}
                >
                  <Text style={styles.flag}>{a.flag}</Text>
                  <Text
                    style={[
                      styles.accentChipLabel,
                      selected && styles.accentChipLabelActive,
                    ]}
                  >
                    {a.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Installed Voices & Download Pack */}
        <View style={[styles.card, SHADOWS.card]}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>
              Lango Voice ({voices.length} English voices)
            </Text>
            <Pressable
              onPress={() => void handleRefreshVoices()}
              style={styles.refreshBtn}
            >
              <Ionicons name="refresh" size={15} color={COLORS.primaryDark} />
              <Text style={styles.refreshText}>Refresh</Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => void handleDownloadVoices()}
            style={styles.downloadBanner}
          >
            <Ionicons
              name="cloud-download"
              size={20}
              color={COLORS.surface}
            />
            <View style={styles.downloadBannerText}>
              <Text style={styles.downloadTitle}>
                Download More Neural Voices (Android)
              </Text>
              <Text style={styles.downloadSub}>
                Opens Google Speech Voice Installer for US, UK, AU & CA voices
              </Text>
            </View>
            <Ionicons name="open-outline" size={18} color={COLORS.surface} />
          </Pressable>

          {filteredVoices.length === 0 ? (
            <Text style={styles.emptyText}>
              Using your device&apos;s default English voice. Tap Refresh after
              downloading voices or preview below.
            </Text>
          ) : (
            <View style={styles.voiceList}>
              {filteredVoices.map((voice) => {
                const selected = activeVoice?.identifier === voice.identifier;
                return (
                  <View
                    key={voice.identifier}
                    style={[
                      styles.voiceRow,
                      selected && styles.voiceRowSelected,
                    ]}
                  >
                    <Pressable
                      onPress={() =>
                        updateSettings({ voiceId: voice.identifier })
                      }
                      style={styles.voiceInfo}
                    >
                      <Ionicons
                        name={
                          selected
                            ? "radio-button-on"
                            : "radio-button-off"
                        }
                        size={18}
                        color={selected ? COLORS.primary : COLORS.inkSoft}
                      />
                      <View style={styles.voiceTextCol}>
                        <Text style={styles.voiceName} numberOfLines={1}>
                          {voice.name}
                        </Text>
                        <Text style={styles.voiceMeta}>
                          {voice.language}
                          {voice.quality ? ` · ${voice.quality}` : ""}
                        </Text>
                      </View>
                    </Pressable>

                    <Pressable
                      onPress={() =>
                        void speak(
                          "Hi, I am Lango! Let's practice clear English together.",
                          { voiceId: voice.identifier },
                        )
                      }
                      style={styles.previewBtn}
                    >
                      <Ionicons
                        name="play"
                        size={14}
                        color={COLORS.primaryDark}
                      />
                      <Text style={styles.previewText}>Test</Text>
                    </Pressable>
                  </View>
                );
              })}

              {voices.length > 8 && (
                <Pressable
                  onPress={() => setShowAllVoices((v) => !v)}
                  style={styles.showMoreBtn}
                >
                  <Text style={styles.showMoreText}>
                    {showAllVoices ? "Show fewer voices" : "Show all voices"}
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>

        {/* Speed & Hands-Free */}
        <View style={[styles.card, SHADOWS.card]}>
          <Text style={styles.cardTitle}>Speaking Speed & Flow</Text>
          <View style={styles.speedGrid}>
            {SPEED_OPTIONS.map((opt) => {
              const selected =
                Math.abs(settings.speechRate - opt.value) < 0.04;
              return (
                <Pressable
                  key={opt.label}
                  onPress={() => updateSettings({ speechRate: opt.value })}
                  style={[
                    styles.speedChip,
                    selected && styles.speedChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.speedChipText,
                      selected && styles.speedChipTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.switchRow}>
            <View style={styles.switchInfo}>
              <Text style={styles.switchTitle}>Hands-Free Auto-Listen</Text>
              <Text style={styles.switchSub}>
                Automatically open your mic right after Lango finishes speaking
              </Text>
            </View>
            <Switch
              value={settings.autoListen}
              onValueChange={(val) => updateSettings({ autoListen: val })}
              trackColor={{ false: COLORS.border, true: COLORS.primarySoft }}
              thumbColor={settings.autoListen ? COLORS.primary : "#F8FAFC"}
            />
          </View>
        </View>

        {/* Optional Gemini AI Coach */}
        <View style={[styles.card, SHADOWS.card]}>
          <Text style={styles.cardTitle}>Live AI Coach (Optional)</Text>
          <Text style={styles.helperText}>
            Lango works 100% offline out-of-the-box. Add a Gemini API key if you
            want open-ended AI replies on any topic.
          </Text>
          <View style={styles.apiRow}>
            <TextInput
              value={apiKeyDraft}
              onChangeText={setApiKeyDraft}
              placeholder="Paste Gemini API key (optional)..."
              placeholderTextColor={COLORS.inkSoft}
              secureTextEntry
              autoCapitalize="none"
              style={styles.apiInput}
            />
            <Pressable onPress={handleSaveApiKey} style={styles.saveBtn}>
              <Text style={styles.saveBtnText}>Save</Text>
            </Pressable>
          </View>
        </View>

        {/* Tricky Words Manager */}
        <View style={[styles.card, SHADOWS.card]}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>
              Tricky Words ({progress.trickyWords.length})
            </Text>
            {progress.trickyWords.length > 0 && (
              <Pressable onPress={clearTrickyWords}>
                <Text style={styles.clearLink}>Clear All</Text>
              </Pressable>
            )}
          </View>

          {progress.trickyWords.length === 0 ? (
            <Text style={styles.emptyText}>
              Words you practice in Talk or Accent Lab will automatically
              appear here for review.
            </Text>
          ) : (
            <View style={styles.trickyList}>
              {progress.trickyWords.map((item) => (
                <View key={item.word} style={styles.trickyRow}>
                  <Pressable
                    onPress={() => void speak(item.word, { rate: 0.72 })}
                    style={styles.trickyMain}
                  >
                    <Ionicons
                      name="volume-high-outline"
                      size={16}
                      color={COLORS.primary}
                    />
                    <View style={styles.trickyTextCol}>
                      <Text style={styles.trickyWord}>
                        {item.word}{" "}
                        <Text style={styles.trickyIpa}>{item.ipa}</Text>
                      </Text>
                      <Text style={styles.trickyTip} numberOfLines={1}>
                        {item.tip}
                      </Text>
                    </View>
                  </Pressable>
                  <Pressable
                    onPress={() => toggleWordMastered(item.word)}
                    style={[
                      styles.masterBtn,
                      item.mastered && styles.masterBtnActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.masterBtnText,
                        item.mastered && styles.masterBtnTextActive,
                      ]}
                    >
                      {item.mastered ? "Mastered" : "Mark Done"}
                    </Text>
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </View>

        <Pressable onPress={handleResetProgress} style={styles.dangerBtn}>
          <Text style={styles.dangerBtnText}>Reset Learning Progress</Text>
        </Pressable>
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
  statusBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    backgroundColor: COLORS.primarySoft,
    padding: SPACING.md,
    borderRadius: RADII.md,
  },
  statusText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.primaryDark,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm + 2,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.ink,
  },
  accentGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  accentChip: {
    width: "48.6%",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: RADII.md,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  accentChipActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  flag: {
    fontSize: 16,
  },
  accentChipLabel: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.ink,
  },
  accentChipLabelActive: {
    color: COLORS.surface,
  },
  refreshBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  refreshText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primaryDark,
  },
  downloadBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.indigo,
    padding: SPACING.md,
    borderRadius: RADII.md,
  },
  downloadBannerText: {
    flex: 1,
    gap: 2,
  },
  downloadTitle: {
    fontSize: 13.5,
    fontWeight: "800",
    color: COLORS.surface,
  },
  downloadSub: {
    fontSize: 11.5,
    color: "#E0E7FF",
  },
  emptyText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.inkMuted,
  },
  voiceList: {
    gap: 8,
  },
  voiceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 10,
    borderRadius: RADII.md,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  voiceRowSelected: {
    borderColor: COLORS.primary,
    backgroundColor: "#F0FDFA",
  },
  voiceInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  voiceTextCol: {
    flex: 1,
  },
  voiceName: {
    fontSize: 13.5,
    fontWeight: "700",
    color: COLORS.ink,
  },
  voiceMeta: {
    fontSize: 11.5,
    color: COLORS.inkSoft,
  },
  previewBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  previewText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primaryDark,
  },
  showMoreBtn: {
    alignSelf: "center",
    paddingVertical: 4,
  },
  showMoreText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.primary,
  },
  speedGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  speedChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  speedChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  speedChipText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.ink,
  },
  speedChipTextActive: {
    color: COLORS.surface,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: SPACING.md,
    paddingTop: 4,
  },
  switchInfo: {
    flex: 1,
    gap: 2,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.ink,
  },
  switchSub: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.inkMuted,
  },
  helperText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.inkMuted,
  },
  apiRow: {
    flexDirection: "row",
    gap: 8,
  },
  apiInput: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  saveBtn: {
    backgroundColor: COLORS.navy,
    borderRadius: RADII.md,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  saveBtnText: {
    color: COLORS.surface,
    fontWeight: "800",
    fontSize: 13,
  },
  clearLink: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.danger,
  },
  trickyList: {
    gap: 8,
  },
  trickyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceMuted,
  },
  trickyMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  trickyTextCol: {
    flex: 1,
  },
  trickyWord: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.ink,
    textTransform: "capitalize",
  },
  trickyIpa: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.indigo,
  },
  trickyTip: {
    fontSize: 11.5,
    color: COLORS.inkMuted,
  },
  masterBtn: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  masterBtnActive: {
    backgroundColor: COLORS.successSoft,
  },
  masterBtnText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: COLORS.inkMuted,
  },
  masterBtnTextActive: {
    color: COLORS.success,
  },
  dangerBtn: {
    alignSelf: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  dangerBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.danger,
  },
});

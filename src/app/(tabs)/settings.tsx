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
import {
  getThemeShadows,
  RADII,
  SPACING,
  type ThemeColors,
} from "../../theme/tokens";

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
    colors,
    isDark,
    updateSettings,
    setAccent,
    refreshVoices,
    speak,
    toggleWordMastered,
    clearTrickyWords,
    resetAllProgress,
  } = useLango();

  const shadows = useMemo(
    () => getThemeShadows(isDark ? "dark" : "light"),
    [isDark],
  );
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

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
          Customize Lango&apos;s theme, speaking voice, accent, and live AI coach
        </Text>

        {statusBanner && (
          <View style={styles.statusBox}>
            <Text style={styles.statusText}>{statusBanner}</Text>
            <Pressable onPress={() => setStatusBanner(null)}>
              <Ionicons name="close" size={16} color={colors.primaryText} />
            </Pressable>
          </View>
        )}

        {/* Appearance / Theme Toggle */}
        <View style={[styles.card, shadows.card]}>
          <Text style={styles.cardTitle}>Appearance</Text>
          <View style={styles.themeToggleRow}>
            <Pressable
              onPress={() => updateSettings({ themeMode: "dark" })}
              style={[
                styles.themeOption,
                isDark && styles.themeOptionActive,
              ]}
            >
              <Ionicons
                name={isDark ? "moon" : "moon-outline"}
                size={18}
                color={isDark ? colors.onPrimary : colors.inkMuted}
              />
              <Text
                style={[
                  styles.themeOptionText,
                  isDark && styles.themeOptionTextActive,
                ]}
              >
                Dark Mode
              </Text>
            </Pressable>

            <Pressable
              onPress={() => updateSettings({ themeMode: "light" })}
              style={[
                styles.themeOption,
                !isDark && styles.themeOptionActive,
              ]}
            >
              <Ionicons
                name={!isDark ? "sunny" : "sunny-outline"}
                size={18}
                color={!isDark ? colors.onPrimary : colors.inkMuted}
              />
              <Text
                style={[
                  styles.themeOptionText,
                  !isDark && styles.themeOptionTextActive,
                ]}
              >
                Light Mode
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Target Accent */}
        <View style={[styles.card, shadows.card]}>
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
        <View style={[styles.card, shadows.card]}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>
              Lango Voice ({voices.length} English voices)
            </Text>
            <Pressable
              onPress={() => void handleRefreshVoices()}
              style={styles.refreshBtn}
            >
              <Ionicons name="refresh" size={15} color={colors.primaryText} />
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
              color={colors.onPrimary}
            />
            <View style={styles.downloadBannerText}>
              <Text style={styles.downloadTitle}>
                Download More Neural Voices (Android)
              </Text>
              <Text style={styles.downloadSub}>
                Opens Google Speech Voice Installer for US, UK, AU & CA voices
              </Text>
            </View>
            <Ionicons
              name="open-outline"
              size={18}
              color={colors.onPrimary}
            />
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
                        name={selected ? "radio-button-on" : "radio-button-off"}
                        size={18}
                        color={selected ? colors.primary : colors.inkSoft}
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
                        color={colors.primaryText}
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
        <View style={[styles.card, shadows.card]}>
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
              <Text style={styles.switchTitle}>
                Claude-Style Continuous Live Voice
              </Text>
              <Text style={styles.switchSub}>
                Automatically listen when you open Talk and after Lango finishes
                speaking — no repeated tapping required
              </Text>
            </View>
            <Switch
              value={settings.autoListen}
              onValueChange={(val) => updateSettings({ autoListen: val })}
              trackColor={{
                false: colors.surfaceMuted,
                true: colors.primarySoft,
              }}
              thumbColor={settings.autoListen ? colors.primary : "#94A3B8"}
            />
          </View>
        </View>

        {/* Optional Gemini AI Coach */}
        <View style={[styles.card, shadows.card]}>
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
              placeholderTextColor={colors.inkSoft}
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
        <View style={[styles.card, shadows.card]}>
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
                      color={colors.primary}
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

function createStyles(colors: ThemeColors, isDark: boolean) {
  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    scrollContent: {
      padding: SPACING.lg,
      paddingBottom: SPACING.xxl,
      gap: SPACING.md,
    },
    pageTitle: {
      fontSize: 25,
      fontWeight: "800",
      color: colors.ink,
      letterSpacing: -0.3,
    },
    pageSub: {
      fontSize: 13.5,
      color: colors.inkMuted,
      marginTop: -6,
    },
    statusBox: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: isDark ? "rgba(20,184,166,0.28)" : "#99F6E4",
      padding: SPACING.md,
      borderRadius: RADII.md,
    },
    statusText: {
      flex: 1,
      fontSize: 12.5,
      fontWeight: "600",
      color: colors.primaryText,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: RADII.lg,
      padding: SPACING.lg,
      borderWidth: 1,
      borderColor: colors.borderStrong,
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
      color: colors.ink,
    },
    themeToggleRow: {
      flexDirection: "row",
      gap: 8,
      backgroundColor: colors.bgElevated,
      borderRadius: RADII.md,
      padding: 4,
      borderWidth: 1,
      borderColor: colors.border,
    },
    themeOption: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      paddingVertical: 10,
      borderRadius: RADII.sm,
    },
    themeOptionActive: {
      backgroundColor: colors.primary,
    },
    themeOptionText: {
      fontSize: 13.5,
      fontWeight: "700",
      color: colors.inkMuted,
    },
    themeOptionTextActive: {
      color: colors.onPrimary,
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
      backgroundColor: colors.bgElevated,
      borderWidth: 1,
      borderColor: colors.border,
    },
    accentChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    flag: {
      fontSize: 16,
    },
    accentChipLabel: {
      flex: 1,
      fontSize: 12.5,
      fontWeight: "700",
      color: colors.ink,
    },
    accentChipLabelActive: {
      color: colors.onPrimary,
    },
    refreshBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: colors.primarySoft,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: RADII.pill,
    },
    refreshText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.primaryText,
    },
    downloadBanner: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: isDark ? "#4F46E5" : colors.indigo,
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
      color: colors.onPrimary,
    },
    downloadSub: {
      fontSize: 11.5,
      color: "#E0E7FF",
    },
    emptyText: {
      fontSize: 12.5,
      lineHeight: 18,
      color: colors.inkMuted,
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
      backgroundColor: colors.bgElevated,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 8,
    },
    voiceRowSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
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
      color: colors.ink,
    },
    voiceMeta: {
      fontSize: 11.5,
      color: colors.inkSoft,
    },
    previewBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: colors.primarySoft,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: RADII.pill,
    },
    previewText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.primaryText,
    },
    showMoreBtn: {
      alignSelf: "center",
      paddingVertical: 4,
    },
    showMoreText: {
      fontSize: 12.5,
      fontWeight: "700",
      color: colors.primaryText,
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
      backgroundColor: colors.bgElevated,
      borderWidth: 1,
      borderColor: colors.border,
    },
    speedChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    speedChipText: {
      fontSize: 12.5,
      fontWeight: "700",
      color: colors.ink,
    },
    speedChipTextActive: {
      color: colors.onPrimary,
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
      color: colors.ink,
    },
    switchSub: {
      fontSize: 12,
      lineHeight: 17,
      color: colors.inkMuted,
    },
    helperText: {
      fontSize: 12.5,
      lineHeight: 18,
      color: colors.inkMuted,
    },
    apiRow: {
      flexDirection: "row",
      gap: 8,
    },
    apiInput: {
      flex: 1,
      backgroundColor: colors.bgElevated,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      borderRadius: RADII.md,
      paddingHorizontal: 12,
      paddingVertical: 9,
      fontSize: 13.5,
      color: colors.ink,
    },
    saveBtn: {
      backgroundColor: colors.primary,
      borderRadius: RADII.md,
      paddingHorizontal: 16,
      justifyContent: "center",
    },
    saveBtnText: {
      color: colors.onPrimary,
      fontWeight: "800",
      fontSize: 13,
    },
    clearLink: {
      fontSize: 12.5,
      fontWeight: "700",
      color: colors.dangerText,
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
      borderBottomColor: colors.border,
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
      color: colors.ink,
      textTransform: "capitalize",
    },
    trickyIpa: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.indigoText,
    },
    trickyTip: {
      fontSize: 11.5,
      color: colors.inkMuted,
    },
    masterBtn: {
      backgroundColor: colors.surfaceMuted,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: RADII.pill,
    },
    masterBtnActive: {
      backgroundColor: colors.successSoft,
      borderWidth: 1,
      borderColor: colors.successBorder,
    },
    masterBtnText: {
      fontSize: 11.5,
      fontWeight: "700",
      color: colors.inkMuted,
    },
    masterBtnTextActive: {
      color: colors.successText,
    },
    dangerBtn: {
      alignSelf: "center",
      paddingVertical: 10,
      paddingHorizontal: 16,
    },
    dangerBtnText: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.dangerText,
    },
  });
}

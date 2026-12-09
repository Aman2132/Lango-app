import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLango } from "../context/LangoContext";
import { getAccentProfile } from "../lib/accentDrills";
import { COLORS, RADII, SPACING } from "../theme/tokens";

/** Compact bar displaying the active accent, downloaded/selected voice, and speed toggle. */
export function VoiceQuickBar() {
  const { settings, activeVoice, updateSettings } = useLango();
  const profile = getAccentProfile(settings.accent);

  const cycleRate = () => {
    const nextRate = settings.speechRate <= 0.78 ? 0.95 : settings.speechRate >= 1.05 ? 0.75 : 1.08;
    updateSettings({ speechRate: nextRate });
  };

  return (
    <View style={styles.bar}>
      <Pressable
        onPress={() => router.push("/settings")}
        style={styles.voicePill}
      >
        <Text style={styles.flag}>{profile.flag}</Text>
        <Text style={styles.voiceText} numberOfLines={1}>
          {profile.shortLabel} · {activeVoice?.name ?? "System English Voice"}
        </Text>
        <Ionicons name="chevron-forward" size={13} color={COLORS.inkSoft} />
      </Pressable>

      <Pressable onPress={cycleRate} style={styles.speedPill}>
        <Ionicons name="speedometer-outline" size={13} color={COLORS.primaryDark} />
        <Text style={styles.speedText}>{settings.speechRate.toFixed(2)}x</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  voicePill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  flag: {
    fontSize: 14,
  },
  voiceText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.ink,
  },
  speedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADII.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  speedText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primaryDark,
  },
});

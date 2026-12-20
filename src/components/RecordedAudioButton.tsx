import { Ionicons } from "@expo/vector-icons";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { useLango } from "../context/LangoContext";
import { RADII, SPACING, type ThemeColors } from "../theme/tokens";

interface RecordedAudioButtonProps {
  uri: string;
  label?: string;
}

/** Plays back the learner's persisted microphone recording using `expo-audio`. */
export function RecordedAudioButton({
  uri,
  label = "My Voice",
}: RecordedAudioButtonProps) {
  const { colors, isDark } = useLango();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const player = useAudioPlayer({ uri });
  const status = useAudioPlayerStatus(player);

  const handlePress = () => {
    if (status.playing) {
      player.pause();
      return;
    }
    if (
      status.didJustFinish ||
      (status.duration > 0 && status.currentTime >= status.duration - 0.05)
    ) {
      void player.seekTo(0);
    }
    player.play();
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.button,
        status.playing && styles.buttonActive,
        pressed && styles.pressed,
      ]}
    >
      <Ionicons
        name={status.playing ? "pause-circle" : "play-circle"}
        size={17}
        color={status.playing ? colors.onPrimary : colors.indigoText}
      />
      <Text style={[styles.label, status.playing && styles.labelActive]}>
        {status.playing ? "Playing..." : label}
      </Text>
    </Pressable>
  );
}

function createStyles(colors: ThemeColors, isDark: boolean) {
  return StyleSheet.create({
    button: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: SPACING.sm + 2,
      paddingVertical: 5,
      borderRadius: RADII.pill,
      backgroundColor: isDark ? "rgba(15, 23, 42, 0.55)" : colors.indigoSoft,
      borderWidth: 1,
      borderColor: isDark ? "rgba(129, 140, 248, 0.4)" : "#C7D2FE",
    },
    buttonActive: {
      backgroundColor: colors.indigo,
      borderColor: colors.indigo,
    },
    pressed: {
      opacity: 0.85,
    },
    label: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.indigoText,
    },
    labelActive: {
      color: colors.onPrimary,
    },
  });
}

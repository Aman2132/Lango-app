import { Ionicons } from "@expo/vector-icons";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { COLORS, RADII, SPACING } from "../theme/tokens";

interface RecordedAudioButtonProps {
  uri: string;
  label?: string;
}

/** Plays back the learner's persisted microphone recording using `expo-audio`. */
export function RecordedAudioButton({
  uri,
  label = "My Voice",
}: RecordedAudioButtonProps) {
  const player = useAudioPlayer({ uri });
  const status = useAudioPlayerStatus(player);

  const handlePress = () => {
    if (status.playing) {
      player.pause();
      return;
    }
    if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration - 0.05)) {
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
        color={status.playing ? COLORS.surface : COLORS.indigo}
      />
      <Text
        style={[
          styles.label,
          status.playing && styles.labelActive,
        ]}
      >
        {status.playing ? "Playing..." : label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.indigoSoft,
    borderWidth: 1,
    borderColor: "#C7D2FE",
  },
  buttonActive: {
    backgroundColor: COLORS.indigo,
    borderColor: COLORS.indigo,
  },
  pressed: {
    opacity: 0.85,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.indigo,
  },
  labelActive: {
    color: COLORS.surface,
  },
});

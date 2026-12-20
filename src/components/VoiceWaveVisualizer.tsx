import React, { useEffect, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { useLango } from "../context/LangoContext";
import { RADII } from "../theme/tokens";

interface VoiceWaveVisualizerProps {
  active: boolean;
  mode: "listening" | "speaking" | "idle";
  volume?: number;
  color?: string;
}

const BAR_WEIGHTS = [0.45, 0.72, 1.0, 0.85, 1.0, 0.68, 0.45];

/** Animated 7-bar audio meter reacting to live microphone volume or tutor speech. */
export function VoiceWaveVisualizer({
  active,
  mode,
  volume = 0,
  color,
}: VoiceWaveVisualizerProps) {
  const { colors } = useLango();
  const [animations] = useState(() =>
    BAR_WEIGHTS.map(() => new Animated.Value(0.24)),
  );

  useEffect(() => {
    if (!active || mode === "idle") {
      animations.forEach((anim) => {
        Animated.timing(anim, {
          toValue: 0.22,
          duration: 180,
          useNativeDriver: false,
        }).start();
      });
      return;
    }

    if (mode === "listening") {
      const normalized = Math.max(0.2, Math.min(1, (volume + 2) / 11));
      animations.forEach((anim, idx) => {
        const target = Math.max(
          0.22,
          Math.min(1, normalized * BAR_WEIGHTS[idx] + 0.12),
        );
        Animated.timing(anim, {
          toValue: target,
          duration: 85,
          useNativeDriver: false,
        }).start();
      });
      return;
    }

    const loops = animations.map((anim, idx) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: 0.35 + BAR_WEIGHTS[idx] * 0.62,
            duration: 240 + idx * 45,
            useNativeDriver: false,
          }),
          Animated.timing(anim, {
            toValue: 0.24,
            duration: 240 + idx * 45,
            useNativeDriver: false,
          }),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => {
      loops.forEach((l) => l.stop());
    };
  }, [active, mode, volume, animations]);

  const barColor =
    color ??
    (mode === "listening"
      ? colors.accent
      : mode === "speaking"
        ? colors.primary
        : colors.borderStrong);

  return (
    <View style={styles.container} accessibilityLabel="Voice activity meter">
      {animations.map((anim, index) => (
        <Animated.View
          key={index}
          style={[
            styles.bar,
            {
              backgroundColor: barColor,
              height: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [6, 30],
              }),
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 32,
    gap: 5,
  },
  bar: {
    width: 4,
    borderRadius: RADII.pill,
  },
});

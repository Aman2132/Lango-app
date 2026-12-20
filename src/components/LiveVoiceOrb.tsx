import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useMemo, useState } from "react";
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Path,
  RadialGradient,
  Stop,
  LinearGradient as SvgLinearGradient,
} from "react-native-svg";
import { useLango } from "../context/LangoContext";
import { RADII, SPACING, type ThemeColors } from "../theme/tokens";

export type LiveVoiceMode =
  | "listening"
  | "speaking"
  | "thinking"
  | "ready"
  | "paused";

interface LiveVoiceOrbProps {
  mode: LiveVoiceMode;
  volume: number;
  interimTranscript: string;
  isLiveEnabled: boolean;
  showKeyboard: boolean;
  onPressOrb: () => void;
  onToggleKeyboard: () => void;
  onToggleLive: () => void;
}

const WAVE_WIDTH = 340;
const WAVE_HEIGHT = 90;
const WAVE_MID_Y = WAVE_HEIGHT / 2;
const WAVE_SAMPLES = 48;

interface ModePalette {
  coreLight: string;
  coreMid: string;
  coreDeep: string;
  halo: string;
  ring: string;
  waveA: string;
  waveB: string;
  waveC: string;
  statusColor: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}

function getModePalette(mode: LiveVoiceMode, colors: ThemeColors): ModePalette {
  switch (mode) {
    case "listening":
      return {
        coreLight: "#99F6E4",
        coreMid: "#14B8A6",
        coreDeep: "#0B3B4C",
        halo: "rgba(20, 184, 166, 0.34)",
        ring: "#2DD4BF",
        waveA: "#2DD4BF",
        waveB: "#38BDF8",
        waveC: "#818CF8",
        statusColor: colors.primaryText,
        label: "Listening · Speak naturally",
        icon: "mic",
      };
    case "speaking":
      return {
        coreLight: "#E0E7FF",
        coreMid: "#8B5CF6",
        coreDeep: "#1E1B4B",
        halo: "rgba(139, 92, 246, 0.38)",
        ring: "#38BDF8",
        waveA: "#A78BFA",
        waveB: "#38BDF8",
        waveC: "#2DD4BF",
        statusColor: colors.indigoText,
        label: "Lango speaking · Tap globe to interrupt",
        icon: "volume-high",
      };
    case "thinking":
      return {
        coreLight: "#FEF3C7",
        coreMid: "#F59E0B",
        coreDeep: "#312E81",
        halo: "rgba(245, 158, 11, 0.30)",
        ring: "#FBBF24",
        waveA: "#FBBF24",
        waveB: "#818CF8",
        waveC: "#2DD4BF",
        statusColor: colors.warningText,
        label: "Thinking...",
        icon: "sparkles",
      };
    case "paused":
      return {
        coreLight: "#94A3B8",
        coreMid: "#334155",
        coreDeep: "#0F172A",
        halo: "rgba(100, 116, 139, 0.16)",
        ring: "#64748B",
        waveA: "#64748B",
        waveB: "#475569",
        waveC: "#334155",
        statusColor: colors.inkMuted,
        label: "Mic paused · Tap globe to talk",
        icon: "mic-off",
      };
    case "ready":
    default:
      return {
        coreLight: "#BAE6FD",
        coreMid: "#0D9488",
        coreDeep: "#0F172A",
        halo: "rgba(20, 184, 166, 0.22)",
        ring: "#2DD4BF",
        waveA: "#2DD4BF",
        waveB: "#38BDF8",
        waveC: "#818CF8",
        statusColor: colors.inkMuted,
        label: "Tap globe to start live chat",
        icon: "mic",
      };
  }
}

/** Builds a smooth tapered harmonic sine wave SVG path string. */
function buildWavePath(
  phase: number,
  amplitude: number,
  frequency: number,
  harmonic: number,
  verticalOffset = 0,
): string {
  let d = "";
  for (let i = 0; i <= WAVE_SAMPLES; i++) {
    const t = i / WAVE_SAMPLES;
    const x = t * WAVE_WIDTH;
    // Smooth window envelope so wave tapers gracefully to 0 at both edges.
    const env = Math.pow(Math.sin(Math.PI * t), 1.6);
    const primary = Math.sin(t * Math.PI * 2 * frequency + phase);
    const secondary = Math.sin(
      t * Math.PI * 2 * harmonic - phase * 1.45 + 0.8,
    );
    const y =
      WAVE_MID_Y +
      verticalOffset +
      env * amplitude * (primary * 0.68 + secondary * 0.32);
    d += `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)} `;
  }
  return d;
}

/**
 * Interactive Claude-style bottom voice stage featuring a circular 3D holographic
 * globe, orbital halo rings, and flowing harmonic voice wavelengths.
 */
export function LiveVoiceOrb({
  mode,
  volume,
  interimTranscript,
  isLiveEnabled,
  showKeyboard,
  onPressOrb,
  onToggleKeyboard,
  onToggleLive,
}: LiveVoiceOrbProps) {
  const { colors, isDark } = useLango();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const palette = useMemo(
    () => getModePalette(mode, colors),
    [mode, colors],
  );

  // Normalized mic volume in [0, 1]
  const normalizedVol = Math.max(0, Math.min(1, (volume + 2) / 10));

  // Continuous wave phase state (~30fps only while active; 0 CPU when idle/paused).
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (mode !== "speaking" && mode !== "listening" && mode !== "thinking") {
      return;
    }
    const step = mode === "speaking" ? 0.24 : mode === "listening" ? 0.16 : 0.12;
    const timer = setInterval(() => {
      setPhase((prev) => (prev + step) % (Math.PI * 200));
    }, 34);
    return () => clearInterval(timer);
  }, [mode]);

  // Native-driver orb scale, halo pulse, and orbital ring rotation.
  const [pulseAnim] = useState(() => new Animated.Value(1));
  const [haloAnim] = useState(() => new Animated.Value(1));
  const [spinAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    spinAnim.setValue(0);
    if (mode === "paused") {
      return;
    }
    const duration =
      mode === "thinking" ? 2600 : mode === "speaking" ? 5200 : 8800;
    const spinLoop = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    spinLoop.start();
    return () => spinLoop.stop();
  }, [mode, spinAnim]);

  useEffect(() => {
    if (mode === "listening") {
      const targetScale = 1 + normalizedVol * 0.14;
      const targetHalo = 1 + normalizedVol * 0.42;
      Animated.parallel([
        Animated.timing(pulseAnim, {
          toValue: targetScale,
          duration: 95,
          useNativeDriver: true,
        }),
        Animated.timing(haloAnim, {
          toValue: targetHalo,
          duration: 95,
          useNativeDriver: true,
        }),
      ]).start();
      return;
    }

    if (mode === "speaking") {
      const breathe = Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(pulseAnim, {
              toValue: 1.09,
              duration: 520,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(haloAnim, {
              toValue: 1.32,
              duration: 520,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ]),
          Animated.parallel([
            Animated.timing(pulseAnim, {
              toValue: 0.98,
              duration: 520,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(haloAnim, {
              toValue: 1.08,
              duration: 520,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ]),
        ]),
      );
      breathe.start();
      return () => breathe.stop();
    }

    if (mode === "thinking") {
      const think = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.06,
            duration: 650,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 0.97,
            duration: 650,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      );
      think.start();
      return () => think.stop();
    }

    Animated.parallel([
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.timing(haloAnim, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
    ]).start();
  }, [mode, normalizedVol, pulseAnim, haloAnim]);

  const spinInterpolate = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  // Compute harmonic voice wavelengths for the SVG backdrop.
  const waveData = useMemo(() => {
    if (mode === "speaking") {
      // Natural speech-cadence envelope so wave height ebbs & flows like spoken syllables.
      const cadence =
        0.65 +
        0.24 * Math.sin(phase * 0.72) +
        0.16 * Math.cos(phase * 1.41);
      const baseAmp = 34 * cadence;
      return {
        visible: true,
        primaryOpacity: 0.95,
        secondaryOpacity: 0.72,
        tertiaryOpacity: 0.55,
        paths: [
          buildWavePath(phase, baseAmp, 2.2, 4.7, 0),
          buildWavePath(phase * 1.25 + 1.4, baseAmp * 0.78, 3.1, 5.5, -2),
          buildWavePath(-phase * 0.9 + 2.8, baseAmp * 0.62, 1.8, 3.8, 2),
          buildWavePath(phase * 0.7 + 4.1, baseAmp * 0.42, 4.2, 6.3, 0),
        ],
      };
    }

    if (mode === "listening") {
      const micAmp = 8 + normalizedVol * 28;
      return {
        visible: true,
        primaryOpacity: 0.78,
        secondaryOpacity: 0.5,
        tertiaryOpacity: 0.34,
        paths: [
          buildWavePath(phase, micAmp, 2.0, 3.5, 0),
          buildWavePath(phase * 1.15 + 1.8, micAmp * 0.7, 2.8, 4.6, 0),
          buildWavePath(-phase * 0.8 + 0.9, micAmp * 0.46, 1.5, 3.1, 0),
        ],
      };
    }

    if (mode === "thinking") {
      return {
        visible: true,
        primaryOpacity: 0.52,
        secondaryOpacity: 0.32,
        tertiaryOpacity: 0.2,
        paths: [
          buildWavePath(phase, 10, 1.6, 2.8, 0),
          buildWavePath(phase * 0.85 + 2.1, 7, 2.4, 3.6, 0),
        ],
      };
    }

    return {
      visible: false,
      primaryOpacity: 0,
      secondaryOpacity: 0,
      tertiaryOpacity: 0,
      paths: [] as string[],
    };
  }, [mode, normalizedVol, phase]);

  // Subtle longitude meridian shift for a rotating 3D globe illusion.
  const meridianOffset = Math.sin(phase * 0.35);

  return (
    <View style={styles.container}>
      {Boolean(interimTranscript) && (
        <View style={styles.transcriptPill}>
          <View
            style={[
              styles.transcriptDot,
              { backgroundColor: palette.ring },
            ]}
          />
          <Text style={styles.transcriptText} numberOfLines={2}>
            {interimTranscript}
          </Text>
        </View>
      )}

      <LinearGradient
        colors={
          isDark
            ? ["rgba(6,10,20,0)", "rgba(11,18,34,0.94)", "#0B1222"]
            : ["rgba(244,246,250,0)", "rgba(255,255,255,0.94)", "#FFFFFF"]
        }
        style={styles.stageCard}
      >
        {/* Flowing Voice Wavelength Field Behind the Globe */}
        {waveData.visible && (
          <View pointerEvents="none" style={styles.waveLayer}>
            <Svg
              width={WAVE_WIDTH}
              height={WAVE_HEIGHT}
              viewBox={`0 0 ${WAVE_WIDTH} ${WAVE_HEIGHT}`}
            >
              <Defs>
                <SvgLinearGradient
                  id="langoWaveA"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <Stop offset="0%" stopColor={palette.waveA} stopOpacity="0" />
                  <Stop offset="25%" stopColor={palette.waveA} stopOpacity="0.9" />
                  <Stop offset="50%" stopColor={palette.waveB} stopOpacity="1" />
                  <Stop offset="75%" stopColor={palette.waveC} stopOpacity="0.9" />
                  <Stop offset="100%" stopColor={palette.waveC} stopOpacity="0" />
                </SvgLinearGradient>
                <SvgLinearGradient
                  id="langoWaveB"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <Stop offset="0%" stopColor={palette.waveB} stopOpacity="0" />
                  <Stop offset="50%" stopColor={palette.waveC} stopOpacity="0.95" />
                  <Stop offset="100%" stopColor={palette.waveA} stopOpacity="0" />
                </SvgLinearGradient>
              </Defs>

              {/* Soft outer glow under primary wave */}
              {waveData.paths[0] && (
                <Path
                  d={waveData.paths[0]}
                  stroke={palette.waveA}
                  strokeWidth={7}
                  strokeOpacity={mode === "speaking" ? 0.24 : 0.16}
                  fill="none"
                  strokeLinecap="round"
                />
              )}
              {waveData.paths[0] && (
                <Path
                  d={waveData.paths[0]}
                  stroke="url(#langoWaveA)"
                  strokeWidth={2.6}
                  strokeOpacity={waveData.primaryOpacity}
                  fill="none"
                  strokeLinecap="round"
                />
              )}
              {waveData.paths[1] && (
                <Path
                  d={waveData.paths[1]}
                  stroke="url(#langoWaveB)"
                  strokeWidth={2}
                  strokeOpacity={waveData.secondaryOpacity}
                  fill="none"
                  strokeLinecap="round"
                />
              )}
              {waveData.paths[2] && (
                <Path
                  d={waveData.paths[2]}
                  stroke={palette.waveC}
                  strokeWidth={1.6}
                  strokeOpacity={waveData.tertiaryOpacity}
                  fill="none"
                  strokeLinecap="round"
                />
              )}
              {waveData.paths[3] && (
                <Path
                  d={waveData.paths[3]}
                  stroke={palette.waveB}
                  strokeWidth={1.2}
                  strokeOpacity={0.45}
                  fill="none"
                  strokeLinecap="round"
                />
              )}
            </Svg>
          </View>
        )}

        {/* Controls Row: Keyboard | 3D Globe Orb | Live Toggle */}
        <View style={styles.controlsRow}>
          <Pressable
            onPress={onToggleKeyboard}
            style={({ pressed }) => [
              styles.sideBtn,
              showKeyboard && styles.sideBtnActive,
              pressed && styles.pressed,
            ]}
            accessibilityLabel={showKeyboard ? "Hide keyboard" : "Show keyboard"}
          >
            <Ionicons
              name={showKeyboard ? "chevron-down" : "keypad-outline"}
              size={20}
              color={showKeyboard ? colors.primaryText : colors.inkMuted}
            />
            <Text
              style={[
                styles.sideLabel,
                showKeyboard && { color: colors.primaryText },
              ]}
            >
              {showKeyboard ? "Hide" : "Type"}
            </Text>
          </Pressable>

          {/* Circular 3D Globe */}
          <Pressable
            onPress={onPressOrb}
            style={styles.orbTouchArea}
            accessibilityLabel={palette.label}
          >
            {/* Outer glowing plasma halo */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.haloOuter,
                {
                  backgroundColor: palette.halo,
                  transform: [{ scale: haloAnim }],
                },
              ]}
            />

            {/* Rotating orbital ring */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.orbitalRing,
                {
                  borderColor: palette.ring,
                  opacity: mode === "paused" ? 0.25 : 0.65,
                  transform: [{ rotate: spinInterpolate }],
                },
              ]}
            >
              <View
                style={[styles.orbitalDot, { backgroundColor: palette.ring }]}
              />
            </Animated.View>

            {/* 3D Shaded Globe Sphere */}
            <Animated.View
              style={[
                styles.globeWrap,
                {
                  transform: [{ scale: pulseAnim }],
                },
              ]}
            >
              <Svg width={72} height={72} viewBox="0 0 86 86">
                <Defs>
                  <RadialGradient
                    id="langoGlobeFill"
                    cx="48%"
                    cy="48%"
                    fx="32%"
                    fy="28%"
                    r="58%"
                  >
                    <Stop offset="0%" stopColor={palette.coreLight} stopOpacity="1" />
                    <Stop offset="42%" stopColor={palette.coreMid} stopOpacity="0.96" />
                    <Stop offset="100%" stopColor={palette.coreDeep} stopOpacity="1" />
                  </RadialGradient>
                </Defs>

                <Circle
                  cx={43}
                  cy={43}
                  r={39}
                  fill="url(#langoGlobeFill)"
                  stroke={palette.ring}
                  strokeWidth={1.5}
                  strokeOpacity={mode === "paused" ? 0.35 : 0.8}
                />

                {/* 3D Latitude & Meridian Globe Lines */}
                <G
                  stroke="#FFFFFF"
                  strokeOpacity={mode === "paused" ? 0.14 : 0.26}
                  strokeWidth={1.1}
                  fill="none"
                >
                  <Ellipse cx={43} cy={43} rx={39} ry={13} />
                  <Ellipse cx={43} cy={43} rx={39} ry={26} />
                  <Ellipse
                    cx={43}
                    cy={43}
                    rx={Math.max(8, Math.abs(16 + meridianOffset * 14))}
                    ry={39}
                  />
                  <Ellipse
                    cx={43}
                    cy={43}
                    rx={Math.max(8, Math.abs(28 - meridianOffset * 10))}
                    ry={39}
                  />
                </G>

                {/* Glossy specular reflection */}
                <Ellipse
                  cx={32}
                  cy={24}
                  rx={13}
                  ry={6}
                  fill="#FFFFFF"
                  fillOpacity={0.28}
                  transform="rotate(-24 32 24)"
                />
              </Svg>

              {/* Center crisp state icon */}
              <View pointerEvents="none" style={styles.orbIconOverlay}>
                <Ionicons
                  name={palette.icon}
                  size={22}
                  color={colors.onPrimary}
                />
              </View>
            </Animated.View>
          </Pressable>

          <Pressable
            onPress={onToggleLive}
            style={({ pressed }) => [
              styles.sideBtn,
              isLiveEnabled && styles.sideBtnLive,
              pressed && styles.pressed,
            ]}
            accessibilityLabel={isLiveEnabled ? "Pause live mic" : "Enable live mic"}
          >
            <Ionicons
              name={isLiveEnabled ? "radio" : "mic-off-outline"}
              size={20}
              color={isLiveEnabled ? colors.primaryText : colors.inkMuted}
            />
            <Text
              style={[
                styles.sideLabel,
                isLiveEnabled && { color: colors.primaryText },
              ]}
            >
              {isLiveEnabled ? "Live" : "Muted"}
            </Text>
          </Pressable>
        </View>

        <Text style={[styles.statusText, { color: palette.statusColor }]}>
          {palette.label}
        </Text>
      </LinearGradient>
    </View>
  );
}

function createStyles(colors: ThemeColors, isDark: boolean) {
  return StyleSheet.create({
    container: {
      position: "relative",
      width: "100%",
    },
    transcriptPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      alignSelf: "center",
      maxWidth: "90%",
      marginBottom: SPACING.xs,
      backgroundColor: colors.glass,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      borderRadius: RADII.pill,
      paddingHorizontal: 14,
      paddingVertical: 7,
    },
    transcriptDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
    },
    transcriptText: {
      flexShrink: 1,
      fontSize: 13,
      fontWeight: "600",
      color: colors.ink,
    },
    stageCard: {
      paddingTop: 6,
      paddingBottom: 8,
      paddingHorizontal: SPACING.lg,
      alignItems: "center",
      justifyContent: "center",
      borderTopWidth: 1,
      borderTopColor: isDark ? "rgba(148,163,184,0.12)" : colors.border,
    },
    waveLayer: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: WAVE_HEIGHT,
      alignItems: "center",
      justifyContent: "center",
    },
    controlsRow: {
      width: "100%",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: SPACING.sm,
      height: 78,
    },
    sideBtn: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      alignItems: "center",
      justifyContent: "center",
      gap: 1,
    },
    sideBtnActive: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primary,
    },
    sideBtnLive: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primary,
    },
    sideLabel: {
      fontSize: 9.5,
      fontWeight: "700",
      color: colors.inkMuted,
    },
    orbTouchArea: {
      width: 80,
      height: 80,
      alignItems: "center",
      justifyContent: "center",
    },
    haloOuter: {
      position: "absolute",
      width: 76,
      height: 76,
      borderRadius: 38,
    },
    orbitalRing: {
      position: "absolute",
      width: 82,
      height: 82,
      borderRadius: 41,
      borderWidth: 1.4,
      borderStyle: "dashed",
      alignItems: "center",
      justifyContent: "flex-start",
    },
    orbitalDot: {
      width: 5,
      height: 5,
      borderRadius: 2.5,
      marginTop: -2.5,
    },
    globeWrap: {
      width: 72,
      height: 72,
      alignItems: "center",
      justifyContent: "center",
    },
    orbIconOverlay: {
      position: "absolute",
      alignItems: "center",
      justifyContent: "center",
    },
    statusText: {
      fontSize: 11.5,
      fontWeight: "700",
      letterSpacing: 0.2,
      marginTop: 2,
    },
    pressed: {
      opacity: 0.82,
      transform: [{ scale: 0.96 }],
    },
  });
}

import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useMemo } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLango } from "../../context/LangoContext";
import { getAccentProfile } from "../../lib/accentDrills";
import {
  STARTER_TRICKY_WORDS,
  TRICKY_WORD_DICTIONARY,
} from "../../lib/pronunciation";
import { getLevelLabel } from "../../lib/storage";
import {
  getThemeShadows,
  RADII,
  SPACING,
  type ThemeColors,
} from "../../theme/tokens";

const COACH_AVATAR = require("../../../assets/images/lango-coach-avatar.png");
const HERO_BANNER = require("../../../assets/images/lango-hero-banner.png");

export default function HomeScreen() {
  const { progress, settings, activeVoice, colors, isDark, speak } = useLango();
  const shadows = useMemo(
    () => getThemeShadows(isDark ? "dark" : "light"),
    [isDark],
  );
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  const accentProfile = getAccentProfile(settings.accent);
  const levelInfo = getLevelLabel(progress.xp);
  const levelPct = Math.max(
    4,
    Math.min(100, Math.round((progress.xp / Math.max(1, levelInfo.nextLevelXp)) * 100)),
  );

  const masteredCount = progress.trickyWords.filter((w) => w.mastered).length;
  const wordDeck =
    progress.trickyWords.length > 0
      ? progress.trickyWords.slice(0, 6).map((w) => ({
          word: w.word,
          ipa: w.ipa,
          syllables: w.syllables,
          tip: w.tip,
          mastered: w.mastered,
        }))
      : STARTER_TRICKY_WORDS.map((word) => {
          const entry = TRICKY_WORD_DICTIONARY[word];
          return {
            word,
            ipa: entry.ipa,
            syllables: entry.syllables,
            tip: entry.tip,
            mastered: false,
          };
        });

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Greeting & Streak Bar */}
        <View style={styles.topRow}>
          <View style={styles.brandRow}>
            <View style={styles.avatarRing}>
              <Image source={COACH_AVATAR} style={styles.avatar} />
            </View>
            <View>
              <Text style={styles.brandTitle}>Lango</Text>
              <Text style={styles.brandSub}>{levelInfo.title}</Text>
            </View>
          </View>

          <View style={styles.badgesRow}>
            <View style={styles.streakPill}>
              <Ionicons name="flame" size={15} color={colors.accent} />
              <Text style={styles.streakText}>{progress.streakDays}d</Text>
            </View>
            <View style={styles.xpPill}>
              <Ionicons name="star" size={14} color={colors.primary} />
              <Text style={styles.xpText}>{progress.xp} XP</Text>
            </View>
          </View>
        </View>

        {/* Level Progress Strip */}
        <View style={[styles.levelCard, shadows.card]}>
          <View style={styles.levelHeader}>
            <Text style={styles.levelLabel}>Level {levelInfo.level}</Text>
            <Text style={styles.levelXpText}>
              {progress.xp} / {levelInfo.nextLevelXp} XP
            </Text>
          </View>
          <View style={styles.levelTrack}>
            <LinearGradient
              colors={["#14B8A6", "#38BDF8", "#818CF8"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.levelFill, { width: `${levelPct}%` }]}
            />
          </View>
        </View>

        {/* Hero Card */}
        <View style={[styles.heroCard, shadows.card]}>
          <View style={styles.heroImageWrap}>
            <Image
              source={HERO_BANNER}
              style={styles.heroImage}
              resizeMode="cover"
            />
            <LinearGradient
              colors={["transparent", isDark ? "rgba(13,27,56,0.92)" : "rgba(15,23,42,0.72)"]}
              style={styles.heroImageScrim}
            />
          </View>

          <LinearGradient
            colors={colors.heroGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroBody}
          >
            <View style={styles.accentBadgeRow}>
              <View style={styles.accentBadge}>
                <Text style={styles.accentFlag}>{accentProfile.flag}</Text>
                <Text style={styles.accentBadgeText}>
                  {accentProfile.label}
                </Text>
              </View>
              <Pressable
                onPress={() => router.push("/settings")}
                style={styles.voiceChip}
              >
                <Ionicons
                  name="volume-high-outline"
                  size={13}
                  color="#5EEAD4"
                />
                <Text style={styles.voiceChipText} numberOfLines={1}>
                  {activeVoice?.name ?? "System Voice"}
                </Text>
              </Pressable>
            </View>

            <Text style={styles.heroHeadline}>
              Speak English naturally with live hands-free coaching
            </Text>
            <Text style={styles.heroSub}>
              Just open Talk and speak like a real call — Lango listens, replies
              aloud with voice wavelengths, and coaches your clarity.
            </Text>

            <Pressable
              onPress={() => router.push("/talk")}
              style={({ pressed }) => [
                shadows.floating,
                pressed && styles.pressed,
              ]}
            >
              <LinearGradient
                colors={["#14B8A6", "#0EA5E9"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.heroCta}
              >
                <Ionicons name="mic" size={20} color={colors.onPrimary} />
                <Text style={styles.heroCtaText}>Start Live Voice Chat</Text>
                <Ionicons
                  name="arrow-forward"
                  size={18}
                  color={colors.onPrimary}
                />
              </LinearGradient>
            </Pressable>
          </LinearGradient>
        </View>

        {/* 3-Stat Strip */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, shadows.card]}>
            <Text style={styles.statValue}>
              {progress.scoreSamples > 0
                ? `${progress.averagePronunciationScore}%`
                : "—"}
            </Text>
            <Text style={styles.statLabel}>Avg Clarity</Text>
          </View>
          <View style={[styles.statCard, shadows.card]}>
            <Text style={styles.statValue}>
              {progress.conversationsCompleted + progress.drillsCompleted}
            </Text>
            <Text style={styles.statLabel}>Voice Turns</Text>
          </View>
          <View style={[styles.statCard, shadows.card]}>
            <Text style={styles.statValue}>{masteredCount}</Text>
            <Text style={styles.statLabel}>Mastered</Text>
          </View>
        </View>

        {/* Quick Launch Tiles */}
        <Text style={styles.sectionTitle}>Training Studio</Text>
        <View style={styles.tilesRow}>
          <Pressable
            onPress={() => router.push("/accent")}
            style={({ pressed }) => [
              styles.tile,
              shadows.card,
              pressed && styles.pressed,
            ]}
          >
            <LinearGradient
              colors={
                isDark
                  ? ["rgba(251,146,60,0.28)", "rgba(251,146,60,0.08)"]
                  : ["#FFEDD5", "#FED7AA"]
              }
              style={styles.tileIcon}
            >
              <Ionicons name="radio" size={22} color={colors.accent} />
            </LinearGradient>
            <Text style={styles.tileTitle}>Accent Lab</Text>
            <Text style={styles.tileDesc}>
              Shadow US, UK, AU or CA rhythm & download voices
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/quiz")}
            style={({ pressed }) => [
              styles.tile,
              shadows.card,
              pressed && styles.pressed,
            ]}
          >
            <LinearGradient
              colors={
                isDark
                  ? ["rgba(129,140,248,0.28)", "rgba(129,140,248,0.08)"]
                  : ["#EEF2FF", "#E0E7FF"]
              }
              style={styles.tileIcon}
            >
              <Ionicons name="trophy" size={22} color={colors.indigo} />
            </LinearGradient>
            <Text style={styles.tileTitle}>Fun Quizzes</Text>
            <Text style={styles.tileDesc}>
              Ear training pairs, idioms & speak challenges
            </Text>
          </Pressable>
        </View>

        {/* Tricky Words Deck */}
        <View style={styles.deckHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              {progress.trickyWords.length > 0
                ? "Your Tricky Words"
                : "Starter Pronunciation Traps"}
            </Text>
            <Text style={styles.deckSub}>
              Tap any word to hear slow, crisp pronunciation
            </Text>
          </View>
          <Pressable onPress={() => router.push("/settings")}>
            <Text style={styles.manageLink}>Manage</Text>
          </Pressable>
        </View>

        <View style={styles.wordGrid}>
          {wordDeck.map((item) => (
            <Pressable
              key={item.word}
              onPress={() => void speak(item.word, { rate: 0.72 })}
              style={({ pressed }) => [
                styles.wordCard,
                item.mastered && styles.wordCardMastered,
                shadows.card,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.wordCardTop}>
                <Text style={styles.wordCardWord}>{item.word}</Text>
                <Ionicons
                  name="volume-high-outline"
                  size={16}
                  color={colors.primary}
                />
              </View>
              <Text style={styles.wordCardSyllables}>{item.syllables}</Text>
              <Text style={styles.wordCardIpa}>{item.ipa}</Text>
              <Text style={styles.wordCardTip} numberOfLines={2}>
                {item.tip}
              </Text>
            </Pressable>
          ))}
        </View>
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
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    brandRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: SPACING.sm + 2,
    },
    avatarRing: {
      padding: 2,
      borderRadius: 26,
      borderWidth: 1.5,
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    avatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
    },
    brandTitle: {
      fontSize: 23,
      fontWeight: "800",
      color: colors.ink,
      letterSpacing: -0.4,
    },
    brandSub: {
      fontSize: 12.5,
      fontWeight: "600",
      color: colors.inkMuted,
    },
    badgesRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    streakPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: colors.accentSoft,
      borderWidth: 1,
      borderColor: isDark ? "rgba(251,146,60,0.28)" : "#FED7AA",
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: RADII.pill,
    },
    streakText: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.accentText,
    },
    xpPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: colors.primarySoft,
      borderWidth: 1,
      borderColor: isDark ? "rgba(20,184,166,0.28)" : "#99F6E4",
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: RADII.pill,
    },
    xpText: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.primaryText,
    },
    levelCard: {
      backgroundColor: colors.surface,
      borderRadius: RADII.md,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm + 2,
      gap: 7,
    },
    levelHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    levelLabel: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.ink,
      textTransform: "uppercase",
      letterSpacing: 0.6,
    },
    levelXpText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.primaryText,
    },
    levelTrack: {
      height: 7,
      borderRadius: RADII.pill,
      backgroundColor: colors.surfaceMuted,
      overflow: "hidden",
    },
    levelFill: {
      height: "100%",
      borderRadius: RADII.pill,
    },
    heroCard: {
      backgroundColor: colors.surface,
      borderRadius: RADII.xl,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: colors.borderStrong,
    },
    heroImageWrap: {
      position: "relative",
      width: "100%",
      height: 140,
    },
    heroImage: {
      width: "100%",
      height: "100%",
    },
    heroImageScrim: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      height: 60,
    },
    heroBody: {
      padding: SPACING.lg,
      gap: SPACING.sm + 2,
    },
    accentBadgeRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    accentBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: "rgba(255,255,255,0.12)",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: RADII.pill,
    },
    accentFlag: {
      fontSize: 14,
    },
    accentBadgeText: {
      fontSize: 12,
      fontWeight: "700",
      color: "#F8FAFC",
    },
    voiceChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: "rgba(20,184,166,0.2)",
      borderWidth: 1,
      borderColor: "rgba(94,234,212,0.3)",
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: RADII.pill,
      maxWidth: 165,
    },
    voiceChipText: {
      fontSize: 11.5,
      fontWeight: "700",
      color: "#5EEAD4",
    },
    heroHeadline: {
      fontSize: 21,
      fontWeight: "800",
      color: "#FFFFFF",
      lineHeight: 27,
      letterSpacing: -0.3,
    },
    heroSub: {
      fontSize: 13.5,
      lineHeight: 19,
      color: "#CBD5E1",
    },
    heroCta: {
      marginTop: 4,
      borderRadius: RADII.md,
      paddingVertical: 14,
      paddingHorizontal: SPACING.lg,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    heroCtaText: {
      fontSize: 15.5,
      fontWeight: "800",
      color: colors.onPrimary,
    },
    pressed: {
      opacity: 0.86,
      transform: [{ scale: 0.99 }],
    },
    statsRow: {
      flexDirection: "row",
      gap: SPACING.sm,
    },
    statCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: RADII.md,
      paddingVertical: SPACING.md,
      paddingHorizontal: SPACING.sm,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    statValue: {
      fontSize: 20,
      fontWeight: "800",
      color: colors.ink,
    },
    statLabel: {
      fontSize: 11.5,
      fontWeight: "600",
      color: colors.inkMuted,
      marginTop: 2,
    },
    sectionTitle: {
      fontSize: 17.5,
      fontWeight: "800",
      color: colors.ink,
      marginTop: 4,
    },
    tilesRow: {
      flexDirection: "row",
      gap: SPACING.sm + 2,
    },
    tile: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: RADII.lg,
      padding: SPACING.md,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      gap: 7,
    },
    tileIcon: {
      width: 44,
      height: 44,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 2,
    },
    tileTitle: {
      fontSize: 15.5,
      fontWeight: "800",
      color: colors.ink,
    },
    tileDesc: {
      fontSize: 12,
      lineHeight: 17,
      color: colors.inkMuted,
    },
    deckHeader: {
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "space-between",
      marginTop: 4,
    },
    deckSub: {
      fontSize: 12,
      color: colors.inkMuted,
    },
    manageLink: {
      fontSize: 13,
      fontWeight: "700",
      color: colors.primaryText,
    },
    wordGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: SPACING.sm,
    },
    wordCard: {
      width: "48.6%",
      backgroundColor: colors.surface,
      borderRadius: RADII.md,
      padding: SPACING.md,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 3,
    },
    wordCardMastered: {
      borderColor: colors.successBorder,
      backgroundColor: colors.successSoft,
    },
    wordCardTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    wordCardWord: {
      fontSize: 15,
      fontWeight: "800",
      color: colors.ink,
      textTransform: "capitalize",
    },
    wordCardSyllables: {
      fontSize: 11.5,
      fontWeight: "700",
      color: colors.accentText,
    },
    wordCardIpa: {
      fontSize: 11.5,
      color: colors.indigoText,
      fontWeight: "600",
    },
    wordCardTip: {
      fontSize: 11.5,
      lineHeight: 16,
      color: colors.inkMuted,
      marginTop: 2,
    },
  });
}

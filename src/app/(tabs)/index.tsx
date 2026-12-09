import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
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
import { COLORS, RADII, SHADOWS, SPACING } from "../../theme/tokens";

const COACH_AVATAR = require("../../../assets/images/lango-coach-avatar.png");
const HERO_BANNER = require("../../../assets/images/lango-hero-banner.png");

export default function HomeScreen() {
  const { progress, settings, activeVoice, speak } = useLango();
  const accentProfile = getAccentProfile(settings.accent);
  const levelInfo = getLevelLabel(progress.xp);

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
            <Image source={COACH_AVATAR} style={styles.avatar} />
            <View>
              <Text style={styles.brandTitle}>Lango</Text>
              <Text style={styles.brandSub}>{levelInfo.title}</Text>
            </View>
          </View>

          <View style={styles.badgesRow}>
            <View style={styles.streakPill}>
              <Ionicons name="flame" size={15} color={COLORS.accent} />
              <Text style={styles.streakText}>{progress.streakDays}d</Text>
            </View>
            <View style={styles.xpPill}>
              <Ionicons name="star" size={14} color={COLORS.primary} />
              <Text style={styles.xpText}>{progress.xp} XP</Text>
            </View>
          </View>
        </View>

        {/* Hero Card */}
        <View style={[styles.heroCard, SHADOWS.card]}>
          <Image
            source={HERO_BANNER}
            style={styles.heroImage}
            resizeMode="cover"
          />
          <View style={styles.heroBody}>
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
                  color={COLORS.primaryDark}
                />
                <Text style={styles.voiceChipText} numberOfLines={1}>
                  {activeVoice?.name ?? "System Voice"}
                </Text>
              </Pressable>
            </View>

            <Text style={styles.heroHeadline}>
              Speak English naturally with real-time coaching
            </Text>
            <Text style={styles.heroSub}>
              Have natural voice chats, catch pronunciation & grammar slips
              instantly, and shape your accent.
            </Text>

            <Pressable
              onPress={() => router.push("/talk")}
              style={({ pressed }) => [
                styles.heroCta,
                SHADOWS.floating,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="mic" size={20} color={COLORS.surface} />
              <Text style={styles.heroCtaText}>Start Live Voice Chat</Text>
              <Ionicons name="arrow-forward" size={18} color={COLORS.surface} />
            </Pressable>
          </View>
        </View>

        {/* 3-Stat Strip */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {progress.scoreSamples > 0
                ? `${progress.averagePronunciationScore}%`
                : "—"}
            </Text>
            <Text style={styles.statLabel}>Avg Clarity</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {progress.conversationsCompleted + progress.drillsCompleted}
            </Text>
            <Text style={styles.statLabel}>Voice Turns</Text>
          </View>
          <View style={styles.statCard}>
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
              SHADOWS.card,
              pressed && styles.pressed,
            ]}
          >
            <View
              style={[styles.tileIcon, { backgroundColor: COLORS.accentSoft }]}
            >
              <Ionicons name="radio" size={22} color={COLORS.accent} />
            </View>
            <Text style={styles.tileTitle}>Accent Lab</Text>
            <Text style={styles.tileDesc}>
              Shadow US, UK, AU or CA rhythm & download voices
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/quiz")}
            style={({ pressed }) => [
              styles.tile,
              SHADOWS.card,
              pressed && styles.pressed,
            ]}
          >
            <View
              style={[styles.tileIcon, { backgroundColor: COLORS.indigoSoft }]}
            >
              <Ionicons name="trophy" size={22} color={COLORS.indigo} />
            </View>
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
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.wordCardTop}>
                <Text style={styles.wordCardWord}>{item.word}</Text>
                <Ionicons
                  name="volume-high-outline"
                  size={16}
                  color={COLORS.primary}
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
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: COLORS.ink,
    letterSpacing: -0.3,
  },
  brandSub: {
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.inkMuted,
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
    backgroundColor: COLORS.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  streakText: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.accent,
  },
  xpPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  xpText: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.primaryDark,
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  heroImage: {
    width: "100%",
    height: 150,
  },
  heroBody: {
    padding: SPACING.lg,
    gap: SPACING.sm,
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
    backgroundColor: COLORS.surfaceMuted,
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
    color: COLORS.ink,
  },
  voiceChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    maxWidth: 165,
  },
  voiceChipText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: COLORS.primaryDark,
  },
  heroHeadline: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.ink,
    lineHeight: 26,
  },
  heroSub: {
    fontSize: 13.5,
    lineHeight: 19,
    color: COLORS.inkMuted,
  },
  heroCta: {
    marginTop: 4,
    backgroundColor: COLORS.primary,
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
    color: COLORS.surface,
  },
  pressed: {
    opacity: 0.88,
  },
  statsRow: {
    flexDirection: "row",
    gap: SPACING.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statValue: {
    fontSize: 19,
    fontWeight: "800",
    color: COLORS.ink,
  },
  statLabel: {
    fontSize: 11.5,
    fontWeight: "600",
    color: COLORS.inkSoft,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: COLORS.ink,
    marginTop: 4,
  },
  tilesRow: {
    flexDirection: "row",
    gap: SPACING.sm + 2,
  },
  tile: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  tileIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  tileTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.ink,
  },
  tileDesc: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.inkMuted,
  },
  deckHeader: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginTop: 4,
  },
  deckSub: {
    fontSize: 12,
    color: COLORS.inkSoft,
  },
  manageLink: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
  },
  wordGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.sm,
  },
  wordCard: {
    width: "48.6%",
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 3,
  },
  wordCardMastered: {
    borderColor: "#86EFAC",
    backgroundColor: "#F0FDF4",
  },
  wordCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  wordCardWord: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.ink,
    textTransform: "capitalize",
  },
  wordCardSyllables: {
    fontSize: 11.5,
    fontWeight: "700",
    color: COLORS.accent,
  },
  wordCardIpa: {
    fontSize: 11.5,
    color: COLORS.indigo,
    fontWeight: "600",
  },
  wordCardTip: {
    fontSize: 11.5,
    lineHeight: 16,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
});

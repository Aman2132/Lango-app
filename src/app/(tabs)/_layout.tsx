import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS } from "../../theme/tokens";

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, Platform.OS === "android" ? 10 : 8);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.inkSoft,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "700",
          marginTop: 2,
        },
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 58 + bottomPad,
          paddingTop: 6,
          paddingBottom: bottomPad,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="home-outline"
              size={size}
              color={typeof color === "string" ? color : COLORS.primary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="talk"
        options={{
          title: "Talk",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="mic-outline"
              size={size}
              color={typeof color === "string" ? color : COLORS.primary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="accent"
        options={{
          title: "Accent",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="radio-outline"
              size={size}
              color={typeof color === "string" ? color : COLORS.primary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="quiz"
        options={{
          title: "Quizzes",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="trophy-outline"
              size={size}
              color={typeof color === "string" ? color : COLORS.primary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Voice",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="options-outline"
              size={size}
              color={typeof color === "string" ? color : COLORS.primary}
            />
          ),
        }}
      />
    </Tabs>
  );
}

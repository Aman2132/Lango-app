import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LangoProvider } from "../context/LangoContext";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <LangoProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
      </LangoProvider>
    </SafeAreaProvider>
  );
}

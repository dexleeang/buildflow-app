import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { router, Stack, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider, useAuth, isDemoUser } from "@/context/AuthContext";
import { AppDataProvider } from "@/context/AppDataContext";
import { ActiveProjectProvider } from "@/context/ActiveProjectContext";
import { VoiceAssistantProvider } from "@/context/VoiceAssistantContext";
import { SubscriptionProvider } from "@/context/SubscriptionContext";
import { VoiceOverlay } from "@/components/VoiceOverlay";
import { DevRoleSwitcher } from "@/components/DevRoleSwitcher";
import { SubscriptionBanner } from "@/components/SubscriptionBanner";
import { getApiBaseUrl } from "@/lib/api";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const [serverDown, setServerDown] = useState(false);

  // Auth-based routing guard
  useEffect(() => {
    if (isLoading) return;

    const inOnboarding = segments[0] === "onboarding";
    const onSignupPage = segments[0] === "onboarding" && segments[1] === "signup";
    const isDemo = isDemoUser(user);

    if (!user && !inOnboarding) {
      // Unauthenticated — must be on onboarding
      router.replace("/onboarding");
    } else if (user && inOnboarding) {
      // Authenticated user on an onboarding screen:
      // Real users → always redirect to tabs (they cannot access onboarding at all)
      // Demo users → only allowed on /onboarding/signup to upgrade to a real account
      if (!isDemo || !onSignupPage) {
        router.replace("/(tabs)");
      }
    }
  }, [user, isLoading, segments]);

  // Server health check on startup
  useEffect(() => {
    const check = async () => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await fetch(`${getApiBaseUrl()}/healthz`, { signal: controller.signal });
        clearTimeout(timeoutId);
        setServerDown(!res.ok);
      } catch {
        clearTimeout(timeoutId);
        setServerDown(true);
      }
    };
    check();
  }, []);

  if (isLoading) return null;

  return (
    <View style={{ flex: 1 }}>
      {serverDown && (
        <View style={lay.serverBanner}>
          <Text style={lay.serverBannerText}>
            ⚠ Cannot reach server — some features may not work
          </Text>
        </View>
      )}
      {!isLoading && user && <SubscriptionBanner />}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="onboarding/index" />
        <Stack.Screen name="onboarding/signup" />
        <Stack.Screen name="onboarding/login" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="project/[id]/index" />
        <Stack.Screen name="project/[id]/messages" />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <SubscriptionProvider>
            <AppDataProvider>
              <ActiveProjectProvider>
              <VoiceAssistantProvider>
                <GestureHandlerRootView style={{ flex: 1 }}>
                  <KeyboardProvider>
                    <RootLayoutNav />
                    <DevRoleSwitcher />
                    <VoiceOverlay />
                  </KeyboardProvider>
                </GestureHandlerRootView>
              </VoiceAssistantProvider>
              </ActiveProjectProvider>
            </AppDataProvider>
            </SubscriptionProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

const lay = StyleSheet.create({
  serverBanner: {
    backgroundColor: "#d97706",
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  serverBannerText: {
    color: "#fff",
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    textAlign: "center",
  },
});

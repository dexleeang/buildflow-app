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
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { AppDataProvider } from "@/context/AppDataContext";
import { ActiveProjectProvider } from "@/context/ActiveProjectContext";
import { VoiceAssistantProvider } from "@/context/VoiceAssistantContext";
import { VoiceOverlay } from "@/components/VoiceOverlay";
import { DevRoleSwitcher } from "@/components/DevRoleSwitcher";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

const DEMO_IDS = ["builder-1", "contractor-1", "client-1"];

function RootLayoutNav() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (isLoading) return;
    const inOnboarding = segments[0] === "onboarding";
    const onSignupPage = segments[0] === "onboarding" && segments[1] === "signup";
    const isDemo = user ? DEMO_IDS.includes(user.id) : false;

    if (!user && !inOnboarding) {
      router.replace("/onboarding");
    } else if (user && inOnboarding && !(isDemo && onSignupPage)) {
      // Demo users are allowed to navigate to /onboarding/signup to create a real account
      router.replace("/(tabs)");
    }
  }, [user, isLoading, segments]);

  if (isLoading) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="onboarding/index" />
      <Stack.Screen name="onboarding/signup" />
      <Stack.Screen name="onboarding/login" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="project/[id]/index" />
      <Stack.Screen name="project/[id]/messages" />
    </Stack>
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
          </AuthProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

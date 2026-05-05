import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Redirect, Stack, useSegments } from "expo-router";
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

function RootLayoutNav() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();

  if (isLoading) return null;

  const inOnboarding = segments[0] === "onboarding";
  const inTabs = segments[0] === "(tabs)";

  if (!user && !inOnboarding) {
    return <Redirect href="/onboarding/login" />;
  }

  if (user && inOnboarding) {
    return <Redirect href="/(tabs)" />;
  }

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

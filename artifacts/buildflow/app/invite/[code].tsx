import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

const APP_STORE_URL = "https://apps.apple.com/app/buildflow";
const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.buildflow";

export default function InviteLandingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { code } = useLocalSearchParams<{ code: string }>();

  function openAppStore() {
    Linking.openURL(APP_STORE_URL);
  }

  function openPlayStore() {
    Linking.openURL(PLAY_STORE_URL);
  }

  function handleSignUp() {
    router.push({
      pathname: "/onboarding/signup" as any,
      params: { inviteCode: code },
    });
  }

  return (
    <ScrollView
      style={[s.container, { backgroundColor: "#0f172a" }]}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 40 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Logo */}
      <View style={s.logoContainer}>
        <View style={s.logoBox}>
          <Ionicons name="business" size={40} color="#fff" />
        </View>
        <Text style={s.logoText}>BuildFlow</Text>
        <Text style={s.logoTagline}>Construction project management</Text>
      </View>

      {/* Invite Card */}
      <View style={[s.card, { backgroundColor: "#1e293b" }]}>
        <View style={s.inviteIconRow}>
          <Ionicons name="mail-open-outline" size={32} color="#f97316" />
        </View>
        <Text style={s.cardTitle}>You've been invited!</Text>
        <Text style={[s.cardSub, { color: "#94a3b8" }]}>
          You've been invited to view a project on BuildFlow. Use the code below or sign up to get started.
        </Text>

        {/* Invite code box */}
        <View style={[s.codeBox, { backgroundColor: "#0f172a" }]}>
          <Text style={[s.codeLabel, { color: "#64748b" }]}>YOUR INVITE CODE</Text>
          <Text style={s.code}>{code ?? "------"}</Text>
        </View>

        {/* CTA — if on mobile, go straight to signup */}
        {Platform.OS !== "web" ? (
          <Pressable
            style={({ pressed }) => [s.primaryBtn, { opacity: pressed ? 0.85 : 1 }]}
            onPress={handleSignUp}
          >
            <Text style={s.primaryBtnText}>Sign Up with This Code</Text>
          </Pressable>
        ) : (
          <>
            <Text style={[s.downloadLabel, { color: "#94a3b8" }]}>
              Download BuildFlow and enter this code when creating your account
            </Text>
            <View style={s.storeRow}>
              <Pressable
                style={({ pressed }) => [s.storeBtn, { opacity: pressed ? 0.85 : 1 }]}
                onPress={openAppStore}
              >
                <Ionicons name="logo-apple" size={20} color="#fff" />
                <View>
                  <Text style={s.storeBtnSub}>Download on the</Text>
                  <Text style={s.storeBtnMain}>App Store</Text>
                </View>
              </Pressable>
              <Pressable
                style={({ pressed }) => [s.storeBtn, { opacity: pressed ? 0.85 : 1 }]}
                onPress={openPlayStore}
              >
                <Ionicons name="logo-google-playstore" size={20} color="#fff" />
                <View>
                  <Text style={s.storeBtnSub}>Get it on</Text>
                  <Text style={s.storeBtnMain}>Google Play</Text>
                </View>
              </Pressable>
            </View>
          </>
        )}
      </View>

      <Text style={[s.footer, { color: "#475569" }]}>This invite expires in 30 days.</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 24, gap: 24 },
  logoContainer: { alignItems: "center", gap: 8 },
  logoBox: {
    width: 80, height: 80, borderRadius: 20,
    backgroundColor: "#f97316",
    alignItems: "center", justifyContent: "center",
  },
  logoText: { fontSize: 28, fontFamily: "Inter_700Bold", color: "#fff" },
  logoTagline: { fontSize: 14, fontFamily: "Inter_400Regular", color: "#94a3b8" },
  card: { borderRadius: 20, padding: 24, gap: 16 },
  inviteIconRow: { alignItems: "center" },
  cardTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#fff", textAlign: "center" },
  cardSub: { fontSize: 15, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  codeBox: { borderRadius: 16, padding: 20, alignItems: "center", gap: 8 },
  codeLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1 },
  code: {
    fontSize: 36, fontFamily: "Inter_700Bold", color: "#f97316",
    letterSpacing: 6,
  },
  primaryBtn: {
    backgroundColor: "#f97316", borderRadius: 14,
    paddingVertical: 15, alignItems: "center",
  },
  primaryBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
  downloadLabel: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  storeRow: { flexDirection: "row", gap: 12 },
  storeBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: "#1e3a5f", borderRadius: 12,
    paddingVertical: 12, paddingHorizontal: 16,
  },
  storeBtnSub: { color: "#94a3b8", fontSize: 10, fontFamily: "Inter_400Regular" },
  storeBtnMain: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  footer: { textAlign: "center", fontSize: 12, fontFamily: "Inter_400Regular" },
});

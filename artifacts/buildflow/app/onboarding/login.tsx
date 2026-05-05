import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Missing fields", "Please enter your email and password.");
      return;
    }
    setLoading(true);
    try {
      await login(email, password);
      router.replace("/(tabs)");
    } catch (e: any) {
      Alert.alert("Login failed", e.message || "Invalid credentials.");
    } finally {
      setLoading(false);
    }
  };

  const demoAccounts = [
    { label: "Builder Demo", email: "marcus@riveraconstruction.com", password: "demo1234", color: "#1e3a5f" },
    { label: "Contractor Demo", email: "sarah@chenplumbing.com", password: "demo1234", color: "#0ea5e9" },
    { label: "Client Demo", email: "thompson@email.com", password: "demo1234", color: "#f97316" },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: Platform.OS === "web" ? insets.top + 67 : insets.top + 16,
            backgroundColor: colors.navBackground,
          },
        ]}
      >
        <Pressable style={styles.backBtn} onPress={() => router.replace("/onboarding")}>
          <Ionicons name="arrow-back" size={20} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>Sign In</Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Platform.OS === "web" ? 100 : insets.bottom + 40 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.logoArea}>
          <View style={styles.logoBox}>
            <Ionicons name="business" size={28} color="#f97316" />
          </View>
          <Text style={[styles.welcome, { color: colors.foreground }]}>
            Welcome back
          </Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Sign in to your BuildFlow account
          </Text>
        </View>

        <View
          style={[
            styles.form,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
              Email Address
            </Text>
            <View
              style={[
                styles.inputContainer,
                { borderColor: colors.border },
              ]}
            >
              <Ionicons name="mail-outline" size={16} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
              Password
            </Text>
            <View
              style={[
                styles.inputContainer,
                { borderColor: colors.border },
              ]}
            >
              <Ionicons name="lock-closed-outline" size={16} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                value={email === "" ? "" : password}
                onChangeText={setPassword}
                placeholder="Your password"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry={!showPassword}
              />
              <Pressable onPress={() => setShowPassword((s) => !s)}>
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={18}
                  color={colors.mutedForeground}
                />
              </Pressable>
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.submitBtn,
              {
                backgroundColor: colors.primary,
                opacity: pressed || loading ? 0.85 : 1,
              },
            ]}
            onPress={handleLogin}
            disabled={loading}
          >
            <Text style={styles.submitBtnText}>
              {loading ? "Signing in..." : "Sign In"}
            </Text>
          </Pressable>
        </View>

        <View style={styles.demoSection}>
          <Text style={[styles.demoTitle, { color: colors.mutedForeground }]}>
            Quick demo access
          </Text>
          <View style={styles.demoButtons}>
            {demoAccounts.map((d) => (
              <Pressable
                key={d.email}
                style={({ pressed }) => [
                  styles.demoBtn,
                  { borderColor: d.color, opacity: pressed ? 0.8 : 1 },
                ]}
                onPress={() => {
                  setEmail(d.email);
                  setPassword(d.password);
                }}
              >
                <Text style={[styles.demoBtnText, { color: d.color }]}>
                  {d.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [styles.signupLink, { opacity: pressed ? 0.7 : 1 }]}
          onPress={() => router.replace("/onboarding")}
        >
          <Text style={[styles.signupLinkText, { color: colors.mutedForeground }]}>
            Don't have an account?{" "}
            <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>
              Sign Up
            </Text>
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#1e293b",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
  },
  content: { padding: 20 },
  logoArea: { alignItems: "center", marginBottom: 24, paddingTop: 8 },
  logoBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: "#0f172a",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    borderWidth: 2,
    borderColor: "#f97316",
  },
  welcome: {
    fontSize: 24,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    marginBottom: 4,
  },
  subtitle: { fontSize: 14, fontFamily: "Inter_400Regular" },
  form: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 20,
    gap: 14,
  },
  fieldGroup: { gap: 6 },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 48,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  submitBtn: {
    borderRadius: 12,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  submitBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  demoSection: { marginBottom: 20 },
  demoTitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginBottom: 10,
  },
  demoButtons: { flexDirection: "row", gap: 8, justifyContent: "center", flexWrap: "wrap" },
  demoBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  demoBtnText: { fontSize: 12, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  signupLink: { alignItems: "center" },
  signupLinkText: { fontSize: 14, fontFamily: "Inter_400Regular" },
});

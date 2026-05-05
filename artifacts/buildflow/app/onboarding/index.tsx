import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth, type UserRole } from "@/context/AuthContext";

const roles = [
  {
    role: "client" as UserRole,
    title: "I'm a Client",
    subtitle: "Track your project progress, approve changes, and pay invoices",
    icon: "home-outline" as const,
    color: "#f97316",
  },
  {
    role: "builder" as UserRole,
    title: "I'm a Builder",
    subtitle:
      "Manage projects, coordinate contractors, and communicate with clients",
    icon: "construct-outline" as const,
    color: "#1e3a5f",
  },
  {
    role: "contractor" as UserRole,
    title: "I'm a Contractor",
    subtitle:
      "Access your assigned projects, post daily updates, and submit change requests",
    icon: "hammer-outline" as const,
    color: "#0ea5e9",
  },
];

export default function RoleSelectionScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { loginAsDemo } = useAuth();

  const handleRoleSelect = (role: UserRole) => {
    router.push(`/onboarding/signup?role=${role}` as any);
  };

  const handleDemoLogin = async (role: UserRole) => {
    await loginAsDemo(role);
    router.replace("/(tabs)");
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.navBackground }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop:
            Platform.OS === "web" ? insets.top + 67 : insets.top + 24,
          paddingBottom: Platform.OS === "web" ? 100 : insets.bottom + 32,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.hero}>
        <View style={styles.logoBox}>
          <Ionicons name="business" size={32} color={colors.primary} />
        </View>
        <Text style={styles.brand}>BuildFlow</Text>
        <Text style={styles.tagline}>
          Construction project management{"\n"}made simple
        </Text>
      </View>

      <View style={styles.rolesSection}>
        <Text style={[styles.rolePrompt, { color: "#94a3b8" }]}>
          Select your role to get started
        </Text>

        {roles.map((r) => (
          <Pressable
            key={r.role}
            style={({ pressed }) => [
              styles.roleCard,
              { opacity: pressed ? 0.88 : 1 },
            ]}
            onPress={() => handleRoleSelect(r.role)}
          >
            <View
              style={[
                styles.roleIcon,
                { backgroundColor: `${r.color}20` },
              ]}
            >
              <Ionicons name={r.icon} size={24} color={r.color} />
            </View>
            <View style={styles.roleText}>
              <Text style={styles.roleTitle}>{r.title}</Text>
              <Text style={styles.roleSubtitle}>{r.subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#64748b" />
          </Pressable>
        ))}
      </View>

      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>or try a demo</Text>
        <View style={styles.dividerLine} />
      </View>

      <View style={styles.demoSection}>
        {roles.map((r) => (
          <Pressable
            key={r.role}
            style={({ pressed }) => [
              styles.demoBtn,
              { borderColor: r.color, opacity: pressed ? 0.8 : 1 },
            ]}
            onPress={() => handleDemoLogin(r.role)}
          >
            <Ionicons name={r.icon} size={14} color={r.color} />
            <Text style={[styles.demoBtnText, { color: r.color }]}>
              Demo {r.role.charAt(0).toUpperCase() + r.role.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        style={({ pressed }) => [styles.loginLink, { opacity: pressed ? 0.7 : 1 }]}
        onPress={() => router.push("/onboarding/login" as any)}
      >
        <Text style={styles.loginLinkText}>
          Already have an account?{" "}
          <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>
            Sign In
          </Text>
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
  },
  hero: {
    alignItems: "center",
    marginBottom: 36,
    paddingTop: 16,
  },
  logoBox: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: "#1e3a5f",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    borderWidth: 2,
    borderColor: "#f97316",
  },
  brand: {
    fontSize: 32,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 15,
    color: "#94a3b8",
    textAlign: "center",
    lineHeight: 22,
    fontFamily: "Inter_400Regular",
  },
  rolesSection: {
    gap: 10,
    marginBottom: 28,
  },
  rolePrompt: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginBottom: 8,
    textAlign: "center",
  },
  roleCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1e293b",
    borderRadius: 14,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: "#334155",
  },
  roleIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  roleText: {
    flex: 1,
    gap: 3,
  },
  roleTitle: {
    fontSize: 15,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: "#f1f5f9",
  },
  roleSubtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "#94a3b8",
    lineHeight: 17,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#334155",
  },
  dividerText: {
    fontSize: 12,
    color: "#64748b",
    fontFamily: "Inter_400Regular",
  },
  demoSection: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 28,
    justifyContent: "center",
  },
  demoBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  demoBtnText: {
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  loginLink: {
    alignItems: "center",
  },
  loginLinkText: {
    fontSize: 14,
    color: "#94a3b8",
    fontFamily: "Inter_400Regular",
  },
});

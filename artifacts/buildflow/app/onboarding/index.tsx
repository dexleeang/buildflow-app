import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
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
    title: "Client",
    subtitle: "Track progress, approve changes, pay invoices",
    icon: "home-outline" as const,
    color: "#f97316",
  },
  {
    role: "builder" as UserRole,
    title: "Builder",
    subtitle: "Manage projects, coordinate contractors & clients",
    icon: "construct-outline" as const,
    color: "#3b82f6",
  },
  {
    role: "contractor" as UserRole,
    title: "Contractor",
    subtitle: "View assignments, post updates, submit changes",
    icon: "hammer-outline" as const,
    color: "#0ea5e9",
  },
];

export default function RoleSelectionScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { loginAsDemo } = useAuth();
  const [loadingRole, setLoadingRole] = React.useState<UserRole | null>(null);

  const handleDemoLogin = async (role: UserRole) => {
    setLoadingRole(role);
    try {
      await loginAsDemo(role);
      router.replace("/(tabs)");
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.navBackground }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: Platform.OS === "web" ? insets.top + 67 : insets.top + 24,
          paddingBottom: Platform.OS === "web" ? 100 : insets.bottom + 32,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero */}
      <View style={styles.hero}>
        <View style={styles.logoBox}>
          <Ionicons name="business" size={32} color={colors.primary} />
        </View>
        <Text style={styles.brand}>BuildFlow</Text>
        <Text style={styles.tagline}>
          Construction project management{"\n"}made simple
        </Text>
      </View>

      {/* Section 1 — Try a Demo */}
      <Text style={styles.sectionLabel}>TRY A DEMO</Text>

      <View style={styles.demoCards}>
        {roles.map((r) => {
          const isLoading = loadingRole === r.role;
          return (
            <Pressable
              key={r.role}
              style={({ pressed }) => [
                styles.demoCard,
                { opacity: pressed || (loadingRole !== null && !isLoading) ? 0.6 : 1 },
              ]}
              onPress={() => handleDemoLogin(r.role)}
              disabled={loadingRole !== null}
            >
              {/* DEMO pill badge */}
              <View style={[styles.demoPill, { backgroundColor: `${r.color}22`, borderColor: `${r.color}55` }]}>
                <Text style={[styles.demoPillText, { color: r.color }]}>DEMO</Text>
              </View>

              <View style={[styles.demoCardIcon, { backgroundColor: `${r.color}18` }]}>
                {isLoading ? (
                  <ActivityIndicator size="small" color={r.color} />
                ) : (
                  <Ionicons name={r.icon} size={22} color={r.color} />
                )}
              </View>
              <View style={styles.demoCardText}>
                <Text style={styles.demoCardTitle}>{r.title}</Text>
                <Text style={styles.demoCardSubtitle}>{r.subtitle}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#475569" />
            </Pressable>
          );
        })}
      </View>

      {/* Divider */}
      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>OR</Text>
        <View style={styles.dividerLine} />
      </View>

      {/* Section 2 — Create Account */}
      <Text style={styles.sectionLabel}>CREATE YOUR ACCOUNT</Text>

      <View style={styles.authButtons}>
        <Pressable
          style={({ pressed }) => [
            styles.signupBtn,
            { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={() => router.push("/onboarding/signup" as any)}
        >
          <Ionicons name="person-add-outline" size={16} color="#fff" />
          <Text style={styles.signupBtnText}>Sign Up</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.loginBtn,
            { borderColor: colors.primary, opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={() => router.push("/onboarding/login" as any)}
        >
          <Ionicons name="log-in-outline" size={16} color={colors.primary} />
          <Text style={[styles.loginBtnText, { color: colors.primary }]}>Log In</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 24 },

  hero: { alignItems: "center", marginBottom: 32, paddingTop: 16 },
  logoBox: {
    width: 64, height: 64, borderRadius: 18,
    backgroundColor: "#1e3a5f",
    alignItems: "center", justifyContent: "center",
    marginBottom: 12, borderWidth: 2, borderColor: "#f97316",
  },
  brand: {
    fontSize: 32, fontWeight: "700", fontFamily: "Inter_700Bold",
    color: "#ffffff", letterSpacing: -0.5, marginBottom: 8,
  },
  tagline: {
    fontSize: 15, color: "#94a3b8", textAlign: "center",
    lineHeight: 22, fontFamily: "Inter_400Regular",
  },

  sectionLabel: {
    fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1.3,
    color: "#64748b", marginBottom: 12, textAlign: "center",
  },

  demoCards: { gap: 10, marginBottom: 28 },
  demoCard: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "#1e293b", borderRadius: 14,
    padding: 14, gap: 12, borderWidth: 1, borderColor: "#334155",
  },
  demoPill: {
    position: "absolute", top: 8, right: 8,
    paddingHorizontal: 7, paddingVertical: 2,
    borderRadius: 6, borderWidth: 1,
  },
  demoPillText: { fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  demoCardIcon: {
    width: 42, height: 42, borderRadius: 11,
    alignItems: "center", justifyContent: "center",
  },
  demoCardText: { flex: 1 },
  demoCardTitle: {
    fontSize: 14, fontWeight: "700", fontFamily: "Inter_700Bold",
    color: "#f1f5f9", marginBottom: 2,
  },
  demoCardSubtitle: {
    fontSize: 11, fontFamily: "Inter_400Regular",
    color: "#94a3b8", lineHeight: 15,
  },

  dividerRow: {
    flexDirection: "row", alignItems: "center",
    marginBottom: 24, gap: 12,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: "#334155" },
  dividerText: {
    fontSize: 11, color: "#64748b", fontFamily: "Inter_600SemiBold", letterSpacing: 1,
  },

  authButtons: { flexDirection: "row", gap: 10 },
  signupBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 7, borderRadius: 12, height: 52,
  },
  signupBtnText: {
    color: "#fff", fontSize: 15, fontWeight: "700", fontFamily: "Inter_700Bold",
  },
  loginBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 7, borderRadius: 12, height: 52,
    borderWidth: 1.5, backgroundColor: "transparent",
  },
  loginBtnText: { fontSize: 15, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
});

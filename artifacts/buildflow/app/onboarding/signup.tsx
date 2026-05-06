import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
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
import { useAuth, type UserRole } from "@/context/AuthContext";

const VALID_ROLES: UserRole[] = ["client", "builder", "contractor"];

const ROLE_META: Record<UserRole, { label: string; color: string; icon: "home-outline" | "construct-outline" | "hammer-outline" }> = {
  client:     { label: "Client",     color: "#f97316", icon: "home-outline" },
  builder:    { label: "Builder",    color: "#3b82f6", icon: "construct-outline" },
  contractor: { label: "Contractor", color: "#0ea5e9", icon: "hammer-outline" },
};

interface FieldProps {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: any;
  secureTextEntry?: boolean;
  required?: boolean;
  right?: React.ReactNode;
  roleColor: string;
  colors: ReturnType<typeof useColors>;
}

function Field({
  label, value, onChangeText, placeholder, keyboardType,
  secureTextEntry, required, right, roleColor, colors,
}: FieldProps) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
        {label}
        {required && <Text style={{ color: roleColor }}> *</Text>}
      </Text>
      <View style={[styles.inputContainer, { borderColor: colors.border, backgroundColor: colors.card }]}>
        <TextInput
          style={[styles.input, { color: colors.foreground }]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          autoCapitalize="none"
        />
        {right}
      </View>
    </View>
  );
}

export default function SignupScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signup } = useAuth();
  const params = useLocalSearchParams<{ role?: string; inviteCode?: string }>();

  const paramRole = VALID_ROLES.includes(params.role as UserRole) ? (params.role as UserRole) : null;
  const [selectedRole, setSelectedRole] = useState<UserRole>(paramRole ?? "client");

  const role = paramRole ?? selectedRole;
  const { color: roleColor } = ROLE_META[role];
  const needsCompany = role === "builder" || role === "contractor";

  const [form, setForm] = useState({
    fullName: "", email: "", phone: "", username: "",
    password: "", companyName: "", inviteCode: params.inviteCode ?? "",
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSignup = async () => {
    if (!form.fullName || !form.email || !form.password || !form.username) {
      Alert.alert("Missing fields", "Please fill in all required fields.");
      return;
    }
    setLoading(true);
    try {
      await signup({
        ...form,
        role,
        companyName: needsCompany ? form.companyName : undefined,
      });
      router.replace("/(tabs)");
    } catch (e: any) {
      Alert.alert("Error", e.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={100}
    >
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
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
        <Text style={styles.headerTitle}>Create Account</Text>
        {paramRole && (
          <View style={[styles.roleTag, { backgroundColor: `${roleColor}30`, borderColor: roleColor }]}>
            <Text style={[styles.roleTagText, { color: roleColor }]}>
              {ROLE_META[paramRole].label}
            </Text>
          </View>
        )}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Platform.OS === "web" ? 100 : insets.bottom + 40 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Role section */}
        {paramRole ? (
          /* Locked role note */
          <View style={[styles.lockedRoleBox, { backgroundColor: `${roleColor}12`, borderColor: `${roleColor}30` }]}>
            <Ionicons name={ROLE_META[paramRole].icon} size={16} color={roleColor} />
            <Text style={[styles.lockedRoleText, { color: roleColor }]}>
              Signing up as{" "}
              <Text style={{ fontFamily: "Inter_700Bold" }}>{ROLE_META[paramRole].label}</Text>
            </Text>
          </View>
        ) : (
          /* Role selector */
          <View style={styles.roleSelectorSection}>
            <Text style={[styles.roleSelectorLabel, { color: colors.mutedForeground }]}>
              I am a...
            </Text>
            <View style={styles.rolePills}>
              {VALID_ROLES.map((r) => {
                const meta = ROLE_META[r];
                const active = selectedRole === r;
                return (
                  <Pressable
                    key={r}
                    style={[
                      styles.rolePill,
                      {
                        backgroundColor: active ? `${meta.color}22` : colors.card,
                        borderColor: active ? meta.color : colors.border,
                      },
                    ]}
                    onPress={() => setSelectedRole(r)}
                  >
                    <Ionicons name={meta.icon} size={14} color={active ? meta.color : colors.mutedForeground} />
                    <Text
                      style={[
                        styles.rolePillText,
                        { color: active ? meta.color : colors.mutedForeground },
                      ]}
                    >
                      {meta.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        <Field
          label="Full Name" value={form.fullName}
          onChangeText={(v) => setForm((f) => ({ ...f, fullName: v }))}
          placeholder="Jane Smith" required roleColor={roleColor} colors={colors}
        />
        <Field
          label="Email Address" value={form.email}
          onChangeText={(v) => setForm((f) => ({ ...f, email: v }))}
          placeholder="jane@example.com" keyboardType="email-address"
          required roleColor={roleColor} colors={colors}
        />
        <Field
          label="Phone Number" value={form.phone}
          onChangeText={(v) => setForm((f) => ({ ...f, phone: v }))}
          placeholder="+1 555-0100" keyboardType="phone-pad"
          roleColor={roleColor} colors={colors}
        />
        <Field
          label="Username" value={form.username}
          onChangeText={(v) => setForm((f) => ({ ...f, username: v }))}
          placeholder="janesmith" required roleColor={roleColor} colors={colors}
        />
        <Field
          label="Password" value={form.password}
          onChangeText={(v) => setForm((f) => ({ ...f, password: v }))}
          placeholder="Create a strong password"
          secureTextEntry={!showPassword} required roleColor={roleColor} colors={colors}
          right={
            <Pressable onPress={() => setShowPassword((s) => !s)}>
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={18} color={colors.mutedForeground}
              />
            </Pressable>
          }
        />
        {needsCompany && (
          <Field
            label="Company Name" value={form.companyName}
            onChangeText={(v) => setForm((f) => ({ ...f, companyName: v }))}
            placeholder="Your company name" roleColor={roleColor} colors={colors}
          />
        )}
        <Field
          label="Invite / Project Code (optional)" value={form.inviteCode}
          onChangeText={(v) => setForm((f) => ({ ...f, inviteCode: v }))}
          placeholder="e.g. E5DNZJEZ" roleColor={roleColor} colors={colors}
        />

        <Pressable
          style={({ pressed }) => [
            styles.submitBtn,
            { backgroundColor: roleColor, opacity: pressed || loading ? 0.85 : 1 },
          ]}
          onPress={handleSignup}
          disabled={loading}
        >
          <Text style={styles.submitBtnText}>
            {loading ? "Creating account..." : "Create Account"}
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.loginLink, { opacity: pressed ? 0.7 : 1 }]}
          onPress={() => router.replace("/onboarding/login")}
        >
          <Text style={[styles.loginLinkText, { color: colors.mutedForeground }]}>
            Already have an account?{" "}
            <Text style={{ color: roleColor, fontFamily: "Inter_600SemiBold" }}>Sign In</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20, paddingBottom: 20,
    flexDirection: "row", alignItems: "center", gap: 12,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: "#1e293b", alignItems: "center", justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18, fontWeight: "700", fontFamily: "Inter_700Bold",
    color: "#ffffff", flex: 1,
  },
  roleTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, borderWidth: 1 },
  roleTagText: { fontSize: 12, fontWeight: "600", fontFamily: "Inter_600SemiBold" },

  scroll: { flex: 1 },
  scrollContent: { padding: 20, gap: 4 },

  lockedRoleBox: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderRadius: 10, borderWidth: 1,
    paddingHorizontal: 14, paddingVertical: 10, marginBottom: 16,
  },
  lockedRoleText: { fontSize: 13, fontFamily: "Inter_500Medium" },

  roleSelectorSection: { marginBottom: 16 },
  roleSelectorLabel: {
    fontSize: 13, fontFamily: "Inter_500Medium", marginBottom: 10,
  },
  rolePills: { flexDirection: "row", gap: 8 },
  rolePill: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 5, paddingVertical: 10, borderRadius: 10, borderWidth: 1.5,
  },
  rolePillText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },

  fieldGroup: { marginBottom: 14 },
  fieldLabel: { fontSize: 13, fontWeight: "500", fontFamily: "Inter_500Medium", marginBottom: 6 },
  inputContainer: {
    flexDirection: "row", alignItems: "center",
    borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, height: 48,
  },
  input: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  submitBtn: {
    borderRadius: 12, height: 52, alignItems: "center", justifyContent: "center",
    marginTop: 8, marginBottom: 16,
  },
  submitBtnText: { color: "#fff", fontSize: 16, fontWeight: "700", fontFamily: "Inter_700Bold" },
  loginLink: { alignItems: "center" },
  loginLinkText: { fontSize: 14, fontFamily: "Inter_400Regular" },
});

import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAuth, isDemoUser, type UserRole } from "@/context/AuthContext";

const ROLES: { role: UserRole; label: string; color: string }[] = [
  { role: "client",     label: "Client",     color: "#f97316" },
  { role: "builder",    label: "Builder",    color: "#3b82f6" },
  { role: "contractor", label: "Contractor", color: "#0ea5e9" },
];

export function DevRoleSwitcher() {
  const { user, loginAsDemo } = useAuth();
  const [expanded, setExpanded] = useState(false);

  // Only show in development AND only for demo sessions — never for real users
  if (!__DEV__) return null;
  if (!isDemoUser(user)) return null;

  return (
    <View style={[styles.container, { pointerEvents: "box-none" }]}>
      {expanded && (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>DEV · Switch Role</Text>
          <View style={styles.roleRow}>
            {ROLES.map((r) => (
              <Pressable
                key={r.role}
                style={({ pressed }) => [
                  styles.roleBtn,
                  {
                    backgroundColor: user?.role === r.role ? r.color : "#1e293b",
                    borderColor: r.color,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
                onPress={async () => {
                  await loginAsDemo(r.role);
                  setExpanded(false);
                }}
              >
                <Text
                  style={[
                    styles.roleBtnText,
                    { color: user?.role === r.role ? "#fff" : r.color },
                  ]}
                >
                  {r.label}
                </Text>
                {user?.role === r.role && (
                  <Feather name="check" size={11} color="#fff" />
                )}
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <Pressable
        style={({ pressed }) => [styles.fab, { opacity: pressed ? 0.85 : 1 }]}
        onPress={() => setExpanded((v) => !v)}
      >
        <Text style={styles.fabIcon}>{expanded ? "✕" : "🛠"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: Platform.OS === "web" ? 100 : 90,
    right: 16,
    alignItems: "flex-end",
    zIndex: 9999,
  },
  fab: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#0f172a",
    borderWidth: 1.5,
    borderColor: "#334155",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  fabIcon: { fontSize: 18 },
  panel: {
    backgroundColor: "#0f172a",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#334155",
    padding: 12,
    gap: 10,
    minWidth: 220,
  },
  panelTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: "#64748b",
    letterSpacing: 0.5,
  },
  roleRow: { flexDirection: "row", gap: 6 },
  roleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 8,
    borderWidth: 1.5,
  },
  roleBtnText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
});

import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSubscription } from "@/context/SubscriptionContext";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, safeJson } from "@/lib/api";

export function SubscriptionBanner() {
  const { user } = useAuth();
  const { subscription, refetch } = useSubscription();
  const [loading, setLoading] = useState(false);

  if (!user || user.role === "client") return null;
  if (!subscription) return null;
  if (subscription.status !== "past_due" && subscription.status !== "cancelled") return null;

  const isPastDue = subscription.status === "past_due";

  async function openPortal() {
    setLoading(true);
    try {
      const res = await apiFetch("/subscriptions/create-portal-session", { method: "POST" });
      if (!res.ok) throw new Error("Failed");
      const data = await safeJson<{ url: string }>(res);
      if (Platform.OS === "web") {
        window.open(data.url, "_blank");
      } else {
        const { Linking } = await import("react-native");
        await Linking.openURL(data.url);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }

  async function openPaywall() {
    if (Platform.OS === "web") {
      window.location.href = "/(tabs)/profile";
    }
  }

  return (
    <View style={styles.banner}>
      <Ionicons name="alert-circle-outline" size={16} color="#92400e" />
      <Text style={styles.text}>
        {isPastDue
          ? "Payment overdue — your account is in read-only mode."
          : "Your subscription has ended."}
      </Text>
      <Pressable
        onPress={isPastDue ? openPortal : openPaywall}
        style={({ pressed }) => [styles.link, { opacity: pressed ? 0.7 : 1 }]}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#92400e" />
        ) : (
          <Text style={styles.linkText}>
            {isPastDue ? "Update Payment →" : "Resubscribe →"}
          </Text>
        )}
      </Pressable>
      <Pressable onPress={refetch} hitSlop={8} style={{ marginLeft: 4 }}>
        <Ionicons name="refresh-outline" size={14} color="#92400e" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fef3c7",
    paddingVertical: 8,
    paddingHorizontal: 14,
    gap: 6,
    flexWrap: "wrap",
  },
  text: {
    flex: 1,
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: "#92400e",
    minWidth: 120,
  },
  link: {
    flexDirection: "row",
    alignItems: "center",
  },
  linkText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    color: "#92400e",
    textDecorationLine: "underline",
  },
});

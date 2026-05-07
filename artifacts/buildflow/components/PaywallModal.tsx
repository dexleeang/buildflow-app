import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useSubscription } from "@/context/SubscriptionContext";
import { apiFetch, safeJson } from "@/lib/api";

interface Props {
  visible: boolean;
  onClose: () => void;
  onSubscribed?: () => void;
  variant?: "builder" | "contractor" | "rfp_addon";
}

const BUILDER_FEATURES = [
  "Unlimited projects",
  "Client portals & approvals",
  "AI-powered proposals",
  "RFP system & contractor bidding",
  "Invoice management",
  "Daily photo updates",
  "E-signatures",
  "Full audit trail",
];

const CONTRACTOR_FEATURES = [
  "Create unlimited projects",
  "Invite clients and send proposals",
  "Full invoice management",
  "Daily update feed",
  "Calendar and scheduling",
];

export function PaywallModal({ visible, onClose, onSubscribed, variant }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { refetch } = useSubscription();
  const [loading, setLoading] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);

  const isRFPAddon = variant === "rfp_addon";
  const isContractor = (variant === "contractor") || (user?.role === "contractor" && !isRFPAddon);
  const isBuilder = !isContractor && !isRFPAddon;

  const title = isRFPAddon
    ? "Unlock RFP & Subcontractors"
    : isContractor
    ? "Start your own project"
    : "Grow your business with BuildFlow";

  const description = isRFPAddon
    ? "Post RFPs, hire subcontractors, and get competitive bids — all from within your project."
    : isContractor
    ? "Create and manage your own projects with full admin rights. Invite clients, send proposals, manage invoices, and track progress — all in one place."
    : "Everything you need to run your construction business. Manage clients, contractors, finances, and documentation in one professional platform.";

  const price = isRFPAddon ? "$199 one-time" : isContractor ? "$299/month — cancel anytime" : "$499/month — cancel anytime";
  const priceLabel = isRFPAddon ? "Unlock — $199" : isContractor ? "Subscribe — $299/month" : "Subscribe — $499/month";
  const tier = isRFPAddon ? "contractor_pro_upgrade" : isContractor ? "contractor_basic" : "builder";
  const features = isContractor ? CONTRACTOR_FEATURES : BUILDER_FEATURES;

  async function handleSubscribe() {
    setLoading(true);
    try {
      const res = await apiFetch("/subscriptions/create-checkout", {
        method: "POST",
        body: JSON.stringify({ tier }),
      });
      if (!res.ok) {
        const err = await safeJson<{ error?: string }>(res);
        throw new Error(err.error ?? "Failed to create checkout session");
      }
      const data = await safeJson<{ checkoutUrl: string }>(res);
      if (Platform.OS === "web") {
        window.open(data.checkoutUrl, "_blank");
      } else {
        const { Linking } = await import("react-native");
        await Linking.openURL(data.checkoutUrl);
      }
    } catch (e) {
      const { Alert } = await import("react-native");
      const msg = e instanceof Error ? e.message : "Something went wrong";
      Alert.alert("Error", msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleAlreadySubscribed() {
    setCheckingStatus(true);
    try {
      await refetch();
      onSubscribed?.();
      onClose();
    } catch {
      // silent
    } finally {
      setCheckingStatus(false);
    }
  }

  const paddingTop = Platform.OS === "web" ? insets.top + 67 : insets.top + 16;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[s.container, { backgroundColor: colors.background }]}>
        <View style={[s.header, { backgroundColor: colors.navBackground, paddingTop: paddingTop + 8 }]}>
          <Pressable onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={22} color={colors.mutedForeground} />
          </Pressable>
          <Text style={[s.headerTitle, { color: colors.foreground }]}>
            {isRFPAddon ? "RFP Add-on" : "Subscription"}
          </Text>
          <View style={{ width: 22 }} />
        </View>

        <ScrollView
          style={s.scroll}
          contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 100 }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Icon */}
          <View style={[s.iconBox, { backgroundColor: "#f9731615" }]}>
            <Ionicons name={isRFPAddon ? "hammer-outline" : "briefcase-outline"} size={36} color="#f97316" />
          </View>

          <Text style={[s.title, { color: colors.foreground }]}>{title}</Text>
          <Text style={[s.description, { color: colors.mutedForeground }]}>{description}</Text>

          {/* Price badge */}
          <View style={[s.priceBadge, { backgroundColor: "#f9731615", borderColor: "#f97316" }]}>
            <Text style={s.priceText}>{price}</Text>
          </View>

          {/* Features */}
          <View style={[s.featuresBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {features.map((f) => (
              <View key={f} style={s.featureRow}>
                <Ionicons name="checkmark-circle" size={16} color="#22c55e" />
                <Text style={[s.featureText, { color: colors.foreground }]}>{f}</Text>
              </View>
            ))}
          </View>

          {/* RFP add-on for contractors */}
          {isContractor && !isRFPAddon && (
            <View style={[s.addonBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={s.addonHeader}>
                <Ionicons name="hammer-outline" size={18} color="#f97316" />
                <Text style={[s.addonTitle, { color: colors.foreground }]}>Unlock RFP & Subcontractors</Text>
              </View>
              <Text style={[s.addonPrice, { color: "#f97316" }]}>$199 one-time</Text>
              <Text style={[s.addonDesc, { color: colors.mutedForeground }]}>
                Post RFPs · Hire subcontractors · Full builder-level tools
              </Text>
            </View>
          )}

          {/* Subscribe button */}
          <Pressable
            onPress={handleSubscribe}
            disabled={loading}
            style={({ pressed }) => [s.primaryBtn, { opacity: loading || pressed ? 0.85 : 1 }]}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={s.primaryBtnText}>{priceLabel}</Text>
            )}
          </Pressable>

          {/* Already subscribed */}
          {!isRFPAddon && (
            <Pressable
              onPress={handleAlreadySubscribed}
              disabled={checkingStatus}
              style={({ pressed }) => [s.ghostBtn, { opacity: pressed ? 0.7 : 1 }]}
            >
              {checkingStatus ? (
                <ActivityIndicator size="small" color="#f97316" />
              ) : (
                <Text style={[s.ghostBtnText, { color: colors.mutedForeground }]}>Already subscribed?</Text>
              )}
            </Pressable>
          )}

          <Pressable
            onPress={onClose}
            style={({ pressed }) => [s.cancelBtn, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={[s.cancelBtnText, { color: colors.mutedForeground }]}>Cancel</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  headerTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  scroll: { flex: 1 },
  content: { padding: 24, alignItems: "center" },
  iconBox: {
    width: 72, height: 72, borderRadius: 36,
    alignItems: "center", justifyContent: "center", marginBottom: 16,
  },
  title: { fontSize: 22, fontFamily: "Inter_700Bold", textAlign: "center", marginBottom: 12 },
  description: {
    fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center",
    lineHeight: 21, marginBottom: 20,
  },
  priceBadge: {
    borderWidth: 1, borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 6, marginBottom: 20,
  },
  priceText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#f97316" },
  featuresBox: {
    alignSelf: "stretch", borderWidth: 1, borderRadius: 14,
    padding: 16, gap: 12, marginBottom: 16,
  },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  featureText: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1 },
  addonBox: {
    alignSelf: "stretch", borderWidth: 1, borderRadius: 14,
    padding: 14, marginBottom: 20, gap: 4,
  },
  addonHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 2 },
  addonTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  addonPrice: { fontSize: 13, fontFamily: "Inter_700Bold" },
  addonDesc: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  primaryBtn: {
    alignSelf: "stretch", backgroundColor: "#f97316",
    borderRadius: 14, paddingVertical: 16,
    alignItems: "center", marginBottom: 12,
  },
  primaryBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
  ghostBtn: { paddingVertical: 10, alignItems: "center", marginBottom: 8 },
  ghostBtnText: { fontSize: 14, fontFamily: "Inter_400Regular", textDecorationLine: "underline" },
  cancelBtn: {
    alignSelf: "stretch", borderWidth: 1, borderRadius: 14,
    paddingVertical: 14, alignItems: "center",
  },
  cancelBtnText: { fontSize: 15, fontFamily: "Inter_500Medium" },
});

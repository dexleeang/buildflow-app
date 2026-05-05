import React, { useEffect, useState } from "react";
import {
  Dimensions,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColors } from "@/hooks/useColors";

const ONBOARDED_KEY = "@buildflow_onboarded_v1";
const { width: SCREEN_W } = Dimensions.get("window");

type Role = "builder" | "contractor" | "client";
type IconName = "business-outline" | "receipt-outline" | "people-outline" | "calendar-outline" | "chatbubble-outline" | "document-text-outline" | "checkmark-circle-outline" | "notifications-outline" | "card-outline";

interface Slide {
  icon: IconName;
  iconColor: string;
  title: string;
  body: string;
}

const SLIDES: Record<Role, Slide[]> = {
  builder: [
    {
      icon: "business-outline",
      iconColor: "#1e3a5f",
      title: "Welcome to BuildFlow",
      body: "Manage every project in one place — from pre-construction all the way to move-in day.",
    },
    {
      icon: "people-outline",
      iconColor: "#f97316",
      title: "Invite Your Team",
      body: "Add clients and contractors with a single invite code. Everyone stays in sync — messages, approvals, and daily updates in one feed.",
    },
    {
      icon: "receipt-outline",
      iconColor: "#22c55e",
      title: "Quotes, Approvals & Invoices",
      body: "Generate professional quotes, collect digital signatures, and send invoices — all without leaving the app.",
    },
  ],
  contractor: [
    {
      icon: "calendar-outline",
      iconColor: "#0ea5e9",
      title: "Welcome to BuildFlow",
      body: "Your schedule, communications, and site updates — all in one place.",
    },
    {
      icon: "chatbubble-outline",
      iconColor: "#f97316",
      title: "Stay Connected",
      body: "Get notified when the builder posts updates or sends a message. Reply directly from the app — no phone tag.",
    },
    {
      icon: "document-text-outline",
      iconColor: "#22c55e",
      title: "Join Projects with a Code",
      body: "Your builder will give you an invite code. Enter it in Settings → Redeem Invite to join a project instantly.",
    },
  ],
  client: [
    {
      icon: "notifications-outline",
      iconColor: "#f97316",
      title: "Welcome to BuildFlow",
      body: "Watch your home or project come to life with real-time photo updates and progress tracking.",
    },
    {
      icon: "checkmark-circle-outline",
      iconColor: "#22c55e",
      title: "Approve Changes Instantly",
      body: "No more waiting for paperwork. Review and digitally sign change orders and quotes directly from your phone.",
    },
    {
      icon: "card-outline",
      iconColor: "#1e3a5f",
      title: "Pay Invoices Securely",
      body: "Pay your builder directly in the app. Your payment history is always available under Finance.",
    },
  ],
};

interface Props {
  role: Role;
  onDismiss: () => void;
}

export function WalkthroughModal({ role, onDismiss }: Props) {
  const colors = useColors();
  const [visible, setVisible] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem(ONBOARDED_KEY).then((v) => {
      if (!v) setVisible(true);
    });
  }, []);

  async function finish() {
    await AsyncStorage.setItem(ONBOARDED_KEY, "1");
    setVisible(false);
    onDismiss();
  }

  const slides = SLIDES[role] ?? SLIDES.builder;
  const slide = slides[slideIndex];
  const isLast = slideIndex === slides.length - 1;

  if (!visible || !slide) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={finish}>
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: colors.navBackground }]}>
          {/* Icon */}
          <View style={[styles.iconBox, { backgroundColor: `${slide.iconColor}18` }]}>
            <Ionicons name={slide.icon} size={52} color={slide.iconColor} />
          </View>

          {/* Content */}
          <Text style={[styles.title, { color: colors.foreground }]}>{slide.title}</Text>
          <Text style={[styles.body, { color: colors.mutedForeground }]}>{slide.body}</Text>

          {/* Dots */}
          <View style={styles.dots}>
            {slides.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  { backgroundColor: i === slideIndex ? "#f97316" : colors.muted, width: i === slideIndex ? 20 : 8 },
                ]}
              />
            ))}
          </View>

          {/* Buttons */}
          <View style={styles.btnRow}>
            {slideIndex > 0 && (
              <Pressable
                style={({ pressed }) => [styles.btnSecondary, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
                onPress={() => setSlideIndex((i) => i - 1)}
              >
                <Ionicons name="arrow-back" size={16} color={colors.mutedForeground} />
              </Pressable>
            )}
            <Pressable
              style={({ pressed }) => [styles.btnPrimary, { opacity: pressed ? 0.85 : 1, flex: 1 }]}
              onPress={() => (isLast ? finish() : setSlideIndex((i) => i + 1))}
            >
              <Text style={styles.btnPrimaryText}>{isLast ? "Get Started" : "Next"}</Text>
              <Ionicons name={isLast ? "checkmark" : "arrow-forward"} size={16} color="#fff" />
            </Pressable>
          </View>

          <Pressable onPress={finish} hitSlop={12}>
            <Text style={[styles.skip, { color: colors.mutedForeground }]}>Skip</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    borderRadius: 24,
    padding: 28,
    width: Math.min(SCREEN_W - 48, 400),
    alignItems: "center",
    gap: 12,
  },
  iconBox: {
    width: 96,
    height: 96,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  title: { fontSize: 22, fontWeight: "700", fontFamily: "Inter_700Bold", textAlign: "center" },
  body: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 22, textAlign: "center", marginBottom: 8 },
  dots: { flexDirection: "row", gap: 6, alignItems: "center", marginVertical: 8 },
  dot: { height: 8, borderRadius: 4 },
  btnRow: { flexDirection: "row", gap: 10, width: "100%" },
  btnPrimary: {
    backgroundColor: "#f97316",
    borderRadius: 14,
    paddingVertical: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  btnPrimaryText: { color: "#fff", fontSize: 15, fontWeight: "700", fontFamily: "Inter_700Bold" },
  btnSecondary: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  skip: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 4 },
});

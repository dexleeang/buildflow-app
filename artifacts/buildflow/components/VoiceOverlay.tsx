import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useVoiceAssistant } from "@/context/VoiceAssistantContext";
import { useColors } from "@/hooks/useColors";

function ListeningBanner() {
  const { phase } = useVoiceAssistant();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const dotAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const translateAnim = useRef(new Animated.Value(-16)).current;

  const visible = phase === "listening" || phase === "processing";

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateAnim, {
          toValue: 0,
          useNativeDriver: false,
          tension: 60,
          friction: 10,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: false,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateAnim, {
          toValue: -16,
          duration: 180,
          useNativeDriver: false,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: false,
        }),
      ]).start();
    }
  }, [visible, translateAnim, opacityAnim]);

  useEffect(() => {
    if (phase === "listening") {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(dotAnim, { toValue: 1, duration: 600, useNativeDriver: false, easing: Easing.inOut(Easing.ease) }),
          Animated.timing(dotAnim, { toValue: 0, duration: 600, useNativeDriver: false, easing: Easing.inOut(Easing.ease) }),
        ])
      );
      loop.start();
      return () => loop.stop();
    }
  }, [phase, dotAnim]);

  const topOffset = Platform.OS === "web"
    ? insets.top + 67 + 56
    : insets.top + 56;

  const label = phase === "processing" ? "Thinking..." : "Listening...";

  return (
    <Animated.View
      style={[
        styles.bannerWrap,
        { top: topOffset, opacity: opacityAnim, transform: [{ translateY: translateAnim }], pointerEvents: "none" },
      ]}
    >
      <View style={[styles.banner, { backgroundColor: colors.navBackground, borderColor: colors.border }]}>
        <Animated.View
          style={[
            styles.dot,
            {
              opacity: phase === "listening"
                ? dotAnim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] })
                : 1,
            },
          ]}
        />
        <Text style={[styles.bannerText, { color: colors.mutedForeground }]}>{label}</Text>
      </View>
    </Animated.View>
  );
}

function ConfirmCard() {
  const { phase, result, handleConfirm, handleCancel, handleRetry } = useVoiceAssistant();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const slideAnim = useRef(new Animated.Value(400)).current;

  const visible = phase === "confirming" || phase === "unknown_result";

  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: false,
        tension: 55,
        friction: 10,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 400,
        duration: 250,
        useNativeDriver: false,
      }).start();
    }
  }, [visible, slideAnim]);

  if (!visible && !result) return null;

  const intentIcon = (): string => {
    if (!result) return "help-circle-outline";
    switch (result.intent) {
      case "calendar": return "calendar-outline";
      case "update": return "camera-outline";
      case "approval": return "checkmark-circle-outline";
      default: return "help-circle-outline";
    }
  };

  const isUnknown = phase === "unknown_result";
  const isLowConfidence = result?.confidence === "low" && !isUnknown;

  const bottomPad = Platform.OS === "web" ? 120 : insets.bottom + 90;

  return (
    <Animated.View
      style={[
        styles.cardWrap,
        { bottom: bottomPad, transform: [{ translateY: slideAnim }] },
      ]}
    >
      {isLowConfidence && (
        <View style={styles.lowConfidenceBanner}>
          <Ionicons name="alert-circle-outline" size={14} color="#f59e0b" style={{ marginRight: 6 }} />
          <Text style={styles.lowConfidenceText}>
            Not sure I got that right — check before confirming
          </Text>
        </View>
      )}

      <View style={[styles.card, { backgroundColor: colors.navBackground, borderColor: colors.border }]}>
        <View style={styles.cardHeader}>
          <View style={[styles.iconCircle, { backgroundColor: isUnknown ? "#1e293b" : "#f9731622" }]}>
            <Ionicons name={intentIcon() as any} size={28} color={isUnknown ? colors.mutedForeground : "#f97316"} />
          </View>
        </View>

        {isUnknown ? (
          <>
            <Text style={[styles.cardMessage, { color: colors.foreground }]}>
              I didn't catch that — try again
            </Text>
            <View style={styles.examplesBox}>
              <Text style={[styles.exampleLabel, { color: colors.mutedForeground }]}>Try saying:</Text>
              <Text style={[styles.example, { color: colors.mutedForeground }]}>
                "Schedule a concrete inspection for Friday"
              </Text>
              <Text style={[styles.example, { color: colors.mutedForeground }]}>
                "Post an update, framing is complete"
              </Text>
              <Text style={[styles.example, { color: colors.mutedForeground }]}>
                "Send a change order for $800 extra electrical work"
              </Text>
            </View>
            <Pressable
              style={[styles.confirmBtn, { backgroundColor: "#f97316" }]}
              onPress={handleRetry}
            >
              <Ionicons name="mic-outline" size={16} color="#fff" style={{ marginRight: 6 }} />
              <Text style={styles.confirmBtnText}>Try Again</Text>
            </Pressable>
            <Pressable style={[styles.cancelBtn, { borderColor: colors.border }]} onPress={handleCancel}>
              <Text style={[styles.cancelBtnText, { color: colors.mutedForeground }]}>Cancel</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={[styles.cardMessage, { color: colors.foreground }]}>
              {result?.confirmationMessage}
            </Text>
            {result?.transcript ? (
              <Text style={[styles.transcript, { color: colors.mutedForeground }]}>
                "{result.transcript}"
              </Text>
            ) : null}
            <Pressable
              style={[styles.confirmBtn, { backgroundColor: "#22c55e" }]}
              onPress={handleConfirm}
            >
              <Ionicons name="checkmark" size={16} color="#fff" style={{ marginRight: 6 }} />
              <Text style={styles.confirmBtnText}>Confirm</Text>
            </Pressable>
            <Pressable style={[styles.cancelBtn, { borderColor: colors.border }]} onPress={handleCancel}>
              <Text style={[styles.cancelBtnText, { color: colors.mutedForeground }]}>Cancel</Text>
            </Pressable>
          </>
        )}
      </View>
    </Animated.View>
  );
}

export function VoiceOverlay() {
  return (
    <>
      <ListeningBanner />
      <ConfirmCard />
    </>
  );
}

const styles = StyleSheet.create({
  bannerWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 200,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 8,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#f97316",
  },
  bannerText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  cardWrap: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 300,
  },
  lowConfidenceBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f59e0b22",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#f59e0b44",
  },
  lowConfidenceText: {
    color: "#f59e0b",
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    flex: 1,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  cardHeader: {
    alignItems: "center",
    marginBottom: 16,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  cardMessage: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
    marginBottom: 8,
    lineHeight: 26,
  },
  transcript: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginBottom: 20,
    fontStyle: "italic",
  },
  examplesBox: {
    marginBottom: 20,
    gap: 4,
  },
  exampleLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    marginBottom: 4,
  },
  example: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    fontStyle: "italic",
  },
  confirmBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    paddingVertical: 14,
    marginBottom: 10,
  },
  confirmBtnText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  cancelBtn: {
    borderRadius: 10,
    paddingVertical: 12,
    borderWidth: 1,
    alignItems: "center",
  },
  cancelBtnText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
});

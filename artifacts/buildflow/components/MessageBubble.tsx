import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { Message } from "@/context/AppDataContext";

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
}

export function MessageBubble({ message, isOwn }: MessageBubbleProps) {
  const colors = useColors();

  const roleColor: Record<string, string> = {
    builder: "#1e3a5f",
    contractor: "#0ea5e9",
    client: "#f97316",
  };

  const formatTime = (ts: string) => {
    const d = new Date(ts);
    return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  };

  if (isOwn) {
    return (
      <View style={styles.ownWrapper}>
        <View
          style={[
            styles.bubble,
            styles.ownBubble,
            { backgroundColor: colors.primary },
          ]}
        >
          <Text style={[styles.text, { color: "#fff" }]}>{message.content}</Text>
        </View>
        <Text style={[styles.time, { color: colors.mutedForeground }]}>
          {formatTime(message.timestamp)}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.otherWrapper}>
      <View
        style={[
          styles.avatar,
          { backgroundColor: roleColor[message.senderRole] || colors.secondary },
        ]}
      >
        <Text style={styles.avatarText}>
          {message.senderName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
        </Text>
      </View>
      <View style={styles.otherContent}>
        <View style={styles.senderRow}>
          <Text
            style={[styles.senderName, { color: roleColor[message.senderRole] || colors.foreground }]}
          >
            {message.senderName}
          </Text>
          <Text style={[styles.senderRole, { color: colors.mutedForeground }]}>
            {" · "}
            {message.senderRole.charAt(0).toUpperCase() + message.senderRole.slice(1)}
          </Text>
        </View>
        <View
          style={[
            styles.bubble,
            styles.otherBubble,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.text, { color: colors.foreground }]}>
            {message.content}
          </Text>
        </View>
        <Text style={[styles.time, { color: colors.mutedForeground }]}>
          {formatTime(message.timestamp)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ownWrapper: {
    alignItems: "flex-end",
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  otherWrapper: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 18,
  },
  avatarText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  otherContent: {
    flex: 1,
  },
  senderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
    paddingLeft: 4,
  },
  senderName: {
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  senderRole: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  bubble: {
    maxWidth: "85%",
    padding: 12,
    borderRadius: 16,
  },
  ownBubble: {
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    borderWidth: 1,
    borderTopLeftRadius: 4,
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: "Inter_400Regular",
  },
  time: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginTop: 3,
    paddingHorizontal: 4,
  },
});

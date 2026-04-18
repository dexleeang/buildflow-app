import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

type StatusVariant =
  | "active"
  | "planning"
  | "on_hold"
  | "completed"
  | "pending"
  | "approved"
  | "rejected"
  | "draft"
  | "sent"
  | "paid"
  | "overdue"
  | "partial"
  | "upcoming"
  | "in_progress"
  | "delayed"
  | "submitted"
  | "revised"
  | "framing"
  | "interior"
  | "success"
  | "warning"
  | "info";

interface StatusBadgeProps {
  status: string;
  size?: "sm" | "md";
}

function getStatusConfig(status: string) {
  const map: Record<string, { label: string; colorKey: string }> = {
    active: { label: "Active", colorKey: "success" },
    planning: { label: "Planning", colorKey: "info" },
    on_hold: { label: "On Hold", colorKey: "warning" },
    completed: { label: "Completed", colorKey: "muted" },
    pending: { label: "Pending", colorKey: "warning" },
    approved: { label: "Approved", colorKey: "success" },
    rejected: { label: "Rejected", colorKey: "destructive" },
    draft: { label: "Draft", colorKey: "muted" },
    sent: { label: "Sent", colorKey: "info" },
    paid: { label: "Paid", colorKey: "success" },
    overdue: { label: "Overdue", colorKey: "destructive" },
    partial: { label: "Partial", colorKey: "warning" },
    upcoming: { label: "Upcoming", colorKey: "info" },
    in_progress: { label: "In Progress", colorKey: "primary" },
    delayed: { label: "Delayed", colorKey: "destructive" },
    submitted: { label: "Submitted", colorKey: "info" },
    revised: { label: "Revised", colorKey: "warning" },
  };
  return (
    map[status.toLowerCase()] || {
      label: status,
      colorKey: "muted",
    }
  );
}

export function StatusBadge({ status, size = "md" }: StatusBadgeProps) {
  const colors = useColors();
  const config = getStatusConfig(status);

  const colorMap: Record<string, { bg: string; text: string }> = {
    success: { bg: "#dcfce7", text: "#16a34a" },
    info: { bg: "#dbeafe", text: "#2563eb" },
    warning: { bg: "#fef3c7", text: "#d97706" },
    destructive: { bg: "#fee2e2", text: "#dc2626" },
    muted: { bg: colors.muted, text: colors.mutedForeground },
    primary: { bg: "#fff7ed", text: colors.primary },
  };

  const colorStyle = colorMap[config.colorKey] || colorMap.muted;

  return (
    <View
      style={[
        styles.badge,
        size === "sm" && styles.badgeSm,
        { backgroundColor: colorStyle.bg },
      ]}
    >
      <Text
        style={[
          styles.text,
          size === "sm" && styles.textSm,
          { color: colorStyle.text },
        ]}
      >
        {config.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: "flex-start",
  },
  badgeSm: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  text: {
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  textSm: {
    fontSize: 11,
  },
});

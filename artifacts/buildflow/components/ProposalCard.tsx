import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { Proposal, ProposalStatus } from "@/context/AppDataContext";

const STATUS_CONFIG: Record<ProposalStatus, { label: string; color: string; icon: string }> = {
  draft:             { label: "Draft",             color: "#64748b", icon: "create-outline" },
  sent:              { label: "Awaiting Review",   color: "#f97316", icon: "time-outline" },
  accepted:          { label: "Accepted",          color: "#22c55e", icon: "checkmark-circle" },
  declined:          { label: "Declined",          color: "#ef4444", icon: "close-circle-outline" },
  changes_requested: { label: "Changes Requested", color: "#f59e0b", icon: "chatbubble-outline" },
};

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

interface Props {
  proposal: Proposal;
  onPress?: () => void;
  viewerRole: "builder" | "contractor" | "client";
}

export function ProposalCard({ proposal, onPress, viewerRole }: Props) {
  const colors = useColors();
  const config = STATUS_CONFIG[proposal.status];

  const expiryDate = proposal.sentAt
    ? new Date(new Date(proposal.sentAt).getTime() + proposal.validDays * 24 * 60 * 60 * 1000)
    : null;
  const isExpired = expiryDate ? expiryDate < new Date() : false;

  const isNew = proposal.status === "sent" && viewerRole === "client";

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: isNew ? "#f97316" : colors.border,
          borderWidth: isNew ? 1.5 : 1,
          opacity: pressed ? 0.92 : 1,
        },
      ]}
      onPress={onPress}
    >
      {isNew && (
        <View style={[styles.newBanner, { backgroundColor: "#f9731618" }]}>
          <Ionicons name="sparkles" size={12} color="#f97316" />
          <Text style={[styles.newBannerText, { color: "#f97316" }]}>New Proposal</Text>
        </View>
      )}

      <View style={styles.top}>
        <View style={styles.topLeft}>
          <Text style={[styles.address, { color: colors.foreground }]} numberOfLines={1}>
            {proposal.projectAddress}
          </Text>
          {viewerRole !== "client" && (
            <Text style={[styles.client, { color: colors.mutedForeground }]} numberOfLines={1}>
              To: {proposal.recipientClientName}
            </Text>
          )}
          {viewerRole === "client" && (
            <Text style={[styles.client, { color: colors.mutedForeground }]} numberOfLines={1}>
              From: {proposal.senderName}
            </Text>
          )}
        </View>
        <Text style={[styles.total, { color: colors.foreground }]}>{fmt(proposal.total)}</Text>
      </View>

      <View style={styles.bottom}>
        <View style={[styles.statusChip, { backgroundColor: `${config.color}18` }]}>
          <Ionicons name={config.icon as any} size={12} color={config.color} />
          <Text style={[styles.statusText, { color: config.color }]}>{config.label}</Text>
        </View>

        <View style={styles.metaRow}>
          {proposal.estimatedDuration && (
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>
              <Ionicons name="time-outline" size={11} /> {proposal.estimatedDuration}
            </Text>
          )}
          {expiryDate && proposal.status === "sent" && (
            <Text style={[styles.meta, { color: isExpired ? "#ef4444" : colors.mutedForeground }]}>
              {isExpired ? "Expired" : `Valid until ${expiryDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.arrowWrap}>
        <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  newBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: "flex-start",
    marginBottom: 10,
  },
  newBannerText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  top: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
    paddingRight: 20,
  },
  topLeft: { flex: 1, gap: 3 },
  address: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  client: { fontSize: 12, fontFamily: "Inter_400Regular" },
  total: { fontSize: 18, fontFamily: "Inter_700Bold", fontWeight: "700" },
  bottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  statusChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  metaRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  meta: { fontSize: 11, fontFamily: "Inter_400Regular" },
  arrowWrap: { position: "absolute", right: 12, top: "50%" },
});

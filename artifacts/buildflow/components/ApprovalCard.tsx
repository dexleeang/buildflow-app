import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";
import type { Approval } from "@/context/AppDataContext";
import { StatusBadge } from "./StatusBadge";
import { SignatureApprovalModal } from "./SignatureApprovalModal";
import { useAppData } from "@/context/AppDataContext";

interface ApprovalCardProps {
  approval: Approval;
  canAct?: boolean;
  viewerRole?: string;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
  loading?: boolean;
}

export function ApprovalCard({
  approval,
  canAct,
  viewerRole,
  onApprove,
  onReject,
  loading,
}: ApprovalCardProps) {
  const colors = useColors();
  const { signApproval, markApprovalViewed, getApprovalViewedAt } = useAppData();
  const [sigModalOpen, setSigModalOpen] = useState(false);

  useEffect(() => {
    if (viewerRole === "client" && approval.status === "pending") {
      markApprovalViewed(approval.id);
    }
  }, [approval.id, viewerRole, approval.status]);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(amount);

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

  const isSigned = !!approval.signedName && approval.status === "approved";
  const viewedAt = getApprovalViewedAt(approval.id);
  const showReceipt = approval.status === "pending" && viewerRole !== "client";

  return (
    <>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: isSigned ? "#22c55e40" : colors.border },
        ]}
      >
        {isSigned && (
          <View style={[styles.signedBanner, { backgroundColor: "#22c55e15" }]}>
            <Ionicons name="create-outline" size={13} color="#22c55e" />
            <Text style={[styles.signedText, { color: "#22c55e" }]}>
              Signed by {approval.signedName} · {formatDate(approval.signedAt!)}
            </Text>
          </View>
        )}

        <View style={styles.header}>
          <View style={styles.titleRow}>
            <View style={[styles.typeIcon, { backgroundColor: colors.muted }]}>
              <Ionicons
                name={
                  approval.type === "quote"
                    ? "document-text-outline"
                    : approval.type === "change_order"
                    ? "swap-horizontal-outline"
                    : "attach-outline"
                }
                size={14}
                color={colors.mutedForeground}
              />
            </View>
            <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={2}>
              {approval.title}
            </Text>
          </View>
          <View style={{ alignItems: "flex-end", gap: 6 }}>
            <StatusBadge status={approval.status} size="sm" />
            {showReceipt && (
              <View style={styles.receiptRow}>
                <View style={[styles.receiptDot, { backgroundColor: viewedAt ? "#22c55e" : "#64748b" }]} />
                <Text style={[styles.receiptText, { color: viewedAt ? "#22c55e" : "#64748b" }]}>
                  {viewedAt ? `Viewed · ${formatTime(viewedAt)}` : "Not yet viewed"}
                </Text>
              </View>
            )}
          </View>
        </View>

        {approval.description && (
          <Text style={[styles.description, { color: colors.mutedForeground }]} numberOfLines={2}>
            {approval.description}
          </Text>
        )}

        <View style={[styles.meta, { backgroundColor: colors.muted }]}>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>Submitted by</Text>
              <Text style={[styles.metaValue, { color: colors.foreground }]}>{approval.submittedBy}</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>Date</Text>
              <Text style={[styles.metaValue, { color: colors.foreground }]}>{formatDate(approval.createdAt)}</Text>
            </View>
          </View>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>Cost Impact</Text>
              <Text style={[styles.metaValue, { color: approval.priceImpact > 0 ? colors.primary : colors.foreground }]}>
                {approval.priceImpact > 0 ? `+${formatCurrency(approval.priceImpact)}` : formatCurrency(approval.priceImpact)}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>Schedule Impact</Text>
              <Text style={[styles.metaValue, { color: colors.foreground }]}>
                {approval.scheduleImpact > 0 ? `+${approval.scheduleImpact} days` : "No impact"}
              </Text>
            </View>
          </View>
        </View>

        {canAct && approval.status === "pending" && (
          <View style={styles.actions}>
            {loading ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <>
                <Pressable
                  style={({ pressed }) => [
                    styles.btn, styles.rejectBtn, { borderColor: "#dc2626", opacity: pressed ? 0.8 : 1 },
                  ]}
                  onPress={() => onReject?.(approval.id)}
                >
                  <Ionicons name="close" size={14} color="#dc2626" />
                  <Text style={[styles.btnText, { color: "#dc2626" }]}>Decline</Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [
                    styles.btn, styles.approveBtn, { backgroundColor: "#22c55e", opacity: pressed ? 0.8 : 1 },
                  ]}
                  onPress={() => setSigModalOpen(true)}
                >
                  <Ionicons name="create-outline" size={14} color="#fff" />
                  <Text style={[styles.btnText, { color: "#fff" }]}>Sign & Approve</Text>
                </Pressable>
              </>
            )}
          </View>
        )}
      </View>

      <SignatureApprovalModal
        visible={sigModalOpen}
        approval={approval}
        onClose={() => setSigModalOpen(false)}
        onSign={(signedName, comment) => {
          signApproval(approval.id, { signedName, signatureType: "typed", signatureComment: comment });
          setSigModalOpen(false);
        }}
        onDecline={() => {
          onReject?.(approval.id);
          setSigModalOpen(false);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
    overflow: "hidden",
  },
  signedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#22c55e30",
  },
  signedText: { fontSize: 12, fontFamily: "Inter_500Medium", fontWeight: "500" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    padding: 16,
    paddingBottom: 8,
    gap: 8,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    flex: 1,
    gap: 8,
  },
  typeIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    flex: 1,
    lineHeight: 20,
  },
  receiptRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  receiptDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  receiptText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  description: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  meta: {
    gap: 8,
    borderRadius: 10,
    padding: 12,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  metaRow: { flexDirection: "row", gap: 16 },
  metaItem: { flex: 1, gap: 2 },
  metaLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  metaValue: { fontSize: 13, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  actions: {
    flexDirection: "row",
    gap: 10,
    justifyContent: "flex-end",
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  rejectBtn: { borderWidth: 1.5 },
  approveBtn: {},
  btnText: { fontSize: 13, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
});

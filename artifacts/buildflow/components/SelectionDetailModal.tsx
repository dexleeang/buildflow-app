import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { apiFetch } from "@/lib/api";

interface SelectionOption {
  id: string;
  label: string;
  description?: string;
  priceImpact?: number;
  imageUrl?: string;
  notes?: string;
}

interface Selection {
  id: string;
  title: string;
  category: string;
  description?: string | null;
  deadline?: string | null;
  status: string;
  options: SelectionOption[];
  selectedOptionId?: string | null;
  budgetImpact?: number;
}

interface SelectionDetailModalProps {
  visible: boolean;
  selection: Selection | null;
  userRole: string;
  onClose: () => void;
  onUpdated: () => void;
}

function fmt(dollars: number): string {
  if (dollars === 0) return "No added cost";
  const sign = dollars > 0 ? "+" : "";
  return `${sign}${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(dollars)}`;
}

export function SelectionDetailModal({ visible, selection, userRole, onClose, onUpdated }: SelectionDetailModalProps) {
  const colors = useColors();
  const [busy, setBusy] = useState(false);
  const [confirmOpt, setConfirmOpt] = useState<SelectionOption | null>(null);

  if (!selection) return null;

  const isLocked = selection.status === "locked";
  const isClient = userRole === "client";
  const isBuilder = userRole === "builder";

  const handleChoose = async (opt: SelectionOption) => {
    if (isLocked) return;
    if (isClient) {
      setConfirmOpt(opt);
    } else if (isBuilder) {
      await doChoose(opt.id);
    }
  };

  const doChoose = async (optionId: string) => {
    setBusy(true);
    try {
      const res = await apiFetch(`/selections/${selection.id}/choose`, {
        method: "PATCH",
        body: JSON.stringify({ optionId }),
      });
      if (res.ok) { onUpdated(); setConfirmOpt(null); }
      else { const e = (await res.json()) as { error?: string }; Alert.alert("Error", e.error ?? "Failed"); }
    } catch { Alert.alert("Error", "Failed to save selection"); }
    finally { setBusy(false); }
  };

  const handleApprove = async () => {
    setBusy(true);
    try {
      const res = await apiFetch(`/selections/${selection.id}/approve`, { method: "PATCH" });
      if (res.ok) { onUpdated(); }
      else { const e = (await res.json()) as { error?: string }; Alert.alert("Error", e.error ?? "Failed"); }
    } catch { Alert.alert("Error", "Failed to approve"); }
    finally { setBusy(false); }
  };

  const handleLock = async () => {
    Alert.alert("Lock Selection", "Once locked, no further changes can be made. Continue?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Lock", style: "destructive", onPress: async () => {
          setBusy(true);
          try {
            const res = await apiFetch(`/selections/${selection.id}/lock`, { method: "PATCH" });
            if (res.ok) { onUpdated(); }
            else { const e = (await res.json()) as { error?: string }; Alert.alert("Error", e.error ?? "Failed"); }
          } catch { Alert.alert("Error", "Failed to lock"); }
          finally { setBusy(false); }
        },
      },
    ]);
  };

  const statusColor: Record<string, string> = {
    pending: "#f59e0b", decided: "#3b82f6", approved: "#22c55e", locked: "#64748b",
  };
  const sc = statusColor[selection.status] ?? "#64748b";

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[s.container, { backgroundColor: colors.background }]}>
        <View style={[s.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={22} color={colors.mutedForeground} />
          </TouchableOpacity>
          <Text style={[s.headerTitle, { color: colors.foreground }]} numberOfLines={1}>{selection.title}</Text>
          <View style={[s.statusBadge, { backgroundColor: `${sc}22` }]}>
            <Text style={[s.statusText, { color: sc }]}>{selection.status}</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
          {/* Meta */}
          <View style={s.metaRow}>
            <View style={[s.catPill, { backgroundColor: colors.muted }]}>
              <Text style={[s.catText, { color: colors.mutedForeground }]}>{selection.category}</Text>
            </View>
            {selection.deadline && (
              <View style={s.deadlineRow}>
                <Ionicons name="calendar-outline" size={12} color={colors.mutedForeground} />
                <Text style={[s.deadlineText, { color: colors.mutedForeground }]}>Due {selection.deadline}</Text>
              </View>
            )}
          </View>

          {selection.description && (
            <Text style={[s.desc, { color: colors.mutedForeground }]}>{selection.description}</Text>
          )}

          {isLocked && (
            <View style={[s.lockBanner, { backgroundColor: "#1e293b" }]}>
              <Ionicons name="lock-closed" size={14} color="#64748b" />
              <Text style={[s.lockText, { color: "#64748b" }]}>This selection is locked and cannot be changed</Text>
            </View>
          )}

          {/* Options */}
          <Text style={[s.sectionLabel, { color: colors.mutedForeground }]}>OPTIONS</Text>
          {selection.options.map((opt) => {
            const isSelected = opt.id === selection.selectedOptionId;
            const impact = opt.priceImpact ?? 0;
            return (
              <TouchableOpacity
                key={opt.id}
                style={[
                  s.optCard,
                  { backgroundColor: colors.card, borderColor: isSelected ? "#22c55e" : colors.border },
                  isSelected && { borderWidth: 2 },
                ]}
                onPress={() => handleChoose(opt)}
                disabled={isLocked || busy}
                activeOpacity={0.8}
              >
                <View style={s.optTop}>
                  <Text style={[s.optLabel, { color: colors.foreground }]}>{opt.label}</Text>
                  {isSelected && <Ionicons name="checkmark-circle" size={20} color="#22c55e" />}
                </View>
                {opt.description && <Text style={[s.optDesc, { color: colors.mutedForeground }]}>{opt.description}</Text>}
                <Text style={[s.optPrice, { color: impact > 0 ? "#f59e0b" : impact < 0 ? "#22c55e" : colors.mutedForeground }]}>
                  {fmt(impact)}
                </Text>
                {opt.notes && <Text style={[s.optNotes, { color: colors.mutedForeground }]}>{opt.notes}</Text>}
              </TouchableOpacity>
            );
          })}

          {/* Builder actions */}
          {isBuilder && !isLocked && selection.status === "decided" && (
            <View style={s.actions}>
              <TouchableOpacity
                style={[s.actionBtn, { backgroundColor: "#22c55e" }]}
                onPress={handleApprove}
                disabled={busy}
              >
                <Text style={s.actionBtnText}>Approve Selection</Text>
              </TouchableOpacity>
            </View>
          )}
          {isBuilder && !isLocked && (selection.status === "approved" || selection.status === "decided") && (
            <View style={s.actions}>
              <TouchableOpacity
                style={[s.actionBtn, { backgroundColor: "#475569" }]}
                onPress={handleLock}
                disabled={busy}
              >
                <Ionicons name="lock-closed-outline" size={16} color="#fff" />
                <Text style={s.actionBtnText}>Lock Selection</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        {/* Client confirmation */}
        {confirmOpt && (
          <View style={[s.confirmOverlay, { backgroundColor: "rgba(0,0,0,0.7)" }]}>
            <View style={[s.confirmSheet, { backgroundColor: colors.card }]}>
              <Text style={[s.confirmTitle, { color: colors.foreground }]}>Confirm Selection</Text>
              <Text style={[s.confirmBody, { color: colors.mutedForeground }]}>
                Confirm your selection of "{confirmOpt.label}"? This will be shared with your builder.
              </Text>
              <TouchableOpacity
                style={[s.confirmBtn, { backgroundColor: colors.primary }]}
                onPress={() => doChoose(confirmOpt.id)}
                disabled={busy}
              >
                <Text style={s.confirmBtnText}>{busy ? "Saving…" : "Confirm"}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.cancelBtn} onPress={() => setConfirmOpt(null)}>
                <Text style={[s.cancelText, { color: colors.mutedForeground }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    paddingTop: Platform.OS === "ios" ? 56 : 14,
  },
  headerTitle: { flex: 1, fontSize: 16, fontFamily: "Inter_700Bold", fontWeight: "700" },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 11, fontFamily: "Inter_600SemiBold", fontWeight: "600", textTransform: "capitalize" },
  body: { padding: 16, gap: 12, paddingBottom: 40 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  catPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  catText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  deadlineRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  deadlineText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  desc: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
  lockBanner: {
    flexDirection: "row", alignItems: "center", gap: 8,
    padding: 12, borderRadius: 10,
  },
  lockText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1 },
  sectionLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginTop: 4 },
  optCard: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 6 },
  optTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  optLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold", fontWeight: "600", flex: 1 },
  optDesc: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  optPrice: { fontSize: 13, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  optNotes: { fontSize: 11, fontFamily: "Inter_400Regular", fontStyle: "italic" },
  actions: { gap: 8, marginTop: 8 },
  actionBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 13, borderRadius: 12 },
  actionBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_700Bold", fontWeight: "700" },
  confirmOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: "flex-end" },
  confirmSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, gap: 12, paddingBottom: 40 },
  confirmTitle: { fontSize: 18, fontFamily: "Inter_700Bold", fontWeight: "700" },
  confirmBody: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  confirmBtn: { paddingVertical: 14, borderRadius: 12, alignItems: "center" },
  confirmBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_700Bold", fontWeight: "700" },
  cancelBtn: { paddingVertical: 10, alignItems: "center" },
  cancelText: { fontSize: 14, fontFamily: "Inter_400Regular" },
});

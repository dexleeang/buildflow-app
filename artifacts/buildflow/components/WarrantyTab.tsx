import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Modal,
  TextInput,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { apiFetch } from "@/lib/api";
import { AddWarrantyModal } from "./AddWarrantyModal";

interface Claim {
  id: string;
  description: string;
  reportedAt: string;
  reportedBy: string;
  resolvedAt?: string;
  resolution?: string;
}

interface Warranty {
  id: string;
  projectId: string;
  title: string;
  description: string;
  category: string;
  startDate: string;
  endDate: string;
  warrantyProvider?: string | null;
  contactInfo?: string | null;
  status: string;
  claimsLog: Claim[];
}

interface WarrantyTabProps {
  projectId: string;
  userRole: string;
  clientName?: string;
}

const CATEGORY_ICONS: Record<string, string> = {
  Structural: "business-outline",
  Roofing: "home-outline",
  Plumbing: "water-outline",
  Electrical: "flash-outline",
  HVAC: "thermometer-outline",
  Appliances: "hardware-chip-outline",
  Finishes: "brush-outline",
  Other: "shield-checkmark-outline",
};

const STATUS_CONFIG: Record<string, { color: string; label: string }> = {
  active:         { color: "#22c55e", label: "Active" },
  expiring_soon:  { color: "#f59e0b", label: "Expiring Soon" },
  expired:        { color: "#ef4444", label: "Expired" },
  claimed:        { color: "#3b82f6", label: "Claimed" },
};

function progressPct(startDate: string, endDate: string): number {
  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();
  const now = Date.now();
  if (now >= end) return 100;
  if (now <= start) return 0;
  return Math.round(((now - start) / (end - start)) * 100);
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// ── Claim Modal ───────────────────────────────────────────────────────────────

function SubmitClaimModal({
  visible,
  warranty,
  clientName,
  onClose,
  onSubmitted,
}: {
  visible: boolean;
  warranty: Warranty | null;
  clientName: string;
  onClose: () => void;
  onSubmitted: () => void;
}) {
  const colors = useColors();
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  if (!warranty) return null;

  const handleSubmit = async () => {
    if (!description.trim()) { Alert.alert("Please describe the issue"); return; }
    setSaving(true);
    try {
      const res = await apiFetch(`/warranties/${warranty.id}/claim`, {
        method: "POST",
        body: JSON.stringify({ description: description.trim(), claimedByName: clientName }),
      });
      if (res.ok) {
        setDescription("");
        Alert.alert("Claim Submitted", "Your builder will be in touch shortly.");
        onSubmitted();
        onClose();
      } else {
        const e = (await res.json()) as { error?: string };
        Alert.alert("Error", e.error ?? "Failed to submit claim");
      }
    } catch { Alert.alert("Error", "Failed to submit claim"); }
    finally { setSaving(false); }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[cm.container, { backgroundColor: colors.background }]}>
        <View style={[cm.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={onClose}>
            <Text style={[cm.cancel, { color: colors.mutedForeground }]}>Cancel</Text>
          </TouchableOpacity>
          <Text style={[cm.title, { color: colors.foreground }]}>Submit Warranty Claim</Text>
          <View style={{ width: 60 }} />
        </View>
        <ScrollView contentContainerStyle={cm.body}>
          <View style={[cm.infoBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[cm.infoTitle, { color: colors.foreground }]}>{warranty.title}</Text>
            <Text style={[cm.infoMeta, { color: colors.mutedForeground }]}>{warranty.category} · Expires {formatDate(warranty.endDate)}</Text>
          </View>
          <Text style={[cm.label, { color: colors.mutedForeground }]}>DESCRIBE THE ISSUE</Text>
          <TextInput
            style={[cm.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
            placeholder="Describe the problem in detail…"
            placeholderTextColor={colors.mutedForeground}
            value={description}
            onChangeText={setDescription}
            multiline
            textAlignVertical="top"
          />
          <TouchableOpacity
            style={[cm.submitBtn, { backgroundColor: saving ? colors.mutedForeground : colors.primary }]}
            onPress={handleSubmit}
            disabled={saving}
          >
            <Text style={cm.submitText}>{saving ? "Submitting…" : "Submit Claim"}</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
}

const cm = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1,
    paddingTop: Platform.OS === "ios" ? 56 : 14,
  },
  cancel: { fontSize: 16, fontFamily: "Inter_400Regular", width: 60 },
  title: { fontSize: 16, fontFamily: "Inter_700Bold", fontWeight: "700" },
  body: { padding: 16, gap: 12, paddingBottom: 40 },
  infoBox: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 4 },
  infoTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  infoMeta: { fontSize: 12, fontFamily: "Inter_400Regular" },
  label: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginTop: 8 },
  input: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontFamily: "Inter_400Regular", minHeight: 120 },
  submitBtn: { paddingVertical: 14, borderRadius: 12, alignItems: "center", marginTop: 8 },
  submitText: { color: "#fff", fontSize: 15, fontFamily: "Inter_700Bold", fontWeight: "700" },
});

// ── WarrantyTab ───────────────────────────────────────────────────────────────

export function WarrantyTab({ projectId, userRole, clientName = "Client" }: WarrantyTabProps) {
  const colors = useColors();
  const [warranties, setWarranties] = useState<Warranty[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [claimTarget, setClaimTarget] = useState<Warranty | null>(null);

  const fetchWarranties = useCallback(async () => {
    try {
      const res = await apiFetch(`/warranties/${projectId}`);
      if (res.ok) {
        const rows = (await res.json()) as Warranty[];
        // Coerce claimsLog
        setWarranties(rows.map((w) => ({ ...w, claimsLog: (w.claimsLog ?? []) as Claim[] })));
      }
    } catch { } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [projectId]);

  useEffect(() => { fetchWarranties(); }, [fetchWarranties]);

  // Group by category
  const categories = Array.from(new Set(warranties.map((w) => w.category)));

  if (loading) {
    return <View style={s.centered}><ActivityIndicator color={colors.primary} /></View>;
  }

  return (
    <View style={{ flex: 1 }}>
      {userRole === "builder" && (
        <TouchableOpacity
          style={[s.addBtn, { backgroundColor: colors.primary }]}
          onPress={() => setShowAdd(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={s.addBtnText}>Add Warranty</Text>
        </TouchableOpacity>
      )}

      <ScrollView
        contentContainerStyle={s.body}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchWarranties(); }} />}
      >
        {warranties.length === 0 && (
          <View style={s.empty}>
            <Ionicons name="shield-checkmark-outline" size={44} color={colors.mutedForeground} />
            <Text style={[s.emptyTitle, { color: colors.foreground }]}>No warranties yet</Text>
            <Text style={[s.emptySub, { color: colors.mutedForeground }]}>
              {userRole === "builder" ? "Add warranties to give your client peace of mind." : "Warranty information will appear here once added by your builder."}
            </Text>
          </View>
        )}

        {categories.map((cat) => {
          const items = warranties.filter((w) => w.category === cat);
          const icon = CATEGORY_ICONS[cat] ?? "shield-checkmark-outline";
          return (
            <View key={cat} style={s.catSection}>
              <View style={s.catHeader}>
                <Ionicons name={icon as any} size={14} color={colors.mutedForeground} />
                <Text style={[s.catLabel, { color: colors.mutedForeground }]}>{cat.toUpperCase()}</Text>
              </View>
              {items.map((w) => {
                const sc = STATUS_CONFIG[w.status] ?? STATUS_CONFIG.active;
                const pct = progressPct(w.startDate, w.endDate);
                const openClaims = w.claimsLog.filter((c) => !c.resolvedAt).length;

                return (
                  <View key={w.id} style={[s.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <View style={s.cardTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={[s.cardTitle, { color: colors.foreground }]}>{w.title}</Text>
                        {w.warrantyProvider && (
                          <Text style={[s.cardProv, { color: colors.mutedForeground }]}>{w.warrantyProvider}</Text>
                        )}
                      </View>
                      <View style={[s.statusBadge, { backgroundColor: `${sc.color}22` }]}>
                        <Text style={[s.statusText, { color: sc.color }]}>{sc.label}</Text>
                      </View>
                    </View>

                    <Text style={[s.cardDesc, { color: colors.mutedForeground }]} numberOfLines={2}>{w.description}</Text>

                    <View style={s.dateRow}>
                      <View style={s.dateItem}>
                        <Text style={[s.dateLabel, { color: colors.mutedForeground }]}>Start</Text>
                        <Text style={[s.dateVal, { color: colors.foreground }]}>{formatDate(w.startDate)}</Text>
                      </View>
                      <Ionicons name="arrow-forward" size={14} color={colors.mutedForeground} />
                      <View style={s.dateItem}>
                        <Text style={[s.dateLabel, { color: colors.mutedForeground }]}>Expires</Text>
                        <Text style={[s.dateVal, { color: colors.foreground }]}>{formatDate(w.endDate)}</Text>
                      </View>
                    </View>

                    {/* Progress bar */}
                    <View style={[s.progressTrack, { backgroundColor: colors.muted }]}>
                      <View style={[s.progressFill, { width: `${pct}%` as any, backgroundColor: pct >= 100 ? "#ef4444" : pct >= 80 ? "#f59e0b" : "#22c55e" }]} />
                    </View>
                    <Text style={[s.progressLabel, { color: colors.mutedForeground }]}>{pct}% elapsed</Text>

                    {w.contactInfo && (
                      <View style={s.contactRow}>
                        <Ionicons name="call-outline" size={12} color={colors.mutedForeground} />
                        <Text style={[s.contactText, { color: colors.mutedForeground }]}>{w.contactInfo}</Text>
                      </View>
                    )}

                    {openClaims > 0 && (
                      <View style={[s.claimBadge, { backgroundColor: "#dbeafe" }]}>
                        <Ionicons name="alert-circle-outline" size={13} color="#3b82f6" />
                        <Text style={[s.claimBadgeText, { color: "#1d4ed8" }]}>{openClaims} open claim{openClaims !== 1 ? "s" : ""}</Text>
                      </View>
                    )}

                    {/* Client: submit claim */}
                    {userRole === "client" && (w.status === "active" || w.status === "expiring_soon") && (
                      <TouchableOpacity
                        style={[s.claimBtn, { backgroundColor: "#3b82f6" }]}
                        onPress={() => setClaimTarget(w)}
                        activeOpacity={0.85}
                      >
                        <Ionicons name="alert-circle-outline" size={15} color="#fff" />
                        <Text style={s.claimBtnText}>Submit a Claim</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })}
            </View>
          );
        })}
      </ScrollView>

      <AddWarrantyModal
        visible={showAdd}
        projectId={projectId}
        onClose={() => setShowAdd(false)}
        onCreated={fetchWarranties}
      />

      <SubmitClaimModal
        visible={!!claimTarget}
        warranty={claimTarget}
        clientName={clientName}
        onClose={() => setClaimTarget(null)}
        onSubmitted={fetchWarranties}
      />
    </View>
  );
}

const s = StyleSheet.create({
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  addBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, margin: 16, marginBottom: 0, paddingVertical: 12, borderRadius: 12 },
  addBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_700Bold", fontWeight: "700" },
  body: { padding: 16, gap: 4, paddingBottom: 40 },
  empty: { alignItems: "center", paddingTop: 60, gap: 8 },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  emptySub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 19 },
  catSection: { marginBottom: 20 },
  catHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 },
  catLabel: { fontSize: 10, fontFamily: "Inter_700Bold", fontWeight: "700", letterSpacing: 1.2 },
  card: { borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 10, gap: 10 },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  cardTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", fontWeight: "600", marginBottom: 2 },
  cardProv: { fontSize: 12, fontFamily: "Inter_400Regular" },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 11, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  cardDesc: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  dateItem: { gap: 2 },
  dateLabel: { fontSize: 10, fontFamily: "Inter_400Regular" },
  dateVal: { fontSize: 13, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  progressTrack: { height: 6, borderRadius: 3, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 3 },
  progressLabel: { fontSize: 10, fontFamily: "Inter_400Regular", textAlign: "right", marginTop: -2 },
  contactRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  contactText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  claimBadge: { flexDirection: "row", alignItems: "center", gap: 6, padding: 8, borderRadius: 8 },
  claimBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  claimBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 11, borderRadius: 10 },
  claimBtnText: { color: "#fff", fontSize: 13, fontFamily: "Inter_700Bold", fontWeight: "700" },
});

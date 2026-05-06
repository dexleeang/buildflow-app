import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import { apiFetch, safeJson } from "@/lib/api";

interface RfpResponse {
  id: string;
  contractorId: string;
  contractorName: string;
  contractorCompany?: string | null;
  submittedAt: string;
  status: string;
  totalAmount: number;
  notes?: string | null;
  pdfUrl?: string | null;
  lineItems?: { description: string; amount: number }[];
}

interface RfpDetail {
  id: string;
  title: string;
  tradeCategory: string;
  stage: string;
  scopeOfWork: string;
  budgetEstimate?: number | null;
  dueDate: string;
  description?: string;
  status: string;
  awardedContractorId?: string | null;
  projectId: string;
  responses?: RfpResponse[];
}

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

export default function RFPDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [rfp, setRfp] = useState<RfpDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [awarding, setAwarding] = useState<string | null>(null);
  const [expandedResponse, setExpandedResponse] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await apiFetch(`/rfps/${id}`);
      const data = await safeJson<RfpDetail>(res);
      setRfp(data);
    } catch {
      setRfp(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function handleAward(response: RfpResponse) {
    Alert.alert(
      "Award this Contractor",
      `Award ${response.contractorName} for ${fmt(response.totalAmount)}?\n\nAll other contractors will be notified they were not selected.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Confirm",
          style: "default",
          onPress: async () => {
            setAwarding(response.id);
            try {
              const res = await apiFetch(`/rfps/${id}/award`, {
                method: "POST",
                body: JSON.stringify({ contractorId: response.contractorId, responseId: response.id }),
              });
              if (!res.ok) throw new Error("Award failed");
              await load();
            } catch {
              Alert.alert("Error", "Could not award contractor. Please try again.");
            } finally {
              setAwarding(null);
            }
          },
        },
      ]
    );
  }

  const paddingTop = Platform.OS === "web" ? insets.top + 67 : insets.top + 16;

  if (loading) {
    return (
      <View style={[s.container, { backgroundColor: colors.background }]}>
        <View style={[s.header, { backgroundColor: colors.navBackground, paddingTop: paddingTop + 8 }]}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </Pressable>
          <Text style={s.headerTitle}>RFP Detail</Text>
          <View style={{ width: 22 }} />
        </View>
        <View style={s.center}>
          <ActivityIndicator color="#f97316" size="large" />
        </View>
      </View>
    );
  }

  if (!rfp) {
    return (
      <View style={[s.container, { backgroundColor: colors.background }]}>
        <View style={[s.header, { backgroundColor: colors.navBackground, paddingTop: paddingTop + 8 }]}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </Pressable>
          <Text style={s.headerTitle}>RFP</Text>
          <View style={{ width: 22 }} />
        </View>
        <View style={s.center}>
          <Text style={[s.centerText, { color: colors.mutedForeground }]}>RFP not found</Text>
        </View>
      </View>
    );
  }

  const responses = rfp.responses ?? [];
  const isAwarded = rfp.status === "awarded";
  const isBuilder = user?.role === "builder";

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      <View style={[s.header, { backgroundColor: colors.navBackground, paddingTop: paddingTop + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </Pressable>
        <Text style={s.headerTitle} numberOfLines={1}>{rfp.title}</Text>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView
        contentContainerStyle={[s.content, { paddingBottom: Platform.OS === "web" ? 120 : insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* RFP Summary Card */}
        <View style={[s.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={s.titleRow}>
            <Text style={[s.rfpTitle, { color: colors.foreground }]}>{rfp.title}</Text>
            <View style={[s.statusBadge, {
              backgroundColor: isAwarded ? "#22c55e20" : rfp.status === "closed" ? "#94a3b820" : "#f9731620",
              borderColor: isAwarded ? "#22c55e" : rfp.status === "closed" ? "#94a3b8" : "#f97316",
            }]}>
              <Text style={[s.statusText, {
                color: isAwarded ? "#22c55e" : rfp.status === "closed" ? "#94a3b8" : "#f97316",
              }]}>
                {rfp.status.charAt(0).toUpperCase() + rfp.status.slice(1)}
              </Text>
            </View>
          </View>

          <View style={s.metaRow}>
            <View style={[s.categoryPill, { backgroundColor: "#f9731620", borderColor: "#f97316" }]}>
              <Text style={s.categoryText}>{rfp.tradeCategory}</Text>
            </View>
            <Text style={[s.metaItem, { color: colors.mutedForeground }]}>
              <Ionicons name="construct-outline" size={12} /> {rfp.stage}
            </Text>
            <Text style={[s.metaItem, { color: colors.mutedForeground }]}>
              <Ionicons name="calendar-outline" size={12} /> Due {rfp.dueDate}
            </Text>
          </View>

          {rfp.budgetEstimate && (
            <Text style={[s.budgetRef, { color: "#22c55e" }]}>
              Budget Reference: {fmt(rfp.budgetEstimate)}
            </Text>
          )}
        </View>

        <Text style={[s.sectionLabel, { color: colors.mutedForeground }]}>SCOPE OF WORK</Text>
        <View style={[s.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[s.bodyText, { color: colors.foreground }]}>{rfp.scopeOfWork}</Text>
        </View>

        {/* Responses Section */}
        <View style={s.responsesHeader}>
          <Text style={[s.sectionLabel, { color: colors.mutedForeground }]}>
            RESPONSES ({responses.length})
          </Text>
        </View>

        {responses.length === 0 ? (
          <View style={[s.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="document-outline" size={32} color={colors.mutedForeground} />
            <Text style={[s.emptyText, { color: colors.mutedForeground }]}>
              No quotes submitted yet
            </Text>
          </View>
        ) : (
          responses.map((resp) => {
            const isWinner = resp.contractorId === rfp.awardedContractorId;
            const isExpanded = expandedResponse === resp.id;
            return (
              <View
                key={resp.id}
                style={[s.responseCard, {
                  backgroundColor: colors.card,
                  borderColor: isWinner ? "#22c55e" : colors.border,
                }]}
              >
                <Pressable
                  onPress={() => setExpandedResponse(isExpanded ? null : resp.id)}
                  style={s.responseHeader}
                >
                  <View style={[s.avatar, { backgroundColor: isWinner ? "#22c55e20" : colors.muted }]}>
                    <Text style={[s.avatarText, { color: isWinner ? "#22c55e" : colors.mutedForeground }]}>
                      {resp.contractorName.slice(0, 2).toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.contractorName, { color: colors.foreground }]}>{resp.contractorName}</Text>
                    {resp.contractorCompany && (
                      <Text style={[s.contractorCompany, { color: colors.mutedForeground }]}>{resp.contractorCompany}</Text>
                    )}
                    <Text style={[s.submittedDate, { color: colors.mutedForeground }]}>
                      Submitted {new Date(resp.submittedAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={{ alignItems: "flex-end", gap: 4 }}>
                    <Text style={[s.totalAmt, { color: colors.foreground }]}>{fmt(resp.totalAmount)}</Text>
                    {isWinner ? (
                      <View style={s.winnerBadge}>
                        <Text style={s.winnerText}>Awarded</Text>
                      </View>
                    ) : isAwarded ? (
                      <Text style={[s.notSelected, { color: colors.mutedForeground }]}>Not Selected</Text>
                    ) : null}
                  </View>
                  <Ionicons
                    name={isExpanded ? "chevron-up" : "chevron-down"}
                    size={16}
                    color={colors.mutedForeground}
                    style={{ marginLeft: 8 }}
                  />
                </Pressable>

                {isExpanded && (
                  <View style={[s.expandedSection, { borderTopColor: colors.border }]}>
                    {resp.notes && (
                      <>
                        <Text style={[s.expandLabel, { color: colors.mutedForeground }]}>NOTES</Text>
                        <Text style={[s.expandBody, { color: colors.foreground }]}>{resp.notes}</Text>
                      </>
                    )}
                    {resp.lineItems && resp.lineItems.length > 0 && (
                      <>
                        <Text style={[s.expandLabel, { color: colors.mutedForeground }]}>LINE ITEMS</Text>
                        {resp.lineItems.map((li, idx) => (
                          <View key={idx} style={[s.lineItemRow, { borderBottomColor: colors.border }]}>
                            <Text style={[s.lineItemDesc, { color: colors.foreground }]}>{li.description}</Text>
                            <Text style={[s.lineItemAmt, { color: colors.foreground }]}>{fmt(li.amount)}</Text>
                          </View>
                        ))}
                      </>
                    )}
                    {resp.pdfUrl && (
                      <Pressable
                        style={[s.pdfBtn, { borderColor: colors.border }]}
                        onPress={() => Alert.alert("PDF", resp.pdfUrl ?? "")}
                      >
                        <Ionicons name="document-text-outline" size={16} color="#f97316" />
                        <Text style={s.pdfBtnText}>View / Download PDF</Text>
                      </Pressable>
                    )}
                    {isBuilder && !isAwarded && (
                      <Pressable
                        onPress={() => handleAward(resp)}
                        disabled={awarding === resp.id}
                        style={({ pressed }) => [s.awardBtn, { opacity: awarding === resp.id ? 0.6 : pressed ? 0.85 : 1 }]}
                      >
                        {awarding === resp.id ? (
                          <ActivityIndicator color="#fff" size="small" />
                        ) : (
                          <>
                            <Ionicons name="trophy-outline" size={16} color="#fff" />
                            <Text style={s.awardBtnText}>Award this Contractor</Text>
                          </>
                        )}
                      </Pressable>
                    )}
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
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
  headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", color: "#fff", flex: 1, textAlign: "center", marginHorizontal: 8 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  centerText: { fontSize: 15, fontFamily: "Inter_400Regular" },
  content: { padding: 16 },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 12 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  rfpTitle: { fontSize: 18, fontFamily: "Inter_700Bold", flex: 1 },
  statusBadge: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 },
  statusText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  categoryPill: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 },
  categoryText: { color: "#f97316", fontSize: 12, fontFamily: "Inter_600SemiBold" },
  metaItem: { fontSize: 12, fontFamily: "Inter_400Regular" },
  budgetRef: { fontSize: 13, fontFamily: "Inter_500Medium", marginTop: 10 },
  sectionLabel: {
    fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8,
    textTransform: "uppercase", marginBottom: 8, marginTop: 4,
  },
  bodyText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  responsesHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  emptyCard: {
    borderWidth: 1, borderRadius: 12, padding: 32,
    alignItems: "center", gap: 12, marginBottom: 12,
  },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  responseCard: { borderWidth: 1, borderRadius: 12, marginBottom: 10, overflow: "hidden" },
  responseHeader: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14 },
  avatar: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  contractorName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  contractorCompany: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  submittedDate: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  totalAmt: { fontSize: 16, fontFamily: "Inter_700Bold" },
  winnerBadge: { backgroundColor: "#22c55e", borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  winnerText: { color: "#fff", fontSize: 10, fontFamily: "Inter_600SemiBold" },
  notSelected: { fontSize: 11, fontFamily: "Inter_400Regular" },
  expandedSection: { borderTopWidth: 1, padding: 14 },
  expandLabel: {
    fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8,
    textTransform: "uppercase", marginBottom: 4, marginTop: 8,
  },
  expandBody: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  lineItemRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, borderBottomWidth: 1 },
  lineItemDesc: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular" },
  lineItemAmt: { fontSize: 13, fontFamily: "Inter_500Medium" },
  pdfBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderWidth: 1, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12,
    marginTop: 10,
  },
  pdfBtnText: { color: "#f97316", fontSize: 14, fontFamily: "Inter_500Medium" },
  awardBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: "#f97316", borderRadius: 10, paddingVertical: 12, marginTop: 12,
  },
  awardBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_700Bold" },
});

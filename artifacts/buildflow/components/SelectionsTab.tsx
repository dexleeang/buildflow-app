import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { apiFetch } from "@/lib/api";
import { SelectionDetailModal } from "./SelectionDetailModal";
import { AddSelectionModal } from "./AddSelectionModal";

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
  projectId: string;
  title: string;
  category: string;
  description?: string | null;
  deadline?: string | null;
  status: string;
  options: SelectionOption[];
  selectedOptionId?: string | null;
  budgetImpact?: number;
}

interface SelectionsTabProps {
  projectId: string;
  userRole: string;
}

const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b",
  decided: "#3b82f6",
  approved: "#22c55e",
  locked: "#64748b",
};

function isOverdue(sel: Selection): boolean {
  if (!sel.deadline || sel.status !== "pending") return false;
  return new Date(sel.deadline) < new Date();
}

export function SelectionsTab({ projectId, userRole }: SelectionsTabProps) {
  const colors = useColors();
  const [selections, setSelections] = useState<Selection[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<Selection | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const canManage = userRole === "builder" || userRole === "contractor";

  const fetchSelections = useCallback(async () => {
    try {
      const res = await apiFetch(`/selections/${projectId}`);
      if (res.ok) {
        const rows = (await res.json()) as Selection[];
        setSelections(rows);
      }
    } catch { } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [projectId]);

  useEffect(() => { fetchSelections(); }, [fetchSelections]);

  const onRefresh = () => { setRefreshing(true); fetchSelections(); };

  // Group by category
  const categories = Array.from(new Set(selections.map((s) => s.category)));

  if (loading) {
    return (
      <View style={s.centered}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const findOption = (sel: Selection): SelectionOption | undefined =>
    sel.options.find((o) => o.id === sel.selectedOptionId);

  return (
    <View style={{ flex: 1 }}>
      {userRole === "builder" && (
        <TouchableOpacity
          style={[s.addBtn, { backgroundColor: colors.primary }]}
          onPress={() => setShowAdd(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={s.addBtnText}>Add Selection</Text>
        </TouchableOpacity>
      )}

      <ScrollView
        contentContainerStyle={s.body}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {selections.length === 0 && (
          <View style={s.empty}>
            <Ionicons name="color-palette-outline" size={40} color={colors.mutedForeground} />
            <Text style={[s.emptyTitle, { color: colors.foreground }]}>No selections yet</Text>
            <Text style={[s.emptySub, { color: colors.mutedForeground }]}>
              {userRole === "builder" ? "Add selections for your client to decide on." : "No items require your decision yet."}
            </Text>
          </View>
        )}

        {categories.map((cat) => {
          const items = selections.filter((s) => s.category === cat);
          return (
            <View key={cat} style={s.catSection}>
              <Text style={[s.catHeader, { color: colors.mutedForeground }]}>{cat.toUpperCase()}</Text>
              {items.map((sel) => {
                const overdue = isOverdue(sel);
                const sc = STATUS_COLORS[sel.status] ?? "#64748b";
                const chosenOpt = findOption(sel);

                return (
                  <TouchableOpacity
                    key={sel.id}
                    style={[
                      s.card,
                      { backgroundColor: colors.card, borderColor: overdue ? "#f59e0b" : colors.border },
                      overdue && { borderWidth: 1.5 },
                    ]}
                    onPress={() => setSelected(sel)}
                    activeOpacity={0.85}
                  >
                    <View style={s.cardTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={[s.cardTitle, { color: colors.foreground }]} numberOfLines={1}>{sel.title}</Text>
                        <View style={s.metaRow}>
                          <View style={[s.catPill, { backgroundColor: `${sc}18` }]}>
                            <Text style={[s.catPillText, { color: sc }]}>{sel.status}</Text>
                          </View>
                          {sel.deadline && (
                            <Text style={[s.deadline, { color: overdue ? "#f59e0b" : colors.mutedForeground }]}>
                              {overdue ? "⚠ " : ""}Due {sel.deadline}
                            </Text>
                          )}
                        </View>
                      </View>
                      {sel.status === "locked" ? (
                        <Ionicons name="lock-closed" size={16} color="#64748b" />
                      ) : (
                        <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
                      )}
                    </View>

                    {chosenOpt && (
                      <View style={[s.chosenRow, { backgroundColor: colors.muted }]}>
                        <Ionicons name="checkmark-circle" size={13} color="#22c55e" />
                        <Text style={[s.chosenText, { color: colors.foreground }]} numberOfLines={1}>
                          {chosenOpt.label}
                        </Text>
                      </View>
                    )}

                    {userRole === "client" && sel.status === "pending" && (
                      <TouchableOpacity
                        style={[s.ctaBtn, { backgroundColor: colors.primary }]}
                        onPress={() => setSelected(sel)}
                      >
                        <Text style={s.ctaBtnText}>Make Your Selection</Text>
                      </TouchableOpacity>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          );
        })}
      </ScrollView>

      <SelectionDetailModal
        visible={!!selected}
        selection={selected}
        userRole={userRole}
        onClose={() => setSelected(null)}
        onUpdated={() => { setSelected(null); fetchSelections(); }}
      />

      <AddSelectionModal
        visible={showAdd}
        projectId={projectId}
        onClose={() => setShowAdd(false)}
        onCreated={fetchSelections}
      />
    </View>
  );
}

const s = StyleSheet.create({
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    margin: 16,
    marginBottom: 0,
    paddingVertical: 12,
    borderRadius: 12,
  },
  addBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_700Bold", fontWeight: "700" },
  body: { padding: 16, gap: 4, paddingBottom: 40 },
  empty: { alignItems: "center", paddingTop: 60, gap: 8 },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  emptySub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 19 },
  catSection: { marginBottom: 20 },
  catHeader: { fontSize: 10, fontFamily: "Inter_700Bold", fontWeight: "700", letterSpacing: 1.2, marginBottom: 8 },
  card: { borderRadius: 12, borderWidth: 1, padding: 14, marginBottom: 8, gap: 8 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  cardTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", fontWeight: "600", marginBottom: 4 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  catPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  catPillText: { fontSize: 10, fontFamily: "Inter_600SemiBold", fontWeight: "600", textTransform: "capitalize" },
  deadline: { fontSize: 11, fontFamily: "Inter_400Regular" },
  chosenRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  chosenText: { fontSize: 12, fontFamily: "Inter_500Medium", flex: 1 },
  ctaBtn: { paddingVertical: 10, borderRadius: 10, alignItems: "center" },
  ctaBtnText: { color: "#fff", fontSize: 13, fontFamily: "Inter_700Bold", fontWeight: "700" },
});

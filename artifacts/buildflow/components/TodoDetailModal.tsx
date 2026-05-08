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

interface ChecklistItem {
  id: string;
  label: string;
  completed: boolean;
  completedAt: string | null;
}

interface Todo {
  id: string;
  projectId: string;
  title: string;
  description?: string | null;
  priority: string;
  status: string;
  dueDate?: string | null;
  assignedTo: string[];
  assignedToNames: string[];
  checklistItems: ChecklistItem[];
  completedAt?: string | null;
}

interface TodoDetailModalProps {
  visible: boolean;
  todo: Todo | null;
  userRole: string;
  onClose: () => void;
  onUpdated: () => void;
}

const PRIORITY_COLOR: Record<string, string> = {
  urgent: "#ef4444",
  high: "#f59e0b",
  normal: "#64748b",
  low: "#94a3b8",
};

const STATUS_COLOR: Record<string, string> = {
  open: "#3b82f6",
  in_progress: "#f59e0b",
  completed: "#22c55e",
};

export function TodoDetailModal({ visible, todo, userRole, onClose, onUpdated }: TodoDetailModalProps) {
  const colors = useColors();
  const [busy, setBusy] = useState(false);

  if (!todo) return null;

  const pc = PRIORITY_COLOR[todo.priority] ?? "#64748b";
  const sc = STATUS_COLOR[todo.status] ?? "#64748b";

  const toggleChecklistItem = async (item: ChecklistItem) => {
    setBusy(true);
    try {
      const res = await apiFetch(`/todos/${todo.id}/checklist`, {
        method: "PATCH",
        body: JSON.stringify({ itemId: item.id, completed: !item.completed }),
      });
      if (res.ok) { onUpdated(); }
      else { const e = (await res.json()) as { error?: string }; Alert.alert("Error", e.error ?? "Failed"); }
    } catch { Alert.alert("Error", "Failed to update checklist"); }
    finally { setBusy(false); }
  };

  const markComplete = async () => {
    setBusy(true);
    try {
      const res = await apiFetch(`/todos/${todo.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "completed" }),
      });
      if (res.ok) { onUpdated(); }
      else { const e = (await res.json()) as { error?: string }; Alert.alert("Error", e.error ?? "Failed"); }
    } catch { Alert.alert("Error", "Failed to mark complete"); }
    finally { setBusy(false); }
  };

  const completedCount = todo.checklistItems.filter((i) => i.completed).length;
  const totalCount = todo.checklistItems.length;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[s.container, { backgroundColor: colors.background }]}>
        <View style={[s.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={22} color={colors.mutedForeground} />
          </TouchableOpacity>
          <Text style={[s.headerTitle, { color: colors.foreground }]} numberOfLines={1} />
          <View style={{ width: 22 }} />
        </View>

        <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
          {/* Priority + Status */}
          <View style={s.badgeRow}>
            <View style={[s.badge, { backgroundColor: `${pc}22` }]}>
              <View style={[s.dot, { backgroundColor: pc }]} />
              <Text style={[s.badgeText, { color: pc }]}>{todo.priority}</Text>
            </View>
            <View style={[s.badge, { backgroundColor: `${sc}22` }]}>
              <Text style={[s.badgeText, { color: sc }]}>{todo.status.replace("_", " ")}</Text>
            </View>
          </View>

          <Text style={[s.title, { color: colors.foreground }]}>{todo.title}</Text>

          {todo.description && (
            <Text style={[s.desc, { color: colors.mutedForeground }]}>{todo.description}</Text>
          )}

          {todo.dueDate && (
            <View style={s.metaRow}>
              <Ionicons name="calendar-outline" size={14} color={colors.mutedForeground} />
              <Text style={[s.metaText, { color: colors.mutedForeground }]}>Due {todo.dueDate}</Text>
            </View>
          )}

          {todo.assignedToNames.length > 0 && (
            <View style={s.metaRow}>
              <Ionicons name="people-outline" size={14} color={colors.mutedForeground} />
              <Text style={[s.metaText, { color: colors.mutedForeground }]}>{todo.assignedToNames.join(", ")}</Text>
            </View>
          )}

          {totalCount > 0 && (
            <>
              <View style={s.checklistHeader}>
                <Text style={[s.sectionLabel, { color: colors.mutedForeground }]}>CHECKLIST</Text>
                <Text style={[s.checklistProgress, { color: colors.mutedForeground }]}>{completedCount}/{totalCount}</Text>
              </View>
              {todo.checklistItems.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[s.checkRow, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => toggleChecklistItem(item)}
                  disabled={busy}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={item.completed ? "checkmark-circle" : "ellipse-outline"}
                    size={20}
                    color={item.completed ? "#22c55e" : colors.mutedForeground}
                  />
                  <Text style={[
                    s.checkLabel,
                    { color: item.completed ? colors.mutedForeground : colors.foreground },
                    item.completed && s.strikethrough,
                  ]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </>
          )}

          {todo.status !== "completed" && (
            <TouchableOpacity
              style={[s.completeBtn, { backgroundColor: "#22c55e" }]}
              onPress={markComplete}
              disabled={busy}
              activeOpacity={0.85}
            >
              <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
              <Text style={s.completeBtnText}>{busy ? "Saving…" : "Mark Complete"}</Text>
            </TouchableOpacity>
          )}

          {todo.status === "completed" && todo.completedAt && (
            <View style={[s.completedBanner, { backgroundColor: "#f0fdf4" }]}>
              <Ionicons name="checkmark-circle" size={16} color="#22c55e" />
              <Text style={[s.completedText, { color: "#15803d" }]}>
                Completed {new Date(todo.completedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1,
    paddingTop: Platform.OS === "ios" ? 56 : 14,
  },
  headerTitle: { flex: 1, fontSize: 16, fontFamily: "Inter_700Bold", fontWeight: "700" },
  body: { padding: 16, gap: 12, paddingBottom: 40 },
  badgeRow: { flexDirection: "row", gap: 8 },
  badge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
  badgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", fontWeight: "600", textTransform: "capitalize" },
  title: { fontSize: 20, fontFamily: "Inter_700Bold", fontWeight: "700", lineHeight: 26 },
  desc: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  checklistHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1 },
  checklistProgress: { fontSize: 12, fontFamily: "Inter_500Medium" },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 10, borderWidth: 1 },
  checkLabel: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  strikethrough: { textDecorationLine: "line-through", opacity: 0.6 },
  completeBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 14, borderRadius: 12, marginTop: 8,
  },
  completeBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_700Bold", fontWeight: "700" },
  completedBanner: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 10 },
  completedText: { fontSize: 13, fontFamily: "Inter_500Medium" },
});

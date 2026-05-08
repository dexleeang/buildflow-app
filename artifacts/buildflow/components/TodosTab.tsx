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
import { TodoDetailModal } from "./TodoDetailModal";
import { AddTodoModal } from "./AddTodoModal";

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

interface ProjectMember {
  id: string;
  name: string;
  role: string;
}

interface TodosTabProps {
  projectId: string;
  userRole: string;
  userId: string;
  projectMembers: ProjectMember[];
}

type FilterKey = "all" | "mine" | "urgent" | "overdue";

const PRIORITY_COLOR: Record<string, string> = {
  urgent: "#ef4444",
  high: "#f59e0b",
  normal: "#64748b",
  low: "#94a3b8",
};

const PRIORITY_ORDER: Record<string, number> = {
  urgent: 0, high: 1, normal: 2, low: 3,
};

function isOverdue(todo: Todo): boolean {
  if (!todo.dueDate || todo.status === "completed") return false;
  return new Date(todo.dueDate) < new Date();
}

export function TodosTab({ projectId, userRole, userId, projectMembers }: TodosTabProps) {
  const colors = useColors();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [selected, setSelected] = useState<Todo | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const canCreate = userRole === "builder" || userRole === "contractor";

  const fetchTodos = useCallback(async () => {
    try {
      const res = await apiFetch(`/todos/${projectId}`);
      if (res.ok) {
        const rows = (await res.json()) as Todo[];
        setTodos(rows);
      }
    } catch { } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [projectId]);

  useEffect(() => { fetchTodos(); }, [fetchTodos]);

  const onRefresh = () => { setRefreshing(true); fetchTodos(); };

  const filteredTodos = todos.filter((t) => {
    if (filter === "mine") return t.assignedTo.includes(userId);
    if (filter === "urgent") return t.priority === "urgent";
    if (filter === "overdue") return isOverdue(t);
    return true;
  }).filter((t) => t.status !== "completed" || filter === "all");

  const sorted = [...filteredTodos].sort((a, b) => {
    const pa = PRIORITY_ORDER[a.priority] ?? 2;
    const pb = PRIORITY_ORDER[b.priority] ?? 2;
    if (pa !== pb) return pa - pb;
    if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;
    return 0;
  });

  const filters: { key: FilterKey; label: string }[] = [
    { key: "all", label: "All" },
    { key: "mine", label: "My Tasks" },
    { key: "urgent", label: "Urgent" },
    { key: "overdue", label: "Overdue" },
  ];

  if (loading) {
    return <View style={s.centered}><ActivityIndicator color={colors.primary} /></View>;
  }

  return (
    <View style={{ flex: 1 }}>
      {/* Filter pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={s.filterBar}
        contentContainerStyle={s.filterContent}
      >
        {filters.map((f) => (
          <TouchableOpacity
            key={f.key}
            onPress={() => setFilter(f.key)}
            style={[
              s.filterPill,
              { backgroundColor: filter === f.key ? colors.primary : colors.card, borderColor: filter === f.key ? colors.primary : colors.border },
            ]}
          >
            <Text style={[s.filterText, { color: filter === f.key ? "#fff" : colors.mutedForeground }]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {canCreate && (
        <TouchableOpacity
          style={[s.addBtn, { backgroundColor: colors.primary }]}
          onPress={() => setShowAdd(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={s.addBtnText}>Add To-Do</Text>
        </TouchableOpacity>
      )}

      <ScrollView
        contentContainerStyle={s.body}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {sorted.length === 0 && (
          <View style={s.empty}>
            <Ionicons name="checkmark-done-circle-outline" size={40} color={colors.mutedForeground} />
            <Text style={[s.emptyTitle, { color: colors.foreground }]}>
              {filter === "all" ? "No tasks yet" : "No tasks for this filter"}
            </Text>
          </View>
        )}

        {sorted.map((todo) => {
          const pc = PRIORITY_COLOR[todo.priority] ?? "#64748b";
          const overdue = isOverdue(todo);
          const totalItems = todo.checklistItems.length;
          const doneItems = todo.checklistItems.filter((i) => i.completed).length;
          const initials = todo.assignedToNames.map((n) => n.slice(0, 2).toUpperCase());

          return (
            <TouchableOpacity
              key={todo.id}
              style={[
                s.card,
                { backgroundColor: colors.card, borderColor: overdue ? "#ef4444" : colors.border },
              ]}
              onPress={() => setSelected(todo)}
              activeOpacity={0.85}
            >
              <View style={s.cardMain}>
                <View style={[s.priorityDot, { backgroundColor: pc }]} />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      s.cardTitle,
                      { color: todo.status === "completed" ? colors.mutedForeground : colors.foreground },
                      todo.status === "completed" && { textDecorationLine: "line-through" as const },
                    ]}
                    numberOfLines={2}
                  >
                    {todo.title}
                  </Text>
                  <View style={s.cardMeta}>
                    {todo.dueDate && (
                      <View style={s.metaItem}>
                        <Ionicons name="calendar-outline" size={11} color={overdue ? "#ef4444" : colors.mutedForeground} />
                        <Text style={[s.metaText, { color: overdue ? "#ef4444" : colors.mutedForeground }]}>{todo.dueDate}</Text>
                      </View>
                    )}
                    {totalItems > 0 && (
                      <View style={s.metaItem}>
                        <Ionicons name="checkbox-outline" size={11} color={colors.mutedForeground} />
                        <Text style={[s.metaText, { color: colors.mutedForeground }]}>{doneItems}/{totalItems}</Text>
                      </View>
                    )}
                    <View style={[s.statusPill, { backgroundColor: todo.status === "completed" ? "#dcfce7" : todo.status === "in_progress" ? "#fef9c3" : colors.muted }]}>
                      <Text style={[s.statusText, { color: todo.status === "completed" ? "#15803d" : todo.status === "in_progress" ? "#a16207" : colors.mutedForeground }]}>
                        {todo.status.replace("_", " ")}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={s.avatarStack}>
                  {initials.slice(0, 3).map((init, i) => (
                    <View key={i} style={[s.avatar, { backgroundColor: "#1e3a5f", marginLeft: i > 0 ? -8 : 0, zIndex: 3 - i }]}>
                      <Text style={s.avatarText}>{init}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <TodoDetailModal
        visible={!!selected}
        todo={selected}
        userRole={userRole}
        onClose={() => setSelected(null)}
        onUpdated={() => { setSelected(null); fetchTodos(); }}
      />

      <AddTodoModal
        visible={showAdd}
        projectId={projectId}
        projectMembers={projectMembers}
        onClose={() => setShowAdd(false)}
        onCreated={fetchTodos}
      />
    </View>
  );
}

const s = StyleSheet.create({
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  filterBar: { maxHeight: 56, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#e2e8f0" },
  filterContent: { paddingHorizontal: 16, paddingVertical: 10, gap: 8, flexDirection: "row" },
  filterPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  filterText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  addBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, margin: 16, marginBottom: 0, paddingVertical: 12, borderRadius: 12,
  },
  addBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_700Bold", fontWeight: "700" },
  body: { padding: 16, gap: 8, paddingBottom: 40 },
  empty: { alignItems: "center", paddingTop: 60, gap: 8 },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  card: { borderRadius: 12, borderWidth: 1, padding: 14 },
  cardMain: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  priorityDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  cardTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", fontWeight: "600", lineHeight: 20, marginBottom: 6 },
  cardMeta: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 3 },
  metaText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  statusPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  statusText: { fontSize: 10, fontFamily: "Inter_600SemiBold", fontWeight: "600", textTransform: "capitalize" },
  avatarStack: { flexDirection: "row", alignItems: "center" },
  avatar: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: "#0f172a" },
  avatarText: { color: "#fff", fontSize: 9, fontFamily: "Inter_700Bold", fontWeight: "700" },
});

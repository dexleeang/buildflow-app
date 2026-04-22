import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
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
import { useAppData, type Approval, type ApprovalStatus } from "@/context/AppDataContext";
import { ApprovalCard } from "@/components/ApprovalCard";
import { NewProjectActionSheet } from "@/components/NewProjectActionSheet";

export default function ApprovalsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { approvals, getUserProjects, updateApproval, getProjectById } = useAppData();
  const [filter, setFilter] = useState<string>("all");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [showSheet, setShowSheet] = useState(false);

  const canAdd = user.role === "builder" || user.role === "contractor";

  if (!user) return null;

  const projects = getUserProjects(user.id, user.role);
  const projectIds = new Set(projects.map((p) => p.id));
  const userApprovals = approvals.filter((a) => projectIds.has(a.projectId));

  const filtered = userApprovals.filter(
    (a) => filter === "all" || a.status === filter
  );

  const canAct = user.role === "client";

  const handleApprove = async (id: string) => {
    setLoadingId(id);
    await new Promise((r) => setTimeout(r, 600));
    updateApproval(id, "approved");
    setLoadingId(null);
  };

  const handleReject = async (id: string) => {
    setLoadingId(id);
    await new Promise((r) => setTimeout(r, 600));
    updateApproval(id, "rejected");
    setLoadingId(null);
  };

  const statusFilters = ["all", "pending", "approved", "rejected"];
  const pendingCount = userApprovals.filter((a) => a.status === "pending").length;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.navBackground,
            paddingTop: Platform.OS === "web" ? insets.top + 67 : insets.top + 16,
          },
        ]}
      >
        <View>
          <Text style={styles.headerTitle}>Adjustments</Text>
          {pendingCount > 0 && (
            <Text style={[styles.headerSub, { color: "#f97316" }]}>
              {pendingCount} pending review
            </Text>
          )}
        </View>
        <View style={styles.headerRight}>
          {canAdd && (
            <Pressable onPress={() => setShowSheet(true)} hitSlop={10}>
              <Ionicons name="add-circle-outline" size={28} color="#f97316" />
            </Pressable>
          )}
          <View style={[styles.pendingBadge, { backgroundColor: pendingCount > 0 ? colors.primary : "#334155" }]}>
            <Text style={styles.pendingBadgeText}>{pendingCount}</Text>
          </View>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.filterRow, { backgroundColor: colors.card, borderBottomColor: colors.border }]}
        contentContainerStyle={styles.filterContent}
      >
        {statusFilters.map((f) => (
          <Pressable
            key={f}
            onPress={() => setFilter(f)}
            style={({ pressed }) => [
              styles.filterChip,
              { backgroundColor: filter === f ? colors.primary : colors.muted, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Text
              style={[
                styles.filterChipText,
                { color: filter === f ? "#fff" : colors.mutedForeground },
              ]}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView
        contentContainerStyle={[
          styles.list,
          { paddingBottom: Platform.OS === "web" ? 120 : insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {filtered.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="checkmark-circle-outline" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {filter === "pending" ? "No pending approvals" : "No approvals found"}
            </Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              {filter === "pending"
                ? "All caught up! New requests will appear here."
                : "Try a different filter."}
            </Text>
          </View>
        ) : (
          filtered.map((approval) => {
            const project = getProjectById(approval.projectId);
            return (
              <View key={approval.id}>
                {project && (
                  <Text style={[styles.projectLabel, { color: colors.mutedForeground }]}>
                    {project.name}
                  </Text>
                )}
                <ApprovalCard
                  approval={approval}
                  canAct={canAct}
                  viewerRole={user.role}
                  onApprove={handleApprove}
                  onReject={handleReject}
                  loading={loadingId === approval.id}
                />
              </View>
            );
          })
        )}
      </ScrollView>

      <NewProjectActionSheet visible={showSheet} onClose={() => setShowSheet(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 12 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
  },
  headerSub: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    marginTop: 2,
  },
  pendingBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  pendingBadgeText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  filterRow: {
    borderBottomWidth: 1,
    maxHeight: 56,
  },
  filterContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: "500",
    fontFamily: "Inter_500Medium",
  },
  list: { padding: 16 },
  projectLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    marginBottom: 4,
    marginLeft: 2,
  },
  empty: {
    alignItems: "center",
    paddingTop: 80,
    gap: 10,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    marginTop: 8,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
});

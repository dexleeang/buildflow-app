import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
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
import { useAppData } from "@/context/AppDataContext";
import { ProjectCard } from "@/components/ProjectCard";
import { StatCard } from "@/components/StatCard";
import { SectionHeader } from "@/components/SectionHeader";
import { StatusBadge } from "@/components/StatusBadge";

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const {
    getUserProjects,
    getPendingApprovals,
    dailyUpdates,
    getProjectById,
    getTotalUnread,
    invoices,
  } = useAppData();

  if (!user) return null;

  const projects = getUserProjects(user.id, user.role);
  const pendingApprovals = getPendingApprovals(user.id, user.role);
  const unreadMessages = getTotalUnread(user.id);
  const recentUpdates = dailyUpdates
    .filter((u) => projects.some((p) => p.id === u.projectId))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);

  const unpaidInvoices = invoices.filter(
    (inv) =>
      (inv.status === "sent" || inv.status === "overdue" || inv.status === "partial") &&
      projects.some((p) => p.id === inv.projectId)
  );

  const greetingHour = new Date().getHours();
  const greeting =
    greetingHour < 12
      ? "Good morning"
      : greetingHour < 17
      ? "Good afternoon"
      : "Good evening";

  const firstName = user.fullName.split(/[& ,]/)[0];

  const roleColors = {
    client: colors.primary,
    builder: colors.secondary,
    contractor: colors.accent,
  };
  const roleColor = roleColors[user.role];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingBottom: Platform.OS === "web" ? 120 : insets.bottom + 100,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.navBackground,
            paddingTop: Platform.OS === "web" ? insets.top + 67 : insets.top + 16,
          },
        ]}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.greeting}>{greeting},</Text>
            <Text style={styles.name}>{firstName}</Text>
          </View>
          <View style={styles.headerRight}>
            {unreadMessages > 0 && (
              <Pressable
                style={styles.notificationBell}
                onPress={() => router.push("/(tabs)/messages" as any)}
              >
                <Ionicons name="chatbubble-outline" size={22} color="#fff" />
                <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                  <Text style={styles.badgeText}>{unreadMessages}</Text>
                </View>
              </Pressable>
            )}
            <View
              style={[
                styles.avatar,
                { backgroundColor: roleColor },
              ]}
            >
              <Text style={styles.avatarText}>
                {user.fullName
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.roleChipRow}>
          <View style={[styles.roleChip, { backgroundColor: `${roleColor}25`, borderColor: `${roleColor}60` }]}>
            <Text style={[styles.roleChipText, { color: roleColor }]}>
              {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
            </Text>
          </View>
          {user.companyName && (
            <Text style={styles.companyName}>{user.companyName}</Text>
          )}
        </View>
      </View>

      <View style={styles.body}>
        {/* Quick Stats */}
        <View style={styles.statsRow}>
          <StatCard
            label="Projects"
            value={String(projects.length)}
            icon="business-outline"
            color={roleColor}
          />
          <StatCard
            label="Pending"
            value={String(pendingApprovals.length)}
            icon="checkmark-circle-outline"
            color={pendingApprovals.length > 0 ? colors.warning : colors.success}
          />
          <StatCard
            label="Unread"
            value={String(unreadMessages)}
            icon="chatbubble-outline"
            color={unreadMessages > 0 ? colors.primary : colors.success}
          />
        </View>

        {/* Pending Approvals Alert */}
        {pendingApprovals.length > 0 && (
          <Pressable
            style={({ pressed }) => [
              styles.alertBanner,
              { backgroundColor: "#fff7ed", borderColor: "#fed7aa", opacity: pressed ? 0.9 : 1 },
            ]}
            onPress={() => router.push("/(tabs)/approvals" as any)}
          >
            <Ionicons name="time-outline" size={18} color={colors.primary} />
            <View style={styles.alertContent}>
              <Text style={[styles.alertTitle, { color: colors.foreground }]}>
                {pendingApprovals.length} Approval{pendingApprovals.length > 1 ? "s" : ""} Waiting
              </Text>
              <Text style={[styles.alertSub, { color: colors.mutedForeground }]}>
                Review and respond to pending requests
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.primary} />
          </Pressable>
        )}

        {/* Unpaid Invoices (Client view) */}
        {user.role === "client" && unpaidInvoices.length > 0 && (
          <Pressable
            style={({ pressed }) => [
              styles.alertBanner,
              { backgroundColor: "#fef3c7", borderColor: "#fcd34d", opacity: pressed ? 0.9 : 1 },
            ]}
            onPress={() => router.push("/(tabs)/finance" as any)}
          >
            <Ionicons name="receipt-outline" size={18} color={colors.warning} />
            <View style={styles.alertContent}>
              <Text style={[styles.alertTitle, { color: colors.foreground }]}>
                {unpaidInvoices.length} Invoice{unpaidInvoices.length > 1 ? "s" : ""} Outstanding
              </Text>
              <Text style={[styles.alertSub, { color: colors.mutedForeground }]}>
                View and pay open invoices
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.warning} />
          </Pressable>
        )}

        {/* Active Projects */}
        <SectionHeader
          title="Active Projects"
          action="See All"
          onAction={() => router.push("/(tabs)/projects" as any)}
        />
        {projects.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="business-outline" size={32} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No projects yet</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              {user.role === "builder"
                ? "Create your first project to get started."
                : "You will be added to projects by your builder."}
            </Text>
          </View>
        ) : (
          projects.slice(0, 2).map((p) => <ProjectCard key={p.id} project={p} />)
        )}

        {/* Recent Activity */}
        {recentUpdates.length > 0 && (
          <>
            <SectionHeader title="Recent Updates" />
            {recentUpdates.map((update) => {
              const project = getProjectById(update.projectId);
              return (
                <Pressable
                  key={update.id}
                  style={({ pressed }) => [
                    styles.updateCard,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                      opacity: pressed ? 0.92 : 1,
                    },
                  ]}
                  onPress={() => router.push(`/project/${update.projectId}` as any)}
                >
                  <View style={styles.updateHeader}>
                    <View
                      style={[
                        styles.updateAvatar,
                        {
                          backgroundColor:
                            update.authorRole === "builder"
                              ? "#1e3a5f"
                              : update.authorRole === "contractor"
                              ? "#0ea5e9"
                              : "#f97316",
                        },
                      ]}
                    >
                      <Text style={styles.updateAvatarText}>
                        {update.authorName
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)}
                      </Text>
                    </View>
                    <View style={styles.updateInfo}>
                      <Text style={[styles.updateAuthor, { color: colors.foreground }]}>
                        {update.authorName}
                      </Text>
                      <Text style={[styles.updateProject, { color: colors.primary }]}>
                        {project?.name}
                      </Text>
                    </View>
                    <Text style={[styles.updateDate, { color: colors.mutedForeground }]}>
                      {new Date(update.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </Text>
                  </View>
                  <Text
                    style={[styles.updateContent, { color: colors.foreground }]}
                    numberOfLines={2}
                  >
                    {update.content}
                  </Text>
                </Pressable>
              );
            })}
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {},
  header: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  greeting: {
    fontSize: 14,
    color: "#94a3b8",
    fontFamily: "Inter_400Regular",
  },
  name: {
    fontSize: 26,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  notificationBell: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#1e293b",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  roleChipRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  roleChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  roleChipText: {
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  companyName: {
    fontSize: 12,
    color: "#64748b",
    fontFamily: "Inter_400Regular",
  },
  body: {
    padding: 16,
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
    marginTop: 8,
  },
  alertBanner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
    marginBottom: 12,
  },
  alertContent: { flex: 1 },
  alertTitle: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    marginBottom: 1,
  },
  alertSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  emptyState: {
    borderRadius: 16,
    padding: 28,
    borderWidth: 1,
    alignItems: "center",
    gap: 8,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    marginTop: 4,
  },
  emptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 18,
  },
  updateCard: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  updateHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  updateAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  updateAvatarText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  updateInfo: { flex: 1 },
  updateAuthor: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  updateProject: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  updateDate: { fontSize: 12, fontFamily: "Inter_400Regular" },
  updateContent: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
});

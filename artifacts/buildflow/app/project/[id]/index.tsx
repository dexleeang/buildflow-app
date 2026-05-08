import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useAppData, type DailyUpdate, type UpdateCategory, type Message, type DrawingCategory, DRAWING_CATEGORIES, DRAWING_CATEGORY_LABELS, UPDATE_CATEGORIES } from "@/context/AppDataContext";
import { StatusBadge } from "@/components/StatusBadge";
import { LargePhotoGrid } from "@/components/UpdatePhotoCard";
import { CreateUpdateSheet } from "@/components/CreateUpdateSheet";
import { BudgetCard } from "@/components/BudgetCard";
import { TimeClockWidget } from "@/components/TimeClockWidget";
import { SelectionsTab } from "@/components/SelectionsTab";
import { TodosTab } from "@/components/TodosTab";

const BASE_TABS = [
  { key: "overview", label: "Overview" },
  { key: "schedule", label: "Schedule" },
  { key: "updates", label: "Updates" },
  { key: "changes", label: "Changes" },
  { key: "todos", label: "To-Dos" },
  { key: "selections", label: "Selections" },
  { key: "timelog", label: "Time Log" },
  { key: "files", label: "Files" },
  { key: "invoices", label: "Invoices" },
  { key: "quote", label: "Quote" },
];

// ─── Standalone UpdateCard — completely fresh component ───────────────────────

function UpdateCard({
  update,
  replyCount,
  unreadCount,
  projectId,
  onOpenThread,
  colors,
}: {
  update: DailyUpdate;
  replyCount: number;
  unreadCount: number;
  projectId: string;
  onOpenThread: () => void;
  colors: ReturnType<typeof import("@/hooks/useColors").useColors>;
}) {
  const cat = UPDATE_CATEGORIES.find((c) => c.key === update.category) ?? UPDATE_CATEGORIES[UPDATE_CATEGORIES.length - 1];
  const avatarColor = update.authorRole === "builder" ? "#1e3a5f" : update.authorRole === "contractor" ? "#0ea5e9" : "#f97316";
  const initials = update.authorName.split(" ").map((n) => n[0]).join("").slice(0, 2);
  const formatDate = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const roleCap = update.authorRole.charAt(0).toUpperCase() + update.authorRole.slice(1);
  const metaLine = [roleCap, formatDate(update.date), update.weather].filter(Boolean).join(" · ");

  return (
    <View style={[ucS.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {/* ── Category banner ── */}
      <View style={[ucS.catBanner, { backgroundColor: `${cat.color}18` }]}>
        <Ionicons name={cat.icon as any} size={12} color={cat.color} />
        <Text style={[ucS.catLabel, { color: cat.color }]}>{cat.label}</Text>
        {update.isOfficialUpdate && (
          <View style={[ucS.officialChip, { backgroundColor: `${cat.color}22` }]}>
            <Ionicons name="shield-checkmark" size={10} color={cat.color} />
            <Text style={[ucS.officialText, { color: cat.color }]}>Builder Update</Text>
          </View>
        )}
      </View>

      <View style={ucS.body}>
        {/* ── Author row ── */}
        <View style={ucS.authorRow}>
          <View style={[ucS.avatar, { backgroundColor: avatarColor }]}>
            <Text style={ucS.avatarText}>{initials}</Text>
          </View>
          <View style={ucS.authorInfo}>
            <Text style={[ucS.authorName, { color: colors.foreground }]}>{update.authorName}</Text>
            <Text style={[ucS.authorMeta, { color: colors.mutedForeground }]}>{metaLine}</Text>
          </View>
        </View>

        {/* ── Photos — PRIMARY content ── */}
        {update.photos.length > 0 ? (
          <View style={ucS.photoWrap}>
            <LargePhotoGrid photos={update.photos} />
          </View>
        ) : (
          <View style={[ucS.noPhoto, { backgroundColor: colors.muted }]}>
            <Ionicons name="camera-outline" size={22} color={colors.mutedForeground} />
            <Text style={[ucS.noPhotoText, { color: colors.mutedForeground }]}>No photos</Text>
          </View>
        )}

        {/* ── Caption — 2 lines max ── */}
        {!!update.content && (
          <Text style={[ucS.caption, { color: colors.mutedForeground }]} numberOfLines={2}>
            {update.content}
          </Text>
        )}

        {/* ── Blocker warning ── */}
        {update.blockers && update.blockers !== "None" && (
          <View style={ucS.blocker}>
            <Ionicons name="warning-outline" size={12} color="#ef4444" />
            <Text style={ucS.blockerText} numberOfLines={2}>{update.blockers}</Text>
          </View>
        )}

        {/* ── Reply in Chat ── */}
        <Pressable
          style={({ pressed }) => [
            ucS.replyBtn,
            { borderColor: unreadCount > 0 ? "#ef4444" : colors.border, opacity: pressed ? 0.7 : 1 },
          ]}
          onPress={onOpenThread}
        >
          <Ionicons name="chatbubble-outline" size={13} color={unreadCount > 0 ? "#ef4444" : colors.mutedForeground} />
          {unreadCount > 0 && <View style={ucS.replyDot} />}
          <Text style={[ucS.replyText, { color: unreadCount > 0 ? "#ef4444" : colors.mutedForeground }]}>
            {unreadCount > 0
              ? `${unreadCount} new ${unreadCount === 1 ? "reply" : "replies"}`
              : replyCount > 0
              ? `Reply in Chat · ${replyCount} ${replyCount === 1 ? "reply" : "replies"}`
              : "Reply in Chat"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const ucS = StyleSheet.create({
  card: {
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  catBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  catLabel: { fontSize: 11, fontWeight: "600", fontFamily: "Inter_600SemiBold", flex: 1 },
  officialChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  officialText: { fontSize: 10, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  body: { padding: 12, gap: 10 },
  authorRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: {
    width: 34, height: 34, borderRadius: 17,
    alignItems: "center", justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 11, fontWeight: "700", fontFamily: "Inter_700Bold" },
  authorInfo: { flex: 1 },
  authorName: { fontSize: 14, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  authorMeta: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  photoWrap: { borderRadius: 12, overflow: "hidden" },
  noPhoto: {
    height: 80, borderRadius: 12,
    alignItems: "center", justifyContent: "center",
    gap: 6, flexDirection: "row",
  },
  noPhotoText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  caption: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  blocker: {
    flexDirection: "row", alignItems: "flex-start", gap: 6,
    backgroundColor: "#fee2e2", borderRadius: 8, padding: 8,
  },
  blockerText: { flex: 1, fontSize: 12, fontFamily: "Inter_500Medium", color: "#dc2626", lineHeight: 17 },
  replyDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#ef4444",
    marginLeft: -2,
    marginTop: -6,
  },
  replyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  replyText: { fontSize: 12, fontFamily: "Inter_500Medium" },
});

export default function ProjectDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { id, archived: archivedParam } = useLocalSearchParams<{ id: string; archived?: string }>();
  const isArchived = archivedParam === "1";
  const {
    getProjectById,
    getProjectSchedule,
    getProjectUpdates,
    getProjectChangeOrders,
    getProjectFiles,
    getProjectInvoices,
    getProjectQuote,
    getProjectMessages,
    updateChangeOrder,
    getThreadUnreadCount,
    markThreadRead,
    getProjectDrawings,
    addDrawing,
    getProjectAuditLog,
  } = useAppData();

  const [activeTab, setActiveTab] = useState("overview");
  const [showCreateUpdate, setShowCreateUpdate] = useState(false);
  const [activeDrawingCategory, setActiveDrawingCategory] = useState<DrawingCategory | "all">("all");
  const [drawingSearchQuery, setDrawingSearchQuery] = useState("");

  const project = getProjectById(id ?? "");

  if (!project || !user) {
    return (
      <View style={[styles.notFound, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.foreground }}>Project not found</Text>
      </View>
    );
  }

  const TABS = [
    ...BASE_TABS,
    ...(project.status === "active" ? [{ key: "drawings", label: "Drawings" }] : []),
  ];

  const schedule = getProjectSchedule(project.id);
  const updates = getProjectUpdates(project.id).sort((a, b) =>
    b.date.localeCompare(a.date)
  );
  const changeOrders = getProjectChangeOrders(project.id);
  const files = getProjectFiles(project.id);
  const invoices = getProjectInvoices(project.id);
  const quote = getProjectQuote(project.id);
  const messages = getProjectMessages(project.id);
  const drawings = getProjectDrawings(project.id);
  const projectAuditLog = getProjectAuditLog(project.id);

  const canPostUpdates = !isArchived && (user.role === "builder" || user.role === "contractor");
  const canManage = !isArchived && user.role === "builder";
  const canApproveChanges = !isArchived && user.role === "client";

  const fmt = (amount: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(amount);

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });

  const scheduleStatusColor: Record<string, string> = {
    completed: "#22c55e",
    in_progress: colors.primary,
    upcoming: colors.mutedForeground,
    delayed: "#ef4444",
  };

  const renderOverview = () => (
    <ScrollView
      contentContainerStyle={styles.tabContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Progress */}
      <View
        style={[styles.progressCard, { backgroundColor: colors.card, borderColor: colors.border }]}
      >
        <View style={styles.progressHeader}>
          <View>
            <Text style={[styles.progressStage, { color: colors.foreground }]}>
              Current Stage
            </Text>
            <Text style={[styles.progressStageName, { color: colors.primary }]}>
              {project.stage}
            </Text>
          </View>
          <Text style={[styles.progressPct, { color: colors.foreground }]}>
            {project.completionPercent}%
          </Text>
        </View>
        <View style={[styles.progressBar, { backgroundColor: colors.muted }]}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: colors.primary,
                width: `${project.completionPercent}%` as any,
              },
            ]}
          />
        </View>
        <View style={styles.projectMeta}>
          <View style={styles.projectMetaItem}>
            <Ionicons name="calendar-outline" size={14} color={colors.mutedForeground} />
            <Text style={[styles.projectMetaText, { color: colors.mutedForeground }]}>
              Started {formatDate(project.startDate)}
            </Text>
          </View>
          <View style={styles.projectMetaItem}>
            <Ionicons name="flag-outline" size={14} color={colors.mutedForeground} />
            <Text style={[styles.projectMetaText, { color: colors.mutedForeground }]}>
              Est. completion {formatDate(project.estimatedEndDate)}
            </Text>
          </View>
        </View>
      </View>

      {/* Description */}
      <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          Project Description
        </Text>
        <Text style={[styles.descText, { color: colors.foreground }]}>
          {project.description}
        </Text>
      </View>

      {/* Team */}
      <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          Project Team
        </Text>
        <View style={styles.teamList}>
          <View style={styles.teamMember}>
            <View style={[styles.teamAvatar, { backgroundColor: "#1e3a5f" }]}>
              <Ionicons name="construct-outline" size={14} color="#fff" />
            </View>
            <View>
              <Text style={[styles.teamName, { color: colors.foreground }]}>
                Marcus Rivera
              </Text>
              <Text style={[styles.teamRole, { color: colors.mutedForeground }]}>
                Builder · Rivera Construction Co.
              </Text>
            </View>
          </View>
          <View style={styles.teamMember}>
            <View style={[styles.teamAvatar, { backgroundColor: "#0ea5e9" }]}>
              <Ionicons name="hammer-outline" size={14} color="#fff" />
            </View>
            <View>
              <Text style={[styles.teamName, { color: colors.foreground }]}>
                Sarah Chen
              </Text>
              <Text style={[styles.teamRole, { color: colors.mutedForeground }]}>
                Contractor · Chen Plumbing & HVAC
              </Text>
            </View>
          </View>
          <View style={styles.teamMember}>
            <View style={[styles.teamAvatar, { backgroundColor: "#f97316" }]}>
              <Ionicons name="home-outline" size={14} color="#fff" />
            </View>
            <View>
              <Text style={[styles.teamName, { color: colors.foreground }]}>
                James & Lisa Thompson
              </Text>
              <Text style={[styles.teamRole, { color: colors.mutedForeground }]}>
                Client
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Quick actions */}
      <View style={styles.quickActions}>
        <Pressable
          style={({ pressed }) => [
            styles.quickBtn,
            { backgroundColor: colors.secondary, opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={() => router.push(`/project/${project.id}/messages` as any)}
        >
          <Ionicons name="chatbubble-outline" size={18} color="#fff" />
          <Text style={styles.quickBtnText}>Message Team</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.quickBtn,
            { backgroundColor: colors.accent, opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={() => setActiveTab("schedule")}
        >
          <Ionicons name="calendar-outline" size={18} color="#fff" />
          <Text style={styles.quickBtnText}>Schedule</Text>
        </Pressable>
      </View>

      {/* Project Record (Audit Log) */}
      {projectAuditLog.length > 0 && (
        <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            Project Record
          </Text>
          {projectAuditLog.slice(0, 8).map((entry, idx) => {
            const entryColor =
              entry.event === "status_change" ? "#f97316" :
              entry.event === "proposal_accepted" ? "#22c55e" :
              entry.event === "proposal_declined" ? "#ef4444" :
              entry.event === "drawing_added" ? "#0ea5e9" :
              colors.mutedForeground;
            return (
              <View
                key={entry.id}
                style={{
                  flexDirection: "row",
                  gap: 12,
                  paddingVertical: 10,
                  borderBottomWidth: idx < Math.min(projectAuditLog.length, 8) - 1 ? 1 : 0,
                  borderBottomColor: colors.border,
                }}
              >
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: entryColor, marginTop: 5 }} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: "600", color: colors.foreground }}>{entry.event}</Text>
                  <Text style={{ fontSize: 11, color: colors.mutedForeground, marginTop: 2 }}>
                    {entry.actor} · {new Date(entry.timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </Text>
                </View>
              </View>
            );
          })}
          {projectAuditLog.length > 8 && (
            <Text style={{ fontSize: 12, color: colors.mutedForeground, textAlign: "center", marginTop: 8 }}>
              +{projectAuditLog.length - 8} more events
            </Text>
          )}
        </View>
      )}
    </ScrollView>
  );

  const renderSchedule = () => (
    <ScrollView
      contentContainerStyle={styles.tabContent}
      showsVerticalScrollIndicator={false}
    >
      {schedule.map((item, idx) => (
        <View key={item.id} style={styles.scheduleRow}>
          <View style={styles.scheduleTimeline}>
            <View
              style={[
                styles.scheduleCircle,
                {
                  backgroundColor:
                    item.status === "completed"
                      ? "#22c55e"
                      : item.status === "in_progress"
                      ? colors.primary
                      : item.status === "delayed"
                      ? "#ef4444"
                      : colors.border,
                  borderColor:
                    item.status === "in_progress" ? colors.primary : "transparent",
                },
              ]}
            >
              {item.status === "completed" && (
                <Ionicons name="checkmark" size={10} color="#fff" />
              )}
              {item.status === "in_progress" && (
                <Ionicons name="ellipse" size={6} color="#fff" />
              )}
            </View>
            {idx < schedule.length - 1 && (
              <View
                style={[
                  styles.scheduleLine,
                  {
                    backgroundColor:
                      item.status === "completed" ? "#22c55e" : colors.border,
                  },
                ]}
              />
            )}
          </View>
          <View
            style={[
              styles.scheduleContent,
              {
                backgroundColor:
                  item.status === "in_progress"
                    ? "#fff7ed"
                    : colors.card,
                borderColor:
                  item.status === "in_progress" ? "#fed7aa" : colors.border,
              },
            ]}
          >
            <View style={styles.scheduleContentTop}>
              <Text
                style={[
                  styles.scheduleTitle,
                  {
                    color:
                      item.status === "in_progress"
                        ? colors.primary
                        : colors.foreground,
                  },
                ]}
              >
                {item.title}
              </Text>
              <StatusBadge status={item.status} size="sm" />
            </View>
            <Text style={[styles.scheduleDates, { color: colors.mutedForeground }]}>
              {formatDate(item.startDate)} — {formatDate(item.endDate)}
            </Text>
            {item.description && (
              <Text
                style={[styles.scheduleDesc, { color: colors.mutedForeground }]}
              >
                {item.description}
              </Text>
            )}
          </View>
        </View>
      ))}
    </ScrollView>
  );

  const renderUpdates = () => (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={[styles.tabContent, { paddingBottom: canPostUpdates ? 100 : 24 }]}
        showsVerticalScrollIndicator={false}
      >
        {updates.map((update) => {
          const replyCount = messages.filter((m) => m.threadId === `update-${update.id}`).length;
          const unreadCount = getThreadUnreadCount(update.id, user.id);
          return (
            <UpdateCard
              key={update.id}
              update={update}
              replyCount={replyCount}
              unreadCount={unreadCount}
              projectId={project.id}
              onOpenThread={() => {
                markThreadRead(update.id, user.id);
                router.push(`/project/${project.id}/update-thread?updateId=${update.id}` as any);
              }}
              colors={colors}
            />
          );
        })}

        {updates.length === 0 && (
          <View style={styles.empty}>
            <Ionicons name="camera-outline" size={40} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No updates yet</Text>
            {canPostUpdates && (
              <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
                Tap + to post your first photo update
              </Text>
            )}
          </View>
        )}
      </ScrollView>

      {/* FAB — builders and contractors only */}
      {canPostUpdates && (
        <Pressable
          style={({ pressed }) => [styles.fab, { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 }]}
          onPress={() => setShowCreateUpdate(true)}
        >
          <Ionicons name="add" size={28} color="#fff" />
        </Pressable>
      )}
    </View>
  );

  const renderChangeOrders = () => (
    <ScrollView
      contentContainerStyle={styles.tabContent}
      showsVerticalScrollIndicator={false}
    >
      {changeOrders.map((co) => (
        <View
          key={co.id}
          style={[
            styles.changeCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.changeTop}>
            <View style={styles.changeTitleRow}>
              <Ionicons
                name="swap-horizontal-outline"
                size={16}
                color={colors.primary}
              />
              <Text
                style={[styles.changeTitle, { color: colors.foreground }]}
                numberOfLines={2}
              >
                {co.title}
              </Text>
            </View>
            <StatusBadge status={co.status} size="sm" />
          </View>
          <Text
            style={[styles.changeDesc, { color: colors.mutedForeground }]}
            numberOfLines={2}
          >
            {co.description}
          </Text>
          <View
            style={[styles.changeImpact, { backgroundColor: colors.muted }]}
          >
            <View style={styles.impactItem}>
              <Text style={[styles.impactLabel, { color: colors.mutedForeground }]}>
                Cost Impact
              </Text>
              <Text style={[styles.impactValue, { color: colors.primary }]}>
                +{fmt(co.costImpact)}
              </Text>
            </View>
            <View style={styles.impactDivider} />
            <View style={styles.impactItem}>
              <Text style={[styles.impactLabel, { color: colors.mutedForeground }]}>
                Time Impact
              </Text>
              <Text style={[styles.impactValue, { color: colors.foreground }]}>
                +{co.timeImpact} days
              </Text>
            </View>
            <View style={styles.impactDivider} />
            <View style={styles.impactItem}>
              <Text style={[styles.impactLabel, { color: colors.mutedForeground }]}>
                By
              </Text>
              <Text style={[styles.impactValue, { color: colors.foreground }]}>
                {co.submittedBy.split(" ")[0]}
              </Text>
            </View>
          </View>
          {canApproveChanges && co.status === "submitted" && (
            <View style={styles.changeActions}>
              <Pressable
                style={({ pressed }) => [
                  styles.rejectBtn,
                  { borderColor: "#ef4444", opacity: pressed ? 0.8 : 1 },
                ]}
                onPress={() => updateChangeOrder(co.id, "rejected")}
              >
                <Text style={[styles.rejectBtnText, { color: "#ef4444" }]}>
                  Reject
                </Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.approveBtn,
                  { backgroundColor: "#22c55e", opacity: pressed ? 0.8 : 1 },
                ]}
                onPress={() => updateChangeOrder(co.id, "approved")}
              >
                <Text style={styles.approveBtnText}>Approve</Text>
              </Pressable>
            </View>
          )}
        </View>
      ))}
      {changeOrders.length === 0 && (
        <View style={styles.empty}>
          <Ionicons
            name="swap-horizontal-outline"
            size={40}
            color={colors.mutedForeground}
          />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            No change orders
          </Text>
        </View>
      )}
    </ScrollView>
  );

  const renderFiles = () => (
    <ScrollView
      contentContainerStyle={styles.tabContent}
      showsVerticalScrollIndicator={false}
    >
      {files.map((file) => {
        const categoryColors: Record<string, string> = {
          plan: "#1e3a5f",
          permit: "#f97316",
          document: "#0ea5e9",
          photo: "#22c55e",
        };
        const catColor = categoryColors[file.category] || colors.primary;
        const icons: Record<string, any> = {
          plan: "map-outline",
          permit: "shield-checkmark-outline",
          document: "document-text-outline",
          photo: "image-outline",
        };
        return (
          <Pressable
            key={file.id}
            style={({ pressed }) => [
              styles.fileCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                opacity: pressed ? 0.9 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.fileIcon,
                { backgroundColor: `${catColor}20` },
              ]}
            >
              <Ionicons
                name={icons[file.category] || "document-outline"}
                size={20}
                color={catColor}
              />
            </View>
            <View style={styles.fileInfo}>
              <Text
                style={[styles.fileName, { color: colors.foreground }]}
                numberOfLines={1}
              >
                {file.name}
              </Text>
              <Text
                style={[styles.fileMeta, { color: colors.mutedForeground }]}
              >
                {file.category.charAt(0).toUpperCase() + file.category.slice(1)}{" "}
                · {file.size} ·{" "}
                {formatDate(file.uploadedAt)}
              </Text>
            </View>
            <Ionicons
              name="download-outline"
              size={18}
              color={colors.mutedForeground}
            />
          </Pressable>
        );
      })}
      {files.length === 0 && (
        <View style={styles.empty}>
          <Ionicons
            name="folder-open-outline"
            size={40}
            color={colors.mutedForeground}
          />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            No files uploaded
          </Text>
        </View>
      )}
    </ScrollView>
  );

  const renderInvoices = () => (
    <ScrollView
      contentContainerStyle={styles.tabContent}
      showsVerticalScrollIndicator={false}
    >
      {(project.budgetEstimated || project.budgetInvoiced || project.budgetPaid) ? (
        <BudgetCard
          budgetEstimated={project.budgetEstimated ?? 0}
          budgetApprovedChanges={project.budgetApprovedChanges ?? 0}
          budgetInvoiced={project.budgetInvoiced ?? 0}
          budgetPaid={project.budgetPaid ?? 0}
          role={user?.role}
        />
      ) : null}
      {invoices.map((inv) => (
        <View
          key={inv.id}
          style={[
            styles.invoiceCard,
            {
              backgroundColor: colors.card,
              borderColor:
                inv.status === "overdue" ? "#fca5a5" : colors.border,
            },
          ]}
        >
          <View style={styles.invoiceTop}>
            <Text style={[styles.invoiceNum, { color: colors.foreground }]}>
              {inv.invoiceNumber}
            </Text>
            <StatusBadge status={inv.status} size="sm" />
          </View>
          <View style={styles.invoiceMeta}>
            <Text style={[styles.invoiceAmount, { color: colors.foreground }]}>
              {fmt(inv.total)}
            </Text>
            {inv.amountPaid > 0 && inv.status !== "paid" && (
              <Text style={[styles.invoicePaid, { color: "#22c55e" }]}>
                {fmt(inv.amountPaid)} paid
              </Text>
            )}
          </View>
          <Text style={[styles.invoiceDue, { color: colors.mutedForeground }]}>
            Due {formatDate(inv.dueDate)} · Issued {formatDate(inv.issuedDate)}
          </Text>
        </View>
      ))}
      {invoices.length === 0 && (
        <View style={styles.empty}>
          <Ionicons
            name="receipt-outline"
            size={40}
            color={colors.mutedForeground}
          />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            No invoices yet
          </Text>
        </View>
      )}
    </ScrollView>
  );

  const renderQuote = () => (
    <ScrollView
      contentContainerStyle={styles.tabContent}
      showsVerticalScrollIndicator={false}
    >
      {quote ? (
        <View>
          <View
            style={[
              styles.quoteHeader,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.quoteHeaderTop}>
              <Text style={[styles.quoteTitle, { color: colors.foreground }]}>
                Initial Quote
              </Text>
              <StatusBadge status={quote.status} />
            </View>
            <Text style={[styles.quoteDate, { color: colors.mutedForeground }]}>
              Created {formatDate(quote.createdAt)}
            </Text>
          </View>
          {quote.items.map((item) => (
            <View
              key={item.id}
              style={[
                styles.quoteItem,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Text
                style={[styles.quoteItemDesc, { color: colors.foreground }]}
                numberOfLines={2}
              >
                {item.description}
              </Text>
              <View style={styles.quoteItemNumbers}>
                <Text
                  style={[
                    styles.quoteItemQty,
                    { color: colors.mutedForeground },
                  ]}
                >
                  {item.quantity > 1 ? `${item.quantity} × ${fmt(item.unitPrice)}` : ""}
                </Text>
                <Text
                  style={[styles.quoteItemTotal, { color: colors.foreground }]}
                >
                  {fmt(item.total)}
                </Text>
              </View>
            </View>
          ))}
          <View
            style={[
              styles.quoteTotals,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.quoteTotalRow}>
              <Text style={[styles.quoteTotalLabel, { color: colors.mutedForeground }]}>
                Subtotal
              </Text>
              <Text style={[styles.quoteTotalValue, { color: colors.foreground }]}>
                {fmt(quote.subtotal)}
              </Text>
            </View>
            <View style={styles.quoteTotalRow}>
              <Text style={[styles.quoteTotalLabel, { color: colors.mutedForeground }]}>
                Tax (8%)
              </Text>
              <Text style={[styles.quoteTotalValue, { color: colors.foreground }]}>
                {fmt(quote.tax)}
              </Text>
            </View>
            <View
              style={[
                styles.quoteTotalRow,
                styles.quoteTotalRowFinal,
                { borderTopColor: colors.border },
              ]}
            >
              <Text style={[styles.quoteTotalLabelBold, { color: colors.foreground }]}>
                Total
              </Text>
              <Text style={[styles.quoteTotalValueBold, { color: colors.primary }]}>
                {fmt(quote.total)}
              </Text>
            </View>
          </View>
          {quote.notes && (
            <View
              style={[
                styles.quoteNotes,
                { backgroundColor: colors.muted, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.quoteNotesText, { color: colors.mutedForeground }]}>
                {quote.notes}
              </Text>
            </View>
          )}
        </View>
      ) : (
        <View style={styles.empty}>
          <Ionicons name="document-text-outline" size={40} color={colors.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            No quote yet
          </Text>
        </View>
      )}
    </ScrollView>
  );

  const renderDrawings = () => {
    const filteredDrawings = drawings.filter((d) => {
      const matchesCat = activeDrawingCategory === "all" || d.category === activeDrawingCategory;
      const matchesSearch = !drawingSearchQuery.trim() ||
        d.name.toLowerCase().includes(drawingSearchQuery.toLowerCase()) ||
        (d.versionNote ?? "").toLowerCase().includes(drawingSearchQuery.toLowerCase());
      return matchesCat && matchesSearch;
    });

    const grouped: Record<string, typeof drawings> = {};
    filteredDrawings.forEach((d) => {
      if (!grouped[d.category]) grouped[d.category] = [];
      grouped[d.category].push(d);
    });

    const categoriesInView = activeDrawingCategory === "all"
      ? (Object.keys(grouped) as DrawingCategory[])
      : ([activeDrawingCategory] as DrawingCategory[]);

    return (
      <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>
        {/* Search */}
        <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: colors.card, borderRadius: 10, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, marginBottom: 12 }}>
          <Ionicons name="search-outline" size={16} color={colors.mutedForeground} />
          <TextInput
            style={{ flex: 1, paddingVertical: 10, paddingLeft: 8, fontSize: 14, color: colors.foreground }}
            placeholder="Search drawings..."
            placeholderTextColor={colors.mutedForeground}
            value={drawingSearchQuery}
            onChangeText={setDrawingSearchQuery}
          />
          {drawingSearchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setDrawingSearchQuery("")}>
              <Ionicons name="close-circle" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>

        {/* Category filter pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }} contentContainerStyle={{ gap: 8, paddingRight: 4 }}>
          <TouchableOpacity
            onPress={() => setActiveDrawingCategory("all")}
            style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: activeDrawingCategory === "all" ? colors.primary : colors.card, borderWidth: 1, borderColor: activeDrawingCategory === "all" ? colors.primary : colors.border }}
          >
            <Text style={{ fontSize: 13, fontWeight: "600", color: activeDrawingCategory === "all" ? "#fff" : colors.mutedForeground }}>All</Text>
          </TouchableOpacity>
          {DRAWING_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              onPress={() => setActiveDrawingCategory(cat)}
              style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: activeDrawingCategory === cat ? colors.primary : colors.card, borderWidth: 1, borderColor: activeDrawingCategory === cat ? colors.primary : colors.border }}
            >
              <Text style={{ fontSize: 13, fontWeight: "600", color: activeDrawingCategory === cat ? "#fff" : colors.mutedForeground }}>{DRAWING_CATEGORY_LABELS[cat]}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Upload button (builder/contractor only) */}
        {canPostUpdates && (
          <TouchableOpacity
            style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.primary, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 16, marginBottom: 20, justifyContent: "center" }}
            onPress={() => {
              const cat: DrawingCategory = activeDrawingCategory === "all" ? "architectural" : activeDrawingCategory;
              addDrawing({
                projectId: project.id,
                name: `Drawing ${drawings.length + 1}`,
                category: cat,
                fileType: "pdf",
                version: 1,
                uploadedBy: user.id,
                uploadedByName: user.fullName,
                uploadedByRole: user.role,
                uploadedAt: new Date().toISOString(),
                baseDrawingId: `drw-base-${Date.now()}`,
              });
            }}
          >
            <Ionicons name="cloud-upload-outline" size={18} color="#fff" />
            <Text style={{ fontSize: 14, fontWeight: "700", color: "#fff" }}>Upload Drawing</Text>
          </TouchableOpacity>
        )}

        {/* Grouped drawing cards */}
        {categoriesInView.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="folder-open-outline" size={40} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No drawings found</Text>
            <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
              {canPostUpdates ? "Upload your first drawing above." : "No drawings have been uploaded yet."}
            </Text>
          </View>
        ) : (
          categoriesInView.map((cat) => (
            <View key={cat} style={{ marginBottom: 20 }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: colors.mutedForeground, letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 10 }}>
                {DRAWING_CATEGORY_LABELS[cat]}
              </Text>
              {(grouped[cat] ?? []).map((drawing) => (
                <TouchableOpacity
                  key={drawing.id}
                  style={{ backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 10, flexDirection: "row", alignItems: "center", gap: 12 }}
                  activeOpacity={0.8}
                >
                  <View style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: colors.muted, alignItems: "center", justifyContent: "center" }}>
                    <Ionicons name={drawing.fileType === "pdf" ? "document-text-outline" : "image-outline"} size={24} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: "600", color: colors.foreground }} numberOfLines={1}>{drawing.name}</Text>
                    {drawing.versionNote ? <Text style={{ fontSize: 12, color: colors.mutedForeground, marginTop: 2 }} numberOfLines={1}>{drawing.versionNote}</Text> : null}
                    <Text style={{ fontSize: 11, color: colors.mutedForeground, marginTop: 4 }}>
                      {drawing.uploadedByName} · {new Date(drawing.uploadedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
                </TouchableOpacity>
              ))}
            </View>
          ))
        )}
      </ScrollView>
    );
  };

  const projectMembers = [
    ...(project.builderId ? [{ id: project.builderId, name: project.clientName ?? "Builder", role: "builder" }] : []),
    ...((project.contractorIds ?? []) as string[]).map((cid, i) => ({
      id: cid,
      name: `Contractor ${i + 1}`,
      role: "contractor",
    })),
  ];

  const renderTimelog = () => (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>
        {user && (user.role === "builder" || user.role === "contractor") && (
          <TimeClockWidget projectId={project.id} projectName={project.name} />
        )}
        {user?.role === "builder" && (
          <Text style={[{ fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 8 }, { color: colors.mutedForeground }]}>
            Tap the clock icon in a contractor's profile to view their full time log.
          </Text>
        )}
      </ScrollView>
    </View>
  );

  const renderSelections = () => (
    <SelectionsTab projectId={project.id} userRole={user?.role ?? "client"} />
  );

  const renderTodos = () => (
    <TodosTab
      projectId={project.id}
      userRole={user?.role ?? "client"}
      userId={user?.id ?? ""}
      projectMembers={projectMembers}
    />
  );

  const renderTab = () => {
    switch (activeTab) {
      case "overview": return renderOverview();
      case "schedule": return renderSchedule();
      case "updates": return renderUpdates();
      case "changes": return renderChangeOrders();
      case "timelog": return renderTimelog();
      case "selections": return renderSelections();
      case "todos": return renderTodos();
      case "files": return renderFiles();
      case "invoices": return renderInvoices();
      case "quote": return renderQuote();
      case "drawings": return renderDrawings();
      default: return renderOverview();
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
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
        <View style={styles.headerTop}>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={20} color="#fff" />
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.projectName} numberOfLines={1}>
              {project.name}
            </Text>
            <View style={styles.projectMeta2}>
              <StatusBadge status={project.status} size="sm" />
              <Text style={styles.projectStage}>{project.stage}</Text>
            </View>
          </View>
          <Pressable
            style={styles.msgBtn}
            onPress={() =>
              router.push(`/project/${project.id}/messages` as any)
            }
          >
            <Ionicons name="chatbubble-outline" size={18} color="#fff" />
          </Pressable>
        </View>
      </View>

      {/* Archived banner */}
      {isArchived && (
        <View style={[styles.archivedBanner, { backgroundColor: "#1e293b", borderBottomColor: "#334155" }]}>
          <Ionicons name="archive-outline" size={14} color="#94a3b8" />
          <Text style={[styles.archivedBannerText, { color: "#94a3b8" }]}>
            Completed · Archived · Read-only
          </Text>
        </View>
      )}

      {/* Tab Bar */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.tabBar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}
        contentContainerStyle={styles.tabBarContent}
      >
        {TABS.map((tab) => (
          <Pressable
            key={tab.key}
            style={[
              styles.tabBtn,
              activeTab === tab.key && [
                styles.tabBtnActive,
                { borderBottomColor: colors.primary },
              ],
            ]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Text
              style={[
                styles.tabBtnText,
                {
                  color:
                    activeTab === tab.key
                      ? colors.primary
                      : colors.mutedForeground,
                  fontFamily:
                    activeTab === tab.key
                      ? "Inter_600SemiBold"
                      : "Inter_400Regular",
                },
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Content */}
      <View
        style={[
          styles.tabContainer,
          {
            paddingBottom: Platform.OS === "web" ? 120 : insets.bottom + 100,
          },
        ]}
      >
        {renderTab()}
      </View>

      {/* Create Update Sheet */}
      <CreateUpdateSheet
        visible={showCreateUpdate}
        projectId={project.id}
        onClose={() => setShowCreateUpdate(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  notFound: { flex: 1, alignItems: "center", justifyContent: "center" },
  archivedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  archivedBannerText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#1e293b",
    alignItems: "center",
    justifyContent: "center",
  },
  headerCenter: { flex: 1 },
  projectName: {
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
    marginBottom: 4,
  },
  projectMeta2: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  projectStage: {
    fontSize: 12,
    color: "#94a3b8",
    fontFamily: "Inter_400Regular",
  },
  msgBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#1e293b",
    alignItems: "center",
    justifyContent: "center",
  },
  tabBar: {
    borderBottomWidth: 1,
    maxHeight: 48,
  },
  tabBarContent: {
    paddingHorizontal: 8,
  },
  tabBtn: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabBtnActive: {},
  tabBtnText: {
    fontSize: 14,
  },
  tabContainer: { flex: 1 },
  tabContent: { padding: 16 },

  // Overview
  progressCard: {
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  progressStage: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 2 },
  progressStageName: {
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  progressPct: {
    fontSize: 32,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 12,
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  projectMeta: { gap: 6 },
  projectMetaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  projectMetaText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  sectionCard: {
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    marginBottom: 8,
  },
  descText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  teamList: { gap: 14 },
  teamMember: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  teamAvatar: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  teamName: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  teamRole: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  quickActions: { flexDirection: "row", gap: 10 },
  quickBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  quickBtnText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },

  // Schedule
  scheduleRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 0,
  },
  scheduleTimeline: {
    alignItems: "center",
    width: 24,
  },
  scheduleCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  scheduleLine: {
    width: 2,
    flex: 1,
    minHeight: 16,
  },
  scheduleContent: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  scheduleContentTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
    gap: 8,
  },
  scheduleTitle: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    flex: 1,
  },
  scheduleDates: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 2 },
  scheduleDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 4, lineHeight: 17 },

  // Updates
  updateCard: {
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
    overflow: "hidden",
  },
  updateCatBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  updateCatLabel: { fontSize: 11, fontWeight: "600", fontFamily: "Inter_600SemiBold", flex: 1 },
  officialBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  officialText: { fontSize: 10, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  updateBody: { padding: 12 },
  updateHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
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
  updateAuthor: { fontSize: 14, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  updateRoleDate: { fontSize: 12, fontFamily: "Inter_400Regular" },
  updateTitle: { fontSize: 15, fontWeight: "700", fontFamily: "Inter_700Bold", marginBottom: 5 },
  updatePhotosRow: { marginBottom: 10 },
  noPhotoPlaceholder: { borderRadius: 12, paddingVertical: 24, alignItems: "center", gap: 6, marginBottom: 10 },
  noPhotoText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  updateCaption: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19, marginBottom: 10 },
  replyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 4,
  },
  replyBtnText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  fab: {
    position: "absolute",
    bottom: 24,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  updateMetaRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  updateMetaText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  blockerBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  blockerText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  emptySubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 4 },

  // Modals
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: "90%", paddingBottom: 0 },
  modalHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: "#334155", alignSelf: "center", marginTop: 12, marginBottom: 8 },

  // Update detail
  detailCatBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  detailCatLabel: { fontSize: 12, fontWeight: "600", fontFamily: "Inter_600SemiBold", flex: 1 },
  detailClose: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  detailBody: { padding: 16 },
  detailTitle: { fontSize: 18, fontWeight: "700", fontFamily: "Inter_700Bold", marginBottom: 8 },
  detailContent: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21, marginBottom: 16 },
  detailPhotosSection: { gap: 10 },
  detailPhotosLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", fontWeight: "600", letterSpacing: 0.8 },
  detailPhotosGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  detailPhotoCard: {
    width: 100,
    height: 100,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: 8,
  },
  detailPhotoLabel: { fontSize: 10, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 13 },

  // Create update
  createHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12 },
  createTitle: { fontSize: 17, fontWeight: "700", fontFamily: "Inter_700Bold" },
  createTitleInput: {
    marginHorizontal: 16, marginBottom: 10, borderRadius: 12, borderWidth: 1,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontFamily: "Inter_400Regular",
  },
  createContentInput: {
    marginHorizontal: 16, marginBottom: 16, borderRadius: 12, borderWidth: 1,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontFamily: "Inter_400Regular",
    minHeight: 100,
  },
  createCatLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginHorizontal: 16, marginBottom: 8 },
  catScroll: { marginBottom: 16 },
  catChip: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1,
  },
  catChipText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  createSubmitBtn: {
    marginHorizontal: 16, paddingVertical: 14, borderRadius: 12, alignItems: "center", justifyContent: "center",
  },
  createSubmitText: { fontSize: 15, fontWeight: "700", fontFamily: "Inter_700Bold" },
  createCaptionInput: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 68,
  },

  // Photo slots
  photoSlotsRow: {
    flexDirection: "row",
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 20,
  },
  photoSlotWrap: {
    flex: 1,
    position: "relative",
  },
  photoSlot: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  photoSlotImg: {
    width: "100%",
    height: "100%",
  },
  photoSlotRemove: {
    position: "absolute",
    top: 5,
    right: 5,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },

  // Action sheet
  actionSheetOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  actionSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 32,
  },
  actionSheetBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 24,
    paddingVertical: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  actionSheetBtnText: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    fontWeight: "500",
  },
  actionSheetCancel: {
    alignItems: "center",
    paddingVertical: 18,
    marginTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionSheetCancelText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    fontWeight: "500",
  },

  // Change orders
  changeCard: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  changeTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
    marginBottom: 8,
  },
  changeTitleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    flex: 1,
  },
  changeTitle: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    flex: 1,
  },
  changeDesc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
    marginBottom: 10,
  },
  changeImpact: {
    flexDirection: "row",
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  impactItem: { flex: 1, alignItems: "center" },
  impactLabel: { fontSize: 11, fontFamily: "Inter_400Regular", marginBottom: 3 },
  impactValue: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  impactDivider: { width: 1, backgroundColor: "#e2e8f0" },
  changeActions: {
    flexDirection: "row",
    gap: 10,
    justifyContent: "flex-end",
  },
  rejectBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1.5,
  },
  rejectBtnText: { fontSize: 13, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  approveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  approveBtnText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },

  // Files
  fileCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    marginBottom: 10,
    gap: 12,
  },
  fileIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  fileInfo: { flex: 1 },
  fileName: { fontSize: 14, fontWeight: "500", fontFamily: "Inter_500Medium", marginBottom: 2 },
  fileMeta: { fontSize: 12, fontFamily: "Inter_400Regular" },

  // Invoices
  invoiceCard: {
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  invoiceTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  invoiceNum: { fontSize: 15, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  invoiceMeta: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
    marginBottom: 4,
  },
  invoiceAmount: { fontSize: 20, fontWeight: "700", fontFamily: "Inter_700Bold" },
  invoicePaid: { fontSize: 13, fontFamily: "Inter_400Regular" },
  invoiceDue: { fontSize: 12, fontFamily: "Inter_400Regular" },

  // Quote
  quoteHeader: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  quoteHeaderTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  quoteTitle: { fontSize: 16, fontWeight: "700", fontFamily: "Inter_700Bold" },
  quoteDate: { fontSize: 12, fontFamily: "Inter_400Regular" },
  quoteItem: {
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    marginBottom: 6,
  },
  quoteItemDesc: { fontSize: 14, fontFamily: "Inter_500Medium", marginBottom: 4 },
  quoteItemNumbers: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  quoteItemQty: { fontSize: 12, fontFamily: "Inter_400Regular" },
  quoteItemTotal: { fontSize: 15, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  quoteTotals: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    marginTop: 8,
    marginBottom: 8,
    gap: 8,
  },
  quoteTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  quoteTotalRowFinal: {
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 2,
  },
  quoteTotalLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  quoteTotalValue: { fontSize: 14, fontFamily: "Inter_500Medium" },
  quoteTotalLabelBold: { fontSize: 16, fontWeight: "700", fontFamily: "Inter_700Bold" },
  quoteTotalValueBold: { fontSize: 18, fontWeight: "700", fontFamily: "Inter_700Bold" },
  quoteNotes: {
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
  },
  quoteNotesText: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },

  // Empty
  empty: {
    alignItems: "center",
    paddingTop: 60,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    marginTop: 8,
  },
});

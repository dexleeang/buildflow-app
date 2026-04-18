import { Feather, Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useAppData, type DailyUpdate, type UpdateCategory, type ScheduleItem } from "@/context/AppDataContext";
import { LargePhotoGrid } from "@/components/UpdatePhotoCard";

type SubTab = "updates" | "timeline";

const UPDATE_CATEGORIES: { key: UpdateCategory; label: string; icon: string; color: string }[] = [
  { key: "framing",     label: "Framing",     icon: "construct-outline",    color: "#b45309" },
  { key: "electrical",  label: "Electrical",  icon: "flash-outline",        color: "#d97706" },
  { key: "plumbing",    label: "Plumbing",    icon: "water-outline",        color: "#1d4ed8" },
  { key: "hvac",        label: "HVAC",        icon: "thermometer-outline",  color: "#0f766e" },
  { key: "roofing",     label: "Roofing",     icon: "home-outline",         color: "#92400e" },
  { key: "foundation",  label: "Foundation",  icon: "layers-outline",       color: "#6d28d9" },
  { key: "finishing",   label: "Finishing",   icon: "brush-outline",        color: "#7c3aed" },
  { key: "milestone",   label: "Milestone",   icon: "trophy-outline",       color: "#065f46" },
  { key: "issue",       label: "Issue",       icon: "warning-outline",      color: "#dc2626" },
  { key: "general",     label: "General",     icon: "camera-outline",       color: "#475569" },
];

const STATUS_COLORS: Record<string, string> = {
  completed: "#22c55e",
  in_progress: "#f97316",
  upcoming: "#0ea5e9",
  delayed: "#ef4444",
};

const STATUS_LABELS: Record<string, string> = {
  completed: "Completed",
  in_progress: "In Progress",
  upcoming: "Upcoming",
  delayed: "Delayed",
};

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatShortDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function UpdateCard({
  update,
  projectName,
  colors,
}: {
  update: DailyUpdate;
  projectName?: string;
  colors: ReturnType<typeof useColors>;
}) {
  const cat =
    UPDATE_CATEGORIES.find((c) => c.key === (update.category ?? "general")) ??
    UPDATE_CATEGORIES[UPDATE_CATEGORIES.length - 1];
  const roleCap = update.authorRole.charAt(0).toUpperCase() + update.authorRole.slice(1);
  const fmtDate = (d: string) =>
    new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const metaLine = [roleCap, fmtDate(update.date), update.weather].filter(Boolean).join(" · ");
  const initials = update.authorName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <View style={[ucS.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {/* ── Category banner ── */}
      <View style={[ucS.catBanner, { backgroundColor: `${cat.color}18` }]}>
        <Ionicons name={cat.icon as any} size={12} color={cat.color} />
        <Text style={[ucS.catLabel, { color: cat.color }]}>{cat.label}</Text>
        {update.isOfficialUpdate && (
          <View style={[ucS.chip, { backgroundColor: `${cat.color}22` }]}>
            <Text style={[ucS.chipText, { color: cat.color }]}>Official</Text>
          </View>
        )}
        {projectName && (
          <View style={[ucS.chip, { backgroundColor: colors.background, marginLeft: "auto" }]}>
            <Ionicons name="business-outline" size={10} color={colors.mutedForeground} />
            <Text style={[ucS.chipText, { color: colors.mutedForeground }]}>{projectName}</Text>
          </View>
        )}
      </View>

      <View style={ucS.body}>
        {/* ── Author row ── */}
        <View style={ucS.authorRow}>
          <View style={[ucS.avatar, { backgroundColor: `${cat.color}22` }]}>
            <Text style={[ucS.avatarText, { color: cat.color }]}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[ucS.authorName, { color: colors.foreground }]}>{update.authorName}</Text>
            <Text style={[ucS.metaLine, { color: colors.mutedForeground }]}>{metaLine}</Text>
          </View>
        </View>

        {/* ── Photos (primary content) ── */}
        {update.photos.length > 0 && (
          <View style={ucS.photosWrap}>
            <LargePhotoGrid photos={update.photos} />
          </View>
        )}

        {/* ── Caption (2 lines max) ── */}
        {update.content.trim().length > 0 && (
          <Text style={[ucS.caption, { color: colors.mutedForeground }]} numberOfLines={2}>
            {update.content}
          </Text>
        )}

        {/* ── Blocker ── */}
        {update.blockers && update.blockers !== "None" && (
          <View style={[ucS.blockerRow, { backgroundColor: "#ef444415", borderColor: "#ef444430" }]}>
            <Ionicons name="warning-outline" size={12} color="#ef4444" />
            <Text style={[ucS.blockerText, { color: "#ef4444" }]} numberOfLines={1}>
              {update.blockers}
            </Text>
          </View>
        )}

        {/* ── Reply in Chat pill ── */}
        <Pressable
          style={({ pressed }) => [ucS.replyBtn, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
          onPress={() =>
            router.push(
              `/project/${update.projectId}/update-thread?updateId=${update.id}` as any
            )
          }
        >
          <Ionicons name="chatbubble-outline" size={13} color={colors.mutedForeground} />
          <Text style={[ucS.replyBtnText, { color: colors.mutedForeground }]}>Reply in Chat</Text>
        </Pressable>
      </View>
    </View>
  );
}

function TimelineSection({
  projectName,
  items,
  colors,
}: {
  projectName: string;
  items: ScheduleItem[];
  colors: ReturnType<typeof useColors>;
}) {
  const sorted = [...items].sort(
    (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
  );
  return (
    <View style={styles.timelineSection}>
      <View style={[styles.projectLabel, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Ionicons name="business-outline" size={14} color={colors.primary} />
        <Text style={[styles.projectLabelText, { color: colors.foreground }]}>{projectName}</Text>
      </View>
      {sorted.map((item, idx) => {
        const color = STATUS_COLORS[item.status] || "#94a3b8";
        const isLast = idx === sorted.length - 1;
        return (
          <View key={item.id} style={styles.timelineRow}>
            <View style={styles.timelineLeft}>
              <View style={[styles.timelineDot, { backgroundColor: color, borderColor: `${color}40` }]}>
                {item.status === "completed" && (
                  <Ionicons name="checkmark" size={10} color="#fff" />
                )}
                {item.status === "in_progress" && (
                  <View style={styles.progressDotInner} />
                )}
              </View>
              {!isLast && <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />}
            </View>
            <View style={[styles.timelineCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.timelineCardHeader}>
                <Text style={[styles.timelineTitle, { color: colors.foreground }]}>{item.title}</Text>
                <View style={[styles.statusPill, { backgroundColor: `${color}20` }]}>
                  <Text style={[styles.statusPillText, { color }]}>{STATUS_LABELS[item.status]}</Text>
                </View>
              </View>
              {item.description && (
                <Text style={[styles.timelineDesc, { color: colors.mutedForeground }]}>{item.description}</Text>
              )}
              <View style={styles.timelineDates}>
                <Ionicons name="calendar-outline" size={12} color={colors.mutedForeground} />
                <Text style={[styles.timelineDateText, { color: colors.mutedForeground }]}>
                  {formatShortDate(item.startDate)} → {formatShortDate(item.endDate)}
                </Text>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function AddUpdateModal({
  visible,
  onClose,
  onSubmit,
  colors,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (content: string, weather: string) => void;
  colors: ReturnType<typeof useColors>;
}) {
  const [content, setContent] = useState("");
  const [weather, setWeather] = useState("");

  const handleSubmit = () => {
    if (!content.trim()) {
      Alert.alert("Required", "Please enter an update.");
      return;
    }
    onSubmit(content.trim(), weather.trim());
    setContent("");
    setWeather("");
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalSheet, { backgroundColor: colors.navBackground }]}>
          <View style={styles.modalHandle} />
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Post Site Update</Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={22} color={colors.mutedForeground} />
            </Pressable>
          </View>

          <View style={[styles.modalField, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <TextInput
              style={[styles.modalTextArea, { color: colors.foreground }]}
              placeholder="What happened on site today?"
              placeholderTextColor={colors.mutedForeground}
              value={content}
              onChangeText={setContent}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
            />
          </View>

          <View style={[styles.modalFieldRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="partly-sunny-outline" size={16} color={colors.mutedForeground} />
            <TextInput
              style={[styles.modalInput, { color: colors.foreground }]}
              placeholder="Weather conditions (optional)"
              placeholderTextColor={colors.mutedForeground}
              value={weather}
              onChangeText={setWeather}
            />
          </View>

          <View style={[styles.photoUploadBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="camera-outline" size={18} color={colors.mutedForeground} />
            <Text style={[styles.photoUploadText, { color: colors.mutedForeground }]}>
              Tap to attach photos (coming soon)
            </Text>
          </View>

          <Pressable
            style={({ pressed }) => [styles.submitBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
            onPress={handleSubmit}
          >
            <Text style={styles.submitBtnText}>Post Update</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

export default function ScheduleScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { getUserProjects, getProjectUpdates, getProjectSchedule, addDailyUpdate, projects } = useAppData();

  const [activeTab, setActiveTab] = useState<SubTab>("updates");
  const [showAddModal, setShowAddModal] = useState(false);

  if (!user) return null;

  const userProjects = getUserProjects(user.id, user.role);
  const isClientOnly = user.role === "client";
  const canPostUpdates = user.role === "builder" || user.role === "contractor";

  const allUpdates = userProjects
    .flatMap((p) => getProjectUpdates(p.id))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleAddUpdate = (content: string, weather: string) => {
    if (userProjects.length === 0) return;
    const projectId = userProjects[0].id;
    addDailyUpdate({
      projectId,
      authorId: user.id,
      authorName: user.fullName,
      authorRole: user.role,
      date: new Date().toISOString().split("T")[0],
      content,
      weather: weather || undefined,
      photos: [],
    });
    setShowAddModal(false);
  };

  const topPad = Platform.OS === "web" ? insets.top + 67 : insets.top;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.navBackground }]}>
        <Text style={styles.headerTitle}>Schedule</Text>
        {canPostUpdates && activeTab === "updates" && (
          <Pressable
            style={({ pressed }) => [styles.addBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
            onPress={() => setShowAddModal(true)}
          >
            <Feather name="plus" size={16} color="#fff" />
            <Text style={styles.addBtnText}>Add Update</Text>
          </Pressable>
        )}
      </View>

      <View style={[styles.tabBar, { backgroundColor: colors.navBackground, borderBottomColor: colors.border }]}>
        {(["updates", "timeline"] as SubTab[]).map((tab) => (
          <Pressable
            key={tab}
            style={[
              styles.tabPill,
              activeTab === tab && { backgroundColor: colors.primary },
            ]}
            onPress={() => setActiveTab(tab)}
          >
            <Ionicons
              name={tab === "updates" ? "newspaper-outline" : "git-branch-outline"}
              size={14}
              color={activeTab === tab ? "#fff" : colors.mutedForeground}
            />
            <Text
              style={[
                styles.tabPillText,
                { color: activeTab === tab ? "#fff" : colors.mutedForeground },
              ]}
            >
              {tab === "updates" ? "Updates" : "Timeline"}
            </Text>
          </Pressable>
        ))}
      </View>

      {activeTab === "updates" && (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Platform.OS === "web" ? 120 : insets.bottom + 100 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {allUpdates.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="newspaper-outline" size={48} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No updates yet</Text>
              <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
                {canPostUpdates
                  ? "Post your first site update to keep the client informed."
                  : "Your builder will post site updates here."}
              </Text>
            </View>
          ) : (
            allUpdates.map((u) => (
              <UpdateCard
                key={"update-" + u.id + "-v2"}
                update={u}
                projectName={userProjects.find((p) => p.id === u.projectId)?.name}
                colors={colors}
              />
            ))
          )}
        </ScrollView>
      )}

      {activeTab === "timeline" && (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Platform.OS === "web" ? 120 : insets.bottom + 100 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.legendRow}>
            {Object.entries(STATUS_LABELS).map(([key, label]) => (
              <View key={key} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: STATUS_COLORS[key] }]} />
                <Text style={[styles.legendText, { color: colors.mutedForeground }]}>{label}</Text>
              </View>
            ))}
          </View>

          {userProjects.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="calendar-outline" size={48} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No schedule found</Text>
            </View>
          ) : (
            userProjects.map((project) => (
              <TimelineSection
                key={project.id}
                projectName={project.name}
                items={getProjectSchedule(project.id)}
                colors={colors}
              />
            ))
          )}
        </ScrollView>
      )}

      <AddUpdateModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSubmit={handleAddUpdate}
        colors={colors}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addBtnText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  tabBar: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
  },
  tabPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "transparent",
  },
  tabPillText: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },

  legendRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },

  timelineSection: {
    marginBottom: 16,
  },
  projectLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 14,
    alignSelf: "flex-start",
  },
  projectLabelText: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  timelineRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 0,
  },
  timelineLeft: {
    alignItems: "center",
    width: 20,
    paddingTop: 14,
  },
  timelineDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  progressDotInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#fff",
  },
  timelineLine: {
    width: 2,
    flex: 1,
    marginTop: 2,
    marginBottom: -6,
  },
  timelineCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
    gap: 4,
  },
  timelineCardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    justifyContent: "space-between",
  },
  timelineTitle: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    flex: 1,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  timelineDesc: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 17,
  },
  timelineDates: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },
  timelineDateText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },

  empty: {
    alignItems: "center",
    paddingTop: 60,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  emptyDesc: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    paddingHorizontal: 30,
    lineHeight: 21,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 40,
    gap: 14,
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#334155",
    alignSelf: "center",
    marginBottom: 4,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  modalField: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  modalTextArea: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 100,
  },
  modalFieldRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 48,
  },
  modalInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  photoUploadBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    paddingVertical: 16,
    paddingHorizontal: 14,
    justifyContent: "center",
  },
  photoUploadText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  submitBtn: {
    borderRadius: 12,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  submitBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
});

const ucS = StyleSheet.create({
  card: {
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    marginBottom: 0,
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
  catLabel: {
    fontSize: 11,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    flex: 1,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  chipText: {
    fontSize: 10,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  body: {
    padding: 14,
    gap: 10,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 13,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  authorName: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  metaLine: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },
  photosWrap: {
    marginTop: 2,
  },
  caption: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: "Inter_400Regular",
  },
  blockerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  blockerText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  replyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  replyBtnText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    fontWeight: "500",
  },
});

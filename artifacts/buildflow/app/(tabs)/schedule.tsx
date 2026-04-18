import { Feather, Ionicons } from "@expo/vector-icons";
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
import { useAppData, type DailyUpdate, type ScheduleItem } from "@/context/AppDataContext";

type SubTab = "updates" | "timeline";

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

function getRoleColor(role: string) {
  if (role === "builder") return "#f97316";
  if (role === "contractor") return "#0ea5e9";
  return "#94a3b8";
}

function getRoleInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

function UpdateCard({ update, colors }: { update: DailyUpdate; colors: ReturnType<typeof useColors> }) {
  const roleColor = getRoleColor(update.authorRole);
  return (
    <View style={[styles.updateCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.updateHeader}>
        <View style={[styles.avatar, { backgroundColor: `${roleColor}20`, borderColor: `${roleColor}40` }]}>
          <Text style={[styles.avatarText, { color: roleColor }]}>{getRoleInitials(update.authorName)}</Text>
        </View>
        <View style={styles.updateMeta}>
          <Text style={[styles.authorName, { color: colors.foreground }]}>{update.authorName}</Text>
          <Text style={[styles.authorRole, { color: roleColor }]}>
            {update.authorRole.charAt(0).toUpperCase() + update.authorRole.slice(1)}
          </Text>
        </View>
        <View style={[styles.dateBadge, { backgroundColor: colors.background }]}>
          <Text style={[styles.dateText, { color: colors.mutedForeground }]}>{formatDate(update.date)}</Text>
        </View>
      </View>

      {update.weather && (
        <View style={styles.weatherRow}>
          <Ionicons name="partly-sunny-outline" size={13} color={colors.mutedForeground} />
          <Text style={[styles.weatherText, { color: colors.mutedForeground }]}>{update.weather}</Text>
        </View>
      )}

      <Text style={[styles.updateContent, { color: colors.foreground }]}>{update.content}</Text>

      {update.blockers && update.blockers !== "None" && (
        <View style={[styles.blockerRow, { backgroundColor: "#ef444415", borderColor: "#ef444430" }]}>
          <Ionicons name="warning-outline" size={13} color="#ef4444" />
          <Text style={[styles.blockerText, { color: "#ef4444" }]}>{update.blockers}</Text>
        </View>
      )}

      {update.photos.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photosRow}>
          {update.photos.map((p, i) => (
            <View key={i} style={[styles.photoPlaceholder, { backgroundColor: colors.background }]}>
              <Ionicons name="image-outline" size={24} color={colors.mutedForeground} />
            </View>
          ))}
        </ScrollView>
      ) : (
        <View style={[styles.noPhotosRow, { borderColor: colors.border }]}>
          <Ionicons name="camera-outline" size={14} color={colors.mutedForeground} />
          <Text style={[styles.noPhotosText, { color: colors.mutedForeground }]}>No photos attached</Text>
        </View>
      )}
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
            allUpdates.map((u) => <UpdateCard key={u.id} update={u} colors={colors} />)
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

  updateCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  updateHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 13,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  updateMeta: { flex: 1 },
  authorName: {
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  authorRole: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    fontWeight: "500",
  },
  dateBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  dateText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  weatherRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  weatherText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  updateContent: {
    fontSize: 14,
    lineHeight: 21,
    fontFamily: "Inter_400Regular",
  },
  blockerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  blockerText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  photosRow: { marginTop: 2 },
  photoPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 10,
    marginRight: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  noPhotosRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    borderTopWidth: 1,
    marginTop: 2,
  },
  noPhotosText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },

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

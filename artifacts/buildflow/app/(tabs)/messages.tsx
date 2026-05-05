import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { VoiceMicButton } from "@/components/VoiceMicButton";
import { useAuth } from "@/context/AuthContext";
import { useAppData } from "@/context/AppDataContext";
import { useActiveProject } from "@/context/ActiveProjectContext";

export default function MessagesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { getUserProjects, getProjectMessages, getProjectById } = useAppData();
  const { activeProjectId } = useActiveProject();

  const [search, setSearch] = useState("");
  const [showProjectPicker, setShowProjectPicker] = useState(false);

  if (!user) return null;

  const projects = getUserProjects(user.id, user.role);
  const projectsWithMessages = projects
    .map((project) => {
      const messages = getProjectMessages(project.id);
      const latest = messages[messages.length - 1];
      const unread = messages.filter((m) => !m.isRead && m.senderId !== user.id).length;
      return { project, messages, latest, unread };
    })
    .filter((pw) => pw.messages.length > 0)
    .filter(
      (pw) =>
        !search ||
        pw.project.name.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      if (!a.latest) return 1;
      if (!b.latest) return -1;
      return b.latest.timestamp.localeCompare(a.latest.timestamp);
    });

  const formatTime = (ts: string) => {
    const d = new Date(ts);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    if (diffHours < 24) {
      return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    }
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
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
        <Text style={styles.headerTitle}>Messages</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <VoiceMicButton />
          <Pressable
            style={[styles.composeBtn, { backgroundColor: colors.primary }]}
            onPress={() => {
              if (projects.length === 0) return;
              const target = activeProjectId
                ? projects.find((p) => p.id === activeProjectId) ?? projects[0]
                : projects[0];
              if (projects.length === 1) {
                router.push(`/project/${target.id}/messages` as any);
              } else {
                setShowProjectPicker(true);
              }
            }}
          >
            <Ionicons name="create-outline" size={18} color="#fff" />
          </Pressable>
        </View>
      </View>

      {/* Search */}
      <View style={[styles.searchContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={[styles.searchInput, { backgroundColor: colors.muted }]}>
          <Ionicons name="search-outline" size={16} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchText, { color: colors.foreground }]}
            value={search}
            onChangeText={setSearch}
            placeholder="Search projects..."
            placeholderTextColor={colors.mutedForeground}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={16} color={colors.mutedForeground} />
            </Pressable>
          )}
        </View>
      </View>

      <FlatList
        data={projectsWithMessages}
        keyExtractor={(item) => item.project.id}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: Platform.OS === "web" ? 120 : insets.bottom + 100 },
        ]}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="chatbubbles-outline" size={44} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              No messages yet
            </Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Messages from your projects will appear here
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [
              styles.threadItem,
              {
                backgroundColor: item.unread > 0 ? "#fff" : colors.card,
                borderColor: colors.border,
                opacity: pressed ? 0.9 : 1,
              },
            ]}
            onPress={() =>
              router.push(`/project/${item.project.id}/messages` as any)
            }
          >
            <View
              style={[
                styles.projectAvatar,
                { backgroundColor: colors.secondary },
              ]}
            >
              <Ionicons name="business-outline" size={18} color="#fff" />
            </View>
            <View style={styles.threadContent}>
              <View style={styles.threadTop}>
                <Text
                  style={[
                    styles.projectName,
                    {
                      color: colors.foreground,
                      fontFamily:
                        item.unread > 0 ? "Inter_700Bold" : "Inter_600SemiBold",
                    },
                  ]}
                  numberOfLines={1}
                >
                  {item.project.name}
                </Text>
                <Text style={[styles.timeText, { color: colors.mutedForeground }]}>
                  {item.latest ? formatTime(item.latest.timestamp) : ""}
                </Text>
              </View>
              {item.latest && (
                <Text
                  style={[
                    styles.previewText,
                    {
                      color:
                        item.unread > 0
                          ? colors.foreground
                          : colors.mutedForeground,
                      fontFamily:
                        item.unread > 0
                          ? "Inter_500Medium"
                          : "Inter_400Regular",
                    },
                  ]}
                  numberOfLines={1}
                >
                  <Text
                    style={{
                      color: colors.mutedForeground,
                      fontFamily: "Inter_400Regular",
                    }}
                  >
                    {item.latest.senderName.split(" ")[0]}:{" "}
                  </Text>
                  {item.latest.content}
                </Text>
              )}
            </View>
            {item.unread > 0 && (
              <View
                style={[
                  styles.unreadBadge,
                  { backgroundColor: colors.primary },
                ]}
              >
                <Text style={styles.unreadText}>{item.unread}</Text>
              </View>
            )}
          </Pressable>
        )}
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
        )}
      />

      <Modal
        visible={showProjectPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowProjectPicker(false)}
      >
        <Pressable style={styles.pickerOverlay} onPress={() => setShowProjectPicker(false)}>
          <View style={[styles.pickerSheet, { backgroundColor: colors.navBackground }]}>
            <View style={styles.pickerHandle} />
            <Text style={[styles.pickerTitle, { color: colors.foreground }]}>New Message — Select a Project</Text>
            {projects.map((p) => (
              <Pressable
                key={p.id}
                style={({ pressed }) => [
                  styles.pickerItem,
                  { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
                ]}
                onPress={() => {
                  setShowProjectPicker(false);
                  router.push(`/project/${p.id}/messages` as any);
                }}
              >
                <View style={[styles.pickerAvatar, { backgroundColor: colors.secondary }]}>
                  <Ionicons name="business-outline" size={16} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.pickerName, { color: colors.foreground }]} numberOfLines={1}>{p.name}</Text>
                  <Text style={[styles.pickerAddr, { color: colors.mutedForeground }]} numberOfLines={1}>{p.address}</Text>
                </View>
                <Ionicons name="chevron-forward" size={14} color={colors.mutedForeground} />
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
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
  composeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  searchInput: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 8,
  },
  searchText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  list: { paddingTop: 4 },
  threadItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 12,
    borderWidth: 0,
  },
  separator: { height: 1, marginLeft: 72 },
  projectAvatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  threadContent: { flex: 1 },
  threadTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 3,
  },
  projectName: { fontSize: 15, flex: 1 },
  timeText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  previewText: { fontSize: 14 },
  unreadBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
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
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "flex-end",
  },
  pickerSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 40,
    gap: 12,
  },
  pickerHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#334155",
    alignSelf: "center",
    marginBottom: 4,
  },
  pickerTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
    marginBottom: 4,
  },
  pickerItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  pickerAvatar: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  pickerName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  pickerAddr: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
});

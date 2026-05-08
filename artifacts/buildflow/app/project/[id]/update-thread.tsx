import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useAppData } from "@/context/AppDataContext";
import { MessageBubble } from "@/components/MessageBubble";
import { useMemo } from "react";
import { PhotoAnnotationViewer } from "@/components/PhotoAnnotationViewer";

const UPDATE_CATEGORIES: Record<string, { icon: string; color: string; label: string }> = {
  framing:    { icon: "construct-outline", color: "#b45309", label: "Framing" },
  electrical: { icon: "flash-outline",    color: "#d97706", label: "Electrical" },
  plumbing:   { icon: "water-outline",    color: "#1d4ed8", label: "Plumbing" },
  hvac:       { icon: "thermometer-outline", color: "#0f766e", label: "HVAC" },
  roofing:    { icon: "home-outline",     color: "#92400e", label: "Roofing" },
  foundation: { icon: "layers-outline",   color: "#6d28d9", label: "Foundation" },
  finishing:  { icon: "brush-outline",    color: "#7c3aed", label: "Finishing" },
  milestone:  { icon: "trophy-outline",   color: "#065f46", label: "Milestone" },
  issue:      { icon: "warning-outline",  color: "#dc2626", label: "Issue" },
  general:    { icon: "camera-outline",   color: "#475569", label: "General" },
};

export default function UpdateThreadScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { id, updateId } = useLocalSearchParams<{ id: string; updateId: string }>();
  const { getProjectById, getProjectUpdates, messages, addMessage, markThreadRead, threadReadAt } = useAppData();
  const [text, setText] = useState("");
  const [viewingPhoto, setViewingPhoto] = useState<{ uri?: string | null; color?: string } | null>(null);
  const flatListRef = useRef<FlatList>(null);

  const project = getProjectById(id ?? "");
  const update = getProjectUpdates(id ?? "").find((u) => u.id === updateId);

  const threadId = `update-${updateId}`;
  const threadMessages = messages
    .filter((m) => m.projectId === id && m.threadId === threadId)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

  // Capture the "lastRead" timestamp at the moment this screen opens, BEFORE marking read
  const lastReadAtOpen = useMemo(() => {
    if (!updateId || !user) return 0;
    const key = `${updateId}:${user.id}`;
    return threadReadAt[key] ?? 0;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally no deps — snapshot at mount

  useEffect(() => {
    if (updateId && user) markThreadRead(updateId, user.id);
  }, [updateId, user?.id]);

  useEffect(() => {
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: false }), 100);
  }, [threadMessages.length]);

  if (!project || !update || !user) return null;

  const cat = UPDATE_CATEGORIES[update.category ?? "general"] ?? UPDATE_CATEGORIES.general;
  const avatarColor = update.authorRole === "builder" ? "#1e3a5f" : update.authorRole === "contractor" ? "#0ea5e9" : "#f97316";
  const initials = update.authorName.split(" ").map((n) => n[0]).join("").slice(0, 2);

  const handleSend = () => {
    if (!text.trim()) return;
    addMessage({
      projectId: project.id,
      threadId,
      senderId: user.id,
      senderName: user.fullName,
      senderRole: user.role,
      content: text.trim(),
    });
    setText("");
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 50);
  };

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  return (
    <KeyboardAvoidingView
      style={[s.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View style={[s.header, { backgroundColor: colors.navBackground, paddingTop: Platform.OS === "web" ? insets.top + 67 : insets.top + 16 }]}>
        <Pressable style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color="#fff" />
        </Pressable>
        <View style={s.headerInfo}>
          <Text style={s.headerTitle} numberOfLines={1}>{update.title ?? "Update Thread"}</Text>
          <Text style={s.headerSub}>{project.name} · Photo Discussion</Text>
        </View>
      </View>

      {/* Pinned update card */}
      <View style={[s.pinnedCard, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={[s.pinnedCatBanner, { backgroundColor: `${cat.color}15` }]}>
          <Ionicons name={cat.icon as any} size={12} color={cat.color} />
          <Text style={[s.pinnedCatText, { color: cat.color }]}>{cat.label}</Text>
          {update.isOfficialUpdate && (
            <>
              <View style={s.pinnedDot} />
              <Ionicons name="shield-checkmark" size={11} color={cat.color} />
              <Text style={[s.pinnedCatText, { color: cat.color }]}>Builder Update</Text>
            </>
          )}
        </View>

        <View style={s.pinnedBody}>
          {/* Photo thumbnails row — tappable to open annotation viewer */}
          {update.photos.length > 0 && (
            <View style={s.pinnedPhotos}>
              {update.photos.slice(0, 4).map((photo) => (
                <Pressable
                  key={photo.id}
                  style={[s.pinnedPhoto, { backgroundColor: `${photo.color}25`, borderColor: `${photo.color}50` }]}
                  onPress={() => setViewingPhoto({ uri: photo.uri, color: photo.color })}
                >
                  <Ionicons name="camera-outline" size={14} color={photo.color} />
                </Pressable>
              ))}
              {update.photos.length > 4 && (
                <View style={[s.pinnedPhotoMore, { backgroundColor: colors.muted }]}>
                  <Text style={[s.pinnedPhotoMoreText, { color: colors.mutedForeground }]}>+{update.photos.length - 4}</Text>
                </View>
              )}
            </View>
          )}
          {/* Annotation viewer */}
          <PhotoAnnotationViewer
            visible={!!viewingPhoto}
            photoUri={viewingPhoto?.uri}
            photoColor={viewingPhoto?.color}
            userRole={user.role}
            onClose={() => setViewingPhoto(null)}
          />

          <View style={s.pinnedMeta}>
            <View style={[s.pinnedAvatar, { backgroundColor: avatarColor }]}>
              <Text style={s.pinnedAvatarText}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.pinnedAuthor, { color: colors.foreground }]}>{update.authorName}</Text>
              <Text style={[s.pinnedDate, { color: "#64748b" }]}>{formatDate(update.date)}</Text>
            </View>
          </View>

          {update.content ? (
            <Text style={[s.pinnedCaption, { color: colors.mutedForeground }]} numberOfLines={2}>
              {update.content}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Thread messages */}
      <FlatList
        ref={flatListRef}
        data={threadMessages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={s.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={
          <View style={s.emptyState}>
            <Ionicons name="chatbubbles-outline" size={36} color={colors.mutedForeground} />
            <Text style={[s.emptyTitle, { color: colors.foreground }]}>Start the discussion</Text>
            <Text style={[s.emptyText, { color: colors.mutedForeground }]}>
              Ask a question or leave a comment about this update
            </Text>
          </View>
        }
        renderItem={({ item, index }) => {
          const isFirstUnread =
            lastReadAtOpen > 0 &&
            item.senderId !== user.id &&
            new Date(item.timestamp).getTime() > lastReadAtOpen &&
            (index === 0 ||
              !(new Date(threadMessages[index - 1].timestamp).getTime() > lastReadAtOpen &&
                threadMessages[index - 1].senderId !== user.id));
          return (
            <>
              {isFirstUnread && (
                <View style={s.newDivider}>
                  <View style={[s.newDividerLine, { backgroundColor: "#f97316" }]} />
                  <Text style={s.newDividerLabel}>New</Text>
                  <View style={[s.newDividerLine, { backgroundColor: "#f97316" }]} />
                </View>
              )}
              <MessageBubble message={item} isOwn={item.senderId === user.id} />
            </>
          );
        }}
      />

      {/* Input */}
      <View style={[s.inputBar, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 8 }]}>
        <TextInput
          style={[s.input, { backgroundColor: colors.muted, color: colors.foreground }]}
          value={text}
          onChangeText={setText}
          placeholder="Reply to this update..."
          placeholderTextColor={colors.mutedForeground}
          multiline
          maxLength={1000}
        />
        <Pressable
          style={({ pressed }) => [s.sendBtn, { backgroundColor: text.trim() ? colors.primary : colors.muted, opacity: pressed ? 0.8 : 1 }]}
          onPress={handleSend}
          disabled={!text.trim()}
        >
          <Ionicons name="send" size={18} color={text.trim() ? "#fff" : colors.mutedForeground} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: "#1e293b",
    alignItems: "center", justifyContent: "center",
  },
  headerInfo: { flex: 1 },
  headerTitle: { fontSize: 15, fontWeight: "700", fontFamily: "Inter_700Bold", color: "#fff" },
  headerSub: { fontSize: 12, color: "#94a3b8", fontFamily: "Inter_400Regular", marginTop: 1 },

  pinnedCard: { borderBottomWidth: 1 },
  pinnedCatBanner: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 14, paddingVertical: 7,
  },
  pinnedCatText: { fontSize: 11, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  pinnedDot: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: "#475569" },
  pinnedBody: { paddingHorizontal: 14, paddingBottom: 12, gap: 8 },
  pinnedPhotos: { flexDirection: "row", gap: 6 },
  pinnedPhoto: {
    width: 44, height: 44, borderRadius: 8, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },
  pinnedPhotoMore: {
    width: 44, height: 44, borderRadius: 8,
    alignItems: "center", justifyContent: "center",
  },
  pinnedPhotoMoreText: { fontSize: 12, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  pinnedMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  pinnedAvatar: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: "center", justifyContent: "center",
  },
  pinnedAvatarText: { color: "#fff", fontSize: 10, fontWeight: "700", fontFamily: "Inter_700Bold" },
  pinnedAuthor: { fontSize: 13, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  pinnedDate: { fontSize: 11, fontFamily: "Inter_400Regular" },
  pinnedCaption: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },

  messagesList: { paddingTop: 12, paddingHorizontal: 4, paddingBottom: 8 },
  emptyState: { alignItems: "center", paddingTop: 48, gap: 10, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 16, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  emptyText: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 19 },

  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: 12,
    borderTopWidth: 1,
    gap: 8,
  },
  input: {
    flex: 1, borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 10,
    fontSize: 14, fontFamily: "Inter_400Regular",
    maxHeight: 100,
  },
  sendBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },

  newDivider: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginVertical: 8,
    gap: 8,
  },
  newDividerLine: { flex: 1, height: 1, opacity: 0.5 },
  newDividerLabel: {
    color: "#f97316",
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    letterSpacing: 0.5,
  },
});

import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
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
import { useAppData, type MessageAttachment, type UpdatePhoto } from "@/context/AppDataContext";
import { MessageBubble } from "@/components/MessageBubble";
import { PhotoThumb } from "@/components/UpdatePhotoCard";

const CATEGORY_COLORS: Record<string, string> = {
  framing: "#b45309",
  electrical: "#d97706",
  plumbing: "#1d4ed8",
  finishing: "#7c3aed",
  issue: "#dc2626",
  milestone: "#065f46",
  general: "#475569",
  hvac: "#0f766e",
  roofing: "#92400e",
  foundation: "#6d28d9",
};

function UpdateImagePickerModal({
  visible,
  projectId,
  onClose,
  onSelectPhoto,
}: {
  visible: boolean;
  projectId: string;
  onClose: () => void;
  onSelectPhoto: (attachment: MessageAttachment) => void;
}) {
  const colors = useColors();
  const { getProjectUpdates } = useAppData();
  const updates = getProjectUpdates(projectId).filter((u) => u.photos.length > 0);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={pickerStyles.overlay}>
        <View style={[pickerStyles.sheet, { backgroundColor: colors.navBackground }]}>
          <View style={pickerStyles.handle} />
          <View style={pickerStyles.header}>
            <Text style={[pickerStyles.title, { color: colors.foreground }]}>Choose from Project Updates</Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={22} color={colors.mutedForeground} />
            </Pressable>
          </View>
          {updates.length === 0 ? (
            <View style={pickerStyles.empty}>
              <Ionicons name="images-outline" size={40} color={colors.mutedForeground} />
              <Text style={[pickerStyles.emptyText, { color: colors.mutedForeground }]}>
                No update photos yet
              </Text>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
              {updates.map((update) => (
                <View key={update.id} style={pickerStyles.updateGroup}>
                  <View style={pickerStyles.updateGroupHeader}>
                    <Ionicons name="newspaper-outline" size={14} color={colors.primary} />
                    <Text style={[pickerStyles.updateGroupTitle, { color: colors.foreground }]}>
                      {update.title || update.date}
                    </Text>
                    <Text style={[pickerStyles.updateGroupDate, { color: colors.mutedForeground }]}>
                      {update.date}
                    </Text>
                  </View>
                  <View style={pickerStyles.photoRow}>
                    {update.photos.map((photo) => (
                      <Pressable
                        key={photo.id}
                        onPress={() => {
                          onSelectPhoto({
                            id: `att-${Date.now()}-${photo.id}`,
                            type: "update_photo",
                            sourceUpdateId: update.id,
                            sourceUpdatePhotoId: photo.id,
                            updateTitle: update.title || update.date,
                            photoLabel: photo.label,
                            photoColor: photo.color,
                          });
                          onClose();
                        }}
                      >
                        <View style={[pickerStyles.photoItem, { backgroundColor: `${photo.color}20`, borderColor: `${photo.color}50` }]}>
                          <Ionicons name="camera-outline" size={22} color={photo.color} />
                          {photo.label && (
                            <Text style={[pickerStyles.photoLabel, { color: photo.color }]} numberOfLines={2}>
                              {photo.label}
                            </Text>
                          )}
                        </View>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ))}
              <View style={{ height: 40 }} />
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

export default function ProjectMessagesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getProjectById, getProjectMessages, getProjectUpdates, addMessage, markProjectMessagesRead } = useAppData();
  const [text, setText] = useState("");
  const [pendingAttachment, setPendingAttachment] = useState<MessageAttachment | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [channel, setChannel] = useState<"project" | "team">("project");
  const flatListRef = useRef<FlatList>(null);

  const isClient = user?.role === "client";
  const project = getProjectById(id ?? "");
  const allProjectMessages = getProjectMessages(id ?? "");
  // General chat only — exclude update-specific thread messages, filtered by channel
  const messages = allProjectMessages.filter(
    (m) => !m.threadId.startsWith("update-") && (m.channel ?? "project") === channel
  );
  // Pinned photos: 5 most recent update photos across all updates
  const projectUpdates = getProjectUpdates(id ?? "").sort((a, b) => b.date.localeCompare(a.date));
  type PinnedPhoto = { updateId: string; photoId: string; color: string; label?: string; updateTitle: string; authorName: string };
  const pinnedPhotos: PinnedPhoto[] = [];
  for (const update of projectUpdates) {
    for (const photo of update.photos) {
      pinnedPhotos.push({
        updateId: update.id,
        photoId: photo.id,
        color: photo.color,
        label: photo.label,
        updateTitle: update.title ?? update.date,
        authorName: update.authorName,
      });
      if (pinnedPhotos.length >= 5) break;
    }
    if (pinnedPhotos.length >= 5) break;
  }

  useEffect(() => {
    if (id && user) {
      markProjectMessagesRead(id, user.id, channel);
    }
  }, [id, user?.id, channel]);

  if (!project || !user) return null;

  const handleSend = () => {
    if (!text.trim() && !pendingAttachment) return;
    addMessage({
      projectId: project.id,
      threadId: `thread-${project.id}`,
      senderId: user.id,
      senderName: user.fullName,
      senderRole: user.role,
      content: text.trim(),
      attachments: pendingAttachment ? [pendingAttachment] : undefined,
      channel,
    });
    setText("");
    setPendingAttachment(null);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={0}
    >
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.navBackground,
            paddingTop: Platform.OS === "web" ? insets.top + 67 : insets.top + 16,
          },
        ]}
      >
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color="#fff" />
        </Pressable>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle} numberOfLines={1}>{project.name}</Text>
          <Text style={styles.headerSub}>
            {channel === "project" ? "Project Chat" : "Team Only"}
          </Text>
        </View>
        <View style={[styles.onlineIndicator, { backgroundColor: "#22c55e" }]} />
      </View>

      {/* Channel tabs — Team Only hidden from clients */}
      {!isClient && (
        <View style={[styles.channelTabBar, { backgroundColor: colors.navBackground, borderBottomColor: colors.border }]}>
          {(["project", "team"] as const).map((ch) => {
            const active = channel === ch;
            return (
              <Pressable
                key={ch}
                onPress={() => setChannel(ch)}
                style={[styles.channelTab, active && { borderBottomColor: "#f97316", borderBottomWidth: 2 }]}
              >
                <Ionicons
                  name={ch === "project" ? "chatbubbles-outline" : "people-outline"}
                  size={14}
                  color={active ? "#f97316" : colors.mutedForeground}
                />
                <Text style={[styles.channelTabText, { color: active ? "#f97316" : colors.mutedForeground }]}>
                  {ch === "project" ? "Project Chat" : "Team Only"}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.messagesList, { paddingBottom: 16 }]}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
        ListHeaderComponent={pinnedPhotos.length > 0 ? (
          <View style={[styles.pinnedSection, { borderBottomColor: colors.border }]}>
            <Text style={[styles.pinnedLabel, { color: "#64748b" }]}>PINNED PHOTOS</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
              {pinnedPhotos.map((p, idx) => (
                <Pressable
                  key={`${p.updateId}-${p.photoId}-${idx}`}
                  style={({ pressed }) => [styles.pinnedPhotoCard, { backgroundColor: `${p.color}20`, borderColor: `${p.color}50`, opacity: pressed ? 0.8 : 1 }]}
                  onPress={() => router.push(`/project/${id}/update-thread?updateId=${p.updateId}` as any)}
                >
                  <View style={[styles.pinnedPhotoThumb, { backgroundColor: `${p.color}30` }]}>
                    <Ionicons name="camera-outline" size={20} color={p.color} />
                  </View>
                  <Text style={[styles.pinnedPhotoTitle, { color: p.color }]} numberOfLines={1}>{p.updateTitle}</Text>
                  <Text style={[styles.pinnedPhotoAuthor, { color: "#64748b" }]} numberOfLines={1}>{p.authorName}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="chatbubbles-outline" size={44} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No messages yet</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Start the conversation with your project team
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View>
            <MessageBubble message={item} isOwn={item.senderId === user.id} />
            {item.attachments && item.attachments.length > 0 && (
              <View style={[styles.attachmentRow, { alignSelf: item.senderId === user.id ? "flex-end" : "flex-start", marginRight: item.senderId === user.id ? 16 : 0, marginLeft: item.senderId === user.id ? 0 : 56 }]}>
                {item.attachments.map((att: MessageAttachment) => (
                  <View key={att.id} style={[styles.attachmentCard, { backgroundColor: `${att.photoColor}15`, borderColor: `${att.photoColor}40` }]}>
                    <View style={[styles.attachmentThumb, { backgroundColor: `${att.photoColor}25` }]}>
                      <Ionicons name="camera-outline" size={18} color={att.photoColor} />
                    </View>
                    <View style={styles.attachmentMeta}>
                      <Text style={[styles.attachmentSource, { color: att.photoColor }]}>
                        From Update: {att.updateTitle}
                      </Text>
                      {att.photoLabel && (
                        <Text style={[styles.attachmentLabel, { color: "#94a3b8" }]} numberOfLines={1}>
                          {att.photoLabel}
                        </Text>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      />

      {pendingAttachment && (
        <View style={[styles.pendingAttachment, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
          <View style={[styles.pendingThumb, { backgroundColor: `${pendingAttachment.photoColor}20`, borderColor: `${pendingAttachment.photoColor}40` }]}>
            <Ionicons name="camera-outline" size={14} color={pendingAttachment.photoColor} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.pendingLabel, { color: colors.foreground }]} numberOfLines={1}>
              {pendingAttachment.updateTitle}
            </Text>
            {pendingAttachment.photoLabel && (
              <Text style={[styles.pendingSubLabel, { color: colors.mutedForeground }]} numberOfLines={1}>
                {pendingAttachment.photoLabel}
              </Text>
            )}
          </View>
          <Pressable onPress={() => setPendingAttachment(null)}>
            <Ionicons name="close-circle" size={18} color={colors.mutedForeground} />
          </Pressable>
        </View>
      )}

      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 8,
          },
        ]}
      >
        <Pressable
          style={({ pressed }) => [styles.attachBtn, { backgroundColor: colors.muted, opacity: pressed ? 0.8 : 1 }]}
          onPress={() => setShowPicker(true)}
        >
          <Ionicons name="image-outline" size={20} color={colors.mutedForeground} />
        </Pressable>
        <TextInput
          style={[styles.input, { backgroundColor: colors.muted, color: colors.foreground }]}
          value={text}
          onChangeText={setText}
          placeholder="Message the team..."
          placeholderTextColor={colors.mutedForeground}
          multiline
          maxLength={1000}
        />
        <Pressable
          style={({ pressed }) => [
            styles.sendBtn,
            {
              backgroundColor: text.trim() || pendingAttachment ? colors.primary : colors.muted,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
          onPress={handleSend}
          disabled={!text.trim() && !pendingAttachment}
        >
          <Ionicons name="send" size={18} color={text.trim() || pendingAttachment ? "#fff" : colors.mutedForeground} />
        </Pressable>
      </View>

      <UpdateImagePickerModal
        visible={showPicker}
        projectId={project.id}
        onClose={() => setShowPicker(false)}
        onSelectPhoto={setPendingAttachment}
      />
    </KeyboardAvoidingView>
  );
}

const pickerStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: "80%", flex: 0 },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: "#334155", alignSelf: "center", marginBottom: 12 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  title: { fontSize: 17, fontWeight: "700", fontFamily: "Inter_700Bold" },
  empty: { alignItems: "center", paddingVertical: 40, gap: 10 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  updateGroup: { marginBottom: 18 },
  updateGroupHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 10 },
  updateGroupTitle: { fontSize: 13, fontWeight: "600", fontFamily: "Inter_600SemiBold", flex: 1 },
  updateGroupDate: { fontSize: 11, fontFamily: "Inter_400Regular" },
  photoRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  photoItem: { width: 88, height: 88, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center", padding: 6, gap: 4 },
  photoLabel: { fontSize: 9, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 12 },
});

const styles = StyleSheet.create({
  pinnedSection: {
    borderBottomWidth: 1,
    paddingTop: 12,
    paddingBottom: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  pinnedLabel: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
  },
  pinnedPhotoCard: {
    width: 120,
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 5,
  },
  pinnedPhotoThumb: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  pinnedPhotoTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  pinnedPhotoAuthor: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
  },
  channelTabBar: {
    flexDirection: "row",
    borderBottomWidth: 1,
  },
  channelTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    gap: 6,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  channelTabText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 14,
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
  headerInfo: { flex: 1 },
  headerTitle: { fontSize: 15, fontWeight: "700", fontFamily: "Inter_700Bold", color: "#ffffff" },
  headerSub: { fontSize: 12, color: "#94a3b8", fontFamily: "Inter_400Regular", marginTop: 1 },
  onlineIndicator: { width: 10, height: 10, borderRadius: 5 },
  messagesList: { paddingTop: 16, paddingHorizontal: 4 },
  empty: { alignItems: "center", paddingTop: 80, gap: 10, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 18, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  attachmentRow: { marginTop: -6, marginBottom: 8, maxWidth: "80%" },
  attachmentCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    padding: 8,
  },
  attachmentThumb: { width: 36, height: 36, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  attachmentMeta: { flex: 1 },
  attachmentSource: { fontSize: 11, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  attachmentLabel: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  pendingAttachment: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  pendingThumb: { width: 32, height: 32, borderRadius: 8, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  pendingLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  pendingSubLabel: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: 12,
    borderTopWidth: 1,
    gap: 8,
  },
  attachBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  input: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    maxHeight: 100,
  },
  sendBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
});

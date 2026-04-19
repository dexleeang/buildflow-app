import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import React, { useRef, useState } from "react";
import {
  Alert,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useAppData, type UpdateCategory } from "@/context/AppDataContext";

const UPDATE_CATEGORIES = [
  { key: "framing",    icon: "construct-outline",    color: "#b45309", label: "Framing" },
  { key: "plumbing",   icon: "water-outline",        color: "#1d4ed8", label: "Plumbing" },
  { key: "electrical", icon: "flash-outline",        color: "#d97706", label: "Electrical" },
  { key: "hvac",       icon: "thermometer-outline",  color: "#0f766e", label: "HVAC" },
  { key: "roofing",    icon: "home-outline",         color: "#92400e", label: "Roofing" },
  { key: "milestone",  icon: "flag-outline",         color: "#065f46", label: "Milestone" },
  { key: "general",    icon: "camera-outline",       color: "#475569", label: "General" },
] as const;

interface Props {
  visible: boolean;
  projectId: string;
  onClose: () => void;
  onPosted?: () => void;
}

export function CreateUpdateSheet({ visible, projectId, onClose, onPosted }: Props) {
  const colors = useColors();
  const { user } = useAuth();
  const { addDailyUpdate } = useAppData();

  const [caption, setCaption] = useState("");
  const [category, setCategory] = useState<UpdateCategory | null>(null);
  const [photos, setPhotos] = useState<Array<{ id: string; uri: string } | null>>([null, null, null]);
  const [showPhotoSheet, setShowPhotoSheet] = useState(false);
  const [activeSlot, setActiveSlot] = useState<number | null>(null);

  const reset = () => {
    setCaption("");
    setCategory(null);
    setPhotos([null, null, null]);
    setShowPhotoSheet(false);
    setActiveSlot(null);
  };

  const handleClose = () => { reset(); onClose(); };

  const placePhotoAtSlot = (idx: number, uri: string) => {
    setPhotos((prev) => {
      const next = [...prev];
      next[idx] = { id: `p-${Date.now()}-${idx}`, uri };
      return next;
    });
  };

  const openSlot = (idx: number) => { setActiveSlot(idx); setShowPhotoSheet(true); };

  const placePhoto = (uri: string) => {
    if (activeSlot === null) return;
    placePhotoAtSlot(activeSlot, uri);
  };

  const removePhoto = (idx: number) => {
    setPhotos((prev) => {
      const next = [...prev];
      next[idx] = null;
      if (idx <= 1) next[2] = null;
      if (idx === 0) next[1] = null;
      return next;
    });
  };

  // ── Native-only handlers ───────────────────────────────────────────────────
  const handleTakePhoto = async () => {
    setShowPhotoSheet(false);
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status === "denied") {
      Alert.alert("Camera Access Required", "Go to Settings > BuildFlow > Camera to enable it.", [
        { text: "Cancel", style: "cancel" },
        { text: "Open Settings", onPress: () => Linking.openSettings() },
      ]);
      return;
    }
    if (status !== "granted") return;
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.8 });
    if (!result.canceled && result.assets[0]) placePhoto(result.assets[0].uri);
  };

  const handleLibrary = async () => {
    setShowPhotoSheet(false);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status === "denied") {
      Alert.alert("Photo Library Required", "Go to Settings > BuildFlow > Photos to enable it.", [
        { text: "Cancel", style: "cancel" },
        { text: "Open Settings", onPress: () => Linking.openSettings() },
      ]);
      return;
    }
    if (status !== "granted") return;
    const result = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [4, 3], quality: 0.8 });
    if (!result.canceled && result.assets[0]) placePhoto(result.assets[0].uri);
  };

  const canPost = photos[0] != null && category != null;

  const handlePost = () => {
    if (!canPost || !user) return;
    const catColor = UPDATE_CATEGORIES.find((c) => c.key === category)?.color ?? "#475569";
    addDailyUpdate({
      projectId,
      authorId: user.id,
      authorName: user.fullName,
      authorRole: user.role,
      date: new Date().toISOString().split("T")[0],
      content: caption.trim() || " ",
      category: category!,
      isOfficialUpdate: user.role === "builder",
      photos: photos
        .filter((p): p is { id: string; uri: string } => p != null)
        .map((p) => ({ id: p.id, color: catColor, category: category!, uri: p.uri })),
    });
    reset();
    onPosted?.();
    onClose();
  };

  const isWeb = Platform.OS === "web";

  return (
    <>
      <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
        <View style={s.overlay}>
          <View style={[s.sheet, { backgroundColor: colors.navBackground }]}>
            <View style={s.handle} />
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={s.sheetHeader}>
                <Text style={[s.sheetTitle, { color: colors.foreground }]}>Post Site Update</Text>
                <Pressable onPress={handleClose}>
                  <Ionicons name="close" size={22} color={colors.mutedForeground} />
                </Pressable>
              </View>

              {/* Photo slots */}
              <Text style={[s.fieldLabel, { color: colors.mutedForeground }]}>
                PHOTOS <Text style={{ color: "#f97316" }}>*</Text>
              </Text>
              {isWeb && (
                <Text style={[s.webHint, { color: colors.mutedForeground }]}>
                  Tap a slot to pick a photo from your device
                </Text>
              )}
              <View style={s.photoRow}>
                {([0, 1, 2] as const).map((idx) => {
                  const photo = photos[idx];
                  const active = idx === 0 || photos[idx - 1] != null;
                  return (
                    <View key={idx} style={s.photoWrap}>
                      {isWeb ? (
                        <WebPhotoSlot
                          active={active}
                          photo={photo}
                          slotIndex={idx}
                          colors={colors}
                          onPicked={(uri) => active && placePhotoAtSlot(idx, uri)}
                        />
                      ) : (
                        <Pressable
                          style={({ pressed }) => [
                            s.photoSlot,
                            { borderColor: photo ? "transparent" : colors.border, backgroundColor: colors.muted, opacity: active ? (pressed ? 0.75 : 1) : 0.35 },
                          ]}
                          onPress={() => active && openSlot(idx)}
                          disabled={!active}
                        >
                          {photo ? (
                            <Image source={{ uri: photo.uri }} style={s.photoImg} />
                          ) : (
                            <Ionicons name="add" size={26} color={active ? colors.mutedForeground : colors.border} />
                          )}
                        </Pressable>
                      )}
                      {photo && (
                        <Pressable style={[s.photoRemove, { backgroundColor: colors.navBackground }]} onPress={() => removePhoto(idx)} hitSlop={8}>
                          <Ionicons name="close" size={11} color={colors.foreground} />
                        </Pressable>
                      )}
                    </View>
                  );
                })}
              </View>

              {/* Category */}
              <Text style={[s.fieldLabel, { color: colors.mutedForeground }]}>
                CATEGORY <Text style={{ color: "#f97316" }}>*</Text>
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.catScroll} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
                {UPDATE_CATEGORIES.map((cat) => (
                  <Pressable
                    key={cat.key}
                    style={[
                      s.catChip,
                      { backgroundColor: category === cat.key ? `${cat.color}20` : colors.muted, borderColor: category === cat.key ? cat.color : colors.border },
                    ]}
                    onPress={() => setCategory((prev) => (prev === cat.key ? null : cat.key as UpdateCategory))}
                  >
                    <Ionicons name={cat.icon as any} size={13} color={category === cat.key ? cat.color : colors.mutedForeground} />
                    <Text style={[s.catChipText, { color: category === cat.key ? cat.color : colors.mutedForeground }]}>{cat.label}</Text>
                  </Pressable>
                ))}
              </ScrollView>

              {/* Caption */}
              <Text style={[s.fieldLabel, { color: colors.mutedForeground }]}>CAPTION</Text>
              <TextInput
                style={[s.captionInput, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                placeholder="Add a caption..."
                placeholderTextColor={colors.mutedForeground}
                value={caption}
                onChangeText={setCaption}
                multiline
                numberOfLines={2}
                maxLength={200}
                textAlignVertical="top"
              />

              {/* Post button */}
              <Pressable
                style={({ pressed }) => [
                  s.postBtn,
                  { backgroundColor: canPost ? "#f97316" : colors.muted, opacity: pressed && canPost ? 0.85 : 1 },
                ]}
                onPress={handlePost}
              >
                <Text style={[s.postBtnText, { color: canPost ? "#fff" : colors.mutedForeground }]}>Post Update</Text>
              </Pressable>
              <View style={{ height: 40 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Native-only: photo action sheet */}
      {!isWeb && (
        <Modal visible={showPhotoSheet} transparent animationType="slide" onRequestClose={() => setShowPhotoSheet(false)}>
          <Pressable style={s.asOverlay} onPress={() => setShowPhotoSheet(false)}>
            <View style={[s.actionSheet, { backgroundColor: colors.navBackground }]}>
              <View style={s.handle} />
              <Pressable style={[s.asBtn, { borderBottomColor: colors.border }]} onPress={handleTakePhoto}>
                <Ionicons name="camera" size={20} color={colors.foreground} />
                <Text style={[s.asBtnText, { color: colors.foreground }]}>Take a Photo</Text>
              </Pressable>
              <Pressable style={[s.asBtn, { borderBottomColor: colors.border }]} onPress={handleLibrary}>
                <Ionicons name="images" size={20} color={colors.foreground} />
                <Text style={[s.asBtnText, { color: colors.foreground }]}>Choose from Library</Text>
              </Pressable>
              <Pressable style={[s.asCancel, { borderTopColor: colors.border }]} onPress={() => setShowPhotoSheet(false)}>
                <Text style={[s.asCancelText, { color: colors.mutedForeground }]}>Cancel</Text>
              </Pressable>
            </View>
          </Pressable>
        </Modal>
      )}
    </>
  );
}

// ── Web-only photo slot with inline <input type="file"> ─────────────────────
function WebPhotoSlot({ active, photo, slotIndex, colors, onPicked }: {
  active: boolean;
  photo: { id: string; uri: string } | null;
  slotIndex: number;
  colors: ReturnType<typeof useColors>;
  onPicked: (uri: string) => void;
}) {
  const inputRef = useRef<any>(null);

  const handlePress = () => {
    if (!active) return;
    // Synchronous click within user gesture — browser will allow file picker
    inputRef.current?.click();
  };

  const handleFileChange = (e: any) => {
    const file = e?.target?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev: any) => {
      const uri = ev?.target?.result as string;
      if (uri) onPicked(uri);
    };
    reader.readAsDataURL(file);
    // Reset so the same file can be re-selected
    if (e?.target) e.target.value = "";
  };

  return (
    <Pressable
      style={({ pressed }) => [
        s.photoSlot,
        {
          borderColor: photo ? "transparent" : colors.border,
          backgroundColor: colors.muted,
          opacity: active ? (pressed ? 0.75 : 1) : 0.35,
        },
      ]}
      onPress={handlePress}
    >
      {photo ? (
        <Image source={{ uri: photo.uri }} style={s.photoImg} />
      ) : (
        <Ionicons name="add" size={26} color={active ? colors.mutedForeground : colors.border} />
      )}
      {/* @ts-ignore — web-only input element */}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={handleFileChange}
      />
    </Pressable>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 8, maxHeight: "92%" },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: "#334155", alignSelf: "center", marginBottom: 12 },
  sheetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingBottom: 16 },
  sheetTitle: { fontSize: 18, fontFamily: "Inter_700Bold", fontWeight: "700" },
  fieldLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginBottom: 10, marginTop: 16, paddingHorizontal: 16 },
  webHint: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 10, marginTop: -6, paddingHorizontal: 16 },
  photoRow: { flexDirection: "row", gap: 10, paddingHorizontal: 16 },
  photoWrap: { flex: 1, position: "relative" },
  photoSlot: { aspectRatio: 1, borderRadius: 12, borderWidth: 1.5, borderStyle: "dashed", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  photoImg: { width: "100%", height: "100%" },
  photoRemove: { position: "absolute", top: 4, right: 4, width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  catScroll: { marginBottom: 0 },
  catChip: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  catChipText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  captionInput: { marginHorizontal: 16, borderRadius: 12, borderWidth: 1, padding: 12, fontSize: 14, fontFamily: "Inter_400Regular", minHeight: 60 },
  postBtn: { marginHorizontal: 16, marginTop: 20, borderRadius: 14, paddingVertical: 15, alignItems: "center" },
  postBtnText: { fontSize: 15, fontFamily: "Inter_700Bold", fontWeight: "700" },
  asOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  actionSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 8, paddingBottom: 20 },
  asBtn: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 24, paddingVertical: 18, borderBottomWidth: 1 },
  asBtnText: { fontSize: 16, fontFamily: "Inter_500Medium" },
  asCancel: { alignItems: "center", paddingVertical: 16, borderTopWidth: 1, marginTop: 4 },
  asCancelText: { fontSize: 15, fontFamily: "Inter_500Medium" },
});

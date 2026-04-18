import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { UpdatePhoto, UpdateCategory } from "@/context/AppDataContext";

const CATEGORY_ICONS: Record<UpdateCategory, string> = {
  framing: "construct-outline",
  electrical: "flash-outline",
  plumbing: "water-outline",
  finishing: "brush-outline",
  issue: "warning-outline",
  milestone: "trophy-outline",
  general: "camera-outline",
  hvac: "thermometer-outline",
  roofing: "home-outline",
  foundation: "layers-outline",
};

// ─── Small thumb (used in chat / pinned photos) ────────────────────────────────

interface PhotoThumbProps {
  photo: UpdatePhoto;
  size?: number;
  onPress?: () => void;
}

export function PhotoThumb({ photo, size = 80, onPress }: PhotoThumbProps) {
  const icon = photo.category ? CATEGORY_ICONS[photo.category] ?? "camera-outline" : "camera-outline";
  return (
    <Pressable
      style={[thumbS.wrap, { width: size, height: size, backgroundColor: `${photo.color}30`, borderColor: `${photo.color}60` }]}
      onPress={onPress}
    >
      <Ionicons name={icon as any} size={size * 0.32} color={photo.color} />
      {photo.label && (
        <Text style={[thumbS.label, { color: photo.color, fontSize: size < 70 ? 8 : 9 }]} numberOfLines={2}>
          {photo.label}
        </Text>
      )}
    </Pressable>
  );
}

const thumbS = StyleSheet.create({
  wrap: { borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "center", padding: 4, gap: 3 },
  label: { fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 11 },
});

// ─── Single large photo block ────────────────────────────────────────────────

function PhotoBlock({ photo, height, borderRadius }: { photo: UpdatePhoto; height: number; borderRadius?: number }) {
  const icon = photo.category ? CATEGORY_ICONS[photo.category] ?? "camera-outline" : "camera-outline";
  return (
    <View style={[blockS.block, { height, backgroundColor: `${photo.color}28`, borderColor: `${photo.color}50`, borderRadius: borderRadius ?? 10 }]}>
      <Ionicons name={icon as any} size={36} color={`${photo.color}cc`} />
      {photo.label && (
        <Text style={[blockS.label, { color: `${photo.color}cc` }]} numberOfLines={1}>{photo.label}</Text>
      )}
    </View>
  );
}

const blockS = StyleSheet.create({
  block: {
    flex: 1,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    overflow: "hidden",
  },
  label: { fontSize: 11, fontFamily: "Inter_500Medium", textAlign: "center", paddingHorizontal: 8 },
});

// ─── Large photo grid (the main feed component) ──────────────────────────────
//
//  1 photo  → full width, 200px tall
//  2 photos → side by side, 150px tall
//  3 photos → row of 2 + one full-width below
//  4 photos → 2×2 grid

export function LargePhotoGrid({
  photos,
  onPhotoPress,
}: {
  photos: UpdatePhoto[];
  onPhotoPress?: (photo: UpdatePhoto, idx: number) => void;
}) {
  const visible = photos.slice(0, 4);
  const extra = photos.length - 4;

  if (visible.length === 0) return null;

  if (visible.length === 1) {
    return (
      <View style={gridS.root}>
        <PhotoBlock photo={visible[0]} height={200} borderRadius={12} />
      </View>
    );
  }

  if (visible.length === 2) {
    return (
      <View style={[gridS.root, gridS.row]}>
        <PhotoBlock photo={visible[0]} height={150} borderRadius={10} />
        <PhotoBlock photo={visible[1]} height={150} borderRadius={10} />
      </View>
    );
  }

  if (visible.length === 3) {
    return (
      <View style={[gridS.root, { gap: 4 }]}>
        <View style={gridS.row}>
          <PhotoBlock photo={visible[0]} height={140} borderRadius={10} />
          <PhotoBlock photo={visible[1]} height={140} borderRadius={10} />
        </View>
        <PhotoBlock photo={visible[2]} height={130} borderRadius={10} />
      </View>
    );
  }

  // 4 photos (2×2)
  return (
    <View style={[gridS.root, { gap: 4 }]}>
      <View style={gridS.row}>
        <PhotoBlock photo={visible[0]} height={130} borderRadius={10} />
        <PhotoBlock photo={visible[1]} height={130} borderRadius={10} />
      </View>
      <View style={gridS.row}>
        <View style={{ flex: 1, position: "relative" }}>
          <PhotoBlock photo={visible[2]} height={130} borderRadius={10} />
        </View>
        <View style={{ flex: 1, position: "relative" }}>
          <PhotoBlock photo={visible[3]} height={130} borderRadius={10} />
          {extra > 0 && (
            <View style={gridS.moreOverlay}>
              <Text style={gridS.moreText}>+{extra}</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const gridS = StyleSheet.create({
  root: { gap: 4, borderRadius: 12, overflow: "hidden" },
  row: { flexDirection: "row", gap: 4 },
  moreOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.52)",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  moreText: { color: "#fff", fontSize: 18, fontFamily: "Inter_700Bold", fontWeight: "700" },
});

// ─── Keep old PhotoGrid export as alias so other screens don't break ──────────

export function PhotoGrid({ photos, onPhotoPress }: { photos: UpdatePhoto[]; onPhotoPress?: (photo: UpdatePhoto, idx: number) => void }) {
  return <LargePhotoGrid photos={photos} onPhotoPress={onPhotoPress} />;
}

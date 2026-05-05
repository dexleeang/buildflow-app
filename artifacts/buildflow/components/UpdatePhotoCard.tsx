import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import type { UpdatePhoto, UpdateCategory } from "@/context/AppDataContext";

const CATEGORY_ICONS: Record<UpdateCategory, string> = {
  framing:     "construct-outline",
  electrical:  "flash-outline",
  plumbing:    "water-outline",
  finishing:   "brush-outline",
  issue:       "warning-outline",
  milestone:   "flag-outline",
  general:     "camera-outline",
  hvac:        "thermometer-outline",
  roofing:     "home-outline",
  foundation:  "layers-outline",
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

// ─── Single large photo block — real image if uri, else solid colour swatch ──

function PhotoBlock({ photo, height, borderRadius }: { photo: UpdatePhoto; height: number; borderRadius?: number }) {
  const r = borderRadius ?? 10;
  if (photo.uri) {
    return (
      <Image
        source={{ uri: photo.uri }}
        style={[blockS.block, { height, borderRadius: r }]}
        resizeMode="cover"
      />
    );
  }
  return (
    <View
      style={[blockS.block, { height, backgroundColor: `${photo.color}38`, borderRadius: r }]}
    />
  );
}

const blockS = StyleSheet.create({
  block: {
    flex: 1,
    overflow: "hidden",
  },
});

// ─── Large photo grid (the main feed component) ──────────────────────────────
//
//  1 photo  → full width, 220px tall
//  2 photos → side by side, 160px tall each
//  3 photos → 2 side by side on top (140px) + 1 full-width below (140px)

export function LargePhotoGrid({
  photos,
  onPhotoPress,
}: {
  photos: UpdatePhoto[];
  onPhotoPress?: (photo: UpdatePhoto, idx: number) => void;
}) {
  const visible = photos.slice(0, 3);

  if (visible.length === 0) return null;

  if (visible.length === 1) {
    return (
      <View style={gridS.root}>
        <PhotoBlock photo={visible[0]} height={220} borderRadius={12} />
      </View>
    );
  }

  if (visible.length === 2) {
    return (
      <View style={[gridS.root, gridS.row]}>
        <PhotoBlock photo={visible[0]} height={160} borderRadius={10} />
        <PhotoBlock photo={visible[1]} height={160} borderRadius={10} />
      </View>
    );
  }

  // 3 photos: 2 on top + 1 full-width below
  return (
    <View style={[gridS.root, { gap: 4 }]}>
      <View style={gridS.row}>
        <PhotoBlock photo={visible[0]} height={140} borderRadius={10} />
        <PhotoBlock photo={visible[1]} height={140} borderRadius={10} />
      </View>
      <PhotoBlock photo={visible[2]} height={140} borderRadius={10} />
    </View>
  );
}

const gridS = StyleSheet.create({
  root: { gap: 4, borderRadius: 12, overflow: "hidden" },
  row: { flexDirection: "row", gap: 4 },
});

// ─── Keep old PhotoGrid export as alias so other screens don't break ──────────

export function PhotoGrid({ photos, onPhotoPress }: { photos: UpdatePhoto[]; onPhotoPress?: (photo: UpdatePhoto, idx: number) => void }) {
  return <LargePhotoGrid photos={photos} onPhotoPress={onPhotoPress} />;
}

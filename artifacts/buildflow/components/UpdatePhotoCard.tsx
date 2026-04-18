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

interface PhotoThumbProps {
  photo: UpdatePhoto;
  size?: number;
  onPress?: () => void;
}

export function PhotoThumb({ photo, size = 80, onPress }: PhotoThumbProps) {
  const icon = photo.category ? CATEGORY_ICONS[photo.category] ?? "camera-outline" : "camera-outline";

  return (
    <Pressable
      style={[styles.thumb, { width: size, height: size, backgroundColor: `${photo.color}25`, borderColor: `${photo.color}50` }]}
      onPress={onPress}
    >
      <Ionicons name={icon as any} size={size * 0.28} color={photo.color} />
      {photo.label && (
        <Text style={[styles.thumbLabel, { color: photo.color, fontSize: size < 70 ? 8 : 9 }]} numberOfLines={2}>
          {photo.label}
        </Text>
      )}
    </Pressable>
  );
}

export function PhotoGrid({ photos, onPhotoPress }: { photos: UpdatePhoto[]; onPhotoPress?: (photo: UpdatePhoto, idx: number) => void }) {
  if (photos.length === 0) return null;

  return (
    <View style={styles.grid}>
      {photos.slice(0, 4).map((photo, idx) => (
        <Pressable
          key={photo.id}
          style={[styles.gridItem, { backgroundColor: `${photo.color}20`, borderColor: `${photo.color}40` }]}
          onPress={() => onPhotoPress?.(photo, idx)}
        >
          <Ionicons
            name={(photo.category ? CATEGORY_ICONS[photo.category] : "camera-outline") as any}
            size={22}
            color={photo.color}
          />
          {idx === 3 && photos.length > 4 && (
            <View style={styles.moreOverlay}>
              <Text style={styles.moreText}>+{photos.length - 4}</Text>
            </View>
          )}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: {
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
    gap: 3,
  },
  thumbLabel: {
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 11,
  },
  grid: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
  },
  gridItem: {
    width: 72,
    height: 72,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  moreOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  moreText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
  },
});

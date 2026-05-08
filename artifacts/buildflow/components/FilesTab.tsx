import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { useColors } from "@/hooks/useColors";
import { apiFetch } from "@/lib/api";

// ── Types ─────────────────────────────────────────────────────────────────────

interface ProjectFile {
  id: string;
  projectId: string;
  uploadedBy: string;
  uploadedByName: string;
  uploadedByRole: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  url: string;
  folder: string;
  description?: string | null;
  uploadedAt: string;
}

interface FilesTabProps {
  projectId: string;
  userRole: string;
  userId: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileIcon(mimeType: string): { name: string; color: string } {
  if (mimeType === "application/pdf") return { name: "document-text-outline", color: "#ef4444" };
  if (mimeType.startsWith("image/")) return { name: "image-outline", color: "#22c55e" };
  if (mimeType.includes("spreadsheet") || mimeType.includes("excel") || mimeType.includes("csv")) return { name: "grid-outline", color: "#16a34a" };
  if (mimeType.includes("word") || mimeType.includes("document")) return { name: "document-outline", color: "#3b82f6" };
  if (mimeType.includes("video")) return { name: "videocam-outline", color: "#8b5cf6" };
  if (mimeType.includes("audio")) return { name: "musical-note-outline", color: "#f59e0b" };
  if (mimeType.includes("zip") || mimeType.includes("compressed") || mimeType.includes("tar")) return { name: "archive-outline", color: "#64748b" };
  return { name: "attach-outline", color: "#94a3b8" };
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// ── FolderSection ─────────────────────────────────────────────────────────────

function FolderSection({
  folder,
  files,
  userRole,
  userId,
  onDelete,
  onRename,
}: {
  folder: string;
  files: ProjectFile[];
  userRole: string;
  userId: string;
  onDelete: (id: string) => void;
  onRename: (id: string, folder: string) => void;
}) {
  const colors = useColors();
  const [open, setOpen] = useState(true);

  return (
    <View style={fs.section}>
      <TouchableOpacity style={[fs.folderHeader, { backgroundColor: colors.muted }]} onPress={() => setOpen(!open)} activeOpacity={0.8}>
        <Ionicons name={open ? "folder-open-outline" : "folder-outline"} size={16} color={colors.primary} />
        <Text style={[fs.folderName, { color: colors.foreground }]}>{folder}</Text>
        <Text style={[fs.folderCount, { color: colors.mutedForeground }]}>{files.length}</Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={14} color={colors.mutedForeground} />
      </TouchableOpacity>

      {open && files.map((file) => {
        const { name: iconName, color: iconColor } = fileIcon(file.fileType);
        const canDelete = file.uploadedBy === userId || userRole === "builder";

        return (
          <View key={file.id} style={[fs.fileRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[fs.fileIconBox, { backgroundColor: `${iconColor}18` }]}>
              <Ionicons name={iconName as any} size={20} color={iconColor} />
            </View>
            <View style={fs.fileInfo}>
              <Text style={[fs.fileName, { color: colors.foreground }]} numberOfLines={1}>{file.fileName}</Text>
              <Text style={[fs.fileMeta, { color: colors.mutedForeground }]}>
                {file.uploadedByName} · {formatBytes(file.fileSize)} · {formatDate(file.uploadedAt ?? "")}
              </Text>
              {file.description ? <Text style={[fs.fileDesc, { color: colors.mutedForeground }]} numberOfLines={1}>{file.description}</Text> : null}
            </View>
            <View style={fs.fileActions}>
              <TouchableOpacity
                onPress={() => {
                  // On web, open in new tab. On native, show download prompt.
                  const base = typeof __DEV__ !== "undefined" && Platform.OS !== "web"
                    ? ""
                    : "";
                  const fullUrl = file.url.startsWith("http") ? file.url : `${base}${file.url}`;
                  if (Platform.OS === "web") {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (window as any).open(fullUrl, "_blank");
                  } else {
                    Alert.alert("Download", `File: ${file.fileName}\n\nOpen in browser to download.`);
                  }
                }}
                style={fs.actionBtn}
                hitSlop={8}
              >
                <Ionicons name="download-outline" size={18} color={colors.mutedForeground} />
              </TouchableOpacity>
              {canDelete && (
                <TouchableOpacity
                  onPress={() => Alert.alert("Delete File", `Delete "${file.fileName}"?`, [
                    { text: "Cancel", style: "cancel" },
                    { text: "Delete", style: "destructive", onPress: () => onDelete(file.id) },
                  ])}
                  style={fs.actionBtn}
                  hitSlop={8}
                >
                  <Ionicons name="trash-outline" size={16} color="#ef4444" />
                </TouchableOpacity>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const fs = StyleSheet.create({
  section: { marginBottom: 16 },
  folderHeader: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 10, marginBottom: 6 },
  folderName: { flex: 1, fontSize: 13, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  folderCount: { fontSize: 12, fontFamily: "Inter_400Regular" },
  fileRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 10, borderWidth: 1, marginBottom: 6 },
  fileIconBox: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  fileInfo: { flex: 1 },
  fileName: { fontSize: 13, fontFamily: "Inter_600SemiBold", fontWeight: "600", marginBottom: 2 },
  fileMeta: { fontSize: 11, fontFamily: "Inter_400Regular" },
  fileDesc: { fontSize: 11, fontFamily: "Inter_400Regular", fontStyle: "italic", marginTop: 2 },
  fileActions: { flexDirection: "row", alignItems: "center", gap: 4 },
  actionBtn: { padding: 4 },
});

// ── FilesTab ──────────────────────────────────────────────────────────────────

export function FilesTab({ projectId, userRole, userId }: FilesTabProps) {
  const colors = useColors();
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [uploading, setUploading] = useState(false);

  const canUpload = userRole === "builder" || userRole === "contractor";

  const fetchFiles = useCallback(async () => {
    try {
      const res = await apiFetch(`/files/${projectId}`);
      if (res.ok) {
        const data = (await res.json()) as { files: ProjectFile[] };
        setFiles(data.files);
      }
    } catch { } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [projectId]);

  useEffect(() => { fetchFiles(); }, [fetchFiles]);

  const handleDelete = async (id: string) => {
    try {
      const res = await apiFetch(`/files/${id}`, { method: "DELETE" });
      if (res.ok) { setFiles((prev) => prev.filter((f) => f.id !== id)); }
      else { Alert.alert("Error", "Failed to delete file"); }
    } catch { Alert.alert("Error", "Failed to delete file"); }
  };

  const handleRename = async (id: string, folder: string) => {
    try {
      const res = await apiFetch(`/files/${id}`, { method: "PATCH", body: JSON.stringify({ folder }) });
      if (res.ok) { fetchFiles(); }
    } catch { }
  };

  const handleUpload = async () => {
    if (Platform.OS === "web") {
      // Web: create hidden file input
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "*/*";
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return;
        setUploading(true);
        try {
          const formData = new FormData();
          formData.append("file", file);
          formData.append("projectId", projectId);
          formData.append("folder", newFolderName || "General");

          // Use raw fetch to handle multipart
          const apiBase = typeof window !== "undefined"
            ? `${window.location.origin}/api`
            : "/api";

          const authRes = await apiFetch("/auth/me");
          const cookie = document.cookie;

          const res = await fetch(`${apiBase}/files/upload`, {
            method: "POST",
            body: formData,
            credentials: "include",
          });
          if (res.ok) {
            await fetchFiles();
          } else {
            const e = (await res.json()) as { error?: string };
            Alert.alert("Upload failed", e.error ?? "Unknown error");
          }
        } catch { Alert.alert("Error", "Upload failed"); }
        finally { setUploading(false); }
      };
      input.click();
    } else {
      try {
        const result = await DocumentPicker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true });
        if (result.canceled) return;
        const asset = result.assets[0];
        if (!asset) return;

        setUploading(true);
        const formData = new FormData();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        formData.append("file", { uri: asset.uri, name: asset.name, type: asset.mimeType ?? "application/octet-stream" } as any);
        formData.append("projectId", projectId);
        formData.append("folder", newFolderName || "General");

        const res = await apiFetch("/files/upload", {
          method: "POST",
          body: formData,
          headers: {}, // let browser set boundary
        });
        if (res.ok) { await fetchFiles(); }
        else { Alert.alert("Upload failed", "Could not upload file"); }
      } catch { Alert.alert("Error", "Could not open document picker"); }
      finally { setUploading(false); }
    }
  };

  // Group files by folder
  const grouped: Record<string, ProjectFile[]> = {};
  for (const file of files) {
    const f = file.folder ?? "General";
    if (!grouped[f]) grouped[f] = [];
    grouped[f].push(file);
  }
  const folders = Object.keys(grouped).sort();

  if (loading) {
    return <View style={tab.centered}><ActivityIndicator color={colors.primary} /></View>;
  }

  return (
    <View style={{ flex: 1 }}>
      {canUpload && (
        <View style={[tab.uploadBar, { borderBottomColor: colors.border }]}>
          <TouchableOpacity
            style={[tab.uploadBtn, { backgroundColor: colors.primary }]}
            onPress={handleUpload}
            disabled={uploading}
            activeOpacity={0.85}
          >
            <Ionicons name={uploading ? "hourglass-outline" : "cloud-upload-outline"} size={16} color="#fff" />
            <Text style={tab.uploadBtnText}>{uploading ? "Uploading…" : "Upload File"}</Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView
        contentContainerStyle={tab.body}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchFiles(); }} />}
      >
        {folders.length === 0 && (
          <View style={tab.empty}>
            <Ionicons name="folder-open-outline" size={44} color={colors.mutedForeground} />
            <Text style={[tab.emptyTitle, { color: colors.foreground }]}>No files yet</Text>
            <Text style={[tab.emptySub, { color: colors.mutedForeground }]}>
              {canUpload ? "Upload files to share with your team." : "Files shared by your builder will appear here."}
            </Text>
          </View>
        )}

        {folders.map((folder) => (
          <FolderSection
            key={folder}
            folder={folder}
            files={grouped[folder]}
            userRole={userRole}
            userId={userId}
            onDelete={handleDelete}
            onRename={handleRename}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const tab = StyleSheet.create({
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  uploadBar: { flexDirection: "row", alignItems: "center", padding: 12, gap: 8, borderBottomWidth: 1 },
  uploadBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 12, borderRadius: 12 },
  uploadBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_700Bold", fontWeight: "700" },
  body: { padding: 16, paddingBottom: 40 },
  empty: { alignItems: "center", paddingTop: 60, gap: 8 },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  emptySub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 19 },
});

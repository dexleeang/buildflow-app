import React, { useCallback, useEffect, useRef } from "react";
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useAppData, type Project } from "@/context/AppDataContext";
import { useColors } from "@/hooks/useColors";

const DRAWER_WIDTH = 288;

interface Props {
  visible: boolean;
  onClose: () => void;
  activeProjectId: string | null;
  onSelectProject: (projectId: string) => void;
  onAddProject?: () => void;
}

export function ProjectDrawer({ visible, onClose, activeProjectId, onSelectProject, onAddProject }: Props) {
  const translateX = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
          damping: 22,
          stiffness: 220,
          overshootClamping: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: -DRAWER_WIDTH,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const { user } = useAuth();
  const { getUserProjects } = useAppData();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  // Stable callbacks so re-renders don't recreate these
  const handleSelectProject = useCallback(
    (id: string) => {
      onSelectProject(id);
      onClose();
    },
    [onSelectProject, onClose]
  );

  const handleAddProject = useCallback(() => {
    onClose();
    onAddProject?.();
  }, [onClose, onAddProject]);

  if (!user) return null;

  const projects: Project[] = getUserProjects(user.id, user.role, user.email)
    .slice()
    .sort((a, b) => a.address.localeCompare(b.address));

  const roleColor =
    user.role === "builder" ? "#f97316" :
    user.role === "contractor" ? "#0ea5e9" :
    "#8b5cf6";

  const roleLabel =
    user.role === "builder" ? "Builder" :
    user.role === "contractor" ? "Contractor" :
    "Client";

  const initials = user.fullName
    .split(/[\s&,]+/)
    .filter(Boolean)
    .map((w: string) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const statusColor = (status: Project["status"]) => {
    if (status === "active") return "#22c55e";
    if (status === "completed") return "#94a3b8";
    if (status === "on_hold") return "#f59e0b";
    return "#64748b";
  };

  const statusLabel = (status: Project["status"]) => {
    if (status === "active") return "Active";
    if (status === "completed") return "Completed";
    if (status === "on_hold") return "On Hold";
    return status;
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
      hardwareAccelerated={Platform.OS === "android"}
    >
      <View style={d.root}>
        {/* Backdrop */}
        <TouchableWithoutFeedback onPress={onClose}>
          <Animated.View style={[d.backdrop, { opacity: backdropOpacity }]} />
        </TouchableWithoutFeedback>

        {/* Drawer panel */}
        <Animated.View
          style={[
            d.panel,
            {
              backgroundColor: colors.navBackground,
              paddingTop: insets.top + (Platform.OS === "web" ? 60 : 16),
              paddingBottom: insets.bottom + 16,
              transform: [{ translateX }],
            },
          ]}
        >
          {/* Close button */}
          <Pressable style={d.closeBtn} onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={22} color={colors.mutedForeground} />
          </Pressable>

          {/* User info */}
          <View style={d.userBlock}>
            <View style={[d.avatar, { backgroundColor: roleColor }]}>
              <Text style={d.avatarText}>{initials}</Text>
            </View>
            <Text style={[d.userName, { color: colors.foreground }]} numberOfLines={1}>
              {user.fullName}
            </Text>
            <View style={[d.roleBadge, { backgroundColor: `${roleColor}22`, borderColor: `${roleColor}44` }]}>
              <Text style={[d.roleText, { color: roleColor }]}>{roleLabel}</Text>
            </View>
          </View>

          {/* Divider */}
          <View style={[d.divider, { backgroundColor: colors.border }]} />

          {/* Project list */}
          <Text style={d.sectionLabel}>YOUR PROJECTS</Text>

          <ScrollView
            style={{ flex: 1 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ gap: 6, paddingBottom: 12 }}
            keyboardShouldPersistTaps="handled"
          >
            {projects.length === 0 ? (
              <View style={d.emptyState}>
                <Ionicons name="folder-open-outline" size={36} color={colors.mutedForeground} />
                <Text style={[d.emptyTitle, { color: colors.foreground }]}>No projects assigned yet</Text>
                <Text style={[d.emptySub, { color: colors.mutedForeground }]}>
                  {user.role === "client"
                    ? "Your builder will add you once your project is set up."
                    : "No projects found for your account."}
                </Text>
              </View>
            ) : (
              projects.map((p) => {
                const isActive = p.id === activeProjectId;
                return (
                  <Pressable
                    key={p.id}
                    style={({ pressed }) => [
                      d.projectRow,
                      {
                        backgroundColor: isActive ? `${roleColor}12` : colors.card,
                        borderColor: isActive ? roleColor : colors.border,
                        borderLeftColor: isActive ? roleColor : "transparent",
                        opacity: pressed ? 0.88 : 1,
                      },
                    ]}
                    onPress={() => handleSelectProject(p.id)}
                    hitSlop={{ top: 2, bottom: 2 }}
                  >
                    {/* Project name & address */}
                    <View style={d.projectMain}>
                      <Text style={[d.projectName, { color: colors.foreground }]} numberOfLines={1}>
                        {p.name}
                      </Text>
                      <Text style={[d.projectAddr, { color: colors.mutedForeground }]} numberOfLines={1}>
                        {p.address}
                      </Text>

                      {/* Phase pill + status dot */}
                      <View style={d.projectMeta}>
                        <View style={[d.phasePill, { backgroundColor: "#f9731618" }]}>
                          <Text style={d.phaseText}>{p.stage}</Text>
                        </View>
                        <View style={[d.statusDot, { backgroundColor: statusColor(p.status) }]} />
                        <Text style={[d.statusText, { color: statusColor(p.status) }]}>
                          {statusLabel(p.status)}
                        </Text>
                      </View>

                      {/* Progress bar */}
                      <View style={d.progressRow}>
                        <View style={[d.progressTrack, { backgroundColor: colors.muted }]}>
                          <View
                            style={[
                              d.progressFill,
                              {
                                width: `${p.completionPercent}%` as any,
                                backgroundColor: roleColor,
                              },
                            ]}
                          />
                        </View>
                        <Text style={[d.progressPct, { color: colors.mutedForeground }]}>
                          {p.completionPercent}%
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                );
              })
            )}
          </ScrollView>

          {/* Bottom section */}
          <View style={[d.bottomSection, { borderTopColor: colors.border }]}>
            {user.role === "client" ? (
              <Text style={[d.clientNote, { color: colors.mutedForeground }]}>
                Contact your builder to add a new project.
              </Text>
            ) : (
              <Pressable
                style={({ pressed }) => [d.newProjectBtn, { borderColor: colors.border, opacity: pressed ? 0.8 : 1 }]}
                onPress={handleAddProject}
                hitSlop={8}
              >
                <Ionicons name="add" size={16} color={colors.mutedForeground} />
                <Text style={[d.newProjectText, { color: colors.mutedForeground }]}>New Project +</Text>
              </Pressable>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const d = StyleSheet.create({
  root: { flex: 1, flexDirection: "row" },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  panel: {
    width: DRAWER_WIDTH,
    height: "100%",
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 16,
    paddingHorizontal: 0,
  },
  closeBtn: {
    alignSelf: "flex-end",
    marginRight: 16,
    marginBottom: 16,
  },
  userBlock: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 8,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  avatarText: { color: "#fff", fontSize: 18, fontWeight: "700", fontFamily: "Inter_700Bold" },
  userName: { fontSize: 17, fontWeight: "700", fontFamily: "Inter_700Bold" },
  roleBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    borderWidth: 1,
  },
  roleText: { fontSize: 11, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  divider: { height: 1, marginHorizontal: 20, marginBottom: 16 },
  sectionLabel: {
    fontSize: 10,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    color: "#64748b",
    letterSpacing: 1.2,
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  projectRow: {
    marginHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderLeftWidth: 3,
    padding: 12,
  },
  projectMain: { gap: 6 },
  projectName: { fontSize: 14, fontWeight: "700", fontFamily: "Inter_700Bold", lineHeight: 19 },
  projectAddr: { fontSize: 11, fontFamily: "Inter_400Regular", lineHeight: 15 },
  projectMeta: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 },
  phasePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  phaseText: { fontSize: 11, fontWeight: "600", fontFamily: "Inter_600SemiBold", color: "#f97316" },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  progressTrack: { flex: 1, height: 4, borderRadius: 2, overflow: "hidden" },
  progressFill: { height: 4, borderRadius: 2 },
  progressPct: { fontSize: 11, fontFamily: "Inter_500Medium", minWidth: 28, textAlign: "right" },
  emptyState: { alignItems: "center", paddingTop: 40, paddingHorizontal: 20, gap: 10 },
  emptyTitle: { fontSize: 14, fontWeight: "600", fontFamily: "Inter_600SemiBold", textAlign: "center" },
  emptySub: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 18 },
  bottomSection: { borderTopWidth: 1, paddingTop: 14, paddingHorizontal: 20, marginTop: 8 },
  newProjectBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignSelf: "flex-start",
  },
  newProjectText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  clientNote: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18, textAlign: "center" },
});

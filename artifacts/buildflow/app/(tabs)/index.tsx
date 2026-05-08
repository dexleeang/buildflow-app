import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { VoiceMicButton } from "@/components/VoiceMicButton";
import { useAppData } from "@/context/AppDataContext";
import { useActiveProject } from "@/context/ActiveProjectContext";
import { CreateUpdateSheet } from "@/components/CreateUpdateSheet";
import { useNotifications } from "@/hooks/useNotifications";
import { ProjectDrawer } from "@/components/ProjectDrawer";
import { NewProjectActionSheet } from "@/components/NewProjectActionSheet";
import { ProjectCreationFlow } from "@/components/ProjectCreationFlow";
import { WalkthroughModal } from "@/components/WalkthroughModal";
import { apiFetch } from "@/lib/api";

function formatBadge(n: number): string {
  return n > 99 ? "99+" : String(n);
}

// ─── Shared greeting logic ────────────────────────────────────────────────────

function getGreeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return "Just now";
  if (h < 24) return `${h} hour${h !== 1 ? "s" : ""} ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d !== 1 ? "s" : ""} ago`;
}

function isToday(dateStr: string) {
  const today = new Date().toISOString().split("T")[0];
  return dateStr.startsWith(today) || dateStr === today;
}

// ─── Greeting header (shared across all roles) ───────────────────────────────

function GreetingHeader({
  firstName,
  role,
  roleColor,
  paddingTop,
  onMenuPress,
}: {
  firstName: string;
  role: string;
  roleColor: string;
  paddingTop: number;
  onMenuPress?: () => void;
}) {
  const colors = useColors();
  const initials = firstName.slice(0, 2).toUpperCase();

  return (
    <View style={[hStyles.header, { backgroundColor: colors.navBackground, paddingTop }]}>
      {/* Row 1: greeting label */}
      <Text style={hStyles.greet}>{getGreeting()},</Text>

      {/* Row 2: name (left) aligned with avatar (right) */}
      <View style={hStyles.nameRow}>
        <Text style={hStyles.name}>{firstName}</Text>
        <View style={hStyles.avatarRow}>
          <VoiceMicButton />
          <View style={[hStyles.avatar, { backgroundColor: roleColor }]}>
            <Text style={hStyles.avatarText}>{initials}</Text>
          </View>
        </View>
      </View>

      {/* Row 3: role pill (left) aligned with hamburger (right) */}
      <View style={hStyles.badgeRow}>
        <View style={[hStyles.roleBadge, { backgroundColor: `${roleColor}22`, borderColor: `${roleColor}55` }]}>
          <Text style={[hStyles.roleText, { color: roleColor }]}>
            {role.charAt(0).toUpperCase() + role.slice(1)}
          </Text>
        </View>
        <Pressable onPress={onMenuPress} hitSlop={10}>
          <Ionicons name="menu" size={22} color={colors.mutedForeground} />
        </Pressable>
      </View>
    </View>
  );
}

const hStyles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  greet: { fontSize: 14, color: "#64748b", fontFamily: "Inter_400Regular", marginBottom: 4 },
  nameRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  name: { fontSize: 32, fontWeight: "700", fontFamily: "Inter_700Bold", color: "#fff" },
  avatarRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  avatar: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 15, fontWeight: "700", fontFamily: "Inter_700Bold" },
  badgeRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  roleBadge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, borderWidth: 1 },
  roleText: { fontSize: 12, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
});

// ─── SECTION LABEL ────────────────────────────────────────────────────────────

function SectionLabel({ title }: { title: string }) {
  return <Text style={secStyles.label}>{title}</Text>;
}
const secStyles = StyleSheet.create({
  label: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#64748b", letterSpacing: 1.1, marginBottom: 10 },
});

// ═══════════════════════════════════════════════════════════════════════════════
// CLIENT HOME
// ═══════════════════════════════════════════════════════════════════════════════

function ClientHome({ onMenuPress, activeProjectId }: { onMenuPress: () => void; activeProjectId: string | null }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { getUserProjects, getPendingApprovals, dailyUpdates, invoices, getProjectById } = useAppData();

  if (!user) return null;

  const projects = getUserProjects(user.id, user.role, user.email);
  const mainProject = (activeProjectId ? projects.find((p) => p.id === activeProjectId) : null) ?? projects[0];
  const pendingApprovals = getPendingApprovals(user.id, user.role, user.email);
  const firstName = user.fullName.split(/[& ,]/)[0];
  const paddingTop = Platform.OS === "web" ? insets.top + 67 : insets.top + 16;

  const unpaidInvoices = invoices.filter(
    (inv) => (inv.status === "sent" || inv.status === "overdue") && projects.some((p) => p.id === inv.projectId)
  );

  const latestUpdate = mainProject
    ? dailyUpdates
        .filter((u) => u.projectId === mainProject.id)
        .sort((a, b) => b.date.localeCompare(a.date))[0]
    : null;

  // Single most urgent action banner
  const urgentApproval = pendingApprovals[0];
  const urgentInvoice = unpaidInvoices.find((i) => i.status === "overdue") ?? unpaidInvoices[0];
  const showBanner = urgentApproval || urgentInvoice;
  const bannerIsApproval = !!urgentApproval;

  const banner = bannerIsApproval
    ? {
        text: `Change order waiting · ${fmtCurrency(urgentApproval.priceImpact)} · Tap to review`,
        color: "#f97316",
        bg: "#fff7ed",
        border: "#fed7aa",
        onPress: () => router.push("/(tabs)/approvals" as any),
      }
    : urgentInvoice
    ? {
        text: `Invoice ${urgentInvoice.status === "overdue" ? "overdue" : "outstanding"} · ${fmtCurrency(urgentInvoice.total - urgentInvoice.amountPaid)} · Tap to pay`,
        color: "#eab308",
        bg: "#fefce8",
        border: "#fde68a",
        onPress: () => router.push("/(tabs)/finance" as any),
      }
    : null;

  const catColor = {
    framing: "#b45309", electrical: "#d97706", plumbing: "#1d4ed8",
    hvac: "#0f766e", milestone: "#065f46", foundation: "#6d28d9",
    finishing: "#7c3aed", issue: "#dc2626", general: "#475569", roofing: "#92400e",
  };

  return (
    <ScrollView
      style={[s.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 120 : insets.bottom + 100 }}
      showsVerticalScrollIndicator={false}
    >
      <GreetingHeader firstName={firstName} role={user.role} roleColor="#f97316" paddingTop={paddingTop} onMenuPress={onMenuPress} />

      <View style={s.body}>
        {/* ── Hero project card ── */}
        {mainProject ? (
          <Pressable
            style={({ pressed }) => [clientS.hero, { backgroundColor: colors.navBackground, opacity: pressed ? 0.96 : 1 }]}
            onPress={() => router.push(`/project/${mainProject.id}` as any)}
          >
            <Text style={clientS.heroLabel}>YOUR PROJECT</Text>
            <Text style={clientS.heroName} numberOfLines={2}>{mainProject.name}</Text>
            <Text style={clientS.heroAddress} numberOfLines={2}>{mainProject.address}</Text>

            <View style={clientS.phaseRow}>
              <View style={clientS.phasePill}>
                <Text style={clientS.phasePillText}>Currently: {mainProject.stage}</Text>
              </View>
            </View>

            <View style={[clientS.progressTrack, { backgroundColor: "#1e3a5f" }]}>
              <View style={[clientS.progressFill, { width: `${mainProject.completionPercent}%` as any }]} />
            </View>
            <View style={clientS.progressFooter}>
              <Text style={clientS.progressPct}>{mainProject.completionPercent}% complete</Text>
              {latestUpdate && (
                <Text style={clientS.lastUpdated}>Updated {timeAgo(latestUpdate.date)}</Text>
              )}
            </View>
          </Pressable>
        ) : (
          <View style={[clientS.hero, { backgroundColor: colors.card, alignItems: "center", paddingVertical: 40 }]}>
            <Ionicons name="business-outline" size={36} color="#475569" />
            <Text style={{ color: "#94a3b8", fontFamily: "Inter_400Regular", marginTop: 10, fontSize: 14 }}>
              No active projects yet
            </Text>
          </View>
        )}

        {/* ── Single action banner ── */}
        {banner && (
          <View style={s.section}>
            <Pressable
              style={({ pressed }) => [clientS.banner, { backgroundColor: banner.bg, borderColor: banner.border, opacity: pressed ? 0.9 : 1 }]}
              onPress={banner.onPress}
            >
              <View style={[clientS.bannerDot, { backgroundColor: banner.color }]} />
              <Text style={[clientS.bannerText, { color: colors.foreground }]}>{banner.text}</Text>
              <Ionicons name="chevron-forward" size={14} color={banner.color} />
            </Pressable>
          </View>
        )}

        {/* ── Latest Update from Site ── */}
        {latestUpdate && (
          <View style={s.section}>
            <SectionLabel title="LATEST UPDATE FROM SITE" />
            <Pressable
              style={({ pressed }) => [clientS.updateCard, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.95 : 1 }]}
              onPress={() => router.push(`/project/${latestUpdate.projectId}` as any)}
            >
              <View style={clientS.updateTop}>
                {latestUpdate.photos.length > 0 && (
                  <View style={[clientS.photoThumb, { backgroundColor: `${(catColor as any)[latestUpdate.photos[0].category ?? "general"] ?? "#475569"}25` }]}>
                    <Ionicons name="camera-outline" size={18} color={(catColor as any)[latestUpdate.photos[0].category ?? "general"] ?? "#475569"} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={[clientS.updateTitle, { color: colors.foreground }]} numberOfLines={1}>
                    {latestUpdate.title ?? latestUpdate.content.slice(0, 50)}
                  </Text>
                  <Text style={[clientS.updateMeta, { color: "#64748b" }]}>
                    {latestUpdate.authorName} · {timeAgo(latestUpdate.date)}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={14} color="#475569" />
              </View>
              <Text style={[clientS.updateBody, { color: colors.mutedForeground }]} numberOfLines={2}>
                {latestUpdate.content}
              </Text>
            </Pressable>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const clientS = StyleSheet.create({
  hero: {
    borderRadius: 20,
    padding: 22,
    marginBottom: 8,
  },
  heroLabel: { fontSize: 10, color: "#475569", fontFamily: "Inter_600SemiBold", letterSpacing: 1.2, marginBottom: 8 },
  heroName: { fontSize: 22, fontWeight: "700", fontFamily: "Inter_700Bold", color: "#fff", marginBottom: 5 },
  heroAddress: { fontSize: 13, color: "#94a3b8", fontFamily: "Inter_400Regular", marginBottom: 18, lineHeight: 18 },
  phaseRow: { marginBottom: 16 },
  phasePill: { alignSelf: "flex-start", backgroundColor: "#f9731620", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  phasePillText: { fontSize: 12, color: "#f97316", fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  progressTrack: { borderRadius: 6, height: 8, overflow: "hidden", marginBottom: 8 },
  progressFill: { height: 8, borderRadius: 6, backgroundColor: "#f97316" },
  progressFooter: { flexDirection: "row", justifyContent: "space-between" },
  progressPct: { fontSize: 12, color: "#94a3b8", fontFamily: "Inter_500Medium" },
  lastUpdated: { fontSize: 12, color: "#64748b", fontFamily: "Inter_400Regular" },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  bannerDot: { width: 8, height: 8, borderRadius: 4 },
  bannerText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium", lineHeight: 18 },
  updateCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    gap: 10,
  },
  updateTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  photoThumb: { width: 44, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  updateTitle: { fontSize: 14, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  updateMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  updateBody: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
});

// ═══════════════════════════════════════════════════════════════════════════════
// BUILDER HOME
// ═══════════════════════════════════════════════════════════════════════════════

function BuilderHome({ onMenuPress, activeProjectId, onCreateProject }: { onMenuPress: () => void; activeProjectId: string | null; onCreateProject: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const {
    getUserProjects,
    getPendingApprovals,
    dailyUpdates,
    invoices,
    messages,
    scheduleItems,
    changeOrders,
    approvals,
  } = useAppData();

  const [activeProjectIndex, setActiveProjectIndex] = useState(0);
  const [showPostUpdate, setShowPostUpdate] = useState(false);

  if (!user) return null;

  const firstName = user.fullName.split(/[& ,]/)[0];
  const paddingTop = Platform.OS === "web" ? insets.top + 67 : insets.top + 16;
  const projects = getUserProjects(user.id, user.role);

  // Empty state for new builders with no projects
  if (projects.length === 0) {
    return (
      <ScrollView
        style={[s.container, { backgroundColor: colors.background }]}
        contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 120 : insets.bottom + 100 }}
        showsVerticalScrollIndicator={false}
      >
        <GreetingHeader firstName={firstName} role={user.role} roleColor="#1e3a5f" paddingTop={paddingTop} onMenuPress={onMenuPress} />
        <View style={s.body}>
          <View style={builderEmptyS.container}>
            <View style={builderEmptyS.iconBox}>
              <Ionicons name="business-outline" size={56} color="#1e3a5f" />
            </View>
            <Text style={[builderEmptyS.title, { color: colors.foreground }]}>Welcome, {firstName}!</Text>
            <Text style={[builderEmptyS.body, { color: colors.mutedForeground }]}>
              You're all set up. Create your first project to start managing your build — add your client, contractors, schedule, and invoices in one place.
            </Text>
            <Pressable
              style={({ pressed }) => [builderEmptyS.btn, { opacity: pressed ? 0.85 : 1 }]}
              onPress={onCreateProject}
            >
              <Ionicons name="add-circle-outline" size={20} color="#fff" />
              <Text style={builderEmptyS.btnText}>Create Your First Project</Text>
            </Pressable>
            <View style={builderEmptyS.hints}>
              {[
                { icon: "people-outline" as const, text: "Invite clients and contractors with a code" },
                { icon: "calendar-outline" as const, text: "Build and share a project schedule" },
                { icon: "receipt-outline" as const, text: "Send quotes and collect digital signatures" },
              ].map((h) => (
                <View key={h.text} style={builderEmptyS.hint}>
                  <View style={[builderEmptyS.hintIcon, { backgroundColor: "#1e3a5f20" }]}>
                    <Ionicons name={h.icon} size={16} color="#1e3a5f" />
                  </View>
                  <Text style={[builderEmptyS.hintText, { color: colors.mutedForeground }]}>{h.text}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>
    );
  }

  const activeProject =
    (activeProjectId ? projects.find((p) => p.id === activeProjectId) : null) ??
    projects[activeProjectIndex] ??
    projects[0];

  const pendingApprovals = getPendingApprovals(user.id, user.role, user.email);
  const projectApprovals = activeProject ? pendingApprovals.filter((a) => a.projectId === activeProject.id) : [];

  const projectInvoices = activeProject
    ? invoices.filter((i) => i.projectId === activeProject.id && (i.status === "sent" || i.status === "overdue"))
    : [];

  const todayTasks = activeProject
    ? scheduleItems.filter((s) => s.projectId === activeProject.id && (s.status === "in_progress" || isToday(s.startDate) || isToday(s.endDate)))
    : [];

  // Today's Priority: overdue invoice → pending approval → in-progress task
  const overdueInvoice = activeProject
    ? invoices.find((i) => i.projectId === activeProject.id && i.status === "overdue")
    : null;

  let priority: { title: string; subtitle: string; cta: string; color: string; onPress: () => void } | null = null;
  if (overdueInvoice) {
    priority = {
      title: `Invoice Overdue — ${fmtCurrency(overdueInvoice.total - overdueInvoice.amountPaid)} outstanding`,
      subtitle: `${overdueInvoice.invoiceNumber} · Due ${new Date(overdueInvoice.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`,
      cta: "View Invoice",
      color: "#ef4444",
      onPress: () => activeProject && router.push(`/project/${activeProject.id}` as any),
    };
  } else if (projectApprovals.length > 0) {
    const a = projectApprovals[0];
    priority = {
      title: a.title,
      subtitle: `${a.type === "change_order" ? "Change order" : "Approval"} · ${fmtCurrency(a.priceImpact)} impact · Awaiting client signature`,
      cta: "View Approval",
      color: "#f97316",
      onPress: () => router.push("/(tabs)/approvals" as any),
    };
  } else if (todayTasks.length > 0) {
    const t = todayTasks[0];
    priority = {
      title: t.title,
      subtitle: `In progress · ${new Date(t.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${new Date(t.endDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`,
      cta: "View Schedule",
      color: "#0ea5e9",
      onPress: () => activeProject && router.push(`/project/${activeProject.id}` as any),
    };
  }

  // Activity feed — synthesize from messages, updates, approvals
  type ActivityItem = { id: string; icon: string; iconColor: string; text: string; time: string; ts: number };
  const feed: ActivityItem[] = [];

  if (activeProject) {
    messages
      .filter((m) => m.projectId === activeProject.id)
      .slice(-3)
      .reverse()
      .forEach((m) => {
        feed.push({ id: `msg-${m.id}`, icon: "chatbubble-outline", iconColor: "#0ea5e9", text: `${m.senderName}: "${m.content.slice(0, 60)}${m.content.length > 60 ? "…" : ""}"`, time: timeAgo(m.timestamp), ts: new Date(m.timestamp).getTime() });
      });

    dailyUpdates
      .filter((u) => u.projectId === activeProject.id)
      .slice(0, 2)
      .forEach((u) => {
        const photoTxt = u.photos.length > 0 ? ` · ${u.photos.length} photo${u.photos.length !== 1 ? "s" : ""}` : "";
        feed.push({ id: `upd-${u.id}`, icon: "camera-outline", iconColor: "#22c55e", text: `${u.authorName} posted an update${photoTxt}`, time: timeAgo(u.date), ts: new Date(u.date).getTime() });
      });

    approvals
      .filter((a) => a.projectId === activeProject.id && a.status === "approved" && a.signedName)
      .slice(0, 1)
      .forEach((a) => {
        feed.push({ id: `apr-${a.id}`, icon: "create-outline", iconColor: "#22c55e", text: `Approval signed: ${a.title}`, time: timeAgo(a.signedAt ?? a.createdAt), ts: new Date(a.signedAt ?? a.createdAt).getTime() });
      });
  }

  feed.sort((a, b) => b.ts - a.ts);

  return (
    <>
    <ScrollView
      style={[s.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 120 : insets.bottom + 100 }}
      showsVerticalScrollIndicator={false}
    >
      <GreetingHeader firstName={firstName} role={user.role} roleColor="#1e3a5f" paddingTop={paddingTop} onMenuPress={onMenuPress} />

      <View style={s.body}>
        {/* ── Project switcher ── */}
        {projects.length > 1 && (
          <View style={s.section}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {projects.map((p, idx) => (
                <Pressable
                  key={p.id}
                  style={[builderS.pill, { backgroundColor: idx === activeProjectIndex ? "#1e3a5f" : colors.muted, borderColor: idx === activeProjectIndex ? "#3b6b9f" : colors.border }]}
                  onPress={() => setActiveProjectIndex(idx)}
                >
                  <Text style={[builderS.pillText, { color: idx === activeProjectIndex ? "#fff" : colors.mutedForeground }]} numberOfLines={1}>
                    {p.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {/* ── Stat tiles ── */}
        <View style={[s.section, builderS.statsRow]}>
          <View style={[builderS.statTile, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[builderS.statDot, { backgroundColor: projectApprovals.length > 0 ? "#f97316" : "#22c55e" }]} />
            <Text style={[builderS.statNum, { color: colors.foreground }]}>{projectApprovals.length}</Text>
            <Text style={[builderS.statLabel, { color: "#64748b" }]}>Approvals</Text>
          </View>
          <View style={[builderS.statTile, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[builderS.statDot, { backgroundColor: projectInvoices.length > 0 ? "#f97316" : "#22c55e" }]} />
            <Text style={[builderS.statNum, { color: colors.foreground }]}>{projectInvoices.length}</Text>
            <Text style={[builderS.statLabel, { color: "#64748b" }]}>Unpaid</Text>
          </View>
          <View style={[builderS.statTile, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[builderS.statDot, { backgroundColor: todayTasks.length > 0 ? "#0ea5e9" : "#22c55e" }]} />
            <Text style={[builderS.statNum, { color: colors.foreground }]}>{todayTasks.length}</Text>
            <Text style={[builderS.statLabel, { color: "#64748b" }]}>Active Tasks</Text>
          </View>
        </View>

        {/* ── Post a Site Update shortcut ── */}
        {activeProject && (
          <View style={s.section}>
            <Pressable
              style={({ pressed }) => [shortcutS.pill, { opacity: pressed ? 0.88 : 1 }]}
              onPress={() => setShowPostUpdate(true)}
            >
              <Ionicons name="camera" size={18} color="#fff" />
              <Text style={shortcutS.pillText}>Post a Site Update</Text>
            </Pressable>
          </View>
        )}

        {/* ── Today's Priority ── */}
        {priority ? (
          <View style={s.section}>
            <SectionLabel title="TODAY'S PRIORITY" />
            <View style={[builderS.priorityCard, { backgroundColor: colors.card, borderColor: `${priority.color}50`, borderLeftColor: priority.color }]}>
              <View style={builderS.priorityTop}>
                <View style={[builderS.priorityDot, { backgroundColor: priority.color }]} />
                <Text style={[builderS.priorityTitle, { color: colors.foreground }]} numberOfLines={2}>{priority.title}</Text>
              </View>
              <Text style={[builderS.prioritySub, { color: "#64748b" }]}>{priority.subtitle}</Text>
              <Pressable
                style={({ pressed }) => [builderS.priorityCta, { backgroundColor: priority!.color, opacity: pressed ? 0.85 : 1 }]}
                onPress={priority.onPress}
              >
                <Text style={builderS.priorityCtaText}>{priority.cta}</Text>
                <Ionicons name="arrow-forward" size={14} color="#fff" />
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={s.section}>
            <SectionLabel title="TODAY'S PRIORITY" />
            <View style={[builderS.allClear, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name="checkmark-circle" size={28} color="#22c55e" />
              <Text style={[builderS.allClearText, { color: colors.foreground }]}>All clear — no urgent actions</Text>
            </View>
          </View>
        )}

        {/* ── Activity feed ── */}
        {feed.length > 0 && (
          <View style={s.section}>
            <SectionLabel title="PROJECT ACTIVITY" />
            <View style={[builderS.feedCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {feed.slice(0, 5).map((item, idx) => (
                <View key={item.id} style={[builderS.feedRow, idx < Math.min(feed.length, 5) - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
                  <View style={[builderS.feedIcon, { backgroundColor: `${item.iconColor}18` }]}>
                    <Ionicons name={item.icon as any} size={14} color={item.iconColor} />
                  </View>
                  <Text style={[builderS.feedText, { color: colors.foreground }]} numberOfLines={2}>{item.text}</Text>
                  <Text style={[builderS.feedTime, { color: "#64748b" }]}>{item.time}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>
    </ScrollView>
    {activeProject && (
      <CreateUpdateSheet
        visible={showPostUpdate}
        projectId={activeProject.id}
        onClose={() => setShowPostUpdate(false)}
      />
    )}
    </>
  );
}

const builderEmptyS = StyleSheet.create({
  container: { alignItems: "center", paddingTop: 32, paddingHorizontal: 20, gap: 16 },
  iconBox: { width: 100, height: 100, borderRadius: 28, backgroundColor: "#1e3a5f18", alignItems: "center", justifyContent: "center", marginBottom: 8 },
  title: { fontSize: 26, fontWeight: "700", fontFamily: "Inter_700Bold", textAlign: "center" },
  body: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 22, textAlign: "center" },
  btn: {
    backgroundColor: "#f97316",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 8,
  },
  btnText: { color: "#fff", fontSize: 15, fontWeight: "700", fontFamily: "Inter_700Bold" },
  hints: { gap: 12, width: "100%", marginTop: 8 },
  hint: { flexDirection: "row", alignItems: "center", gap: 12 },
  hintIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  hintText: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1 },
});

const builderS = StyleSheet.create({
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  pillText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  statsRow: { flexDirection: "row", gap: 10 },
  statTile: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    gap: 4,
    alignItems: "flex-start",
  },
  statDot: { width: 8, height: 8, borderRadius: 4, marginBottom: 4 },
  statNum: { fontSize: 24, fontWeight: "700", fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  priorityCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 18,
    gap: 10,
  },
  priorityTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  priorityDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  priorityTitle: { flex: 1, fontSize: 16, fontWeight: "700", fontFamily: "Inter_700Bold", lineHeight: 22 },
  prioritySub: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  priorityCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    marginTop: 4,
  },
  priorityCtaText: { color: "#fff", fontSize: 13, fontWeight: "700", fontFamily: "Inter_700Bold" },
  allClear: {
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 18,
  },
  allClearText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  feedCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  feedRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  feedIcon: { width: 28, height: 28, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  feedText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  feedTime: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONTRACTOR HOME
// ═══════════════════════════════════════════════════════════════════════════════

interface UrgentTodo {
  id: string;
  title: string;
  priority: string;
  dueDate?: string | null;
  projectId: string;
}

function ContractorHome({ onMenuPress, activeProjectId }: { onMenuPress: () => void; activeProjectId: string | null }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { getUserProjects, scheduleItems, messages, dailyUpdates, getProjectById } = useAppData();
  const [showPostUpdate, setShowPostUpdate] = useState(false);
  const [urgentTodos, setUrgentTodos] = useState<UrgentTodo[]>([]);

  useEffect(() => {
    apiFetch("/todos/my-tasks/urgent")
      .then((r) => r.ok ? r.json() : [])
      .then((rows) => setUrgentTodos(rows as UrgentTodo[]))
      .catch(() => {});
  }, []);

  if (!user) return null;

  const firstName = user.fullName.split(/[& ,]/)[0];
  const paddingTop = Platform.OS === "web" ? insets.top + 67 : insets.top + 16;
  const projects = getUserProjects(user.id, user.role);
  const projectIds = new Set(projects.map((p) => p.id));

  const myScheduleItems = scheduleItems
    .filter((s) => projectIds.has(s.projectId))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  const todayTask = myScheduleItems.find((s) => s.status === "in_progress" || isToday(s.startDate) || isToday(s.endDate));
  const upNext = myScheduleItems.filter((s) => s.status === "upcoming" && s !== todayTask).slice(0, 2);

  // New from builder — recent messages/updates from builder role, unread
  const builderMessages = messages
    .filter((m) => projectIds.has(m.projectId) && m.senderRole === "builder")
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 2);

  const builderUpdates = dailyUpdates
    .filter((u) => projectIds.has(u.projectId) && u.authorRole === "builder" && u.isOfficialUpdate)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 1);

  const hasNewFromBuilder = builderMessages.length > 0 || builderUpdates.length > 0;

  return (
    <>
    <ScrollView
      style={[s.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 120 : insets.bottom + 100 }}
      showsVerticalScrollIndicator={false}
    >
      <GreetingHeader firstName={firstName} role={user.role} roleColor="#0ea5e9" paddingTop={paddingTop} onMenuPress={onMenuPress} />

      <View style={s.body}>
        {/* ── Today's Task ── */}
        <View style={s.section}>
          <SectionLabel title="TODAY'S TASK" />
          {todayTask ? (
            <Pressable
              style={({ pressed }) => [contrS.taskCard, { backgroundColor: colors.navBackground, opacity: pressed ? 0.96 : 1 }]}
              onPress={() => router.push(`/project/${todayTask.projectId}` as any)}
            >
              <View style={[contrS.taskStatus, { backgroundColor: "#0ea5e920" }]}>
                <View style={contrS.taskDot} />
                <Text style={contrS.taskStatusText}>IN PROGRESS</Text>
              </View>
              <Text style={contrS.taskName}>{todayTask.title}</Text>
              {getProjectById(todayTask.projectId) && (
                <Text style={contrS.taskProject}>{getProjectById(todayTask.projectId)!.name}</Text>
              )}
              {getProjectById(todayTask.projectId) && (
                <View style={contrS.taskAddressRow}>
                  <Ionicons name="location-outline" size={13} color="#64748b" />
                  <Text style={contrS.taskAddress} numberOfLines={1}>
                    {getProjectById(todayTask.projectId)!.address}
                  </Text>
                </View>
              )}
              <View style={contrS.taskDates}>
                <Ionicons name="calendar-outline" size={13} color="#0ea5e9" />
                <Text style={contrS.taskDatesText}>
                  {new Date(todayTask.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  {" – "}
                  {new Date(todayTask.endDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </Text>
              </View>
            </Pressable>
          ) : (
            <View style={[contrS.taskCard, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, alignItems: "center", paddingVertical: 36 }]}>
              <Ionicons name="calendar-outline" size={36} color="#334155" />
              <Text style={contrS.noTaskTitle}>No tasks scheduled today</Text>
              <Text style={contrS.noTaskSub}>Check back tomorrow or view the full schedule</Text>
            </View>
          )}
        </View>

        {/* ── Post a Site Update shortcut ── */}
        {projects.length > 0 && (
          <View style={s.section}>
            <Pressable
              style={({ pressed }) => [shortcutS.pill, { opacity: pressed ? 0.88 : 1 }]}
              onPress={() => setShowPostUpdate(true)}
            >
              <Ionicons name="camera" size={18} color="#fff" />
              <Text style={shortcutS.pillText}>Post a Site Update</Text>
            </Pressable>
          </View>
        )}

        {/* ── Up Next ── */}
        {upNext.length > 0 && (
          <View style={s.section}>
            <SectionLabel title="UP NEXT" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {upNext.map((task) => {
                const proj = getProjectById(task.projectId);
                return (
                  <Pressable
                    key={task.id}
                    style={({ pressed }) => [contrS.upNextCard, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.9 : 1 }]}
                    onPress={() => router.push(`/project/${task.projectId}` as any)}
                  >
                    <Text style={[contrS.upNextTitle, { color: colors.foreground }]} numberOfLines={2}>{task.title}</Text>
                    {proj && <Text style={contrS.upNextProject} numberOfLines={1}>{proj.name}</Text>}
                    <Text style={contrS.upNextDate}>
                      {new Date(task.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* ── My Tasks ── */}
        {urgentTodos.length > 0 && (
          <View style={s.section}>
            <SectionLabel title="MY TASKS" />
            <View style={{ gap: 8 }}>
              {urgentTodos.map((todo) => {
                const pColor = todo.priority === "urgent" ? "#ef4444" : todo.priority === "high" ? "#f59e0b" : "#64748b";
                const proj = getProjectById(todo.projectId);
                return (
                  <Pressable
                    key={todo.id}
                    style={({ pressed }) => [contrS.fromBuilderCard, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.9 : 1 }]}
                    onPress={() => router.push(`/project/${todo.projectId}` as any)}
                  >
                    <View style={[contrS.builderIconBox, { backgroundColor: `${pColor}18` }]}>
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: pColor }} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[contrS.builderTitle, { color: colors.foreground }]} numberOfLines={1}>{todo.title}</Text>
                      <Text style={[contrS.builderMeta, { color: colors.mutedForeground }]}>
                        {proj?.name ?? "Unknown project"}{todo.dueDate ? ` · Due ${todo.dueDate}` : ""}
                      </Text>
                    </View>
                    <View style={[{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: `${pColor}18` }]}>
                      <Text style={{ fontSize: 10, fontFamily: "Inter_600SemiBold", color: pColor, textTransform: "capitalize" }}>{todo.priority}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* ── New from Builder ── */}
        {hasNewFromBuilder && (
          <View style={s.section}>
            <SectionLabel title="NEW FROM BUILDER" />
            <View style={{ gap: 8 }}>
              {builderUpdates.map((u) => (
                <Pressable
                  key={u.id}
                  style={({ pressed }) => [contrS.fromBuilderCard, { backgroundColor: colors.card, borderColor: "#1e3a5f40", opacity: pressed ? 0.9 : 1 }]}
                  onPress={() => router.push(`/project/${u.projectId}` as any)}
                >
                  <View style={[contrS.builderIconBox, { backgroundColor: "#1e3a5f20" }]}>
                    <Ionicons name="newspaper-outline" size={16} color="#1e3a5f" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[contrS.builderTitle, { color: colors.foreground }]} numberOfLines={1}>{u.title ?? "Builder update"}</Text>
                    <Text style={[contrS.builderMeta, { color: "#64748b" }]}>{timeAgo(u.date)} · {u.photos.length} photo{u.photos.length !== 1 ? "s" : ""}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={14} color="#475569" />
                </Pressable>
              ))}
              {builderMessages.map((m) => (
                <Pressable
                  key={m.id}
                  style={({ pressed }) => [contrS.fromBuilderCard, { backgroundColor: colors.card, borderColor: "#1e3a5f40", opacity: pressed ? 0.9 : 1 }]}
                  onPress={() => router.push(`/project/${m.projectId}/messages` as any)}
                >
                  <View style={[contrS.builderIconBox, { backgroundColor: "#0ea5e915" }]}>
                    <Ionicons name="chatbubble-outline" size={16} color="#0ea5e9" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[contrS.builderTitle, { color: colors.foreground }]} numberOfLines={1}>
                      {m.content.slice(0, 55)}{m.content.length > 55 ? "…" : ""}
                    </Text>
                    <Text style={[contrS.builderMeta, { color: "#64748b" }]}>{m.senderName} · {timeAgo(m.timestamp)}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={14} color="#475569" />
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>
    </ScrollView>
    {projects.length > 0 && (
      <CreateUpdateSheet
        visible={showPostUpdate}
        projectId={activeProjectId ?? projects[0].id}
        onClose={() => setShowPostUpdate(false)}
      />
    )}
    </>
  );
}

const shortcutS = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#f97316",
    borderRadius: 30,
    paddingVertical: 14,
  },
  pillText: { color: "#fff", fontSize: 15, fontFamily: "Inter_700Bold", fontWeight: "700" },
});

const contrS = StyleSheet.create({
  taskCard: {
    borderRadius: 20,
    padding: 22,
  },
  taskStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    marginBottom: 14,
  },
  taskDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#0ea5e9" },
  taskStatusText: { fontSize: 10, fontFamily: "Inter_600SemiBold", color: "#0ea5e9", letterSpacing: 0.8 },
  taskName: { fontSize: 22, fontWeight: "700", fontFamily: "Inter_700Bold", color: "#fff", marginBottom: 5 },
  taskProject: { fontSize: 13, color: "#94a3b8", fontFamily: "Inter_500Medium", marginBottom: 8 },
  taskAddressRow: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 14 },
  taskAddress: { fontSize: 12, color: "#64748b", fontFamily: "Inter_400Regular", flex: 1 },
  taskDates: { flexDirection: "row", alignItems: "center", gap: 6 },
  taskDatesText: { fontSize: 13, color: "#0ea5e9", fontFamily: "Inter_500Medium" },
  noTaskTitle: { fontSize: 16, fontWeight: "600", fontFamily: "Inter_600SemiBold", color: "#94a3b8", marginTop: 12 },
  noTaskSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: "#475569", textAlign: "center", marginTop: 5, lineHeight: 18 },
  upNextCard: {
    width: 165,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 5,
  },
  upNextTitle: { fontSize: 14, fontWeight: "600", fontFamily: "Inter_600SemiBold", lineHeight: 19 },
  upNextProject: { fontSize: 11, color: "#64748b", fontFamily: "Inter_400Regular" },
  upNextDate: { fontSize: 13, fontFamily: "Inter_500Medium", color: "#0ea5e9", marginTop: 4 },
  fromBuilderCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  builderIconBox: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  builderTitle: { fontSize: 13, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  builderMeta: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
});

// ═══════════════════════════════════════════════════════════════════════════════
// ROOT
// ═══════════════════════════════════════════════════════════════════════════════

export default function HomeScreen() {
  const { user } = useAuth();
  const colors = useColors();
  const { showBanner, dismissBanner } = useNotifications();
  const { activeProjectId, setActiveProjectId } = useActiveProject();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [newProjectSheetOpen, setNewProjectSheetOpen] = useState(false);
  const [showProjectFlow, setShowProjectFlow] = useState(false);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const handleSelectProject = useCallback((id: string) => {
    setActiveProjectId(id);
    setDrawerOpen(false);
  }, [setActiveProjectId]);

  if (!user) return null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {showBanner && (
        <View style={[notifS.banner, { backgroundColor: "#1e293b", borderBottomColor: "#334155" }]}>
          <Ionicons name="notifications-off-outline" size={16} color="#94a3b8" />
          <Text style={notifS.bannerText}>Enable notifications in Settings to stay updated on your project.</Text>
          <Pressable onPress={dismissBanner} hitSlop={8}>
            <Ionicons name="close" size={16} color="#64748b" />
          </Pressable>
        </View>
      )}
      {user.role === "client" ? (
        <ClientHome onMenuPress={openDrawer} activeProjectId={activeProjectId} />
      ) : user.role === "builder" ? (
        <BuilderHome
          onMenuPress={openDrawer}
          activeProjectId={activeProjectId}
          onCreateProject={() => setShowProjectFlow(true)}
        />
      ) : (
        <ContractorHome onMenuPress={openDrawer} activeProjectId={activeProjectId} />
      )}
      <ProjectDrawer
        visible={drawerOpen}
        onClose={closeDrawer}
        activeProjectId={activeProjectId}
        onSelectProject={handleSelectProject}
        onAddProject={() => setNewProjectSheetOpen(true)}
      />
      <NewProjectActionSheet
        visible={newProjectSheetOpen}
        onClose={() => setNewProjectSheetOpen(false)}
      />
      <ProjectCreationFlow
        visible={showProjectFlow}
        onClose={() => setShowProjectFlow(false)}
      />
      <WalkthroughModal
        role={user.role as "builder" | "contractor" | "client"}
        onDismiss={() => {}}
      />
    </View>
  );
}

const notifS = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    zIndex: 100,
  },
  bannerText: {
    flex: 1,
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "#94a3b8",
    lineHeight: 17,
  },
});

const s = StyleSheet.create({
  container: { flex: 1 },
  body: { paddingHorizontal: 20, paddingTop: 24 },
  section: { marginBottom: 28 },
});

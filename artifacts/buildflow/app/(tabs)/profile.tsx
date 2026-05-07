import { Feather, Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth, isDemoUser, type UserRole } from "@/context/AuthContext";
import { useAppData } from "@/context/AppDataContext";
import { useSubscription } from "@/context/SubscriptionContext";
import { PaywallModal } from "@/components/PaywallModal";
import { apiFetch, safeJson } from "@/lib/api";

const ROLE_COLORS: Record<UserRole, string> = {
  builder: "#3b82f6",
  contractor: "#0ea5e9",
  client: "#f97316",
};

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout, loginAsDemo } = useAuth();
  const {
    getUserProjects,
    archivedProjectIds,
    archiveProject,
    unarchiveProject,
    scheduleItems,
    dailyUpdates,
  } = useAppData();

  const [dismissedPrompts, setDismissedPrompts] = useState<string[]>([]);
  const { subscription, isLoading: subLoading, refetch: refetchSub } = useSubscription();
  const [showPaywall, setShowPaywall] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);

  if (!user) return null;

  const isDemo = isDemoUser(user);
  const roleColor = ROLE_COLORS[user.role] ?? "#f97316";

  const allProjects = getUserProjects(user.id, user.role);
  const archivedProjects = allProjects.filter((p) => archivedProjectIds.includes(p.id));
  const activeProjects = allProjects.filter((p) => !archivedProjectIds.includes(p.id));

  const completedActiveProjects = activeProjects.filter((p) => {
    if (p.status !== "completed" && p.completionPercent < 100) return false;
    const items = scheduleItems.filter((s) => s.projectId === p.id);
    if (items.length === 0) return p.completionPercent >= 100;
    return items.every((s) => s.status === "completed");
  });

  const archivePrompts = (user.role === "builder" || user.role === "contractor")
    ? completedActiveProjects.filter((p) => !dismissedPrompts.includes(p.id))
    : [];

  const initials = user.fullName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  const paddingTop = Platform.OS === "web" ? insets.top + 67 : insets.top + 16;

  const handleLogout = () => {
    Alert.alert(
      "Sign Out",
      `Are you sure you want to sign out of ${user.fullName}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: async () => {
            await logout();
            router.replace("/onboarding");
          },
        },
      ]
    );
  };

  const handleOpenPortal = async () => {
    setPortalLoading(true);
    try {
      const res = await apiFetch("/subscriptions/create-portal-session", { method: "POST" });
      if (!res.ok) throw new Error("Failed");
      const data = await safeJson<{ url: string }>(res);
      if (Platform.OS === "web") {
        window.open(data.url, "_blank");
      } else {
        await Linking.openURL(data.url);
      }
    } catch {
      Alert.alert("Error", "Could not open billing portal. Please try again.");
    } finally {
      setPortalLoading(false);
    }
  };

  const handleSwitchDemo = async (role: UserRole) => {
    await loginAsDemo(role);
    router.replace("/(tabs)");
  };

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  return (
    <ScrollView
      style={[s.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 120 : insets.bottom + 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Demo mode banner — only visible for demo accounts, never for real users */}
      {isDemo && (
        <View style={s.demoBanner}>
          <View style={s.demoBannerLeft}>
            <Ionicons name="information-circle" size={18} color="#FF6B35" />
            <View style={s.demoBannerText}>
              <Text style={s.demoBannerTitle}>Demo Mode</Text>
              <Text style={s.demoBannerSub}>Create a real account to save your data</Text>
            </View>
          </View>
          <Pressable
            style={({ pressed }) => [s.demoBannerBtn, { opacity: pressed ? 0.8 : 1 }]}
            onPress={() =>
              router.push({
                pathname: "/onboarding/signup" as any,
                params: { role: user.role },
              })
            }
          >
            <Text style={s.demoBannerBtnText}>Sign Up</Text>
          </Pressable>
        </View>
      )}

      {/* Header */}
      <View style={[s.header, { backgroundColor: colors.navBackground, paddingTop }]}>
        <View style={[s.avatar, { backgroundColor: roleColor }]}>
          <Text style={s.avatarText}>{initials}</Text>
        </View>
        <Text style={[s.name, { color: colors.foreground }]}>{user.fullName}</Text>
        <View style={[s.roleBadge, { backgroundColor: `${roleColor}22`, borderColor: `${roleColor}55` }]}>
          <Text style={[s.roleText, { color: roleColor }]}>
            {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
          </Text>
        </View>
        {user.email && (
          <Text style={[s.email, { color: colors.mutedForeground }]}>{user.email}</Text>
        )}
      </View>

      <View style={s.body}>
        {/* Archive prompts for builder/contractor */}
        {archivePrompts.length > 0 && (
          <View style={s.section}>
            <Text style={[s.sectionLabel, { color: colors.mutedForeground }]}>READY TO ARCHIVE</Text>
            {archivePrompts.map((p) => (
              <View key={p.id} style={[s.promptCard, { backgroundColor: colors.card, borderColor: "#22c55e40" }]}>
                <View style={[s.promptIconBox, { backgroundColor: "#22c55e15" }]}>
                  <Ionicons name="checkmark-circle" size={22} color="#22c55e" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[s.promptTitle, { color: colors.foreground }]} numberOfLines={1}>{p.name}</Text>
                  <Text style={[s.promptSub, { color: "#22c55e" }]}>All phases complete</Text>
                  <Text style={[s.promptBody, { color: colors.mutedForeground }]}>Move to archive?</Text>
                </View>
                <View style={s.promptBtns}>
                  <Pressable
                    style={({ pressed }) => [s.promptConfirm, { opacity: pressed ? 0.8 : 1 }]}
                    onPress={() => {
                      archiveProject(p.id);
                      setDismissedPrompts((prev) => [...prev, p.id]);
                    }}
                  >
                    <Text style={s.promptConfirmText}>Archive</Text>
                  </Pressable>
                  <Pressable
                    style={({ pressed }) => [s.promptDismiss, { borderColor: colors.border, opacity: pressed ? 0.8 : 1 }]}
                    onPress={() => setDismissedPrompts((prev) => [...prev, p.id])}
                  >
                    <Text style={[s.promptDismissText, { color: colors.mutedForeground }]}>Keep Active</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Archived projects */}
        <View style={s.section}>
          <Text style={[s.sectionLabel, { color: colors.mutedForeground }]}>ARCHIVED PROJECTS</Text>
          {archivedProjects.length === 0 ? (
            <View style={[s.emptyArchive, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name="archive-outline" size={36} color={colors.mutedForeground} />
              <Text style={[s.emptyTitle, { color: colors.foreground }]}>No archived projects yet</Text>
              <Text style={[s.emptyBody, { color: colors.mutedForeground }]}>
                Completed projects can be archived from here.
              </Text>
            </View>
          ) : (
            archivedProjects.map((p) => {
              const lastUpdate = dailyUpdates
                .filter((u) => u.projectId === p.id)
                .sort((a, b) => b.date.localeCompare(a.date))[0];
              void lastUpdate;
              return (
                <Pressable
                  key={p.id}
                  style={({ pressed }) => [s.archiveCard, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.9 : 1 }]}
                  onPress={() => router.push(`/project/${p.id}?archived=1` as any)}
                >
                  <View style={[s.archiveThumb, { backgroundColor: "#22c55e15" }]}>
                    <Ionicons name="checkmark-circle" size={24} color="#22c55e" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.archiveName, { color: colors.foreground }]} numberOfLines={1}>{p.name}</Text>
                    <Text style={[s.archiveAddress, { color: colors.mutedForeground }]} numberOfLines={1}>{p.address}</Text>
                    <Text style={[s.archiveDate, { color: "#22c55e" }]}>
                      Completed · {formatDate(p.estimatedEndDate)}
                    </Text>
                  </View>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      Alert.alert("Unarchive Project", `Move "${p.name}" back to active?`, [
                        { text: "Cancel", style: "cancel" },
                        { text: "Unarchive", onPress: () => unarchiveProject(p.id) },
                      ]);
                    }}
                    hitSlop={8}
                  >
                    <Ionicons name="arrow-undo-outline" size={18} color={colors.mutedForeground} />
                  </Pressable>
                </Pressable>
              );
            })
          )}
        </View>

        {/* Subscription section — only for builders and contractors */}
        {(user.role === "builder" || user.role === "contractor") && !isDemo && (
          <View style={s.section}>
            <Text style={[s.sectionLabel, { color: colors.mutedForeground }]}>SUBSCRIPTION</Text>
            {subLoading ? (
              <View style={[s.subCard, { backgroundColor: colors.card, borderColor: colors.border, alignItems: "center", paddingVertical: 24 }]}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : (
              <View style={[s.subCard, {
                backgroundColor: colors.card,
                borderColor: subscription?.status === "past_due" ? "#f97316"
                  : subscription?.status === "cancelled" ? "#ef444444"
                  : subscription?.status === "active" ? "#22c55e44"
                  : colors.border,
              }]}>
                {/* Status row */}
                <View style={s.subStatusRow}>
                  <View style={[s.subIconBox, {
                    backgroundColor: subscription?.status === "active" ? "#22c55e15"
                      : subscription?.status === "past_due" ? "#f9731615"
                      : "#94a3b815",
                  }]}>
                    <Ionicons
                      name={subscription?.status === "active" ? "checkmark-circle" : subscription?.status === "past_due" ? "alert-circle" : "close-circle"}
                      size={22}
                      color={subscription?.status === "active" ? "#22c55e" : subscription?.status === "past_due" ? "#f97316" : "#94a3b8"}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.subStatusLabel, { color: colors.mutedForeground }]}>Status</Text>
                    <Text style={[s.subStatusValue, {
                      color: subscription?.status === "active" ? "#22c55e"
                        : subscription?.status === "past_due" ? "#f97316"
                        : colors.foreground,
                    }]}>
                      {!subscription || subscription.status === "free" ? "No active plan"
                        : subscription.status === "active" ? "Active"
                        : subscription.status === "past_due" ? "Past Due"
                        : "Cancelled"}
                    </Text>
                    {subscription?.tier && (
                      <Text style={[s.subTierLabel, { color: colors.mutedForeground }]}>
                        {subscription.tier === "builder" ? "Builder Plan — $499/month"
                          : subscription.tier === "contractor_basic" ? "Contractor Plan — $299/month"
                          : "Contractor Pro"}
                      </Text>
                    )}
                  </View>
                  <Pressable onPress={refetchSub} hitSlop={8}>
                    <Ionicons name="refresh-outline" size={16} color={colors.mutedForeground} />
                  </Pressable>
                </View>

                {/* Next billing */}
                {subscription?.currentPeriodEnd && subscription.status === "active" && (
                  <View style={[s.subBillingRow, { borderTopColor: colors.border }]}>
                    <Ionicons name="calendar-outline" size={14} color={colors.mutedForeground} />
                    <Text style={[s.subBillingText, { color: colors.mutedForeground }]}>
                      Next billing: {new Date(subscription.currentPeriodEnd).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                    </Text>
                  </View>
                )}

                {/* Actions */}
                <View style={[s.subActionsRow, { borderTopColor: colors.border }]}>
                  {(!subscription || subscription.status === "free" || subscription.status === "cancelled") ? (
                    <Pressable
                      style={({ pressed }) => [s.subPrimaryBtn, { opacity: pressed ? 0.85 : 1 }]}
                      onPress={() => setShowPaywall(true)}
                    >
                      <Text style={s.subPrimaryBtnText}>View Plans</Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      style={({ pressed }) => [s.subManageBtn, { borderColor: colors.border, opacity: pressed ? 0.85 : 1 }]}
                      onPress={handleOpenPortal}
                      disabled={portalLoading}
                    >
                      {portalLoading ? (
                        <ActivityIndicator size="small" color={colors.primary} />
                      ) : (
                        <>
                          <Ionicons name="card-outline" size={14} color={colors.primary} />
                          <Text style={[s.subManageBtnText, { color: colors.primary }]}>
                            {subscription.status === "past_due" ? "Update Payment Method" : "Manage Subscription"}
                          </Text>
                        </>
                      )}
                    </Pressable>
                  )}
                </View>

                {/* RFP Unlock for contractor_basic */}
                {user.role === "contractor" && subscription?.tier === "contractor_basic" && subscription.status === "active" && (
                  <View style={[s.subAddonRow, { borderTopColor: colors.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.subAddonTitle, { color: colors.foreground }]}>RFP & Subcontractors</Text>
                      <Text style={[s.subAddonDesc, { color: colors.mutedForeground }]}>Post RFPs, hire subs — $199 one-time</Text>
                    </View>
                    <Pressable
                      style={({ pressed }) => [s.subAddonBtn, { opacity: pressed ? 0.85 : 1 }]}
                      onPress={() => setShowPaywall(true)}
                    >
                      <Text style={s.subAddonBtnText}>Unlock</Text>
                    </Pressable>
                  </View>
                )}

                {/* Payment history */}
                {subscription?.paymentHistory && subscription.paymentHistory.length > 0 && (
                  <View style={[s.subHistorySection, { borderTopColor: colors.border }]}>
                    <Text style={[s.subHistoryTitle, { color: colors.mutedForeground }]}>Recent Payments</Text>
                    {subscription.paymentHistory.slice(0, 5).map((p) => (
                      <View key={p.id} style={s.subHistoryRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={[s.subHistoryDesc, { color: colors.foreground }]} numberOfLines={1}>
                            {p.description ?? "Payment"}
                          </Text>
                          <Text style={[s.subHistoryDate, { color: colors.mutedForeground }]}>
                            {new Date(p.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                          </Text>
                        </View>
                        <View style={{ alignItems: "flex-end" }}>
                          <Text style={[s.subHistoryAmount, { color: colors.foreground }]}>
                            {new Intl.NumberFormat("en-US", { style: "currency", currency: p.currency ?? "usd" }).format(p.amount / 100)}
                          </Text>
                          <Text style={[s.subHistoryStatus, { color: p.status === "succeeded" ? "#22c55e" : "#ef4444" }]}>
                            {p.status}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}
          </View>
        )}

        <PaywallModal
          visible={showPaywall}
          onClose={() => setShowPaywall(false)}
          onSubscribed={() => { setShowPaywall(false); refetchSub(); }}
          variant={user.role === "contractor" ? "contractor" : "builder"}
        />

        {/* Account section */}
        <View style={s.section}>
          <Text style={[s.sectionLabel, { color: colors.mutedForeground }]}>ACCOUNT</Text>
          <View style={[s.accountCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[s.accountRow, { borderBottomColor: colors.border }]}>
              <View style={[s.accountIcon, { backgroundColor: colors.muted }]}>
                <Feather name="user" size={14} color={colors.mutedForeground} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.accountLabel, { color: colors.mutedForeground }]}>Full Name</Text>
                <Text style={[s.accountValue, { color: colors.foreground }]}>{user.fullName}</Text>
              </View>
            </View>
            {user.email && (
              <View style={[s.accountRow, { borderBottomColor: colors.border }]}>
                <View style={[s.accountIcon, { backgroundColor: colors.muted }]}>
                  <Feather name="mail" size={14} color={colors.mutedForeground} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[s.accountLabel, { color: colors.mutedForeground }]}>Email</Text>
                  <Text style={[s.accountValue, { color: colors.foreground }]}>{user.email}</Text>
                </View>
              </View>
            )}
            <View style={s.accountRow}>
              <View style={[s.accountIcon, { backgroundColor: colors.muted }]}>
                <Feather name="briefcase" size={14} color={colors.mutedForeground} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.accountLabel, { color: colors.mutedForeground }]}>Role</Text>
                <Text style={[s.accountValue, { color: colors.foreground }]}>
                  {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Sign out */}
        <Pressable
          style={({ pressed }) => [s.signOutBtn, { borderColor: "#dc2626", opacity: pressed ? 0.8 : 1 }]}
          onPress={handleLogout}
        >
          <Feather name="log-out" size={16} color="#dc2626" />
          <Text style={s.signOutText}>Sign Out</Text>
        </Pressable>

        {/* Dev-only role switcher — only visible for demo sessions, never for real users */}
        {__DEV__ && isDemo && (
          <View style={s.devSection}>
            <Text style={[s.sectionLabel, { color: "#64748b" }]}>SWITCH DEMO ROLE</Text>
            <View style={s.devPills}>
              {(["client", "builder", "contractor"] as UserRole[]).map((r) => {
                const color = ROLE_COLORS[r];
                const active = user.id === `${r}-1`;
                return (
                  <Pressable
                    key={r}
                    style={({ pressed }) => [
                      s.devPill,
                      {
                        backgroundColor: active ? `${color}25` : "#1e293b",
                        borderColor: active ? color : "#334155",
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                    onPress={() => handleSwitchDemo(r)}
                  >
                    <Text style={[s.devPillText, { color: active ? color : "#94a3b8" }]}>
                      {r.charAt(0).toUpperCase() + r.slice(1)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },

  demoBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1E2F45",
    borderLeftWidth: 3,
    borderLeftColor: "#FF6B35",
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 4,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
    minHeight: 56,
    maxHeight: 80,
  },
  demoBannerLeft: {
    flex: 1, flexDirection: "row", alignItems: "center", gap: 8,
  },
  demoBannerText: { flex: 1, gap: 2 },
  demoBannerTitle: {
    fontSize: 13, fontFamily: "Inter_700Bold", color: "#ffffff",
  },
  demoBannerSub: {
    fontSize: 11, fontFamily: "Inter_400Regular", color: "#94a3b8", lineHeight: 15,
  },
  demoBannerBtn: {
    backgroundColor: "#FF6B35", borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 7,
    alignItems: "center", justifyContent: "center",
    maxHeight: 32,
  },
  demoBannerBtnText: {
    color: "#fff", fontSize: 12, fontFamily: "Inter_700Bold",
  },

  header: {
    paddingHorizontal: 24, paddingBottom: 28,
    alignItems: "center", gap: 8,
  },
  avatar: {
    width: 72, height: 72, borderRadius: 36,
    alignItems: "center", justifyContent: "center", marginBottom: 4,
  },
  avatarText: { color: "#fff", fontSize: 22, fontFamily: "Inter_700Bold", fontWeight: "700" },
  name: { fontSize: 22, fontFamily: "Inter_700Bold", fontWeight: "700" },
  roleBadge: { paddingHorizontal: 14, paddingVertical: 5, borderRadius: 20, borderWidth: 1 },
  roleText: { fontSize: 12, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  email: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },

  body: { paddingHorizontal: 20, paddingTop: 24 },
  section: { marginBottom: 28 },
  sectionLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1.1, marginBottom: 12 },

  promptCard: {
    borderRadius: 16, borderWidth: 1, padding: 16,
    flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 10,
  },
  promptIconBox: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  promptTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", fontWeight: "600", marginBottom: 2 },
  promptSub: { fontSize: 12, fontFamily: "Inter_500Medium" },
  promptBody: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  promptBtns: { flexDirection: "row", gap: 8, marginTop: 10, alignSelf: "flex-end" },
  promptConfirm: { backgroundColor: "#22c55e", borderRadius: 8, paddingHorizontal: 14, paddingVertical: 7 },
  promptConfirmText: { color: "#fff", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  promptDismiss: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 7 },
  promptDismissText: { fontSize: 13, fontFamily: "Inter_500Medium" },

  emptyArchive: {
    borderRadius: 16, borderWidth: 1, padding: 32, alignItems: "center", gap: 8,
  },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  emptyBody: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 18 },

  archiveCard: {
    borderRadius: 16, borderWidth: 1, padding: 16,
    flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 10,
  },
  archiveThumb: { width: 52, height: 52, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  archiveName: { fontSize: 14, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  archiveAddress: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  archiveDate: { fontSize: 12, fontFamily: "Inter_500Medium", marginTop: 3 },

  accountCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  accountRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1,
  },
  accountIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  accountLabel: { fontSize: 11, fontFamily: "Inter_400Regular", marginBottom: 1 },
  accountValue: { fontSize: 14, fontFamily: "Inter_500Medium" },

  subCard: {
    borderRadius: 16, borderWidth: 1, overflow: "hidden",
  },
  subStatusRow: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 16,
  },
  subIconBox: {
    width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center",
  },
  subStatusLabel: { fontSize: 11, fontFamily: "Inter_400Regular", marginBottom: 1 },
  subStatusValue: { fontSize: 15, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  subTierLabel: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  subBillingRow: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1,
  },
  subBillingText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  subActionsRow: {
    padding: 12, borderTopWidth: 1,
  },
  subPrimaryBtn: {
    backgroundColor: "#f97316", borderRadius: 12,
    paddingVertical: 12, alignItems: "center",
  },
  subPrimaryBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  subManageBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, borderWidth: 1, borderRadius: 12, paddingVertical: 12,
  },
  subManageBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  subAddonRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1,
  },
  subAddonTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  subAddonDesc: { fontSize: 12, fontFamily: "Inter_400Regular" },
  subAddonBtn: {
    backgroundColor: "#f97316", borderRadius: 8,
    paddingHorizontal: 14, paddingVertical: 7,
  },
  subAddonBtnText: { color: "#fff", fontSize: 12, fontFamily: "Inter_600SemiBold" },
  subHistorySection: { borderTopWidth: 1, padding: 12, gap: 8 },
  subHistoryTitle: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginBottom: 4 },
  subHistoryRow: {
    flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8,
  },
  subHistoryDesc: { fontSize: 13, fontFamily: "Inter_500Medium" },
  subHistoryDate: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  subHistoryAmount: { fontSize: 13, fontFamily: "Inter_700Bold" },
  subHistoryStatus: { fontSize: 11, fontFamily: "Inter_500Medium", marginTop: 1 },

  signOutBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, borderWidth: 1.5, borderRadius: 14, paddingVertical: 14, marginBottom: 12,
  },
  signOutText: { color: "#dc2626", fontSize: 15, fontFamily: "Inter_600SemiBold" },

  devSection: { marginTop: 8, marginBottom: 8 },
  devPills: { flexDirection: "row", gap: 8 },
  devPill: {
    flex: 1, alignItems: "center", paddingVertical: 9,
    borderRadius: 10, borderWidth: 1.5,
  },
  devPillText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
});

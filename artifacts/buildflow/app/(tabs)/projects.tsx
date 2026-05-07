import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { VoiceMicButton } from "@/components/VoiceMicButton";
import { useAuth } from "@/context/AuthContext";
import { useAppData, type Approval, type ApprovalStatus, type Proposal } from "@/context/AppDataContext";
import { ProjectCard } from "@/components/ProjectCard";
import { ApprovalCard } from "@/components/ApprovalCard";
import { ProposalCard } from "@/components/ProposalCard";
import { ProposalDetailModal } from "@/components/ProposalDetailModal";
import { CreateProposalModal } from "@/components/CreateProposalModal";
import QuoteBuilderModal from "@/components/QuoteBuilderModal";
import QuoteViewModal from "@/components/QuoteViewModal";
import { ProjectCreationFlow } from "@/components/ProjectCreationFlow";
import { RFPCreateModal } from "@/components/RFPCreateModal";
import { RFPResponseModal } from "@/components/RFPResponseModal";
import { router } from "expo-router";
import { ActivityIndicator } from "react-native";
import { apiFetch, safeJson } from "@/lib/api";
import { useSubscription } from "@/context/SubscriptionContext";
import { PaywallModal } from "@/components/PaywallModal";

type SubTab = "projects" | "approvals" | "rfps";

interface RfpItem {
  id: string;
  projectId: string;
  title: string;
  tradeCategory: string;
  stage: string;
  dueDate: string;
  status: string;
  budgetEstimate?: number | null;
  responseCount?: number;
  inviteStatus?: string;
  myResponse?: { id: string; totalAmount: number } | null;
}

export default function ProjectsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const {
    getUserProjects, approvals, updateApproval, getProjectById,
    getUserProposals, getPendingApprovals,
  } = useAppData();

  const [subTab, setSubTab] = useState<SubTab>("projects");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [approvalFilter, setApprovalFilter] = useState<string>("all");
  const [loadingApprovalId, setLoadingApprovalId] = useState<string | null>(null);
  const [selectedProposal, setSelectedProposal] = useState<Proposal | null>(null);
  const [showCreateProposal, setShowCreateProposal] = useState(false);
  const [showActionSheet, setShowActionSheet] = useState(false);
  const [showQuoteBuilder, setShowQuoteBuilder] = useState(false);
  const [showProjectFlow, setShowProjectFlow] = useState(false);
  const [quoteViewState, setQuoteViewState] = useState<{ quoteId: string; approvalId: string } | null>(null);
  const [showRFPCreate, setShowRFPCreate] = useState(false);
  const [rfpList, setRfpList] = useState<RfpItem[]>([]);
  const [rfpLoading, setRfpLoading] = useState(false);
  const [rfpRefreshKey, setRfpRefreshKey] = useState(0);
  const [selectedRfpId, setSelectedRfpId] = useState<string | null>(null);
  const { subscription } = useSubscription();
  const [showPaywall, setShowPaywall] = useState(false);
  const [paywallVariant, setPaywallVariant] = useState<"builder" | "contractor" | "rfp_addon">("builder");

  const loadRFPs = useCallback(async () => {
    if (!user || user.role === "client") return;
    const userProjects = getUserProjects(user.id, user.role);
    if (userProjects.length === 0) { setRfpList([]); return; }
    setRfpLoading(true);
    try {
      const allRfps: RfpItem[] = [];
      for (const p of userProjects.slice(0, 5)) {
        const res = await apiFetch(`/rfps/project/${p.id}`);
        if (res.ok) {
          const items = await safeJson<RfpItem[]>(res);
          allRfps.push(...items);
        }
      }
      setRfpList(allRfps);
    } catch {
      setRfpList([]);
    } finally {
      setRfpLoading(false);
    }
  }, [user?.id, user?.role, rfpRefreshKey]);

  useEffect(() => {
    if (subTab === "rfps") loadRFPs();
  }, [subTab, rfpRefreshKey, loadRFPs]);

  if (!user) return null;

  const isBuilderOrContractor = user.role === "builder" || user.role === "contractor";
  const isClient = user.role === "client";

  const allProjects = getUserProjects(user.id, user.role);
  const allProposals = getUserProposals(user.id, user.role);
  const pendingApprovals = getPendingApprovals(user.id, user.role, user.email);

  // Project filtering
  const filtered = allProjects.filter((p) => {
    const matchSearch =
      !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.address.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "all" || p.status === filter;
    return matchSearch && matchFilter;
  });

  const statusFilters = ["all", "active", "planning", "on_hold", "completed"];

  // Approvals
  const projects = getUserProjects(user.id, user.role);
  const projectIds = new Set(projects.map((p) => p.id));
  const userApprovals = approvals.filter((a) => projectIds.has(a.projectId));
  const filteredApprovals = userApprovals.filter(
    (a) => approvalFilter === "all" || a.status === approvalFilter
  );
  const approvalStatusFilters = ["all", "pending", "approved", "rejected"];

  const canActOnApproval = isClient;
  const pendingApprovalsCount = userApprovals.filter((a) => a.status === "pending").length;
  const pendingProposalsCount = allProposals.filter((p) => p.status === "sent").length;
  const approvalsTabBadge = pendingApprovalsCount + (isClient ? pendingProposalsCount : 0);

  const handleApprove = async (id: string) => {
    setLoadingApprovalId(id);
    await new Promise((r) => setTimeout(r, 600));
    updateApproval(id, "approved");
    setLoadingApprovalId(null);
  };

  const handleReject = async (id: string) => {
    setLoadingApprovalId(id);
    await new Promise((r) => setTimeout(r, 600));
    updateApproval(id, "rejected");
    setLoadingApprovalId(null);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.navBackground,
            paddingTop: Platform.OS === "web" ? insets.top + 67 : insets.top + 16,
          },
        ]}
      >
        <View>
          <Text style={styles.headerTitle}>Projects</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <VoiceMicButton />
          {isBuilderOrContractor && (
            <Pressable
              style={({ pressed }) => [styles.addBtn, { backgroundColor: "#f97316", opacity: pressed ? 0.85 : 1 }]}
              onPress={() => setShowActionSheet(true)}
            >
              <Ionicons name="add" size={20} color="#fff" />
            </Pressable>
          )}
        </View>
      </View>

      {/* Sub-tab bar */}
      <View style={[styles.subTabBar, { backgroundColor: colors.navBackground, borderBottomColor: colors.border }]}>
        {([
          { key: "projects" as SubTab, label: "Projects", badge: 0, show: true },
          { key: "approvals" as SubTab, label: "Approvals", badge: approvalsTabBadge, show: true },
          { key: "rfps" as SubTab, label: "RFPs", badge: 0, show: isBuilderOrContractor },
        ] as const).filter((t) => t.show).map(({ key, label, badge }) => (
          <Pressable
            key={key}
            style={[styles.subTab, subTab === key && { borderBottomColor: "#f97316", borderBottomWidth: 2 }]}
            onPress={() => setSubTab(key)}
          >
            <Text style={[styles.subTabText, { color: subTab === key ? "#f97316" : colors.mutedForeground }]}>
              {label}
            </Text>
            {badge > 0 && (
              <View style={styles.tabBadge}>
                <Text style={styles.tabBadgeText}>{badge}</Text>
              </View>
            )}
          </Pressable>
        ))}
      </View>

      {subTab === "projects" ? (
        <>
          {/* Search */}
          <View style={[styles.searchContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
            <View style={[styles.searchInput, { backgroundColor: colors.muted }]}>
              <Ionicons name="search-outline" size={16} color={colors.mutedForeground} />
              <TextInput
                style={[styles.searchText, { color: colors.foreground }]}
                value={search}
                onChangeText={setSearch}
                placeholder="Search projects..."
                placeholderTextColor={colors.mutedForeground}
              />
              {search.length > 0 && (
                <Ionicons name="close-circle" size={16} color={colors.mutedForeground} onPress={() => setSearch("")} />
              )}
            </View>
          </View>

          {/* Status filter */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={[styles.filterRow, { backgroundColor: colors.card, borderBottomColor: colors.border }]}
            contentContainerStyle={styles.filterContent}
          >
            {statusFilters.map((f) => (
              <Pressable
                key={f}
                onPress={() => setFilter(f)}
                style={({ pressed }) => [
                  styles.filterChip,
                  { backgroundColor: filter === f ? colors.primary : colors.muted, opacity: pressed ? 0.8 : 1 },
                ]}
              >
                <Text style={[styles.filterChipText, { color: filter === f ? "#fff" : colors.mutedForeground }]}>
                  {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1).replace("_", " ")}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <ScrollView
            contentContainerStyle={[styles.list, { paddingBottom: Platform.OS === "web" ? 120 : insets.bottom + 100 }]}
            showsVerticalScrollIndicator={false}
          >
            {filtered.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="business-outline" size={44} color={colors.mutedForeground} />
                <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                  {search || filter !== "all" ? "No matches found" : "No projects yet"}
                </Text>
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                  {user.role === "builder"
                    ? "Use the + button to create your first project"
                    : isClient
                    ? "Your active projects will appear here"
                    : "You haven't been assigned to any projects yet"}
                </Text>
              </View>
            ) : (
              filtered.map((p) => <ProjectCard key={p.id} project={p} />)
            )}
          </ScrollView>
        </>
      ) : subTab === "approvals" ? (
        /* ── Approvals sub-tab ── */
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={[styles.filterRow, { backgroundColor: colors.card, borderBottomColor: colors.border }]}
            contentContainerStyle={styles.filterContent}
          >
            {approvalStatusFilters.map((f) => (
              <Pressable
                key={f}
                onPress={() => setApprovalFilter(f)}
                style={({ pressed }) => [
                  styles.filterChip,
                  { backgroundColor: approvalFilter === f ? colors.primary : colors.muted, opacity: pressed ? 0.8 : 1 },
                ]}
              >
                <Text style={[styles.filterChipText, { color: approvalFilter === f ? "#fff" : colors.mutedForeground }]}>
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <ScrollView
            contentContainerStyle={[styles.list, { paddingBottom: Platform.OS === "web" ? 120 : insets.bottom + 100 }]}
            showsVerticalScrollIndicator={false}
          >
            {/* Proposals section */}
            {allProposals.length > 0 && (approvalFilter === "all" || approvalFilter === "pending") && (
              <>
                <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
                  PROPOSALS
                </Text>
                {allProposals
                  .filter((p) =>
                    approvalFilter === "all"
                      ? true
                      : approvalFilter === "pending"
                      ? p.status === "sent"
                      : false
                  )
                  .map((proposal) => (
                    <ProposalCard
                      key={proposal.id}
                      proposal={proposal}
                      viewerRole={user.role as "builder" | "contractor" | "client"}
                      onPress={() => setSelectedProposal(proposal)}
                    />
                  ))}
                {filteredApprovals.length > 0 && (
                  <Text style={[styles.sectionLabel, { color: colors.mutedForeground, marginTop: 8 }]}>
                    CHANGE ORDERS & QUOTES
                  </Text>
                )}
              </>
            )}

            {/* Approvals */}
            {filteredApprovals.length === 0 && allProposals.filter((p) => approvalFilter === "all" ? true : p.status === "sent").length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="checkmark-circle-outline" size={48} color={colors.mutedForeground} />
                <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                  {approvalFilter === "pending" ? "No pending approvals" : "No approvals found"}
                </Text>
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                  {approvalFilter === "pending"
                    ? "All caught up! New requests will appear here."
                    : "Try a different filter."}
                </Text>
              </View>
            ) : (
              filteredApprovals.map((approval) => {
                const project = getProjectById(approval.projectId);
                const isQuoteApproval = approval.type === "quote" && !!approval.quoteId;
                return (
                  <View key={approval.id}>
                    {project && (
                      <Text style={[styles.projectLabel, { color: colors.mutedForeground }]}>
                        {project.name}
                      </Text>
                    )}
                    <ApprovalCard
                      approval={approval}
                      canAct={canActOnApproval && !isQuoteApproval}
                      viewerRole={user.role}
                      onApprove={handleApprove}
                      onReject={handleReject}
                      loading={loadingApprovalId === approval.id}
                    />
                    {isQuoteApproval && (
                      <TouchableOpacity
                        style={styles.viewQuoteBtn}
                        onPress={() =>
                          setQuoteViewState({ quoteId: approval.quoteId!, approvalId: approval.id })
                        }
                      >
                        <Ionicons name="document-text-outline" size={16} color="#fff" />
                        <Text style={styles.viewQuoteBtnText}>
                          {approval.status === "approved"
                            ? "View Signed Quote"
                            : isClient
                            ? "View & Sign Quote"
                            : "View Full Quote"}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })
            )}
          </ScrollView>
        </>
      ) : (
        /* ── RFPs sub-tab ── */
        <ScrollView
          contentContainerStyle={[styles.list, { paddingBottom: Platform.OS === "web" ? 120 : insets.bottom + 100 }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Post RFP button for builders */}
          {user.role === "builder" && (
            <Pressable
              onPress={() => setShowRFPCreate(true)}
              style={({ pressed }) => [rfpStyles.createBtn, { opacity: pressed ? 0.85 : 1 }]}
            >
              <Ionicons name="add-circle-outline" size={18} color="#fff" />
              <Text style={rfpStyles.createBtnText}>Post New RFP</Text>
            </Pressable>
          )}

          {rfpLoading ? (
            <ActivityIndicator color="#f97316" size="large" style={{ marginTop: 40 }} />
          ) : rfpList.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="document-text-outline" size={44} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                {user.role === "builder" ? "No RFPs yet" : "No invitations yet"}
              </Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                {user.role === "builder"
                  ? "Post an RFP to get quotes from contractors"
                  : "Builders will invite you to submit quotes"}
              </Text>
            </View>
          ) : (
            rfpList.map((rfp) => {
              const isAwarded = rfp.status === "awarded";
              const hasResponded = !!rfp.myResponse;
              return (
                <Pressable
                  key={rfp.id}
                  onPress={() => {
                    if (user.role === "builder") {
                      router.push(`/rfp/${rfp.id}` as any);
                    } else {
                      setSelectedRfpId(rfp.id);
                    }
                  }}
                  style={({ pressed }) => [
                    rfpStyles.rfpCard,
                    {
                      backgroundColor: colors.card,
                      borderColor: isAwarded ? "#22c55e" : colors.border,
                      opacity: pressed ? 0.9 : 1,
                    },
                  ]}
                >
                  <View style={rfpStyles.rfpCardTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={[rfpStyles.rfpTitle, { color: colors.foreground }]} numberOfLines={1}>
                        {rfp.title}
                      </Text>
                      <View style={rfpStyles.rfpMeta}>
                        <View style={[rfpStyles.categoryPill, { backgroundColor: "#f9731620", borderColor: "#f97316" }]}>
                          <Text style={rfpStyles.categoryText}>{rfp.tradeCategory}</Text>
                        </View>
                        <Text style={[rfpStyles.rfpMetaText, { color: colors.mutedForeground }]}>
                          Due {rfp.dueDate}
                        </Text>
                      </View>
                    </View>
                    <View style={{ alignItems: "flex-end", gap: 4 }}>
                      <View style={[rfpStyles.statusBadge, {
                        backgroundColor: isAwarded ? "#22c55e20" : rfp.status === "closed" ? "#94a3b820" : "#f9731620",
                        borderColor: isAwarded ? "#22c55e" : rfp.status === "closed" ? "#94a3b8" : "#f97316",
                      }]}>
                        <Text style={[rfpStyles.statusText, {
                          color: isAwarded ? "#22c55e" : rfp.status === "closed" ? "#94a3b8" : "#f97316",
                        }]}>
                          {rfp.status.charAt(0).toUpperCase() + rfp.status.slice(1)}
                        </Text>
                      </View>
                      {user.role === "builder" && rfp.responseCount !== undefined && (
                        <Text style={[rfpStyles.responseCount, { color: colors.mutedForeground }]}>
                          {rfp.responseCount} quote{rfp.responseCount !== 1 ? "s" : ""}
                        </Text>
                      )}
                      {user.role === "contractor" && hasResponded && (
                        <View style={rfpStyles.submittedBadge}>
                          <Ionicons name="checkmark-circle" size={12} color="#22c55e" />
                          <Text style={rfpStyles.submittedText}>Submitted</Text>
                        </View>
                      )}
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} style={{ marginLeft: 4 }} />
                  </View>
                  {rfp.budgetEstimate && (
                    <Text style={[rfpStyles.budgetRef, { color: "#22c55e" }]}>
                      Budget Reference: {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(rfp.budgetEstimate)}
                    </Text>
                  )}
                </Pressable>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Proposal Detail */}
      <ProposalDetailModal
        proposal={selectedProposal}
        visible={selectedProposal !== null}
        onClose={() => setSelectedProposal(null)}
        viewerRole={user.role as "builder" | "contractor" | "client"}
      />

      {/* Create Proposal */}
      <CreateProposalModal
        visible={showCreateProposal}
        onClose={() => setShowCreateProposal(false)}
      />

      {/* Action Sheet for + button */}
      <Modal visible={showActionSheet} transparent animationType="slide" onRequestClose={() => setShowActionSheet(false)}>
        <Pressable style={styles.asOverlay} onPress={() => setShowActionSheet(false)}>
          <View style={[styles.actionSheet, { backgroundColor: colors.navBackground }]}>
            <View style={styles.asHandle} />
            <Pressable
              style={[styles.asBtn, { borderBottomColor: colors.border }]}
              onPress={() => {
                setShowActionSheet(false);
                setShowCreateProposal(true);
              }}
            >
              <Ionicons name="document-text-outline" size={22} color="#f97316" />
              <View>
                <Text style={[styles.asBtnText, { color: colors.foreground }]}>New Proposal</Text>
                <Text style={[styles.asBtnSub, { color: colors.mutedForeground }]}>AI-powered quote generation</Text>
              </View>
            </Pressable>
            <Pressable
              style={[styles.asBtn, { borderBottomColor: colors.border }]}
              onPress={() => {
                setShowActionSheet(false);
                setShowQuoteBuilder(true);
              }}
            >
              <Ionicons name="receipt-outline" size={22} color="#22c55e" />
              <View>
                <Text style={[styles.asBtnText, { color: colors.foreground }]}>New Quote</Text>
                <Text style={[styles.asBtnSub, { color: colors.mutedForeground }]}>Build itemized quote for client approval</Text>
              </View>
            </Pressable>
            <Pressable
              style={[styles.asBtn, { borderBottomColor: colors.border }]}
              onPress={() => {
                setShowActionSheet(false);
                if (subscription?.status !== "active") {
                  setPaywallVariant(user.role === "contractor" ? "contractor" : "builder");
                  setShowPaywall(true);
                } else {
                  setShowProjectFlow(true);
                }
              }}
            >
              <Ionicons name="business-outline" size={22} color="#f97316" />
              <View>
                <Text style={[styles.asBtnText, { color: colors.foreground }]}>New Project</Text>
                <Text style={[styles.asBtnSub, { color: colors.mutedForeground }]}>
                  {subscription?.status === "active" ? "Create and invite a client" : "Subscription required"}
                </Text>
              </View>
              {subscription?.status !== "active" && (
                <Ionicons name="lock-closed-outline" size={16} color={colors.mutedForeground} style={{ marginLeft: "auto" }} />
              )}
            </Pressable>
            {user.role === "builder" && (
              <Pressable
                style={[styles.asBtn, { borderBottomColor: colors.border }]}
                onPress={() => {
                  setShowActionSheet(false);
                  if (subscription?.status !== "active") {
                    setPaywallVariant("builder");
                    setShowPaywall(true);
                  } else {
                    setShowRFPCreate(true);
                  }
                }}
              >
                <Ionicons name="megaphone-outline" size={22} color="#6366f1" />
                <View>
                  <Text style={[styles.asBtnText, { color: colors.foreground }]}>Post RFP</Text>
                  <Text style={[styles.asBtnSub, { color: colors.mutedForeground }]}>
                    {subscription?.status === "active" ? "Invite contractors to bid" : "Subscription required"}
                  </Text>
                </View>
                {subscription?.status !== "active" && (
                  <Ionicons name="lock-closed-outline" size={16} color={colors.mutedForeground} style={{ marginLeft: "auto" }} />
                )}
              </Pressable>
            )}
            <Pressable style={[styles.asCancel, { borderTopColor: colors.border }]} onPress={() => setShowActionSheet(false)}>
              <Text style={[styles.asCancelText, { color: colors.mutedForeground }]}>Cancel</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* Quote Builder */}
      <QuoteBuilderModal
        visible={showQuoteBuilder}
        onClose={() => setShowQuoteBuilder(false)}
        projectId={allProjects[0]?.id ?? "proj-1"}
        projectAddress={allProjects[0]?.address}
      />

      {/* Quote View / Sign */}
      {quoteViewState && (
        <QuoteViewModal
          visible={!!quoteViewState}
          onClose={() => setQuoteViewState(null)}
          quoteId={quoteViewState.quoteId}
          approvalId={quoteViewState.approvalId}
        />
      )}

      {/* Paywall Modal */}
      <PaywallModal
        visible={showPaywall}
        onClose={() => setShowPaywall(false)}
        onSubscribed={() => { setShowPaywall(false); setShowProjectFlow(true); }}
        variant={paywallVariant}
      />

      {/* Project Creation Flow */}
      <ProjectCreationFlow
        visible={showProjectFlow}
        onClose={() => setShowProjectFlow(false)}
      />

      {/* RFP Create Modal (builder) */}
      <RFPCreateModal
        visible={showRFPCreate}
        projectId={allProjects[0]?.id ?? "proj-1"}
        onClose={() => setShowRFPCreate(false)}
        onCreated={() => {
          setShowRFPCreate(false);
          setRfpRefreshKey((k) => k + 1);
          setSubTab("rfps");
        }}
      />

      {/* RFP Response Modal (contractor) */}
      {selectedRfpId && (
        <RFPResponseModal
          visible={!!selectedRfpId}
          rfpId={selectedRfpId}
          onClose={() => setSelectedRfpId(null)}
          onSubmitted={() => {
            setSelectedRfpId(null);
            setRfpRefreshKey((k) => k + 1);
          }}
        />
      )}
    </View>
  );
}

const rfpStyles = StyleSheet.create({
  createBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#f97316",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  createBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  rfpCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  rfpCardTop: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  rfpTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 6 },
  rfpMeta: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  rfpMetaText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  categoryPill: {
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  categoryText: { fontSize: 11, color: "#f97316", fontFamily: "Inter_600SemiBold" },
  statusBadge: {
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  statusText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  responseCount: { fontSize: 12, fontFamily: "Inter_400Regular" },
  submittedBadge: { flexDirection: "row", alignItems: "center", gap: 3 },
  submittedText: { fontSize: 11, color: "#22c55e", fontFamily: "Inter_600SemiBold" },
  budgetRef: { fontSize: 12, fontFamily: "Inter_500Medium", marginTop: 6 },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  headerTitle: { fontSize: 24, fontWeight: "700", fontFamily: "Inter_700Bold", color: "#ffffff" },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  subTabBar: {
    flexDirection: "row",
    borderBottomWidth: 1,
  },
  subTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    gap: 6,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  subTabText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  tabBadge: {
    backgroundColor: "#f97316",
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  tabBadgeText: { color: "#fff", fontSize: 10, fontFamily: "Inter_700Bold" },
  searchContainer: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  searchInput: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 8,
  },
  searchText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  filterRow: { borderBottomWidth: 1, maxHeight: 56 },
  filterContent: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 5, borderRadius: 20 },
  filterChipText: { fontSize: 13, fontWeight: "500", fontFamily: "Inter_500Medium" },
  list: { padding: 16 },
  sectionLabel: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    marginBottom: 10,
    marginTop: 4,
  },
  projectLabel: { fontSize: 12, fontFamily: "Inter_500Medium", marginBottom: 4, marginLeft: 2 },
  empty: { alignItems: "center", paddingTop: 80, gap: 10, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 18, fontWeight: "600", fontFamily: "Inter_600SemiBold", marginTop: 8 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  asOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  actionSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 8, paddingBottom: 30 },
  asHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: "#334155", alignSelf: "center", marginBottom: 12 },
  asBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 24,
    paddingVertical: 18,
    borderBottomWidth: 1,
  },
  asBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  asBtnSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  asCancel: { alignItems: "center", paddingVertical: 16, borderTopWidth: 1, marginTop: 4 },
  asCancelText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  viewQuoteBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#f97316",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginHorizontal: 0,
    marginTop: -4,
    marginBottom: 12,
  },
  viewQuoteBtnText: { fontSize: 14, fontWeight: "700", color: "#fff", flex: 1 },
});

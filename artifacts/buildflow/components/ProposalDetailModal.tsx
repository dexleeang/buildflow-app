import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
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
import { useAppData, type Proposal } from "@/context/AppDataContext";
import { useAuth } from "@/context/AuthContext";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

const fmtTs = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) +
    " · " +
    d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
};

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

const fmtLongDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

const PROJECT_TYPE_LABELS: Record<string, string> = {
  new_build: "New Build",
  renovation: "Renovation",
  addition: "Addition",
  commercial: "Commercial",
  other: "Other",
};

interface Props {
  proposal: Proposal | null;
  visible: boolean;
  onClose: () => void;
  viewerRole: "builder" | "contractor" | "client";
}

export function ProposalDetailModal({ proposal, visible, onClose, viewerRole }: Props) {
  const colors = useColors();
  const { updateProposalStatus, markProposalViewed } = useAppData();
  const { user } = useAuth();

  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [showChangesModal, setShowChangesModal] = useState(false);
  const [showDeclineConfirm, setShowDeclineConfirm] = useState(false);
  const [signedName, setSignedName] = useState("");
  const [agreeChecked, setAgreeChecked] = useState(false);
  const [changesText, setChangesText] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const isClient = viewerRole === "client";
  const isLocked = proposal?.status === "accepted";

  useEffect(() => {
    if (visible && proposal && isClient && proposal.status === "sent") {
      markProposalViewed(proposal.id, user?.fullName ?? "Client");
    }
  }, [visible, proposal?.id]);

  if (!proposal) return null;

  const canAct = isClient && proposal.status === "sent";

  const expiryDate = proposal.sentAt
    ? new Date(new Date(proposal.sentAt).getTime() + proposal.validDays * 24 * 60 * 60 * 1000)
    : null;

  const signingTimestamp = (() => {
    const now = new Date();
    const dayStr = fmtLongDate(now.toISOString());
    const timeStr = fmtTime(now.toISOString());
    const deviceType = Platform.OS === "web" ? "Web Browser" : Platform.OS === "ios" ? "iPhone" : "Android";
    return `You are signing on ${dayStr} at ${timeStr} from ${deviceType}.`;
  })();

  const handleAccept = async () => {
    if (!signedName.trim() || !agreeChecked) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 700));
    const now = new Date().toISOString();
    updateProposalStatus(proposal.id, "accepted", {
      signedName: signedName.trim(),
      signedAt: now,
    });
    setLoading(false);
    setShowAcceptModal(false);
    setSignedName("");
    setAgreeChecked(false);
    setSuccessMsg("Proposal accepted and signed. The builder has been notified — the project is now active.");
  };

  const handleRequestChanges = async () => {
    if (!changesText.trim()) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 400));
    updateProposalStatus(proposal.id, "changes_requested", { changesNote: changesText.trim() });
    setLoading(false);
    setShowChangesModal(false);
    setChangesText("");
    setSuccessMsg("Change request sent to the builder.");
  };

  const handleDeclineConfirmed = () => {
    updateProposalStatus(proposal.id, "declined");
    setShowDeclineConfirm(false);
    onClose();
  };

  const handleClose = () => {
    setSuccessMsg(null);
    setShowDeclineConfirm(false);
    onClose();
  };

  const auditLog = proposal.auditLog ?? [];

  return (
    <>
      <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
        <View style={[styles.container, { backgroundColor: colors.background }]}>
          <View style={[styles.header, { backgroundColor: colors.navBackground }]}>
            <Pressable onPress={handleClose} hitSlop={12}>
              <Ionicons name="close" size={24} color={colors.foreground} />
            </Pressable>
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>Proposal</Text>
            <View style={{ width: 24 }} />
          </View>

          {successMsg ? (
            <View style={styles.successScreen}>
              <Ionicons name="checkmark-circle" size={64} color="#22c55e" />
              <Text style={[styles.successTitle, { color: colors.foreground }]}>Done</Text>
              <Text style={[styles.successMsg, { color: colors.mutedForeground }]}>{successMsg}</Text>
              <Pressable style={styles.doneBtn} onPress={handleClose}>
                <Text style={styles.doneBtnText}>Close</Text>
              </Pressable>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

              {/* Signed & Accepted Banner */}
              {isLocked && (
                <View style={styles.signedBanner}>
                  <Ionicons name="shield-checkmark" size={20} color="#fff" />
                  <Text style={styles.signedBannerText}>SIGNED & ACCEPTED</Text>
                </View>
              )}

              {/* Status banners */}
              {proposal.status === "declined" && (
                <View style={[styles.statusBanner, { backgroundColor: "#ef444418" }]}>
                  <Ionicons name="close-circle" size={18} color="#ef4444" />
                  <Text style={[styles.statusBannerText, { color: "#ef4444" }]}>Declined</Text>
                </View>
              )}
              {proposal.status === "changes_requested" && (
                <View style={[styles.statusBanner, { backgroundColor: "#f59e0b18" }]}>
                  <Ionicons name="chatbubble-outline" size={18} color="#f59e0b" />
                  <Text style={[styles.statusBannerText, { color: "#f59e0b" }]}>
                    Changes Requested{proposal.changesNote ? `: "${proposal.changesNote}"` : ""}
                  </Text>
                </View>
              )}

              {/* From / To / Project Specs */}
              <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>From</Text>
                  <Text style={[styles.infoValue, { color: colors.foreground }]}>{proposal.senderName}</Text>
                </View>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>To</Text>
                  <View>
                    <Text style={[styles.infoValue, { color: colors.foreground }]}>{proposal.recipientClientName}</Text>
                    <Text style={[styles.infoSub, { color: colors.mutedForeground }]}>{proposal.recipientClientEmail}</Text>
                  </View>
                </View>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Address</Text>
                  <Text style={[styles.infoValue, { color: colors.foreground }]} numberOfLines={2}>{proposal.projectAddress}</Text>
                </View>
                {expiryDate && !isLocked && (
                  <>
                    <View style={[styles.divider, { backgroundColor: colors.border }]} />
                    <View style={styles.infoRow}>
                      <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Valid Until</Text>
                      <Text style={[styles.infoValue, { color: colors.foreground }]}>
                        {expiryDate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                      </Text>
                    </View>
                  </>
                )}
                {proposal.estimatedDuration && (
                  <>
                    <View style={[styles.divider, { backgroundColor: colors.border }]} />
                    <View style={styles.infoRow}>
                      <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Duration</Text>
                      <Text style={[styles.infoValue, { color: colors.foreground }]}>{proposal.estimatedDuration}</Text>
                    </View>
                  </>
                )}
              </View>

              {/* Project Specs */}
              {(proposal.squareFootage || proposal.projectType || proposal.floors) && (
                <>
                  <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Project Specifications</Text>
                  <View style={[styles.specsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    {proposal.squareFootage ? (
                      <View style={styles.specItem}>
                        <Ionicons name="resize-outline" size={16} color={colors.primary} />
                        <View>
                          <Text style={[styles.specLabel, { color: colors.mutedForeground }]}>TOTAL AREA</Text>
                          <Text style={[styles.specValue, { color: colors.foreground }]}>{proposal.squareFootage.toLocaleString()} sq ft</Text>
                        </View>
                      </View>
                    ) : null}
                    {proposal.projectType ? (
                      <View style={styles.specItem}>
                        <Ionicons name="construct-outline" size={16} color={colors.primary} />
                        <View>
                          <Text style={[styles.specLabel, { color: colors.mutedForeground }]}>PROJECT TYPE</Text>
                          <Text style={[styles.specValue, { color: colors.foreground }]}>{PROJECT_TYPE_LABELS[proposal.projectType] ?? proposal.projectType}</Text>
                        </View>
                      </View>
                    ) : null}
                    {proposal.floors ? (
                      <View style={styles.specItem}>
                        <Ionicons name="layers-outline" size={16} color={colors.primary} />
                        <View>
                          <Text style={[styles.specLabel, { color: colors.mutedForeground }]}>FLOORS</Text>
                          <Text style={[styles.specValue, { color: colors.foreground }]}>{proposal.floors === 4 ? "4+" : String(proposal.floors)}</Text>
                        </View>
                      </View>
                    ) : null}
                  </View>
                </>
              )}

              {/* Project Summary */}
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Project Summary</Text>
              <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.summaryText, { color: colors.foreground }]}>{proposal.projectSummary}</Text>
              </View>

              {/* Line Items */}
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Scope of Work</Text>
              <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.lineItemHeader, { borderBottomColor: colors.border }]}>
                  <Text style={[styles.lineItemHeaderText, { color: colors.mutedForeground, flex: 3 }]}>Description</Text>
                  <Text style={[styles.lineItemHeaderText, { color: colors.mutedForeground, flex: 1, textAlign: "center" }]}>Qty</Text>
                  <Text style={[styles.lineItemHeaderText, { color: colors.mutedForeground, flex: 1, textAlign: "right" }]}>Total</Text>
                </View>
                {proposal.lineItems.map((item, idx) => {
                  const lineTotal = item.quantity * item.unitPrice;
                  return (
                    <View key={item.id} style={[styles.lineItemRow, idx < proposal.lineItems.length - 1 && { borderBottomColor: colors.border, borderBottomWidth: 1 }]}>
                      <View style={{ flex: 3, gap: 2 }}>
                        <Text style={[styles.lineItemDesc, { color: colors.foreground }]}>{item.description}</Text>
                        <Text style={[styles.lineItemMeta, { color: colors.mutedForeground }]}>
                          {item.quantity} {item.unit} @ {fmt(item.unitPrice)}/{item.unit}
                        </Text>
                      </View>
                      <Text style={[styles.lineItemTotal, { color: colors.foreground, flex: 1, textAlign: "right" }]}>{fmt(lineTotal)}</Text>
                    </View>
                  );
                })}
              </View>

              {/* Totals */}
              <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.totalRow}>
                  <Text style={[styles.totalLabel, { color: colors.mutedForeground }]}>Subtotal</Text>
                  <Text style={[styles.totalValue, { color: colors.foreground }]}>{fmt(proposal.subtotal)}</Text>
                </View>
                <View style={styles.totalRow}>
                  <Text style={[styles.totalLabel, { color: colors.mutedForeground }]}>Tax ({proposal.taxRate}%)</Text>
                  <Text style={[styles.totalValue, { color: colors.foreground }]}>{fmt(proposal.tax)}</Text>
                </View>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
                <View style={styles.totalRow}>
                  <Text style={[styles.totalLabelBold, { color: colors.foreground }]}>Total</Text>
                  <Text style={[styles.totalValueBold, { color: colors.primary }]}>{fmt(proposal.total)}</Text>
                </View>
              </View>

              {/* Notes */}
              {proposal.notes && (
                <>
                  <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Terms & Notes</Text>
                  <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={[styles.notesText, { color: colors.mutedForeground }]}>{proposal.notes}</Text>
                  </View>
                </>
              )}

              {/* Signature Block (shown when accepted) */}
              {isLocked && proposal.signedName && proposal.signedAt && (
                <View style={[styles.signatureBlock, { borderColor: "#22c55e" }]}>
                  <Text style={[styles.signatureBlockLabel, { color: colors.mutedForeground }]}>ELECTRONIC SIGNATURE</Text>
                  <Text style={[styles.signatureBlockName, { color: colors.foreground }]}>{proposal.signedName}</Text>
                  <Text style={[styles.signatureBlockMeta, { color: colors.mutedForeground }]}>
                    Signed by {proposal.signedName} · {fmtDate(proposal.signedAt)} · {fmtTime(proposal.signedAt)}
                  </Text>
                  <Text style={[styles.signatureBlockNote, { color: colors.mutedForeground }]}>
                    By signing, the client agreed to the scope of work, total cost, and terms outlined in this proposal.
                    This agreement is binding and cannot be modified without a signed change order.
                  </Text>
                </View>
              )}

              {/* Client Actions */}
              {canAct && !showDeclineConfirm && (
                <View style={styles.actions}>
                  <Pressable style={({ pressed }) => [styles.acceptBtn, { opacity: pressed ? 0.85 : 1 }]} onPress={() => setShowAcceptModal(true)}>
                    <Ionicons name="checkmark-circle" size={18} color="#fff" />
                    <Text style={styles.acceptBtnText}>Accept Proposal</Text>
                  </Pressable>
                  <Pressable style={({ pressed }) => [styles.changesBtn, { borderColor: colors.border, opacity: pressed ? 0.75 : 1 }]} onPress={() => setShowChangesModal(true)}>
                    <Ionicons name="chatbubble-outline" size={16} color={colors.foreground} />
                    <Text style={[styles.changesBtnText, { color: colors.foreground }]}>Request Changes</Text>
                  </Pressable>
                  <Pressable onPress={() => setShowDeclineConfirm(true)}>
                    <Text style={styles.declineText}>Decline</Text>
                  </Pressable>
                </View>
              )}

              {/* Inline Decline Confirmation */}
              {showDeclineConfirm && (
                <View style={[styles.declineConfirmBox, { backgroundColor: "#fee2e2", borderColor: "#fca5a5" }]}>
                  <Text style={[styles.declineConfirmTitle, { color: "#dc2626" }]}>Decline this proposal?</Text>
                  <Text style={[styles.declineConfirmText, { color: "#7f1d1d" }]}>
                    The builder will be notified that you have declined. This cannot be undone.
                  </Text>
                  <View style={styles.declineConfirmBtns}>
                    <Pressable style={styles.declineCancelBtn} onPress={() => setShowDeclineConfirm(false)}>
                      <Text style={[styles.declineCancelText, { color: colors.foreground }]}>Cancel</Text>
                    </Pressable>
                    <Pressable style={styles.declineConfirmBtn} onPress={handleDeclineConfirmed}>
                      <Text style={styles.declineConfirmBtnText}>Yes, Decline</Text>
                    </Pressable>
                  </View>
                </View>
              )}

              {/* Record of Events */}
              {auditLog.length > 0 && (
                <>
                  <Text style={[styles.recordTitle, { color: colors.mutedForeground }]}>RECORD OF EVENTS</Text>
                  <View style={[styles.recordCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    {auditLog.map((entry, idx) => (
                      <View key={entry.id} style={[styles.recordRow, idx < auditLog.length - 1 && { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.recordEvent, { color: colors.foreground }]}>{entry.event}</Text>
                          {entry.note && (
                            <Text style={[styles.recordNote, { color: colors.mutedForeground }]}>Note: {entry.note}</Text>
                          )}
                        </View>
                        <Text style={[styles.recordTs, { color: colors.mutedForeground }]}>{fmtTs(entry.timestamp)}</Text>
                      </View>
                    ))}
                  </View>
                </>
              )}

              <View style={{ height: 40 }} />
            </ScrollView>
          )}
        </View>
      </Modal>

      {/* Accept / E-Signature Modal */}
      <Modal visible={showAcceptModal} transparent animationType="slide" onRequestClose={() => { setShowAcceptModal(false); setSignedName(""); setAgreeChecked(false); }}>
        <View style={styles.modalOverlay}>
          <View style={[styles.confirmBox, { backgroundColor: colors.navBackground }]}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Ionicons name="shield-checkmark" size={40} color="#22c55e" style={{ alignSelf: "center", marginBottom: 8 }} />

              <Text style={[styles.sigTotalLabel, { color: colors.mutedForeground }]}>TOTAL DUE</Text>
              <Text style={[styles.sigTotal, { color: colors.primary }]}>{fmt(proposal.total)}</Text>

              {proposal.squareFootage ? (
                <Text style={[styles.sigSqft, { color: colors.mutedForeground }]}>{proposal.squareFootage.toLocaleString()} sq ft · {proposal.projectAddress}</Text>
              ) : (
                <Text style={[styles.sigSqft, { color: colors.mutedForeground }]}>{proposal.projectAddress}</Text>
              )}

              <Text style={[styles.sigLegal, { color: colors.mutedForeground }]}>
                By typing your full legal name below you agree to the scope of work, total cost, and terms outlined in this proposal. This agreement is binding and cannot be modified without a signed change order.
              </Text>

              <Text style={[styles.sigTimestamp, { color: colors.mutedForeground }]}>{signingTimestamp}</Text>

              <TextInput
                style={[styles.nameInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: signedName.trim().length > 2 ? "#22c55e" : colors.border }]}
                placeholder="Type your full legal name"
                placeholderTextColor={colors.mutedForeground}
                value={signedName}
                onChangeText={setSignedName}
                autoCapitalize="words"
              />

              <Pressable style={styles.checkRow} onPress={() => setAgreeChecked((v) => !v)}>
                <View style={[styles.checkbox, agreeChecked && styles.checkboxChecked]}>
                  {agreeChecked && <Ionicons name="checkmark" size={14} color="#fff" />}
                </View>
                <Text style={[styles.checkLabel, { color: colors.foreground }]}>
                  I have read and agree to the terms above
                </Text>
              </Pressable>

              <Pressable
                style={[styles.confirmBtn, { opacity: signedName.trim().length > 2 && agreeChecked && !loading ? 1 : 0.4 }]}
                onPress={handleAccept}
                disabled={signedName.trim().length <= 2 || !agreeChecked || loading}
              >
                <Text style={styles.confirmBtnText}>{loading ? "Signing…" : "Confirm & Sign"}</Text>
              </Pressable>

              <Pressable style={{ marginTop: 8 }} onPress={() => { setShowAcceptModal(false); setSignedName(""); setAgreeChecked(false); }}>
                <Text style={[styles.cancelText, { color: colors.mutedForeground }]}>Cancel</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Request Changes Modal */}
      <Modal visible={showChangesModal} transparent animationType="fade" onRequestClose={() => { setShowChangesModal(false); setChangesText(""); }}>
        <View style={styles.modalOverlay}>
          <View style={[styles.confirmBox, { backgroundColor: colors.navBackground }]}>
            <Text style={[styles.confirmTitle, { color: colors.foreground }]}>Request Changes</Text>
            <Text style={[styles.confirmDesc, { color: colors.mutedForeground }]}>
              Describe what you'd like changed. The builder will be notified.
            </Text>
            <TextInput
              style={[styles.changesInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
              placeholder="e.g. Please remove the cabinet installation and reduce total accordingly..."
              placeholderTextColor={colors.mutedForeground}
              value={changesText}
              onChangeText={setChangesText}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            <Pressable
              style={[styles.changesSubmitBtn, { opacity: changesText.trim().length > 5 && !loading ? 1 : 0.5 }]}
              onPress={handleRequestChanges}
              disabled={changesText.trim().length <= 5 || loading}
            >
              <Text style={styles.confirmBtnText}>{loading ? "Sending…" : "Send Request"}</Text>
            </Pressable>
            <Pressable onPress={() => { setShowChangesModal(false); setChangesText(""); }}>
              <Text style={[styles.cancelText, { color: colors.mutedForeground }]}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
  },
  headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  content: { padding: 16 },

  // Success screen
  successScreen: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 16 },
  successTitle: { fontSize: 24, fontFamily: "Inter_700Bold", fontWeight: "700" },
  successMsg: { fontSize: 15, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  doneBtn: { backgroundColor: "#22c55e", borderRadius: 14, paddingVertical: 14, paddingHorizontal: 40, marginTop: 8 },
  doneBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold", fontWeight: "700" },

  // Signed banner
  signedBanner: {
    backgroundColor: "#22c55e",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 16,
  },
  signedBannerText: { color: "#fff", fontSize: 15, fontFamily: "Inter_700Bold", fontWeight: "700", letterSpacing: 0.5 },

  // Status banners
  statusBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  statusBannerText: { fontSize: 13, fontFamily: "Inter_500Medium", flex: 1, lineHeight: 18 },

  // Info section
  section: { borderRadius: 14, padding: 14, borderWidth: 1, marginBottom: 16 },
  sectionTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginBottom: 8, marginTop: 4 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingVertical: 8, gap: 12 },
  infoLabel: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1 },
  infoValue: { fontSize: 14, fontFamily: "Inter_500Medium", flex: 2, textAlign: "right" },
  infoSub: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "right" },
  divider: { height: 1 },

  // Project specs
  specsCard: { borderRadius: 14, padding: 14, borderWidth: 1, marginBottom: 16, flexDirection: "row", flexWrap: "wrap", gap: 16 },
  specItem: { flexDirection: "row", alignItems: "flex-start", gap: 8, minWidth: 100 },
  specLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5, marginBottom: 2 },
  specValue: { fontSize: 15, fontFamily: "Inter_600SemiBold" },

  // Summary / Line Items
  summaryText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  lineItemHeader: { flexDirection: "row", paddingBottom: 8, borderBottomWidth: 1, marginBottom: 4 },
  lineItemHeaderText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  lineItemRow: { flexDirection: "row", paddingVertical: 10, gap: 8, alignItems: "flex-start" },
  lineItemDesc: { fontSize: 13, fontFamily: "Inter_500Medium" },
  lineItemMeta: { fontSize: 11, fontFamily: "Inter_400Regular" },
  lineItemTotal: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  // Totals
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 6 },
  totalLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  totalValue: { fontSize: 14, fontFamily: "Inter_500Medium" },
  totalLabelBold: { fontSize: 16, fontFamily: "Inter_700Bold", fontWeight: "700" },
  totalValueBold: { fontSize: 20, fontFamily: "Inter_700Bold", fontWeight: "700" },
  notesText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },

  // Signature block
  signatureBlock: {
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    gap: 6,
  },
  signatureBlockLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1 },
  signatureBlockName: { fontSize: 22, fontFamily: "Inter_700Bold", fontWeight: "700", fontStyle: "italic" },
  signatureBlockMeta: { fontSize: 12, fontFamily: "Inter_400Regular" },
  signatureBlockNote: { fontSize: 11, fontFamily: "Inter_400Regular", lineHeight: 16, marginTop: 4 },

  // Client Actions
  actions: { gap: 12, marginTop: 8 },
  acceptBtn: {
    backgroundColor: "#22c55e",
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  acceptBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold", fontWeight: "700" },
  changesBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  changesBtnText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  declineText: { color: "#ef4444", fontSize: 14, fontFamily: "Inter_500Medium", textAlign: "center", paddingVertical: 8 },

  // Inline Decline Confirmation
  declineConfirmBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginTop: 8,
    gap: 8,
  },
  declineConfirmTitle: { fontSize: 16, fontFamily: "Inter_700Bold", fontWeight: "700" },
  declineConfirmText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  declineConfirmBtns: { flexDirection: "row", gap: 10, marginTop: 4 },
  declineCancelBtn: { flex: 1, borderRadius: 10, borderWidth: 1, borderColor: "#fca5a5", padding: 10, alignItems: "center" },
  declineCancelText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  declineConfirmBtn: { flex: 1, borderRadius: 10, backgroundColor: "#ef4444", padding: 10, alignItems: "center" },
  declineConfirmBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_700Bold", fontWeight: "700" },

  // Record of Events
  recordTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    marginTop: 24,
    marginBottom: 8,
  },
  recordCard: { borderRadius: 14, borderWidth: 1, marginBottom: 16, overflow: "hidden" },
  recordRow: { padding: 12, flexDirection: "row", gap: 8, alignItems: "flex-start" },
  recordEvent: { fontSize: 12, fontFamily: "Inter_500Medium", lineHeight: 17, flex: 1 },
  recordNote: { fontSize: 11, fontFamily: "Inter_400Regular", lineHeight: 16, marginTop: 2 },
  recordTs: { fontSize: 10, fontFamily: "Inter_400Regular", textAlign: "right", flexShrink: 0, marginTop: 1 },

  // Modal overlay
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end", padding: 16 },
  confirmBox: { width: "100%", borderRadius: 20, padding: 24, gap: 12, maxHeight: "90%" },

  // E-Signature modal
  sigTotalLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1, textAlign: "center" },
  sigTotal: { fontSize: 36, fontFamily: "Inter_700Bold", fontWeight: "700", textAlign: "center", marginBottom: 4 },
  sigSqft: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", marginBottom: 16 },
  sigLegal: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
    textAlign: "center",
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  sigTimestamp: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center", marginBottom: 16, fontStyle: "italic" },
  nameInput: { borderRadius: 10, borderWidth: 1.5, padding: 14, fontSize: 16, fontFamily: "Inter_400Regular", marginBottom: 12 },

  // Checkbox
  checkRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 16 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: "#94a3b8", alignItems: "center", justifyContent: "center", marginTop: 1, flexShrink: 0 },
  checkboxChecked: { backgroundColor: "#22c55e", borderColor: "#22c55e" },
  checkLabel: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },

  // Confirm / Changes buttons
  confirmTitle: { fontSize: 20, fontFamily: "Inter_700Bold", fontWeight: "700", textAlign: "center" },
  confirmDesc: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  changesInput: { borderRadius: 10, borderWidth: 1, padding: 12, fontSize: 14, fontFamily: "Inter_400Regular", minHeight: 100 },
  confirmBtn: { backgroundColor: "#22c55e", borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  changesSubmitBtn: { backgroundColor: "#f97316", borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  confirmBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_700Bold", fontWeight: "700" },
  cancelText: { fontSize: 14, fontFamily: "Inter_500Medium", textAlign: "center", paddingVertical: 6 },
});

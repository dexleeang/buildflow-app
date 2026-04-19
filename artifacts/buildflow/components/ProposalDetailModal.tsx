import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";
import { useAppData, type Proposal } from "@/context/AppDataContext";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

interface Props {
  proposal: Proposal | null;
  visible: boolean;
  onClose: () => void;
  viewerRole: "builder" | "contractor" | "client";
}

export function ProposalDetailModal({ proposal, visible, onClose, viewerRole }: Props) {
  const colors = useColors();
  const { updateProposalStatus } = useAppData();
  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [showChangesModal, setShowChangesModal] = useState(false);
  const [signedName, setSignedName] = useState("");
  const [changesText, setChangesText] = useState("");
  const [loading, setLoading] = useState(false);

  if (!proposal) return null;

  const isClient = viewerRole === "client";
  const canAct = isClient && proposal.status === "sent";

  const expiryDate = proposal.sentAt
    ? new Date(new Date(proposal.sentAt).getTime() + proposal.validDays * 24 * 60 * 60 * 1000)
    : null;

  const handleAccept = async () => {
    if (!signedName.trim()) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 600));
    updateProposalStatus(proposal.id, "accepted", {
      signedName: signedName.trim(),
      signedAt: new Date().toISOString(),
    });
    setLoading(false);
    setShowAcceptModal(false);
    setSignedName("");
    Alert.alert("Proposal Accepted", "The builder has been notified of your acceptance.", [
      { text: "OK", onPress: onClose },
    ]);
  };

  const handleRequestChanges = async () => {
    if (!changesText.trim()) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 400));
    updateProposalStatus(proposal.id, "changes_requested", { changesNote: changesText.trim() });
    setLoading(false);
    setShowChangesModal(false);
    setChangesText("");
    Alert.alert("Changes Requested", "Your notes have been sent to the builder.", [
      { text: "OK", onPress: onClose },
    ]);
  };

  const handleDecline = () => {
    Alert.alert(
      "Decline Proposal",
      "Are you sure you want to decline this proposal? The builder will be notified.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Decline",
          style: "destructive",
          onPress: () => {
            updateProposalStatus(proposal.id, "declined");
            onClose();
          },
        },
      ]
    );
  };

  return (
    <>
      <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
        <View style={[styles.container, { backgroundColor: colors.background }]}>
          {/* Header */}
          <View style={[styles.header, { backgroundColor: colors.navBackground }]}>
            <Pressable onPress={onClose} hitSlop={12}>
              <Ionicons name="close" size={24} color={colors.foreground} />
            </Pressable>
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>Proposal</Text>
            <View style={{ width: 24 }} />
          </View>

          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {/* Status banner */}
            {proposal.status === "accepted" && (
              <View style={[styles.statusBanner, { backgroundColor: "#22c55e18" }]}>
                <Ionicons name="checkmark-circle" size={18} color="#22c55e" />
                <Text style={[styles.statusBannerText, { color: "#22c55e" }]}>
                  Accepted · {proposal.signedName}
                  {proposal.signedAt
                    ? ` · ${new Date(proposal.signedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
                    : ""}
                </Text>
              </View>
            )}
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

            {/* From / To */}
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
              {expiryDate && (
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
                  <View
                    key={item.id}
                    style={[
                      styles.lineItemRow,
                      idx < proposal.lineItems.length - 1 && { borderBottomColor: colors.border, borderBottomWidth: 1 },
                    ]}
                  >
                    <View style={{ flex: 3, gap: 2 }}>
                      <Text style={[styles.lineItemDesc, { color: colors.foreground }]}>{item.description}</Text>
                      <Text style={[styles.lineItemMeta, { color: colors.mutedForeground }]}>
                        {item.quantity} {item.unit} @ {fmt(item.unitPrice)}/{item.unit}
                      </Text>
                    </View>
                    <Text style={[styles.lineItemTotal, { color: colors.foreground, flex: 1, textAlign: "right" }]}>
                      {fmt(lineTotal)}
                    </Text>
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

            {/* Client Actions */}
            {canAct && (
              <View style={styles.actions}>
                <Pressable
                  style={({ pressed }) => [styles.acceptBtn, { opacity: pressed ? 0.85 : 1 }]}
                  onPress={() => setShowAcceptModal(true)}
                >
                  <Ionicons name="checkmark-circle" size={18} color="#fff" />
                  <Text style={styles.acceptBtnText}>Accept Proposal</Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [styles.changesBtn, { borderColor: colors.border, opacity: pressed ? 0.75 : 1 }]}
                  onPress={() => setShowChangesModal(true)}
                >
                  <Ionicons name="chatbubble-outline" size={16} color={colors.foreground} />
                  <Text style={[styles.changesBtnText, { color: colors.foreground }]}>Request Changes</Text>
                </Pressable>
                <Pressable onPress={handleDecline}>
                  <Text style={styles.declineText}>Decline</Text>
                </Pressable>
              </View>
            )}

            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </Modal>

      {/* Accept Modal */}
      <Modal visible={showAcceptModal} transparent animationType="fade" onRequestClose={() => setShowAcceptModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.confirmBox, { backgroundColor: colors.navBackground }]}>
            <Ionicons name="shield-checkmark" size={40} color="#22c55e" style={{ alignSelf: "center", marginBottom: 16 }} />
            <Text style={[styles.confirmTitle, { color: colors.foreground }]}>Accept Proposal</Text>
            <Text style={[styles.confirmDesc, { color: colors.mutedForeground }]}>
              By tapping Confirm, you are accepting this proposal for {fmt(proposal.total)}.
            </Text>
            <TextInput
              style={[styles.nameInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
              placeholder="Type your full name to confirm"
              placeholderTextColor={colors.mutedForeground}
              value={signedName}
              onChangeText={setSignedName}
              autoCapitalize="words"
            />
            <Pressable
              style={[styles.confirmBtn, { opacity: signedName.trim().length > 2 && !loading ? 1 : 0.5 }]}
              onPress={handleAccept}
              disabled={signedName.trim().length <= 2 || loading}
            >
              <Text style={styles.confirmBtnText}>{loading ? "Signing…" : "Confirm & Accept"}</Text>
            </Pressable>
            <Pressable onPress={() => { setShowAcceptModal(false); setSignedName(""); }}>
              <Text style={[styles.cancelText, { color: colors.mutedForeground }]}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Request Changes Modal */}
      <Modal visible={showChangesModal} transparent animationType="fade" onRequestClose={() => setShowChangesModal(false)}>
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
  statusBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  statusBannerText: { fontSize: 13, fontFamily: "Inter_500Medium", flex: 1, lineHeight: 18 },
  section: { borderRadius: 14, padding: 14, borderWidth: 1, marginBottom: 16 },
  sectionTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginBottom: 8, marginTop: 4 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingVertical: 8, gap: 12 },
  infoLabel: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1 },
  infoValue: { fontSize: 14, fontFamily: "Inter_500Medium", flex: 2, textAlign: "right" },
  infoSub: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "right" },
  divider: { height: 1 },
  summaryText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  lineItemHeader: { flexDirection: "row", paddingBottom: 8, borderBottomWidth: 1, marginBottom: 4 },
  lineItemHeaderText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  lineItemRow: { flexDirection: "row", paddingVertical: 10, gap: 8, alignItems: "flex-start" },
  lineItemDesc: { fontSize: 13, fontFamily: "Inter_500Medium" },
  lineItemMeta: { fontSize: 11, fontFamily: "Inter_400Regular" },
  lineItemTotal: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 6 },
  totalLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  totalValue: { fontSize: 14, fontFamily: "Inter_500Medium" },
  totalLabelBold: { fontSize: 16, fontFamily: "Inter_700Bold", fontWeight: "700" },
  totalValueBold: { fontSize: 20, fontFamily: "Inter_700Bold", fontWeight: "700" },
  notesText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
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
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center", padding: 24 },
  confirmBox: { width: "100%", borderRadius: 20, padding: 24, gap: 12 },
  confirmTitle: { fontSize: 20, fontFamily: "Inter_700Bold", fontWeight: "700", textAlign: "center" },
  confirmDesc: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  nameInput: { borderRadius: 10, borderWidth: 1, padding: 12, fontSize: 14, fontFamily: "Inter_400Regular" },
  changesInput: { borderRadius: 10, borderWidth: 1, padding: 12, fontSize: 14, fontFamily: "Inter_400Regular", minHeight: 100 },
  confirmBtn: { backgroundColor: "#22c55e", borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  changesSubmitBtn: { backgroundColor: "#f97316", borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  confirmBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_700Bold", fontWeight: "700" },
  cancelText: { fontSize: 14, fontFamily: "Inter_500Medium", textAlign: "center", paddingVertical: 6 },
});

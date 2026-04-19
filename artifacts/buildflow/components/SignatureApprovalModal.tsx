import { Feather, Ionicons } from "@expo/vector-icons";
import React, { useRef, useState } from "react";
import {
  Alert,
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
import type { Approval } from "@/context/AppDataContext";
import { SignaturePad, type SignaturePadHandle } from "./SignaturePad";

interface Props {
  visible: boolean;
  approval: Approval | null;
  onClose: () => void;
  onSign: (signedName: string, comment: string) => void;
  onDecline: () => void;
}

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

export function SignatureApprovalModal({ visible, approval, onClose, onSign, onDecline }: Props) {
  const colors = useColors();
  const [typedName, setTypedName] = useState("");
  const [comment, setComment] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [sigEmpty, setSigEmpty] = useState(true);
  const [success, setSuccess] = useState(false);
  const padRef = useRef<SignaturePadHandle>({ clear: () => {}, isEmpty: () => true });
  const today = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  const canSign = agreed && typedName.trim().length > 0 && !sigEmpty;

  const reset = () => {
    setTypedName("");
    setComment("");
    setAgreed(false);
    setSigEmpty(true);
    setSuccess(false);
    padRef.current?.clear();
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSign = () => {
    if (!typedName.trim()) {
      Alert.alert("Required", "Please type your full name to confirm your identity.");
      return;
    }
    if (sigEmpty) {
      Alert.alert("Required", "Please draw your signature in the box above.");
      return;
    }
    if (!agreed) {
      Alert.alert("Required", "Please confirm you have read and agree to the terms.");
      return;
    }
    setSuccess(true);
    setTimeout(() => {
      onSign(typedName.trim(), comment.trim());
      reset();
    }, 1800);
  };

  const handleDecline = () => {
    Alert.alert(
      "Decline Approval",
      "Are you sure you want to decline this request? The builder will be notified.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Decline",
          style: "destructive",
          onPress: () => {
            onDecline();
            reset();
          },
        },
      ]
    );
  };

  if (!approval) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: colors.navBackground }]}>
          <View style={styles.handle} />

          {success ? (
            <View style={styles.successState}>
              <View style={styles.successIcon}>
                <Ionicons name="checkmark-circle" size={64} color="#22c55e" />
              </View>
              <Text style={[styles.successTitle, { color: colors.foreground }]}>Approval Signed!</Text>
              <Text style={[styles.successSub, { color: colors.mutedForeground }]}>
                Your signature has been recorded. The builder will be notified.
              </Text>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {/* Header */}
              <View style={styles.header}>
                <View style={styles.headerLeft}>
                  <View style={[styles.docIcon, { backgroundColor: "#f9731620" }]}>
                    <Ionicons name="document-text-outline" size={22} color="#f97316" />
                  </View>
                  <View style={styles.headerText}>
                    <Text style={[styles.headerLabel, { color: colors.mutedForeground }]}>
                      {approval.type === "change_order" ? "Change Order" : approval.type === "quote" ? "Quote" : "Document"} · Approval Required
                    </Text>
                    <Text style={[styles.headerTitle, { color: colors.foreground }]} numberOfLines={2}>
                      {approval.title}
                    </Text>
                  </View>
                </View>
                <Pressable onPress={handleClose} style={styles.closeBtn}>
                  <Ionicons name="close" size={20} color={colors.mutedForeground} />
                </Pressable>
              </View>

              {/* Summary card */}
              <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {approval.description && (
                  <Text style={[styles.summaryDesc, { color: colors.foreground }]}>{approval.description}</Text>
                )}
                <View style={styles.impactRow}>
                  <View style={[styles.impactBox, { backgroundColor: "#f9731615", borderColor: "#f9731630" }]}>
                    <Text style={[styles.impactLabel, { color: colors.mutedForeground }]}>Cost Impact</Text>
                    <Text style={[styles.impactValue, { color: "#f97316" }]}>
                      {approval.priceImpact > 0 ? `+${fmt(approval.priceImpact)}` : fmt(approval.priceImpact)}
                    </Text>
                  </View>
                  <View style={[styles.impactBox, { backgroundColor: "#0ea5e915", borderColor: "#0ea5e930" }]}>
                    <Text style={[styles.impactLabel, { color: colors.mutedForeground }]}>Schedule Impact</Text>
                    <Text style={[styles.impactValue, { color: "#0ea5e9" }]}>
                      {approval.scheduleImpact > 0 ? `+${approval.scheduleImpact} days` : "No change"}
                    </Text>
                  </View>
                </View>
                <View style={[styles.submittedRow, { borderTopColor: colors.border }]}>
                  <Ionicons name="person-outline" size={13} color={colors.mutedForeground} />
                  <Text style={[styles.submittedText, { color: colors.mutedForeground }]}>
                    Submitted by <Text style={{ color: colors.foreground }}>{approval.submittedBy}</Text>
                  </Text>
                </View>
              </View>

              {/* Legal confirmation */}
              <Pressable
                style={[styles.checkRow, { backgroundColor: colors.card, borderColor: agreed ? "#22c55e" : colors.border }]}
                onPress={() => setAgreed(!agreed)}
              >
                <View style={[styles.checkbox, { borderColor: agreed ? "#22c55e" : colors.border, backgroundColor: agreed ? "#22c55e" : "transparent" }]}>
                  {agreed && <Ionicons name="checkmark" size={12} color="#fff" />}
                </View>
                <Text style={[styles.checkText, { color: colors.foreground }]}>
                  I confirm I have read and understood this document and I authorise the above changes to my project.
                </Text>
              </Pressable>

              {/* Signature pad */}
              <View style={[styles.sigSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.sigLabel, { color: colors.mutedForeground }]}>
                  DRAW YOUR SIGNATURE <Text style={{ color: "#f97316" }}>*</Text>
                </Text>
                <SigPadWrapper
                  agreed={agreed}
                  colors={colors}
                  padRef={padRef}
                  onChangeEmpty={setSigEmpty}
                />

                {/* Full name confirmation */}
                <Text style={[styles.sigLabel, { color: colors.mutedForeground, marginTop: 12 }]}>
                  CONFIRM FULL NAME <Text style={{ color: "#f97316" }}>*</Text>
                </Text>
                <View style={[styles.nameBox, { borderColor: agreed ? "#f97316" : colors.border, backgroundColor: colors.background }]}>
                  <TextInput
                    style={[styles.nameInput, { color: colors.foreground }]}
                    placeholder="Type your full legal name"
                    placeholderTextColor={colors.mutedForeground}
                    value={typedName}
                    onChangeText={setTypedName}
                    autoCapitalize="words"
                    autoCorrect={false}
                  />
                </View>

                <View style={[styles.sigMeta, { borderTopColor: colors.border }]}>
                  <Ionicons name="calendar-outline" size={12} color={colors.mutedForeground} />
                  <Text style={[styles.sigMetaText, { color: colors.mutedForeground }]}>Date: {today}</Text>
                  <View style={[styles.sigDot, { backgroundColor: colors.border }]} />
                  <Ionicons name="shield-checkmark-outline" size={12} color={colors.mutedForeground} />
                  <Text style={[styles.sigMetaText, { color: colors.mutedForeground }]}>Legally binding e-signature</Text>
                </View>
              </View>

              {/* Optional note */}
              <View style={[styles.noteField, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <TextInput
                  style={[styles.noteInput, { color: colors.foreground }]}
                  placeholder="Add a note (optional)"
                  placeholderTextColor={colors.mutedForeground}
                  value={comment}
                  onChangeText={setComment}
                  multiline
                  numberOfLines={2}
                  textAlignVertical="top"
                />
              </View>

              {/* Actions */}
              <View style={styles.actions}>
                <Pressable
                  style={({ pressed }) => [styles.declineBtn, { borderColor: "#ef4444", opacity: pressed ? 0.8 : 1 }]}
                  onPress={handleDecline}
                >
                  <Feather name="x" size={15} color="#ef4444" />
                  <Text style={[styles.declineBtnText, { color: "#ef4444" }]}>Decline</Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [
                    styles.signBtn,
                    { backgroundColor: canSign ? "#22c55e" : colors.muted, opacity: pressed ? 0.85 : 1 },
                  ]}
                  onPress={handleSign}
                >
                  <Ionicons name="create-outline" size={16} color={canSign ? "#fff" : colors.mutedForeground} />
                  <Text style={[styles.signBtnText, { color: canSign ? "#fff" : colors.mutedForeground }]}>
                    Sign & Approve
                  </Text>
                </Pressable>
              </View>

              <View style={{ height: 40 }} />
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

function SigPadWrapper({
  agreed, colors, padRef, onChangeEmpty,
}: {
  agreed: boolean;
  colors: ReturnType<typeof useColors>;
  padRef: React.MutableRefObject<SignaturePadHandle>;
  onChangeEmpty: (empty: boolean) => void;
}) {
  const [padWidth, setPadWidth] = useState(0);
  return (
    <View
      onLayout={(e) => setPadWidth(e.nativeEvent.layout.width)}
      style={[styles.padOuter, { borderColor: agreed ? "#f97316" : colors.border }]}
    >
      {padWidth > 0 && (
        <SignaturePad
          width={padWidth}
          height={120}
          strokeColor={agreed ? "#f97316" : colors.mutedForeground}
          padRef={padRef}
          onChangeEmpty={onChangeEmpty}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "94%",
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#334155",
    alignSelf: "center",
    marginBottom: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 16,
    gap: 12,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "flex-start",
    flex: 1,
    gap: 12,
  },
  docIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: { flex: 1 },
  headerLabel: { fontSize: 11, fontFamily: "Inter_500Medium", marginBottom: 3 },
  headerTitle: { fontSize: 16, fontWeight: "700", fontFamily: "Inter_700Bold" },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
    gap: 12,
  },
  summaryDesc: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 21,
  },
  impactRow: { flexDirection: "row", gap: 10 },
  impactBox: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    gap: 3,
  },
  impactLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  impactValue: { fontSize: 16, fontWeight: "700", fontFamily: "Inter_700Bold" },
  submittedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  submittedText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  checkRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    marginBottom: 12,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  checkText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 19,
  },
  sigSection: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
    gap: 6,
  },
  sigLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  padOuter: {
    borderRadius: 10,
    borderWidth: 1.5,
    overflow: "hidden",
  },
  nameBox: {
    borderRadius: 10,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  nameInput: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  sigMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 4,
  },
  sigMetaText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  sigDot: { width: 3, height: 3, borderRadius: 1.5, marginHorizontal: 2 },
  noteField: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 16,
    minHeight: 60,
  },
  noteInput: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 40,
  },
  actions: { flexDirection: "row", gap: 10 },
  declineBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 14,
  },
  declineBtnText: { fontSize: 15, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  signBtn: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderRadius: 12,
    paddingVertical: 14,
  },
  signBtnText: { fontSize: 15, fontWeight: "700", fontFamily: "Inter_700Bold" },
  successState: {
    alignItems: "center",
    paddingVertical: 60,
    gap: 16,
  },
  successIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "#22c55e15",
    alignItems: "center",
    justifyContent: "center",
  },
  successTitle: { fontSize: 24, fontWeight: "700", fontFamily: "Inter_700Bold" },
  successSub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 21,
    paddingHorizontal: 20,
  },
});

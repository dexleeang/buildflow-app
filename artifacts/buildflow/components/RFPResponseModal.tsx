import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, safeJson, getApiBaseUrl } from "@/lib/api";

interface LineItem {
  id: string;
  description: string;
  amount: string;
}

interface RfpDetail {
  id: string;
  title: string;
  tradeCategory: string;
  stage: string;
  scopeOfWork: string;
  budgetEstimate?: number | null;
  dueDate: string;
  description?: string;
  status: string;
  awardedContractorId?: string | null;
  projectId: string;
  myResponse?: {
    id: string;
    totalAmount: number;
    notes?: string;
    submittedAt: string;
    status: string;
    lineItems?: { description: string; amount: number }[];
  } | null;
  inviteStatus?: string;
}

interface Props {
  rfpId: string | null;
  projectName?: string;
  visible: boolean;
  onClose: () => void;
  onSubmitted?: () => void;
}

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

export function RFPResponseModal({ rfpId, projectName, visible, onClose, onSubmitted }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [rfp, setRfp] = useState<RfpDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [totalAmount, setTotalAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [pdfUploading, setPdfUploading] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfFilename, setPdfFilename] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!rfpId) return;
    setLoading(true);
    try {
      const res = await apiFetch(`/rfps/${rfpId}`);
      const data = await safeJson<RfpDetail>(res);
      setRfp(data);
    } catch {
      setRfp(null);
    } finally {
      setLoading(false);
    }
  }, [rfpId]);

  useEffect(() => {
    if (visible && rfpId) load();
  }, [visible, rfpId, load]);

  function reset() {
    setRfp(null);
    setTotalAmount("");
    setNotes("");
    setLineItems([]);
    setSubmitting(false);
    setSuccess(false);
    setFocusedField(null);
    setPdfUploading(false);
    setPdfUrl(null);
    setPdfFilename(null);
  }

  function handleClose() {
    reset();
    onClose();
  }

  function addLineItem() {
    setLineItems((prev) => [...prev, { id: `li-${Date.now()}`, description: "", amount: "" }]);
  }

  function updateLineItem(id: string, field: "description" | "amount", value: string) {
    setLineItems((prev) => prev.map((li) => li.id === id ? { ...li, [field]: value } : li));
  }

  function removeLineItem(id: string) {
    setLineItems((prev) => prev.filter((li) => li.id !== id));
  }

  async function handleUploadPdf() {
    if (Platform.OS === "web") {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "application/pdf";
      input.onchange = async (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;
        setPdfUploading(true);
        try {
          const formData = new FormData();
          formData.append("file", file);
          const token = await AsyncStorage.getItem("buildflow_jwt");
          const baseUrl = getApiBaseUrl();
          const res = await fetch(`${baseUrl}/uploads/pdf`, {
            method: "POST",
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            body: formData,
          });
          if (!res.ok) {
            const err = await res.json() as { error?: string };
            throw new Error(err.error ?? "Upload failed");
          }
          const data = await res.json() as { url: string };
          setPdfUrl(data.url);
          setPdfFilename(file.name);
        } catch {
          Alert.alert("PDF upload failed — please try again.");
        } finally {
          setPdfUploading(false);
        }
      };
      input.click();
    } else {
      Alert.alert("PDF Upload", "PDF upload is available in the web version. Please use the web app to attach documents.");
    }
  }

  async function handleSubmit() {
    if (!rfpId || !totalAmount || submitting) return;
    setSubmitting(true);
    try {
      const res = await apiFetch(`/rfps/${rfpId}/respond`, {
        method: "POST",
        body: JSON.stringify({
          totalAmount: parseInt(totalAmount, 10),
          notes: notes.trim() || undefined,
          pdfUrl: pdfUrl ?? undefined,
          lineItems: lineItems
            .filter((li) => li.description.trim() && li.amount)
            .map((li) => ({ description: li.description.trim(), amount: parseInt(li.amount, 10) })),
        }),
      });
      if (!res.ok) {
        const err = await safeJson<{ error?: string }>(res);
        throw new Error(err.error ?? "Failed to submit quote");
      }
      setSuccess(true);
      load();
      onSubmitted?.();
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  }

  const isAwarded = rfp?.status === "awarded";
  const iAwardedWinner = isAwarded && rfp?.awardedContractorId === user?.id;
  const hasSubmitted = !!rfp?.myResponse;
  const paddingTop = Platform.OS === "web" ? insets.top + 67 : insets.top + 16;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <View style={[s.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[s.header, { backgroundColor: colors.navBackground, paddingTop: paddingTop + 8 }]}>
          <Pressable onPress={handleClose} hitSlop={8}>
            <Ionicons name="close" size={22} color={colors.mutedForeground} />
          </Pressable>
          <Text style={[s.headerTitle, { color: "#fff" }]} numberOfLines={1}>
            {rfp?.title ?? "RFP"}
          </Text>
          <View style={{ width: 22 }} />
        </View>

        {loading ? (
          <View style={s.center}>
            <ActivityIndicator color="#f97316" size="large" />
          </View>
        ) : !rfp ? (
          <View style={s.center}>
            <Text style={[s.centerText, { color: colors.mutedForeground }]}>Could not load RFP</Text>
          </View>
        ) : (
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={100}
          >
            <ScrollView
              style={s.scroll}
              contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + 120 }]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Awarded banners */}
              {iAwardedWinner && (
                <View style={s.awardedBanner}>
                  <Ionicons name="trophy" size={20} color="#fff" />
                  <Text style={s.awardedBannerText}>
                    You were selected for this work. The builder will be in touch to coordinate.
                  </Text>
                </View>
              )}
              {isAwarded && !iAwardedWinner && hasSubmitted && (
                <View style={[s.rejectedBanner, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Text style={[s.rejectedText, { color: colors.mutedForeground }]}>
                    This RFP has been awarded to another contractor. Thank you for your submission.
                  </Text>
                </View>
              )}

              {/* RFP Details */}
              <View style={[s.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {projectName && (
                  <Text style={[s.projectLabel, { color: colors.mutedForeground }]}>{projectName}</Text>
                )}
                <View style={s.titleRow}>
                  <Text style={[s.rfpTitle, { color: colors.foreground }]}>{rfp.title}</Text>
                  <View style={[s.categoryPill, { backgroundColor: "#f9731620", borderColor: "#f97316" }]}>
                    <Text style={s.categoryText}>{rfp.tradeCategory}</Text>
                  </View>
                </View>
                <View style={s.metaRow}>
                  <Ionicons name="construct-outline" size={13} color={colors.mutedForeground} />
                  <Text style={[s.metaText, { color: colors.mutedForeground }]}>{rfp.stage}</Text>
                  <Ionicons name="calendar-outline" size={13} color={colors.mutedForeground} style={{ marginLeft: 12 }} />
                  <Text style={[s.metaText, { color: colors.mutedForeground }]}>Due {rfp.dueDate}</Text>
                </View>
                {rfp.budgetEstimate && (
                  <Text style={[s.budgetRef, { color: "#22c55e" }]}>
                    Budget Reference: {fmt(rfp.budgetEstimate)}
                  </Text>
                )}
              </View>

              <Text style={[s.sectionLabel, { color: colors.mutedForeground }]}>SCOPE OF WORK</Text>
              <View style={[s.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[s.scopeText, { color: colors.foreground }]}>{rfp.scopeOfWork}</Text>
              </View>

              {rfp.description ? (
                <>
                  <Text style={[s.sectionLabel, { color: colors.mutedForeground }]}>ADDITIONAL NOTES</Text>
                  <View style={[s.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={[s.scopeText, { color: colors.foreground }]}>{rfp.description}</Text>
                  </View>
                </>
              ) : null}

              {/* Already submitted — read-only view */}
              {hasSubmitted ? (
                <>
                  <View style={s.submittedHeader}>
                    <Text style={[s.sectionLabel, { color: colors.mutedForeground }]}>YOUR SUBMISSION</Text>
                    <View style={s.submittedBadge}>
                      <Ionicons name="checkmark-circle" size={14} color="#22c55e" />
                      <Text style={s.submittedBadgeText}>
                        Submitted {new Date(rfp.myResponse!.submittedAt).toLocaleDateString()}
                      </Text>
                    </View>
                  </View>
                  <View style={[s.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Text style={[s.totalLabel, { color: colors.mutedForeground }]}>Total Amount</Text>
                    <Text style={[s.totalValue, { color: colors.foreground }]}>
                      {fmt(rfp.myResponse!.totalAmount)}
                    </Text>
                    {rfp.myResponse!.notes && (
                      <>
                        <Text style={[s.totalLabel, { color: colors.mutedForeground, marginTop: 12 }]}>Notes</Text>
                        <Text style={[s.scopeText, { color: colors.foreground }]}>{rfp.myResponse!.notes}</Text>
                      </>
                    )}
                  </View>
                </>
              ) : !isAwarded && !success ? (
                /* Submit form */
                <>
                  <View style={[s.divider, { borderTopColor: colors.border }]} />
                  <Text style={[s.sectionLabel, { color: colors.mutedForeground }]}>SUBMIT YOUR QUOTE</Text>

                  <Text style={[s.fieldLabel, { color: colors.mutedForeground }]}>
                    Total Amount <Text style={{ color: "#f97316" }}>*</Text>
                  </Text>
                  <TextInput
                    style={[s.input, {
                      backgroundColor: colors.card,
                      color: colors.foreground,
                      borderColor: focusedField === "amount" ? "#f97316" : colors.border,
                    }]}
                    value={totalAmount}
                    onChangeText={(v) => setTotalAmount(v.replace(/\D/g, ""))}
                    placeholder="e.g. 35000"
                    placeholderTextColor={colors.mutedForeground}
                    keyboardType="number-pad"
                    onFocus={() => setFocusedField("amount")}
                    onBlur={() => setFocusedField(null)}
                  />

                  <Text style={[s.fieldLabel, { color: colors.mutedForeground }]}>Notes (optional)</Text>
                  <TextInput
                    style={[s.textarea, {
                      backgroundColor: colors.card,
                      color: colors.foreground,
                      borderColor: focusedField === "notes" ? "#f97316" : colors.border,
                    }]}
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="Any notes for the builder..."
                    placeholderTextColor={colors.mutedForeground}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                    onFocus={() => setFocusedField("notes")}
                    onBlur={() => setFocusedField(null)}
                  />

                  {/* PDF Attachment */}
                  <Text style={[s.fieldLabel, { color: colors.mutedForeground }]}>Attach Quote PDF (optional)</Text>
                  <Pressable
                    onPress={handleUploadPdf}
                    disabled={pdfUploading}
                    style={({ pressed }) => [
                      s.uploadBtn,
                      {
                        backgroundColor: colors.card,
                        borderColor: pdfUrl ? "#22c55e" : colors.border,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                  >
                    {pdfUploading ? (
                      <>
                        <ActivityIndicator size="small" color="#f97316" />
                        <Text style={[s.uploadBtnText, { color: colors.mutedForeground }]}>Uploading…</Text>
                      </>
                    ) : pdfUrl ? (
                      <>
                        <Ionicons name="checkmark-circle" size={18} color="#22c55e" />
                        <Text style={[s.uploadBtnText, { color: "#22c55e" }]} numberOfLines={1}>
                          {pdfFilename ?? "PDF attached"}
                        </Text>
                        <Pressable
                          onPress={() => { setPdfUrl(null); setPdfFilename(null); }}
                          hitSlop={8}
                        >
                          <Ionicons name="close-circle" size={16} color={colors.mutedForeground} />
                        </Pressable>
                      </>
                    ) : (
                      <>
                        <Ionicons name="document-attach-outline" size={18} color="#f97316" />
                        <Text style={[s.uploadBtnText, { color: "#f97316" }]}>Upload PDF</Text>
                      </>
                    )}
                  </Pressable>

                  {/* Line Items */}
                  <Text style={[s.fieldLabel, { color: colors.mutedForeground }]}>Line Items (optional)</Text>
                  {lineItems.map((li) => (
                    <View key={li.id} style={[s.lineItemRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <TextInput
                        style={[s.lineItemDesc, { color: colors.foreground }]}
                        value={li.description}
                        onChangeText={(v) => updateLineItem(li.id, "description", v)}
                        placeholder="Description"
                        placeholderTextColor={colors.mutedForeground}
                      />
                      <TextInput
                        style={[s.lineItemAmt, { color: colors.foreground }]}
                        value={li.amount}
                        onChangeText={(v) => updateLineItem(li.id, "amount", v.replace(/\D/g, ""))}
                        placeholder="$"
                        placeholderTextColor={colors.mutedForeground}
                        keyboardType="number-pad"
                      />
                      <Pressable onPress={() => removeLineItem(li.id)} hitSlop={8}>
                        <Ionicons name="close-circle" size={18} color={colors.mutedForeground} />
                      </Pressable>
                    </View>
                  ))}
                  <Pressable
                    onPress={addLineItem}
                    style={[s.addLineBtn, { borderColor: colors.border }]}
                  >
                    <Ionicons name="add-circle-outline" size={16} color="#f97316" />
                    <Text style={s.addLineText}>Add Line Item</Text>
                  </Pressable>

                  <Pressable
                    onPress={handleSubmit}
                    disabled={!totalAmount || submitting}
                    style={({ pressed }) => [s.submitBtn, {
                      opacity: (!totalAmount || submitting) ? 0.5 : pressed ? 0.85 : 1,
                    }]}
                  >
                    {submitting ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={s.submitText}>Submit Quote</Text>
                    )}
                  </Pressable>
                </>
              ) : success ? (
                <View style={[s.successCard, { backgroundColor: colors.card, borderColor: "#22c55e" }]}>
                  <Ionicons name="checkmark-circle" size={32} color="#22c55e" />
                  <Text style={[s.successText, { color: colors.foreground }]}>
                    Quote submitted. The builder will be in touch.
                  </Text>
                </View>
              ) : null}
            </ScrollView>
          </KeyboardAvoidingView>
        )}
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", flex: 1, textAlign: "center", marginHorizontal: 8 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  centerText: { fontSize: 15, fontFamily: "Inter_400Regular" },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  awardedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#22c55e",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  awardedBannerText: { flex: 1, color: "#fff", fontSize: 14, fontFamily: "Inter_500Medium" },
  rejectedBanner: { borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 12 },
  rejectedText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 12 },
  projectLabel: { fontSize: 12, fontFamily: "Inter_500Medium", marginBottom: 4 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  rfpTitle: { fontSize: 16, fontFamily: "Inter_700Bold", flex: 1 },
  categoryPill: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  categoryText: { fontSize: 11, color: "#f97316", fontFamily: "Inter_600SemiBold" },
  metaRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  metaText: { fontSize: 12, fontFamily: "Inter_400Regular", marginLeft: 4 },
  budgetRef: { fontSize: 12, fontFamily: "Inter_500Medium", marginTop: 8 },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5, marginBottom: 6, marginTop: 4 },
  scopeText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  divider: { borderTopWidth: 1, marginVertical: 12 },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_500Medium", marginBottom: 6, marginTop: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    marginBottom: 12,
  },
  textarea: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginBottom: 12,
    minHeight: 90,
  },
  uploadBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 12,
  },
  uploadBtnText: { fontSize: 14, fontFamily: "Inter_500Medium", flex: 1 },
  lineItemRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    gap: 8,
  },
  lineItemDesc: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  lineItemAmt: { width: 70, fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "right" },
  addLineBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  addLineText: { fontSize: 14, color: "#f97316", fontFamily: "Inter_500Medium" },
  submitBtn: {
    backgroundColor: "#f97316",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  submitText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  submittedHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 },
  submittedBadge: { flexDirection: "row", alignItems: "center", gap: 4 },
  submittedBadgeText: { fontSize: 12, color: "#22c55e", fontFamily: "Inter_500Medium" },
  totalLabel: { fontSize: 12, fontFamily: "Inter_500Medium", marginBottom: 2 },
  totalValue: { fontSize: 20, fontFamily: "Inter_700Bold" },
  successCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    gap: 12,
    marginTop: 20,
  },
  successText: { fontSize: 15, fontFamily: "Inter_500Medium", textAlign: "center" },
});

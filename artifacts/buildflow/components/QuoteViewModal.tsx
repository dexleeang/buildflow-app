import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useAppData, QUOTE_CATEGORY_LABELS, QuoteCategory, QuoteItem } from "../context/AppDataContext";

const CATEGORIES: QuoteCategory[] = [
  "pre_construction",
  "demolition",
  "construction",
  "mechanical",
  "finishes",
  "general",
];

const fmt = (n: number) =>
  "$" + n.toLocaleString("en-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

interface Props {
  visible: boolean;
  onClose: () => void;
  quoteId: string;
  approvalId: string;
}

export default function QuoteViewModal({ visible, onClose, quoteId, approvalId }: Props) {
  const { getQuoteById, updateQuote, signApproval } = useAppData();

  const quote = getQuoteById(quoteId);

  const [signedName, setSignedName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [signing, setSigning] = useState(false);
  const [signed, setSigned] = useState(false);

  if (!quote) {
    return (
      <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
        <View style={[s.container, { alignItems: "center", justifyContent: "center" }]}>
          <Text style={{ color: "#94a3b8", fontSize: 16 }}>Quote not found.</Text>
          <TouchableOpacity onPress={onClose} style={{ marginTop: 16 }}>
            <Text style={{ color: "#f97316" }}>Close</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    );
  }

  const alreadySigned = !!quote.signedAt || quote.status === "approved";

  const categoriesUsed = CATEGORIES.filter((c) => quote.items.some((i: QuoteItem) => i.category === c));

  const handleSign = async () => {
    if (!signedName.trim()) {
      Alert.alert("Signature required", "Please type your full name to sign.");
      return;
    }
    if (!agreed) {
      Alert.alert("Agreement required", "You must agree to the terms before signing.");
      return;
    }
    setSigning(true);
    try {
      const now = new Date().toISOString();
      updateQuote(quoteId, {
        status: "approved",
        signedName: signedName.trim(),
        signedAt: now,
      });
      signApproval(approvalId, {
        signedName: signedName.trim(),
        signatureType: "typed",
      });
      setSigned(true);
    } finally {
      setSigning(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={s.container}>
        <View style={s.header}>
          <Text style={s.headerTitle}>Quote #{quote.quoteNumber ?? ""}</Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={s.closeBtn}>Done</Text>
          </TouchableOpacity>
        </View>

        {signed ? (
          <View style={s.successContainer}>
            <Text style={s.successIcon}>✅</Text>
            <Text style={s.successTitle}>Quote Signed!</Text>
            <Text style={s.successSub}>
              Signed by {quote.signedName}{"\n"}
              {quote.signedAt ? new Date(quote.signedAt).toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" }) : ""}
            </Text>
            <TouchableOpacity style={s.doneBtn} onPress={onClose}>
              <Text style={s.doneBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
            <View style={s.quoteHeader}>
              <View>
                <Text style={s.companyName}>{quote.companyName || "Builder"}</Text>
                <Text style={s.quoteDate}>
                  {new Date(quote.createdAt).toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" })}
                </Text>
              </View>
              <View style={[s.statusBadge, alreadySigned && s.statusBadgeSigned]}>
                <Text style={[s.statusBadgeText, alreadySigned && { color: "#22c55e" }]}>
                  {alreadySigned ? "SIGNED" : quote.status.toUpperCase()}
                </Text>
              </View>
            </View>

            {(quote.clientName || quote.projectAddress) && (
              <View style={s.clientBlock}>
                <Text style={s.clientLabel}>PREPARED FOR</Text>
                {quote.clientName ? <Text style={s.clientName}>{quote.clientName}</Text> : null}
                {quote.clientPhone ? <Text style={s.clientDetail}>{quote.clientPhone}</Text> : null}
                {quote.projectAddress ? <Text style={s.clientDetail}>{quote.projectAddress}</Text> : null}
              </View>
            )}

            {categoriesUsed.length === 0 ? (
              <Text style={{ color: "#64748b", textAlign: "center", marginTop: 32 }}>No line items found.</Text>
            ) : (
              categoriesUsed.map((cat) => {
                const catItems = quote.items.filter((i: QuoteItem) => i.category === cat);
                const catTotal = catItems.reduce((sum: number, i: QuoteItem) => sum + i.total, 0);
                return (
                  <View key={cat} style={s.catBlock}>
                    <Text style={s.catTitle}>{QUOTE_CATEGORY_LABELS[cat]}</Text>
                    {catItems.map((item: QuoteItem) => (
                      <View key={item.id} style={s.itemRow}>
                        <Text style={s.itemDesc} numberOfLines={3}>{item.description}</Text>
                        <Text style={s.itemAmt}>{fmt(item.total)}</Text>
                      </View>
                    ))}
                    <View style={s.catFooter}>
                      <Text style={s.catFooterLabel}>Category Total</Text>
                      <Text style={s.catFooterAmt}>{fmt(catTotal)}</Text>
                    </View>
                  </View>
                );
              })
            )}

            <View style={s.totalsBlock}>
              <View style={s.totalRow}>
                <Text style={s.totalLabel}>Subtotal</Text>
                <Text style={s.totalAmt}>{fmt(quote.subtotal)}</Text>
              </View>
              <View style={s.totalRow}>
                <Text style={s.totalLabel}>HST ({Math.round((quote.taxRate ?? 0.13) * 100)}%)</Text>
                <Text style={s.totalAmt}>{fmt(quote.tax)}</Text>
              </View>
              <View style={[s.totalRow, s.totalRowFinal]}>
                <Text style={s.totalFinal}>TOTAL</Text>
                <Text style={s.totalFinal}>{fmt(quote.total)}</Text>
              </View>
            </View>

            {quote.legalText && (
              <View style={s.legalBlock}>
                <Text style={s.legalTitle}>Terms & Conditions</Text>
                <Text style={s.legalText}>{quote.legalText}</Text>
              </View>
            )}

            {alreadySigned ? (
              <View style={s.signedBlock}>
                <Text style={s.signedTitle}>Signed by: {quote.signedName}</Text>
                <Text style={s.signedDate}>
                  {quote.signedAt
                    ? new Date(quote.signedAt).toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" })
                    : ""}
                </Text>
              </View>
            ) : (
              <View style={s.signBlock}>
                <Text style={s.signTitle}>Sign This Quote</Text>
                <Text style={s.signInstructions}>
                  Type your full legal name below to electronically sign and approve this quote.
                </Text>
                <Text style={s.fieldLabel}>YOUR FULL NAME</Text>
                <TextInput
                  style={s.signInput}
                  placeholder="e.g. James Thompson"
                  placeholderTextColor="#64748b"
                  value={signedName}
                  onChangeText={setSignedName}
                  autoCapitalize="words"
                />
                <TouchableOpacity
                  style={s.agreeRow}
                  onPress={() => setAgreed(!agreed)}
                >
                  <View style={[s.checkbox, agreed && s.checkboxChecked]}>
                    {agreed && <Text style={s.checkmark}>✓</Text>}
                  </View>
                  <Text style={s.agreeText}>
                    I have read and agree to the terms and conditions outlined above. I understand this constitutes a binding agreement.
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.signBtn, (!signedName.trim() || !agreed) && s.signBtnDisabled]}
                  onPress={handleSign}
                  disabled={signing || !signedName.trim() || !agreed}
                >
                  {signing ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={s.signBtnText}>Sign & Approve Quote</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0f172a" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: Platform.OS === "ios" ? 56 : 20, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: "#1e293b" },
  headerTitle: { fontSize: 17, fontWeight: "700", color: "#f8fafc" },
  closeBtn: { fontSize: 15, color: "#f97316", fontWeight: "600" },
  quoteHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: "#1e293b" },
  companyName: { fontSize: 20, fontWeight: "800", color: "#f8fafc" },
  quoteDate: { fontSize: 13, color: "#64748b", marginTop: 4 },
  statusBadge: { backgroundColor: "#1e293b", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  statusBadgeSigned: { backgroundColor: "#052e16" },
  statusBadgeText: { fontSize: 12, fontWeight: "700", color: "#f97316", letterSpacing: 0.5 },
  clientBlock: { backgroundColor: "#1e293b", borderRadius: 10, padding: 12, marginBottom: 16 },
  clientLabel: { fontSize: 11, fontWeight: "700", color: "#64748b", letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 6 },
  clientName: { fontSize: 16, fontWeight: "600", color: "#f8fafc" },
  clientDetail: { fontSize: 14, color: "#94a3b8", marginTop: 2 },
  catBlock: { marginBottom: 16, backgroundColor: "#1e293b", borderRadius: 12, overflow: "hidden" },
  catTitle: { fontSize: 13, fontWeight: "700", color: "#fff", backgroundColor: "#f97316", paddingHorizontal: 14, paddingVertical: 8, textTransform: "uppercase", letterSpacing: 0.5 },
  itemRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#0f172a" },
  itemDesc: { fontSize: 13, color: "#cbd5e1", flex: 1, paddingRight: 8, lineHeight: 18 },
  itemAmt: { fontSize: 13, fontWeight: "600", color: "#f8fafc" },
  catFooter: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 8, backgroundColor: "#162032" },
  catFooterLabel: { fontSize: 12, color: "#64748b", fontWeight: "600" },
  catFooterAmt: { fontSize: 13, fontWeight: "700", color: "#f97316" },
  totalsBlock: { backgroundColor: "#1e293b", borderRadius: 12, padding: 16, marginBottom: 16 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 },
  totalRowFinal: { borderTopWidth: 1, borderTopColor: "#334155", marginTop: 6, paddingTop: 12 },
  totalLabel: { fontSize: 14, color: "#94a3b8" },
  totalAmt: { fontSize: 14, color: "#f8fafc" },
  totalFinal: { fontSize: 18, fontWeight: "800", color: "#f97316" },
  legalBlock: { backgroundColor: "#1e293b", borderRadius: 12, padding: 14, marginBottom: 20 },
  legalTitle: { fontSize: 12, fontWeight: "700", color: "#64748b", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 8 },
  legalText: { fontSize: 13, color: "#94a3b8", lineHeight: 20 },
  signBlock: { backgroundColor: "#1e293b", borderRadius: 16, padding: 16, marginBottom: 8 },
  signTitle: { fontSize: 18, fontWeight: "700", color: "#f8fafc", marginBottom: 6 },
  signInstructions: { fontSize: 14, color: "#94a3b8", lineHeight: 20, marginBottom: 16 },
  fieldLabel: { fontSize: 11, fontWeight: "700", color: "#64748b", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 6 },
  signInput: { backgroundColor: "#0f172a", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, color: "#f8fafc", fontSize: 15, borderWidth: 1, borderColor: "#334155", marginBottom: 16, fontStyle: "italic" },
  agreeRow: { flexDirection: "row", gap: 10, marginBottom: 16, alignItems: "flex-start" },
  checkbox: { width: 22, height: 22, borderRadius: 5, borderWidth: 2, borderColor: "#475569", alignItems: "center", justifyContent: "center", marginTop: 1 },
  checkboxChecked: { backgroundColor: "#f97316", borderColor: "#f97316" },
  checkmark: { fontSize: 13, color: "#fff", fontWeight: "700" },
  agreeText: { flex: 1, fontSize: 13, color: "#94a3b8", lineHeight: 18 },
  signBtn: { backgroundColor: "#f97316", borderRadius: 12, paddingVertical: 15, alignItems: "center" },
  signBtnDisabled: { opacity: 0.4 },
  signBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  signedBlock: { backgroundColor: "#052e16", borderRadius: 12, padding: 14, marginBottom: 12, alignItems: "center" },
  signedTitle: { fontSize: 16, fontWeight: "700", color: "#22c55e" },
  signedDate: { fontSize: 13, color: "#4ade80", marginTop: 4 },
  successContainer: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  successIcon: { fontSize: 64, marginBottom: 16 },
  successTitle: { fontSize: 24, fontWeight: "800", color: "#f8fafc", marginBottom: 8 },
  successSub: { fontSize: 15, color: "#94a3b8", textAlign: "center", lineHeight: 22, marginBottom: 32 },
  doneBtn: { backgroundColor: "#f97316", borderRadius: 12, paddingVertical: 14, paddingHorizontal: 40 },
  doneBtnText: { fontSize: 16, fontWeight: "700", color: "#fff" },
});

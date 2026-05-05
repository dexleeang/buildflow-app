import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { apiFetch } from "@/lib/api";
import type { Invoice } from "@/context/AppDataContext";

interface Props {
  visible: boolean;
  invoice: Invoice | null;
  onClose: () => void;
  onSuccess: (invoiceId: string, newAmountPaid: number, newStatus: "paid" | "partial") => void;
}

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

export function PaymentBottomSheet({ visible, invoice, onClose, onSuccess }: Props) {
  const colors = useColors();
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"form" | "success">("form");

  if (!invoice) return null;

  const outstanding = invoice.total - invoice.amountPaid;

  function formatCardNumber(raw: string) {
    const digits = raw.replace(/\D/g, "").slice(0, 16);
    return digits.replace(/(.{4})/g, "$1 ").trim();
  }

  function formatExpiry(raw: string) {
    const digits = raw.replace(/\D/g, "").slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  }

  function validate() {
    const digits = cardNumber.replace(/\s/g, "");
    if (digits.length < 16) { Alert.alert("Invalid card", "Please enter a valid 16-digit card number."); return false; }
    if (expiry.length < 5) { Alert.alert("Invalid expiry", "Please enter expiry in MM/YY format."); return false; }
    if (cvc.length < 3) { Alert.alert("Invalid CVC", "Please enter a valid 3-digit CVC."); return false; }
    return true;
  }

  async function handlePay() {
    if (!validate()) return;
    setLoading(true);
    try {
      const intentRes = await apiFetch("/payments/create-intent", {
        method: "POST",
        body: JSON.stringify({ invoiceId: invoice!.id }),
      });
      if (!intentRes.ok) {
        const err = await intentRes.json() as { error?: string };
        throw new Error(err.error ?? "Failed to create payment");
      }
      const intent = await intentRes.json() as { paymentId: string; simulated: boolean };

      const confirmRes = await apiFetch("/payments/confirm", {
        method: "POST",
        body: JSON.stringify({ paymentId: intent.paymentId }),
      });
      if (!confirmRes.ok) {
        const err = await confirmRes.json() as { error?: string };
        throw new Error(err.error ?? "Failed to confirm payment");
      }

      const newPaid = invoice!.amountPaid + outstanding;
      const newStatus = newPaid >= invoice!.total ? "paid" : "partial";
      setStep("success");
      onSuccess(invoice!.id, newPaid, newStatus);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Payment failed";
      Alert.alert("Payment failed", msg);
    } finally {
      setLoading(false);
    }
  }

  function handleClose() {
    setStep("form");
    setCardNumber("");
    setExpiry("");
    setCvc("");
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <Pressable style={styles.overlay} onPress={handleClose}>
        <Pressable style={[styles.sheet, { backgroundColor: colors.navBackground }]} onPress={() => {}}>
          <View style={styles.handle} />

          {step === "form" ? (
            <>
              <Text style={[styles.title, { color: colors.foreground }]}>Pay Invoice</Text>
              <Text style={[styles.invoiceNum, { color: colors.mutedForeground }]}>{invoice.invoiceNumber}</Text>

              <View style={[styles.amountBox, { backgroundColor: colors.background }]}>
                <Text style={[styles.amountLabel, { color: colors.mutedForeground }]}>Amount due</Text>
                <Text style={styles.amountValue}>{fmtCurrency(outstanding)}</Text>
              </View>

              {/* Card form */}
              <View style={styles.form}>
                <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Card Number</Text>
                <View style={[styles.cardRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Ionicons name="card-outline" size={18} color={colors.mutedForeground} />
                  <TextInput
                    style={[styles.cardInput, { color: colors.foreground }]}
                    value={cardNumber}
                    onChangeText={(v) => setCardNumber(formatCardNumber(v))}
                    placeholder="1234 5678 9012 3456"
                    placeholderTextColor={colors.mutedForeground}
                    keyboardType="number-pad"
                    maxLength={19}
                  />
                </View>

                <View style={styles.expiryRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Expiry</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                      value={expiry}
                      onChangeText={(v) => setExpiry(formatExpiry(v))}
                      placeholder="MM/YY"
                      placeholderTextColor={colors.mutedForeground}
                      keyboardType="number-pad"
                      maxLength={5}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>CVC</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                      value={cvc}
                      onChangeText={(v) => setCvc(v.replace(/\D/g, "").slice(0, 3))}
                      placeholder="123"
                      placeholderTextColor={colors.mutedForeground}
                      keyboardType="number-pad"
                      maxLength={3}
                      secureTextEntry
                    />
                  </View>
                </View>
              </View>

              <View style={[styles.secureRow, { borderTopColor: colors.border }]}>
                <Ionicons name="lock-closed-outline" size={13} color={colors.mutedForeground} />
                <Text style={[styles.secureText, { color: colors.mutedForeground }]}>
                  Payments are encrypted and secure
                </Text>
              </View>

              <Pressable
                style={({ pressed }) => [styles.payBtn, { opacity: pressed || loading ? 0.85 : 1 }]}
                onPress={handlePay}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <Ionicons name="card" size={18} color="#fff" />
                    <Text style={styles.payBtnText}>Pay {fmtCurrency(outstanding)}</Text>
                  </>
                )}
              </Pressable>
            </>
          ) : (
            <View style={styles.successContent}>
              <Ionicons name="checkmark-circle" size={64} color="#22c55e" />
              <Text style={[styles.successTitle, { color: colors.foreground }]}>Payment Successful!</Text>
              <Text style={[styles.successSub, { color: colors.mutedForeground }]}>
                {fmtCurrency(outstanding)} paid for {invoice.invoiceNumber}. Your builder will be notified.
              </Text>
              <Pressable
                style={({ pressed }) => [styles.doneBtn, { borderColor: colors.border, opacity: pressed ? 0.75 : 1 }]}
                onPress={handleClose}
              >
                <Text style={[styles.doneBtnText, { color: colors.foreground }]}>Done</Text>
              </Pressable>
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.6)" },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: "#475569", alignSelf: "center", marginBottom: 20 },
  title: { fontSize: 20, fontWeight: "700", fontFamily: "Inter_700Bold", marginBottom: 4 },
  invoiceNum: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 16 },
  amountBox: { borderRadius: 14, padding: 16, alignItems: "center", marginBottom: 20 },
  amountLabel: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 6 },
  amountValue: { fontSize: 36, fontWeight: "700", fontFamily: "Inter_700Bold", color: "#f97316" },
  form: { gap: 4 },
  fieldLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5, marginBottom: 6, marginTop: 8 },
  cardRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  cardInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  expiryRow: { flexDirection: "row", gap: 12 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  secureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    justifyContent: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 16,
    marginTop: 8,
    marginBottom: 16,
  },
  secureText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  payBtn: {
    backgroundColor: "#f97316",
    borderRadius: 14,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  payBtnText: { color: "#fff", fontSize: 16, fontWeight: "700", fontFamily: "Inter_700Bold" },
  successContent: { alignItems: "center", paddingVertical: 20, gap: 12 },
  successTitle: { fontSize: 22, fontWeight: "700", fontFamily: "Inter_700Bold" },
  successSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  doneBtn: {
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 40,
    marginTop: 8,
  },
  doneBtnText: { fontSize: 15, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
});

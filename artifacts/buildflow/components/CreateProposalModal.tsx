import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Easing,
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
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useAppData, type ProposalLineItem } from "@/context/AppDataContext";

const DEMO_CLIENTS = [
  { name: "James Thompson", email: "thompson@email.com", phone: "(512) 555-0182" },
  { name: "Linda Garza", email: "linda@garza.com", phone: "(512) 555-0199" },
];

const UNIT_OPTIONS = ["hrs", "sqft", "lnft", "flat", "each", "day"];
const VALID_DAYS_OPTIONS: (7 | 14 | 30 | 60)[] = [7, 14, 30, 60];

const API_BASE = Platform.OS !== "web"
  ? "http://localhost:8080/api"
  : `https://${process.env.EXPO_PUBLIC_DOMAIN}:8080/api`;

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

interface Props {
  visible: boolean;
  onClose: () => void;
}

interface LineItemDraft {
  id: string;
  description: string;
  quantity: string;
  unit: string;
  unitPrice: string;
}

function newLineItem(): LineItemDraft {
  return { id: `li-${Date.now()}-${Math.random()}`, description: "", quantity: "", unit: "hrs", unitPrice: "" };
}

function PulsingDots() {
  const dots = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];
  useEffect(() => {
    const anims = dots.map((dot, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 200),
          Animated.timing(dot, { toValue: 1, duration: 400, easing: Easing.sin, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 400, easing: Easing.sin, useNativeDriver: true }),
        ])
      )
    );
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
  }, []);

  return (
    <View style={{ flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", marginTop: 8 }}>
      {dots.map((dot, i) => (
        <Animated.View
          key={i}
          style={{
            width: 9, height: 9, borderRadius: 5, backgroundColor: "#f97316",
            opacity: dot,
            transform: [{ scale: dot.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
          }}
        />
      ))}
    </View>
  );
}

export function CreateProposalModal({ visible, onClose }: Props) {
  const colors = useColors();
  const { user } = useAuth();
  const { addProposal } = useAppData();
  const scrollRef = useRef<ScrollView>(null);

  // AI generator state
  const [roughNotes, setRoughNotes] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiGenerated, setAiGenerated] = useState(false);
  const [notesCollapsed, setNotesCollapsed] = useState(false);
  const [generateCooldown, setGenerateCooldown] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Form state
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [address, setAddress] = useState("");
  const [summary, setSummary] = useState("");
  const [lineItems, setLineItems] = useState<LineItemDraft[]>([newLineItem()]);
  const [taxRate, setTaxRate] = useState("0");
  const [notes, setNotes] = useState("");
  const [validDays, setValidDays] = useState<7 | 14 | 30 | 60>(30);
  const [duration, setDuration] = useState("");
  const [showClientPicker, setShowClientPicker] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const reset = () => {
    setRoughNotes(""); setIsGenerating(false); setAiGenerated(false);
    setNotesCollapsed(false); setGenerateCooldown(false); setAiError(null);
    setClientName(""); setClientEmail(""); setClientPhone(""); setAddress("");
    setSummary(""); setLineItems([newLineItem()]); setTaxRate("0");
    setNotes(""); setValidDays(30); setDuration("");
    setShowPreview(false); setIsSending(false);
  };

  const handleClose = () => { reset(); onClose(); };

  // Computed totals
  const subtotal = lineItems.reduce((sum, li) => {
    const qty = parseFloat(li.quantity) || 0;
    const price = parseFloat(li.unitPrice) || 0;
    return sum + qty * price;
  }, 0);
  const taxAmt = subtotal * (parseFloat(taxRate) || 0) / 100;
  const total = subtotal + taxAmt;

  const handleGenerate = async () => {
    if (roughNotes.trim().length < 10) {
      setAiError("Add a bit more detail so AI can build an accurate proposal");
      return;
    }
    setAiError(null);
    setIsGenerating(true);
    setGenerateCooldown(true);
    setTimeout(() => setGenerateCooldown(false), 3000);

    try {
      const res = await fetch(`${API_BASE}/generate-proposal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roughNotes: roughNotes.trim() }),
      });

      if (!res.ok) throw new Error("Server error");
      const data = await res.json();

      if (data.proposal) {
        const { projectSummary, lineItems: aiItems, notes: aiNotes, estimatedDuration } = data.proposal;
        if (projectSummary) setSummary(String(projectSummary).slice(0, 300));
        if (aiNotes) setNotes(String(aiNotes));
        if (estimatedDuration) setDuration(String(estimatedDuration));
        if (Array.isArray(aiItems) && aiItems.length > 0) {
          setLineItems(
            aiItems.map((item: any, i: number) => ({
              id: `ai-li-${i}-${Date.now()}`,
              description: String(item.description || ""),
              quantity: String(item.quantity || "1"),
              unit: String(item.unit || "flat"),
              unitPrice: String(item.unitPrice || "0"),
            }))
          );
        }
        setAiGenerated(true);
        setNotesCollapsed(true);
        setTimeout(() => scrollRef.current?.scrollTo({ y: 200, animated: true }), 300);
      } else if (data.rawText) {
        setNotes(data.rawText.slice(0, 500));
        setAiGenerated(true);
        setNotesCollapsed(true);
      }
    } catch {
      setAiError("Couldn't generate proposal. Try again or fill in manually.");
    } finally {
      setIsGenerating(false);
    }
  };

  const updateLineItem = (id: string, field: keyof LineItemDraft, value: string) => {
    setLineItems((prev) => prev.map((li) => li.id === id ? { ...li, [field]: value } : li));
  };

  const removeLineItem = (id: string) => {
    if (lineItems.length <= 1) return;
    setLineItems((prev) => prev.filter((li) => li.id !== id));
  };

  const handleSend = async () => {
    if (!clientName.trim() || !clientEmail.trim() || !address.trim()) {
      Alert.alert("Missing Fields", "Please fill in client name, email, and project address.");
      return;
    }
    if (!summary.trim()) {
      Alert.alert("Missing Summary", "Please add a project summary.");
      return;
    }
    if (lineItems.every((li) => !li.description.trim())) {
      Alert.alert("No Line Items", "Please add at least one line item.");
      return;
    }
    if (!user) return;
    setIsSending(true);
    await new Promise((r) => setTimeout(r, 600));

    const finalLineItems: ProposalLineItem[] = lineItems
      .filter((li) => li.description.trim())
      .map((li) => ({
        id: li.id,
        description: li.description.trim(),
        quantity: parseFloat(li.quantity) || 1,
        unit: li.unit,
        unitPrice: parseFloat(li.unitPrice) || 0,
      }));

    addProposal({
      senderId: user.id,
      senderName: user.fullName,
      recipientClientName: clientName.trim(),
      recipientClientEmail: clientEmail.trim(),
      recipientClientPhone: clientPhone.trim() || undefined,
      projectAddress: address.trim(),
      projectSummary: summary.trim(),
      lineItems: finalLineItems,
      taxRate: parseFloat(taxRate) || 0,
      subtotal,
      tax: taxAmt,
      total,
      notes: notes.trim() || undefined,
      validDays,
      estimatedDuration: duration.trim() || undefined,
      status: "sent",
      sentAt: new Date().toISOString(),
      auditLog: [],
    });

    setIsSending(false);
    reset();
    onClose();
    Alert.alert("Proposal Sent!", `Proposal for ${fmt(total)} sent to ${clientName}.`);
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: colors.navBackground }]}>
          <Pressable onPress={handleClose} hitSlop={12}>
            <Ionicons name="close" size={24} color={colors.foreground} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Create Proposal</Text>
          <View style={{ width: 24 }} />
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* ── AI Generator Card ── */}
            <View style={[styles.aiCard, { backgroundColor: colors.card, borderColor: "#f97316" }]}>
              <View style={styles.aiCardHeader}>
                <Ionicons name="sparkles" size={16} color="#f97316" />
                <Text style={[styles.aiCardTitle, { color: colors.foreground }]}>Generate with AI</Text>
              </View>
              <Text style={[styles.aiHint, { color: colors.mutedForeground }]}>
                Write rough notes and AI will build a professional proposal for you
              </Text>

              {!notesCollapsed ? (
                <TextInput
                  style={[styles.roughNotesInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
                  placeholder={"Describe the job in your own words...\ne.g. 'Kitchen reno, demo old cabinets, new drywall, install cabinets client is supplying, plumbing for island sink, paint whole kitchen, about 3 weeks work, crew of 3'"}
                  placeholderTextColor={colors.mutedForeground}
                  value={roughNotes}
                  onChangeText={(t) => { setRoughNotes(t); if (aiError) setAiError(null); }}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              ) : (
                <Pressable onPress={() => setNotesCollapsed(false)} style={[styles.toggleNotes, { borderColor: colors.border }]}>
                  <Ionicons name="chevron-down" size={14} color={colors.mutedForeground} />
                  <Text style={[styles.toggleNotesText, { color: colors.mutedForeground }]}>Show original notes</Text>
                </Pressable>
              )}

              {aiError && (
                <Text style={styles.aiError}>{aiError}</Text>
              )}

              {isGenerating ? (
                <View style={styles.generatingBox}>
                  <Text style={[styles.generatingText, { color: colors.mutedForeground }]}>Building your proposal…</Text>
                  <PulsingDots />
                </View>
              ) : (
                <Pressable
                  style={({ pressed }) => [
                    styles.generateBtn,
                    { opacity: (generateCooldown || roughNotes.trim().length < 10) ? 0.5 : pressed ? 0.85 : 1 },
                  ]}
                  onPress={handleGenerate}
                  disabled={generateCooldown || roughNotes.trim().length < 10}
                >
                  <Ionicons name="flash" size={16} color="#fff" />
                  <Text style={styles.generateBtnText}>{aiGenerated ? "Regenerate" : "Generate Proposal"}</Text>
                </Pressable>
              )}
            </View>

            {/* AI generated banner */}
            {aiGenerated && !isGenerating && (
              <View style={[styles.aiBanner, { backgroundColor: "#f59e0b18" }]}>
                <Ionicons name="information-circle" size={16} color="#f59e0b" />
                <Text style={[styles.aiBannerText, { color: "#f59e0b" }]}>AI Generated · Review before sending</Text>
                <Pressable onPress={handleGenerate} disabled={generateCooldown || roughNotes.trim().length < 10}>
                  <Text style={[styles.regenerateText, { opacity: generateCooldown ? 0.4 : 1 }]}>Regenerate</Text>
                </Pressable>
              </View>
            )}

            {/* ── Client Details ── */}
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>CLIENT DETAILS</Text>
            <Pressable
              style={[styles.selectClientBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
              onPress={() => setShowClientPicker(true)}
            >
              <Ionicons name="people-outline" size={15} color={colors.primary} />
              <Text style={[styles.selectClientText, { color: colors.primary }]}>Select existing client</Text>
            </Pressable>
            <View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <FormField label="Client Name *" value={clientName} onChangeText={setClientName} placeholder="e.g. James Thompson" colors={colors} />
              <View style={[styles.fieldDivider, { backgroundColor: colors.border }]} />
              <FormField label="Email *" value={clientEmail} onChangeText={setClientEmail} placeholder="client@email.com" keyboardType="email-address" colors={colors} />
              <View style={[styles.fieldDivider, { backgroundColor: colors.border }]} />
              <FormField label="Phone" value={clientPhone} onChangeText={setClientPhone} placeholder="(555) 000-0000" keyboardType="phone-pad" colors={colors} />
              <View style={[styles.fieldDivider, { backgroundColor: colors.border }]} />
              <FormField label="Project Address *" value={address} onChangeText={setAddress} placeholder="123 Main St, City, State" colors={colors} multiline />
            </View>

            {/* ── Project Summary ── */}
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>PROJECT SUMMARY *</Text>
            <View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <TextInput
                style={[styles.summaryInput, { color: colors.foreground }]}
                placeholder="Describe the scope of work..."
                placeholderTextColor={colors.mutedForeground}
                value={summary}
                onChangeText={(t) => setSummary(t.slice(0, 300))}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
              <Text style={[styles.charCount, { color: colors.mutedForeground }]}>{summary.length}/300</Text>
            </View>

            {/* ── Line Items ── */}
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>LINE ITEMS</Text>
            <View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {/* Header */}
              <View style={[styles.lineItemHeader, { borderBottomColor: colors.border }]}>
                <Text style={[styles.lineItemHeaderText, { color: colors.mutedForeground, flex: 3 }]}>Description</Text>
                <Text style={[styles.lineItemHeaderText, { color: colors.mutedForeground, width: 44, textAlign: "center" }]}>Qty</Text>
                <Text style={[styles.lineItemHeaderText, { color: colors.mutedForeground, width: 56, textAlign: "center" }]}>Unit</Text>
                <Text style={[styles.lineItemHeaderText, { color: colors.mutedForeground, width: 64, textAlign: "right" }]}>Price</Text>
                <Text style={[styles.lineItemHeaderText, { color: colors.mutedForeground, width: 64, textAlign: "right" }]}>Total</Text>
              </View>

              {lineItems.map((li, idx) => {
                const lineTotal = (parseFloat(li.quantity) || 0) * (parseFloat(li.unitPrice) || 0);
                return (
                  <View key={li.id} style={[styles.lineItemRow, idx < lineItems.length - 1 && { borderBottomColor: colors.border, borderBottomWidth: 1 }]}>
                    <TextInput
                      style={[styles.liInput, { color: colors.foreground, flex: 3 }]}
                      placeholder="Item description"
                      placeholderTextColor={colors.mutedForeground}
                      value={li.description}
                      onChangeText={(v) => updateLineItem(li.id, "description", v)}
                    />
                    <TextInput
                      style={[styles.liInput, { color: colors.foreground, width: 44, textAlign: "center" }]}
                      placeholder="1"
                      placeholderTextColor={colors.mutedForeground}
                      value={li.quantity}
                      onChangeText={(v) => updateLineItem(li.id, "quantity", v)}
                      keyboardType="decimal-pad"
                    />
                    <Pressable
                      style={[styles.unitPicker, { backgroundColor: colors.muted, width: 56 }]}
                      onPress={() => {
                        const idx2 = UNIT_OPTIONS.indexOf(li.unit);
                        const next = UNIT_OPTIONS[(idx2 + 1) % UNIT_OPTIONS.length];
                        updateLineItem(li.id, "unit", next);
                      }}
                    >
                      <Text style={[styles.unitPickerText, { color: colors.foreground }]}>{li.unit}</Text>
                    </Pressable>
                    <TextInput
                      style={[styles.liInput, { color: colors.foreground, width: 64, textAlign: "right" }]}
                      placeholder="0"
                      placeholderTextColor={colors.mutedForeground}
                      value={li.unitPrice}
                      onChangeText={(v) => updateLineItem(li.id, "unitPrice", v)}
                      keyboardType="decimal-pad"
                    />
                    <Text style={[styles.lineTotal, { color: colors.foreground, width: 64 }]}>{lineTotal > 0 ? fmt(lineTotal) : "—"}</Text>
                    {lineItems.length > 1 && (
                      <Pressable onPress={() => removeLineItem(li.id)} hitSlop={8} style={{ position: "absolute", right: -8, top: 8 }}>
                        <Ionicons name="close-circle" size={16} color="#ef4444" />
                      </Pressable>
                    )}
                  </View>
                );
              })}

              <Pressable
                style={[styles.addItemBtn, { borderColor: colors.border }]}
                onPress={() => setLineItems((prev) => [...prev, newLineItem()])}
              >
                <Ionicons name="add" size={16} color={colors.primary} />
                <Text style={[styles.addItemText, { color: colors.primary }]}>Add Item</Text>
              </Pressable>
            </View>

            {/* ── Totals ── */}
            <View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.totalRow}>
                <Text style={[styles.totalLabel, { color: colors.mutedForeground }]}>Subtotal</Text>
                <Text style={[styles.totalValue, { color: colors.foreground }]}>{fmt(subtotal)}</Text>
              </View>
              <View style={[styles.fieldDivider, { backgroundColor: colors.border }]} />
              <View style={styles.totalRow}>
                <Text style={[styles.totalLabel, { color: colors.mutedForeground }]}>Tax %</Text>
                <TextInput
                  style={[styles.taxInput, { color: colors.foreground, borderColor: colors.border }]}
                  value={taxRate}
                  onChangeText={setTaxRate}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={colors.mutedForeground}
                />
              </View>
              <View style={[styles.fieldDivider, { backgroundColor: colors.border }]} />
              <View style={styles.totalRow}>
                <Text style={[styles.totalLabelBold, { color: colors.foreground }]}>Total</Text>
                <Text style={[styles.totalValueBold, { color: colors.primary }]}>{fmt(total)}</Text>
              </View>
            </View>

            {/* ── Notes ── */}
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>NOTES (OPTIONAL)</Text>
            <View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <TextInput
                style={[styles.notesInput, { color: colors.foreground }]}
                placeholder="e.g. 50% deposit required before work begins. 1-year warranty on all labour."
                placeholderTextColor={colors.mutedForeground}
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>

            {/* ── Validity ── */}
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>VALIDITY PERIOD</Text>
            <View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.border, flexDirection: "row", gap: 8, flexWrap: "wrap" }]}>
              {VALID_DAYS_OPTIONS.map((d) => (
                <Pressable
                  key={d}
                  style={[styles.validChip, { backgroundColor: validDays === d ? colors.primary : colors.muted, borderColor: validDays === d ? colors.primary : colors.border }]}
                  onPress={() => setValidDays(d)}
                >
                  <Text style={[styles.validChipText, { color: validDays === d ? "#fff" : colors.mutedForeground }]}>{d} days</Text>
                </Pressable>
              ))}
            </View>

            {/* ── Duration ── */}
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>ESTIMATED DURATION</Text>
            <View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <TextInput
                style={[styles.durationInput, { color: colors.foreground }]}
                placeholder="e.g. 3 weeks"
                placeholderTextColor={colors.mutedForeground}
                value={duration}
                onChangeText={setDuration}
              />
            </View>

            {/* ── Actions ── */}
            <Pressable
              style={({ pressed }) => [styles.sendBtn, { opacity: pressed ? 0.85 : 1 }]}
              onPress={handleSend}
              disabled={isSending}
            >
              <Ionicons name="send" size={16} color="#fff" />
              <Text style={styles.sendBtnText}>{isSending ? "Sending…" : "Send to Client"}</Text>
            </Pressable>

            <View style={{ height: 40 }} />
          </ScrollView>
        </KeyboardAvoidingView>
      </View>

      {/* Select Client Modal */}
      <Modal visible={showClientPicker} transparent animationType="slide" onRequestClose={() => setShowClientPicker(false)}>
        <Pressable style={styles.pickerOverlay} onPress={() => setShowClientPicker(false)}>
          <View style={[styles.pickerSheet, { backgroundColor: colors.navBackground }]}>
            <View style={styles.pickerHandle} />
            <Text style={[styles.pickerTitle, { color: colors.foreground }]}>Select Client</Text>
            {DEMO_CLIENTS.map((c) => (
              <Pressable
                key={c.email}
                style={[styles.pickerRow, { borderBottomColor: colors.border }]}
                onPress={() => {
                  setClientName(c.name);
                  setClientEmail(c.email);
                  setClientPhone(c.phone);
                  setShowClientPicker(false);
                }}
              >
                <View style={[styles.clientAvatar, { backgroundColor: "#f9731618" }]}>
                  <Text style={styles.clientAvatarText}>{c.name.split(" ").map((n) => n[0]).join("")}</Text>
                </View>
                <View>
                  <Text style={[styles.pickerName, { color: colors.foreground }]}>{c.name}</Text>
                  <Text style={[styles.pickerEmail, { color: colors.mutedForeground }]}>{c.email}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </Modal>
  );
}

function FormField({
  label, value, onChangeText, placeholder, keyboardType, colors, multiline,
}: {
  label: string; value: string; onChangeText: (t: string) => void;
  placeholder: string; keyboardType?: any; colors: any; multiline?: boolean;
}) {
  return (
    <View style={styles.formField}>
      <Text style={[styles.formFieldLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <TextInput
        style={[styles.formFieldInput, { color: colors.foreground }]}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "auto"}
      />
    </View>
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
  aiCard: {
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 14,
    marginBottom: 12,
    gap: 10,
  },
  aiCardHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  aiCardTitle: { fontSize: 15, fontFamily: "Inter_700Bold", fontWeight: "700" },
  aiHint: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  roughNotesInput: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 80,
    lineHeight: 20,
  },
  toggleNotes: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    borderTopWidth: 1,
    paddingTop: 10,
  },
  toggleNotesText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  aiError: { color: "#ef4444", fontSize: 12, fontFamily: "Inter_400Regular" },
  generatingBox: { alignItems: "center", paddingVertical: 8 },
  generatingText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  generateBtn: {
    backgroundColor: "#f97316",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  generateBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_700Bold", fontWeight: "700" },
  aiBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 10,
    marginBottom: 16,
  },
  aiBannerText: { fontSize: 12, fontFamily: "Inter_500Medium", flex: 1 },
  regenerateText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#f59e0b", textDecorationLine: "underline" },
  sectionLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginBottom: 8, marginTop: 8 },
  selectClientBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 8,
    borderStyle: "dashed",
  },
  selectClientText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  formCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 16,
  },
  formField: { gap: 4, paddingVertical: 4 },
  formFieldLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  formFieldInput: { fontSize: 14, fontFamily: "Inter_400Regular", paddingVertical: 2 },
  fieldDivider: { height: 1, marginVertical: 8 },
  summaryInput: { fontSize: 14, fontFamily: "Inter_400Regular", minHeight: 60, lineHeight: 20 },
  charCount: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "right", marginTop: 4 },
  lineItemHeader: { flexDirection: "row", alignItems: "center", paddingBottom: 6, borderBottomWidth: 1, marginBottom: 4, gap: 4 },
  lineItemHeaderText: { fontSize: 10, fontFamily: "Inter_500Medium" },
  lineItemRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, gap: 4 },
  liInput: { fontSize: 13, fontFamily: "Inter_400Regular", paddingVertical: 4 },
  unitPicker: { borderRadius: 6, paddingVertical: 6, alignItems: "center" },
  unitPickerText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  lineTotal: { fontSize: 12, fontFamily: "Inter_500Medium", textAlign: "right" },
  addItemBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    marginTop: 8,
    borderTopWidth: 1,
    justifyContent: "center",
  },
  addItemText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 4 },
  totalLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  totalValue: { fontSize: 14, fontFamily: "Inter_500Medium" },
  totalLabelBold: { fontSize: 16, fontFamily: "Inter_700Bold", fontWeight: "700" },
  totalValueBold: { fontSize: 20, fontFamily: "Inter_700Bold", fontWeight: "700" },
  taxInput: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    width: 60,
    textAlign: "right",
  },
  notesInput: { fontSize: 14, fontFamily: "Inter_400Regular", minHeight: 60, lineHeight: 20 },
  validChip: { borderRadius: 8, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 7 },
  validChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  durationInput: { fontSize: 14, fontFamily: "Inter_400Regular", paddingVertical: 4 },
  sendBtn: {
    backgroundColor: "#f97316",
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
  },
  sendBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold", fontWeight: "700" },
  pickerOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  pickerSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 40 },
  pickerHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: "#334155", alignSelf: "center", marginBottom: 16 },
  pickerTitle: { fontSize: 17, fontFamily: "Inter_700Bold", fontWeight: "700", marginBottom: 16 },
  pickerRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: 1 },
  clientAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  clientAvatarText: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#f97316" },
  pickerName: { fontSize: 15, fontFamily: "Inter_500Medium" },
  pickerEmail: { fontSize: 12, fontFamily: "Inter_400Regular" },
});

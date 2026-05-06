import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useAppData } from "@/context/AppDataContext";
import { apiFetch, safeJson } from "@/lib/api";

const TRADE_CATEGORIES = [
  "Demolition", "Framing", "Plumbing", "Electrical", "HVAC",
  "Roofing", "Insulation", "Drywall", "Finishing", "General",
] as const;
type TradeCategory = typeof TRADE_CATEGORIES[number];

const STAGES = [
  "Pre-Construction", "Foundation", "Framing", "Rough-In",
  "Insulation", "Drywall", "Finishing", "Final Inspections",
] as const;
type Stage = typeof STAGES[number];

interface Contractor {
  id: string;
  fullName: string;
  companyName?: string | null;
  email?: string;
}

interface Props {
  visible: boolean;
  projectId?: string;
  onClose: () => void;
  onCreated?: () => void;
}

interface FormState {
  title: string;
  tradeCategory: TradeCategory | "";
  stage: Stage | "";
  scopeOfWork: string;
  budgetEstimate: string;
  dueDate: string;
  description: string;
}

const INITIAL_FORM: FormState = {
  title: "",
  tradeCategory: "",
  stage: "",
  scopeOfWork: "",
  budgetEstimate: "",
  dueDate: "",
  description: "",
};

export function RFPCreateModal({ visible, projectId: _projectId, onClose, onCreated }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { getUserProjects } = useAppData();

  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [inviteAll, setInviteAll] = useState(false);
  const [selectedContractors, setSelectedContractors] = useState<Set<string>>(new Set());
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [loadingContractors, setLoadingContractors] = useState(false);
  const [contractorSearch, setContractorSearch] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ inviteCount: number } | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const allProjects = user ? getUserProjects(user.id, user.role).filter((p) => p.status !== "completed") : [];

  useEffect(() => {
    if (visible && allProjects.length > 0 && !selectedProjectId) {
      setSelectedProjectId(allProjects[0].id);
    }
  }, [visible]);

  const loadContractors = useCallback(async () => {
    setLoadingContractors(true);
    try {
      const res = await apiFetch("/contractors/available");
      const data = await safeJson<Contractor[]>(res);
      setContractors(data);
    } catch {
      setContractors([]);
    } finally {
      setLoadingContractors(false);
    }
  }, []);

  useEffect(() => {
    if (visible) loadContractors();
  }, [visible, loadContractors]);

  function reset() {
    setForm(INITIAL_FORM);
    setSelectedProjectId(allProjects[0]?.id ?? "");
    setInviteAll(false);
    setSelectedContractors(new Set());
    setContractorSearch("");
    setSubmitting(false);
    setSuccess(null);
    setFocusedField(null);
  }

  function handleClose() {
    reset();
    onClose();
  }

  const isValid =
    form.title.trim() &&
    form.tradeCategory &&
    form.stage &&
    form.scopeOfWork.trim() &&
    form.dueDate &&
    selectedProjectId &&
    (inviteAll || selectedContractors.size > 0);

  async function handleSubmit() {
    if (!isValid || submitting) return;
    setSubmitting(true);
    try {
      const res = await apiFetch("/rfps", {
        method: "POST",
        body: JSON.stringify({
          projectId: selectedProjectId,
          title: form.title.trim(),
          description: form.description.trim(),
          tradeCategory: form.tradeCategory,
          stage: form.stage,
          scopeOfWork: form.scopeOfWork.trim(),
          budgetEstimate: form.budgetEstimate ? parseInt(form.budgetEstimate, 10) : undefined,
          dueDate: form.dueDate,
          inviteAll,
          specificContractorIds: inviteAll ? [] : [...selectedContractors],
        }),
      });
      const data = await safeJson<{ inviteCount: number }>(res);
      if (!res.ok) throw new Error("Failed to create RFP");
      setSuccess({ inviteCount: data.inviteCount });
      onCreated?.();
    } catch {
      // error handled — could show alert
    } finally {
      setSubmitting(false);
    }
  }

  function toggleContractor(id: string) {
    setSelectedContractors((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const filteredContractors = contractors.filter((c) => {
    if (!contractorSearch) return true;
    const q = contractorSearch.toLowerCase();
    return c.fullName.toLowerCase().includes(q) || (c.companyName ?? "").toLowerCase().includes(q);
  });

  const paddingTop = Platform.OS === "web" ? insets.top + 67 : insets.top + 16;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={100}
      >
        <View style={[s.container, { backgroundColor: colors.background }]}>
          {/* Header */}
          <View style={[s.header, { backgroundColor: colors.navBackground, paddingTop: paddingTop + 8 }]}>
            <Pressable onPress={handleClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={colors.mutedForeground} />
            </Pressable>
            <Text style={[s.headerTitle, { color: "#fff" }]}>Post an RFP</Text>
            <View style={{ width: 22 }} />
          </View>

          {success ? (
            /* Success state */
            <View style={s.successContainer}>
              <View style={s.successIcon}>
                <Ionicons name="checkmark-circle" size={64} color="#22c55e" />
              </View>
              <Text style={[s.successTitle, { color: colors.foreground }]}>RFP Posted!</Text>
              <Text style={[s.successSub, { color: colors.mutedForeground }]}>
                {success.inviteCount} contractor{success.inviteCount !== 1 ? "s have" : " has"} been notified.
              </Text>
              <Pressable
                style={({ pressed }) => [s.doneBtn, { opacity: pressed ? 0.85 : 1 }]}
                onPress={handleClose}
              >
                <Text style={s.doneBtnText}>Done</Text>
              </Pressable>
            </View>
          ) : (
            <ScrollView
              style={s.scroll}
              contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + 120 }]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Project selector */}
              {allProjects.length > 1 && (
                <>
                  <Text style={[s.label, { color: colors.mutedForeground }]}>Project</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.pillRow}>
                    {allProjects.map((p) => {
                      const active = selectedProjectId === p.id;
                      return (
                        <Pressable
                          key={p.id}
                          onPress={() => setSelectedProjectId(p.id)}
                          style={[s.pill, {
                            backgroundColor: active ? "#f9731620" : colors.card,
                            borderColor: active ? "#f97316" : colors.border,
                          }]}
                        >
                          <Text style={[s.pillText, { color: active ? "#f97316" : colors.mutedForeground }]}>
                            {p.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </>
              )}

              {/* Title */}
              <Text style={[s.label, { color: colors.mutedForeground }]}>
                RFP Title <Text style={{ color: "#f97316" }}>*</Text>
              </Text>
              <TextInput
                style={[s.input, {
                  backgroundColor: colors.card,
                  color: colors.foreground,
                  borderColor: focusedField === "title" ? "#f97316" : colors.border,
                }]}
                value={form.title}
                onChangeText={(v) => setForm((f) => ({ ...f, title: v }))}
                placeholder="e.g. Demolition Phase 1"
                placeholderTextColor={colors.mutedForeground}
                onFocus={() => setFocusedField("title")}
                onBlur={() => setFocusedField(null)}
              />

              {/* Trade Category */}
              <Text style={[s.label, { color: colors.mutedForeground }]}>
                Trade Category <Text style={{ color: "#f97316" }}>*</Text>
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.pillRow}>
                {TRADE_CATEGORIES.map((cat) => {
                  const active = form.tradeCategory === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setForm((f) => ({ ...f, tradeCategory: cat }))}
                      style={[s.pill, {
                        backgroundColor: active ? "#f9731620" : colors.card,
                        borderColor: active ? "#f97316" : colors.border,
                      }]}
                    >
                      <Text style={[s.pillText, { color: active ? "#f97316" : colors.mutedForeground }]}>
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Stage */}
              <Text style={[s.label, { color: colors.mutedForeground }]}>
                Project Stage <Text style={{ color: "#f97316" }}>*</Text>
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.pillRow}>
                {STAGES.map((st) => {
                  const active = form.stage === st;
                  return (
                    <Pressable
                      key={st}
                      onPress={() => setForm((f) => ({ ...f, stage: st }))}
                      style={[s.pill, {
                        backgroundColor: active ? "#f9731620" : colors.card,
                        borderColor: active ? "#f97316" : colors.border,
                      }]}
                    >
                      <Text style={[s.pillText, { color: active ? "#f97316" : colors.mutedForeground }]}>
                        {st}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Scope of Work */}
              <Text style={[s.label, { color: colors.mutedForeground }]}>
                Scope of Work <Text style={{ color: "#f97316" }}>*</Text>
              </Text>
              <TextInput
                style={[s.textarea, {
                  backgroundColor: colors.card,
                  color: colors.foreground,
                  borderColor: focusedField === "scope" ? "#f97316" : colors.border,
                }]}
                value={form.scopeOfWork}
                onChangeText={(v) => setForm((f) => ({ ...f, scopeOfWork: v }))}
                placeholder="Describe the full scope of work required..."
                placeholderTextColor={colors.mutedForeground}
                multiline
                numberOfLines={5}
                textAlignVertical="top"
                onFocus={() => setFocusedField("scope")}
                onBlur={() => setFocusedField(null)}
              />

              {/* Budget Estimate */}
              <Text style={[s.label, { color: colors.mutedForeground }]}>Budget Estimate (optional)</Text>
              <TextInput
                style={[s.input, {
                  backgroundColor: colors.card,
                  color: colors.foreground,
                  borderColor: focusedField === "budget" ? "#f97316" : colors.border,
                }]}
                value={form.budgetEstimate}
                onChangeText={(v) => setForm((f) => ({ ...f, budgetEstimate: v.replace(/\D/g, "") }))}
                placeholder="e.g. 45000"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="number-pad"
                onFocus={() => setFocusedField("budget")}
                onBlur={() => setFocusedField(null)}
              />

              {/* Response Due Date */}
              <Text style={[s.label, { color: colors.mutedForeground }]}>
                Response Due Date <Text style={{ color: "#f97316" }}>*</Text>
              </Text>
              <TextInput
                style={[s.input, {
                  backgroundColor: colors.card,
                  color: colors.foreground,
                  borderColor: focusedField === "dueDate" ? "#f97316" : colors.border,
                }]}
                value={form.dueDate}
                onChangeText={(v) => setForm((f) => ({ ...f, dueDate: v }))}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numbers-and-punctuation"
                onFocus={() => setFocusedField("dueDate")}
                onBlur={() => setFocusedField(null)}
              />

              {/* Description (optional) */}
              <Text style={[s.label, { color: colors.mutedForeground }]}>Additional Notes (optional)</Text>
              <TextInput
                style={[s.textarea, {
                  backgroundColor: colors.card,
                  color: colors.foreground,
                  borderColor: focusedField === "desc" ? "#f97316" : colors.border,
                }]}
                value={form.description}
                onChangeText={(v) => setForm((f) => ({ ...f, description: v }))}
                placeholder="Any additional context for contractors..."
                placeholderTextColor={colors.mutedForeground}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                onFocus={() => setFocusedField("desc")}
                onBlur={() => setFocusedField(null)}
              />

              {/* Contractor Selection */}
              <View style={[s.sectionHeader, { borderTopColor: colors.border }]}>
                <Text style={[s.sectionTitle, { color: colors.foreground }]}>Contractor Selection</Text>
              </View>

              {/* Toggle */}
              <View style={[s.toggleRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Pressable
                  onPress={() => setInviteAll(false)}
                  style={[s.toggleBtn, !inviteAll && { backgroundColor: "#f9731620" }]}
                >
                  <Text style={[s.toggleText, { color: !inviteAll ? "#f97316" : colors.mutedForeground }]}>
                    Choose Specific
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setInviteAll(true)}
                  style={[s.toggleBtn, inviteAll && { backgroundColor: "#f9731620" }]}
                >
                  <Text style={[s.toggleText, { color: inviteAll ? "#f97316" : colors.mutedForeground }]}>
                    Send to All
                  </Text>
                </Pressable>
              </View>

              {inviteAll ? (
                <View style={[s.inviteAllCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Ionicons name="people-outline" size={20} color="#f97316" />
                  <Text style={[s.inviteAllText, { color: colors.mutedForeground }]}>
                    This RFP will be sent to all {form.tradeCategory || "matching"} contractors on BuildFlow.
                  </Text>
                </View>
              ) : (
                <>
                  {/* Search */}
                  <View style={[s.searchBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Ionicons name="search-outline" size={16} color={colors.mutedForeground} />
                    <TextInput
                      style={[s.searchInput, { color: colors.foreground }]}
                      value={contractorSearch}
                      onChangeText={setContractorSearch}
                      placeholder="Search contractors..."
                      placeholderTextColor={colors.mutedForeground}
                    />
                  </View>

                  {loadingContractors ? (
                    <ActivityIndicator color="#f97316" style={{ marginTop: 16 }} />
                  ) : filteredContractors.length === 0 ? (
                    <Text style={[s.emptyText, { color: colors.mutedForeground }]}>
                      No contractors found
                    </Text>
                  ) : (
                    filteredContractors.map((c) => {
                      const selected = selectedContractors.has(c.id);
                      return (
                        <Pressable
                          key={c.id}
                          onPress={() => toggleContractor(c.id)}
                          style={[s.contractorRow, {
                            backgroundColor: colors.card,
                            borderColor: selected ? "#f97316" : colors.border,
                          }]}
                        >
                          <View style={[s.avatar, { backgroundColor: selected ? "#f97316" : colors.muted }]}>
                            <Text style={[s.avatarText, { color: selected ? "#fff" : colors.mutedForeground }]}>
                              {c.fullName.slice(0, 2).toUpperCase()}
                            </Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[s.contractorName, { color: colors.foreground }]}>{c.fullName}</Text>
                            {c.companyName && (
                              <Text style={[s.contractorCompany, { color: colors.mutedForeground }]}>{c.companyName}</Text>
                            )}
                          </View>
                          <View style={[s.checkbox, {
                            backgroundColor: selected ? "#f97316" : "transparent",
                            borderColor: selected ? "#f97316" : colors.border,
                          }]}>
                            {selected && <Ionicons name="checkmark" size={12} color="#fff" />}
                          </View>
                        </Pressable>
                      );
                    })
                  )}
                </>
              )}

              {/* Submit */}
              <Pressable
                onPress={handleSubmit}
                disabled={!isValid || submitting}
                style={({ pressed }) => [s.submitBtn, {
                  opacity: (!isValid || submitting) ? 0.5 : pressed ? 0.85 : 1,
                }]}
              >
                {submitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={s.submitText}>Post RFP</Text>
                )}
              </Pressable>
            </ScrollView>
          )}
        </View>
      </KeyboardAvoidingView>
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
  headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  scroll: { flex: 1 },
  scrollContent: { padding: 20, gap: 4 },
  label: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.4,
    textTransform: "uppercase",
    marginTop: 16,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  textarea: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    minHeight: 100,
  },
  pillRow: { flexDirection: "row", marginBottom: 4 },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
    marginBottom: 8,
  },
  pillText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  sectionHeader: {
    borderTopWidth: 1,
    marginTop: 24,
    paddingTop: 20,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  toggleRow: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: 10,
    overflow: "hidden",
  },
  toggleBtn: { flex: 1, paddingVertical: 10, alignItems: "center" },
  toggleText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  inviteAllCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    marginTop: 12,
  },
  inviteAllText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 8,
    marginTop: 12,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  contractorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginTop: 8,
  },
  avatar: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  contractorName: { fontSize: 14, fontFamily: "Inter_500Medium" },
  contractorCompany: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: { textAlign: "center", marginTop: 24, fontSize: 14, fontFamily: "Inter_400Regular" },
  submitBtn: {
    backgroundColor: "#f97316",
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 28,
  },
  submitText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
  successContainer: { flex: 1, alignItems: "center", justifyContent: "center", padding: 40 },
  successIcon: { marginBottom: 20 },
  successTitle: { fontSize: 24, fontFamily: "Inter_700Bold", marginBottom: 8 },
  successSub: { fontSize: 15, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  doneBtn: {
    backgroundColor: "#f97316",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 48,
    marginTop: 32,
  },
  doneBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
});

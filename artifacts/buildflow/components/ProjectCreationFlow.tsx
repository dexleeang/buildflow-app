import React, { useState } from "react";
import {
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
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAppData } from "@/context/AppDataContext";

const PROJECT_TYPES = [
  "Residential New Build",
  "Residential Renovation",
  "Commercial Build",
  "Commercial Renovation",
  "Industrial",
  "Multi-Family",
  "Addition / Extension",
  "Other",
];

const STAGES = [
  "Pre-Construction",
  "Foundation",
  "Framing",
  "Rough-In",
  "Insulation",
  "Drywall",
  "Finishing",
  "Final Inspections",
  "Landscaping",
  "Completed",
];

interface Props {
  visible: boolean;
  onClose: () => void;
}

type Step = 1 | 2 | 3;

interface FormState {
  name: string;
  address: string;
  projectType: string;
  squareFootage: string;
  floors: string;
  startDate: string;
  estimatedEndDate: string;
  description: string;
  stage: string;
  clientEmail: string;
  clientName: string;
}

const today = new Date().toISOString().split("T")[0];
const sixMonths = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

const INITIAL_FORM: FormState = {
  name: "",
  address: "",
  projectType: "",
  squareFootage: "",
  floors: "",
  startDate: today,
  estimatedEndDate: sixMonths,
  description: "",
  stage: "Pre-Construction",
  clientEmail: "",
  clientName: "",
};

export function ProjectCreationFlow({ visible, onClose }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { addProject } = useAppData();

  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [inviteEmailFailed, setInviteEmailFailed] = useState(false);
  const [showTypeSheet, setShowTypeSheet] = useState(false);
  const [showStageSheet, setShowStageSheet] = useState(false);
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null);

  function updateForm(key: keyof FormState, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleClose() {
    setStep(1);
    setForm(INITIAL_FORM);
    setInviteCode(null);
    setInviteEmailFailed(false);
    setCreatedProjectId(null);
    onClose();
  }

  function validateStep1() {
    if (!form.name.trim()) { Alert.alert("Required", "Project name is required."); return false; }
    if (!form.address.trim()) { Alert.alert("Required", "Project address is required."); return false; }
    if (!form.startDate) { Alert.alert("Required", "Start date is required."); return false; }
    if (!form.estimatedEndDate) { Alert.alert("Required", "End date is required."); return false; }
    return true;
  }

  async function handleCreateProject() {
    setLoading(true);
    try {
      const project = await addProject({
        name: form.name.trim(),
        address: form.address.trim(),
        projectType: form.projectType || undefined,
        squareFootage: form.squareFootage ? parseInt(form.squareFootage, 10) : undefined,
        floors: form.floors ? parseInt(form.floors, 10) : undefined,
        startDate: form.startDate,
        estimatedEndDate: form.estimatedEndDate,
        description: form.description.trim(),
        stage: form.stage,
        clientEmail: form.clientEmail.trim() || undefined,
        clientName: form.clientName.trim() || undefined,
        status: "planning",
      });

      setCreatedProjectId(project.id);

      if (form.clientEmail.trim()) {
        try {
          const code = await sendClientInvite(project.id, form.clientEmail.trim());
          setInviteCode(code);
          setInviteEmailFailed(false);
        } catch {
          setInviteEmailFailed(true);
          Alert.alert(
            "Project Created",
            "Your project was created successfully!\n\nThe client invite email could not be sent — you can share the invite code manually from the project settings.",
            [{ text: "OK" }],
          );
        }
      }

      setStep(3);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Something went wrong";
      Alert.alert("Error", msg);
    } finally {
      setLoading(false);
    }
  }

  async function sendClientInvite(projectId: string, email: string): Promise<string> {
    const { apiFetch, safeJson } = await import("@/lib/api");
    const res = await apiFetch("/invites", {
      method: "POST",
      body: JSON.stringify({ projectId, role: "client", email }),
    });
    const data = await safeJson<{ code: string }>(res);
    if (!res.ok) throw new Error("Failed to create invite");
    return data.code;
  }

  const paddingTop = Platform.OS === "web" ? insets.top + 67 : insets.top + 16;

  return (
    <>
      <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={100}
        >
          <View style={[styles.container, { backgroundColor: colors.background }]}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: colors.navBackground, paddingTop: paddingTop + 8 }]}>
              <Pressable onPress={handleClose} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.mutedForeground} />
              </Pressable>
              <Text style={[styles.headerTitle, { color: colors.foreground }]}>
                {step === 1 ? "Project Details" : step === 2 ? "Invite Client" : "Project Created!"}
              </Text>
              <View style={{ width: 22 }} />
            </View>

            {/* Step indicator */}
            <View style={[styles.stepBar, { backgroundColor: colors.navBackground }]}>
              {([1, 2, 3] as Step[]).map((s) => (
                <View
                  key={s}
                  style={[
                    styles.stepDot,
                    {
                      backgroundColor: s <= step ? "#f97316" : colors.muted,
                      width: s === step ? 24 : 8,
                    },
                  ]}
                />
              ))}
            </View>

            <ScrollView
              style={styles.scroll}
              contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 120 }]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled
            >
              {/* STEP 1 — Project Details */}
              {step === 1 && (
                <View style={styles.stepContent}>
                  <Text style={[styles.stepTitle, { color: colors.foreground }]}>Tell us about the project</Text>
                  <Text style={[styles.stepSub, { color: colors.mutedForeground }]}>Basic info to get your project started</Text>

                  <FieldLabel label="Project Name" required />
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                    value={form.name}
                    onChangeText={(v) => updateForm("name", v)}
                    placeholder="e.g. Thompson Residence Build"
                    placeholderTextColor={colors.mutedForeground}
                  />

                  <FieldLabel label="Project Address" required />
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                    value={form.address}
                    onChangeText={(v) => updateForm("address", v)}
                    placeholder="123 Main St, Austin TX 78701"
                    placeholderTextColor={colors.mutedForeground}
                  />

                  <FieldLabel label="Project Type" />
                  <Pressable
                    style={[styles.input, styles.selectInput, { backgroundColor: colors.card, borderColor: colors.border }]}
                    onPress={() => setShowTypeSheet(true)}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    <Text style={[styles.selectText, { color: form.projectType ? colors.foreground : colors.mutedForeground }]}>
                      {form.projectType || "Select type…"}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color={colors.mutedForeground} />
                  </Pressable>

                  <View style={styles.row}>
                    <View style={{ flex: 1 }}>
                      <FieldLabel label="Sq. Footage" />
                      <TextInput
                        style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                        value={form.squareFootage}
                        onChangeText={(v) => updateForm("squareFootage", v.replace(/\D/g, ""))}
                        placeholder="2500"
                        placeholderTextColor={colors.mutedForeground}
                        keyboardType="number-pad"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <FieldLabel label="Floors" />
                      <TextInput
                        style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                        value={form.floors}
                        onChangeText={(v) => updateForm("floors", v.replace(/\D/g, ""))}
                        placeholder="2"
                        placeholderTextColor={colors.mutedForeground}
                        keyboardType="number-pad"
                      />
                    </View>
                  </View>

                  <FieldLabel label="Current Stage" />
                  <Pressable
                    style={[styles.input, styles.selectInput, { backgroundColor: colors.card, borderColor: colors.border }]}
                    onPress={() => setShowStageSheet(true)}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    <Text style={[styles.selectText, { color: colors.foreground }]}>
                      {form.stage}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color={colors.mutedForeground} />
                  </Pressable>

                  <View style={styles.row}>
                    <View style={{ flex: 1 }}>
                      <FieldLabel label="Start Date" required />
                      <TextInput
                        style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                        value={form.startDate}
                        onChangeText={(v) => updateForm("startDate", v)}
                        placeholder="YYYY-MM-DD"
                        placeholderTextColor={colors.mutedForeground}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <FieldLabel label="Target End Date" required />
                      <TextInput
                        style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                        value={form.estimatedEndDate}
                        onChangeText={(v) => updateForm("estimatedEndDate", v)}
                        placeholder="YYYY-MM-DD"
                        placeholderTextColor={colors.mutedForeground}
                      />
                    </View>
                  </View>

                  <FieldLabel label="Description" />
                  <TextInput
                    style={[styles.input, styles.textArea, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                    value={form.description}
                    onChangeText={(v) => updateForm("description", v)}
                    placeholder="Brief overview of the project scope…"
                    placeholderTextColor={colors.mutedForeground}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                </View>
              )}

              {/* STEP 2 — Client Invite */}
              {step === 2 && (
                <View style={styles.stepContent}>
                  <Text style={[styles.stepTitle, { color: colors.foreground }]}>Invite your client</Text>
                  <Text style={[styles.stepSub, { color: colors.mutedForeground }]}>
                    Enter their email and we'll send a unique invite code. You can also skip this and invite them later.
                  </Text>

                  <View style={[styles.infoBox, { backgroundColor: colors.card, borderColor: "#f97316" + "40" }]}>
                    <Ionicons name="information-circle-outline" size={18} color="#f97316" />
                    <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
                      Your client will receive an email with a code they enter during signup to auto-join this project.
                    </Text>
                  </View>

                  <FieldLabel label="Client Name" />
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                    value={form.clientName}
                    onChangeText={(v) => updateForm("clientName", v)}
                    placeholder="Jane Thompson"
                    placeholderTextColor={colors.mutedForeground}
                  />

                  <FieldLabel label="Client Email" />
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                    value={form.clientEmail}
                    onChangeText={(v) => updateForm("clientEmail", v)}
                    placeholder="client@email.com"
                    placeholderTextColor={colors.mutedForeground}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />

                  <Text style={[styles.skipHint, { color: colors.mutedForeground }]}>
                    Leave blank to skip — you can invite your client from the project settings later.
                  </Text>
                </View>
              )}

              {/* STEP 3 — Success */}
              {step === 3 && (
                <View style={styles.stepContent}>
                  <View style={styles.successIcon}>
                    <Ionicons name="checkmark-circle" size={72} color="#22c55e" />
                  </View>
                  <Text style={[styles.stepTitle, { color: colors.foreground, textAlign: "center" }]}>
                    Project Created!
                  </Text>
                  <Text style={[styles.stepSub, { color: colors.mutedForeground, textAlign: "center" }]}>
                    {form.name} is ready. Start adding your team, schedule, and documents.
                  </Text>

                  {/* Invite code box — shown when email was sent successfully */}
                  {inviteCode && !inviteEmailFailed && (
                    <View style={[styles.codeBox, { backgroundColor: colors.card, borderColor: "#f97316" + "50" }]}>
                      <Text style={[styles.codeLabel, { color: colors.mutedForeground }]}>CLIENT INVITE CODE</Text>
                      <Text style={styles.codeValue}>{inviteCode}</Text>
                      <Text style={[styles.codeHint, { color: colors.mutedForeground }]}>
                        {form.clientEmail
                          ? `Sent to ${form.clientEmail}. They enter this code during signup.`
                          : "Share this code with your client to let them join."}
                      </Text>
                    </View>
                  )}

                  {/* Invite email failed — show manual sharing guidance */}
                  {inviteEmailFailed && (
                    <View style={[styles.codeBox, { backgroundColor: colors.card, borderColor: "#f59e0b50" }]}>
                      <Ionicons name="mail-unread-outline" size={28} color="#f59e0b" />
                      <Text style={[styles.codeLabel, { color: "#f59e0b" }]}>EMAIL NOT SENT</Text>
                      <Text style={[styles.codeHint, { color: colors.mutedForeground }]}>
                        The invite email could not be sent. You can share the invite code manually from the project settings once the project is open.
                      </Text>
                    </View>
                  )}

                  {/* No email provided */}
                  {!inviteCode && !inviteEmailFailed && form.clientEmail && (
                    <View style={[styles.codeBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <Text style={[styles.codeHint, { color: colors.mutedForeground }]}>
                        Project created. Invite your client from the project settings when ready.
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </ScrollView>

            {/* Footer buttons */}
            <View style={[styles.footer, { borderTopColor: colors.border, paddingBottom: insets.bottom + 16 }]}>
              {step === 1 && (
                <Pressable
                  style={({ pressed }) => [styles.btnPrimary, { opacity: pressed ? 0.85 : 1 }]}
                  onPress={() => { if (validateStep1()) setStep(2); }}
                >
                  <Text style={styles.btnPrimaryText}>Continue</Text>
                  <Ionicons name="arrow-forward" size={16} color="#fff" />
                </Pressable>
              )}
              {step === 2 && (
                <View style={styles.footerRow}>
                  <Pressable
                    style={({ pressed }) => [styles.btnSecondary, { borderColor: colors.border, opacity: pressed ? 0.75 : 1 }]}
                    onPress={() => setStep(1)}
                  >
                    <Ionicons name="arrow-back" size={16} color={colors.mutedForeground} />
                    <Text style={[styles.btnSecondaryText, { color: colors.mutedForeground }]}>Back</Text>
                  </Pressable>
                  <Pressable
                    style={({ pressed }) => [styles.btnPrimary, { flex: 1, opacity: pressed || loading ? 0.85 : 1 }]}
                    onPress={handleCreateProject}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <>
                        <Text style={styles.btnPrimaryText}>Create Project</Text>
                        <Ionicons name="checkmark" size={16} color="#fff" />
                      </>
                    )}
                  </Pressable>
                </View>
              )}
              {step === 3 && (
                <Pressable
                  style={({ pressed }) => [styles.btnPrimary, { opacity: pressed ? 0.85 : 1 }]}
                  onPress={handleClose}
                >
                  <Text style={styles.btnPrimaryText}>View My Projects</Text>
                  <Ionicons name="arrow-forward" size={16} color="#fff" />
                </Pressable>
              )}
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Project Type picker — separated backdrop + sheet so inner taps work correctly */}
      <Modal
        visible={showTypeSheet}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTypeSheet(false)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable style={StyleSheet.absoluteFillObject} onPress={() => setShowTypeSheet(false)} />
          <View style={[styles.sheet, { backgroundColor: colors.navBackground }]}>
            <View style={styles.sheetHandle} />
            <Text style={[styles.sheetTitle, { color: colors.foreground }]}>Project Type</Text>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              {PROJECT_TYPES.map((t) => (
                <Pressable
                  key={t}
                  style={[styles.sheetRow, { borderBottomColor: colors.border }]}
                  onPress={() => { updateForm("projectType", t); setShowTypeSheet(false); }}
                  hitSlop={{ top: 4, bottom: 4 }}
                >
                  <Text style={[styles.sheetRowText, { color: colors.foreground }]}>{t}</Text>
                  {form.projectType === t && <Ionicons name="checkmark" size={18} color="#f97316" />}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Stage picker */}
      <Modal
        visible={showStageSheet}
        transparent
        animationType="slide"
        onRequestClose={() => setShowStageSheet(false)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable style={StyleSheet.absoluteFillObject} onPress={() => setShowStageSheet(false)} />
          <View style={[styles.sheet, { backgroundColor: colors.navBackground }]}>
            <View style={styles.sheetHandle} />
            <Text style={[styles.sheetTitle, { color: colors.foreground }]}>Current Stage</Text>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} nestedScrollEnabled>
              {STAGES.map((s) => (
                <Pressable
                  key={s}
                  style={[styles.sheetRow, { borderBottomColor: colors.border }]}
                  onPress={() => { updateForm("stage", s); setShowStageSheet(false); }}
                  hitSlop={{ top: 4, bottom: 4 }}
                >
                  <Text style={[styles.sheetRowText, { color: colors.foreground }]}>{s}</Text>
                  {form.stage === s && <Ionicons name="checkmark" size={18} color="#f97316" />}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  return (
    <Text style={styles.fieldLabel}>
      {label}
      {required && <Text style={{ color: "#f97316" }}> *</Text>}
    </Text>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerTitle: { fontSize: 17, fontWeight: "700", fontFamily: "Inter_700Bold" },
  stepBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#1e293b",
  },
  stepDot: { height: 8, borderRadius: 4 },
  scroll: { flex: 1 },
  scrollContent: { padding: 20 },
  stepContent: { gap: 4 },
  stepTitle: { fontSize: 22, fontWeight: "700", fontFamily: "Inter_700Bold", marginBottom: 6 },
  stepSub: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20, marginBottom: 20 },
  fieldLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: "#64748b",
    letterSpacing: 0.5,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    marginBottom: 4,
  },
  textArea: { minHeight: 80 },
  selectInput: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  selectText: { fontSize: 15, fontFamily: "Inter_400Regular", flex: 1 },
  row: { flexDirection: "row", gap: 10 },
  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  infoText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  skipHint: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17, marginTop: 8 },
  successIcon: { alignItems: "center", paddingVertical: 32 },
  codeBox: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    gap: 8,
    marginTop: 16,
  },
  codeLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1.5 },
  codeValue: {
    fontSize: 36,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: "#f97316",
    letterSpacing: 6,
  },
  codeHint: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 17 },
  footer: {
    padding: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  footerRow: { flexDirection: "row", gap: 10 },
  btnPrimary: {
    backgroundColor: "#f97316",
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  btnPrimaryText: { color: "#fff", fontSize: 15, fontWeight: "700", fontFamily: "Inter_700Bold" },
  btnSecondary: {
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  btnSecondaryText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  sheetOverlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.5)" },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 32, paddingTop: 12, maxHeight: "70%" },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: "#475569", alignSelf: "center", marginBottom: 16 },
  sheetTitle: { fontSize: 16, fontWeight: "600", fontFamily: "Inter_600SemiBold", paddingHorizontal: 20, marginBottom: 8 },
  sheetRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetRowText: { fontSize: 15, fontFamily: "Inter_400Regular" },
});

import React, { useCallback, useEffect, useState } from "react";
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
import { useAuth } from "@/context/AuthContext";
import { useSubscription } from "@/context/SubscriptionContext";
import { PaywallModal } from "@/components/PaywallModal";
import { apiFetch, safeJson } from "@/lib/api";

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

type Step = 1 | 2 | 3 | 4;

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

interface ContractorRow {
  id: string;
  fullName: string;
  email: string;
  companyName?: string | null;
  workedWithBuilder: boolean;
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
  const { user } = useAuth();
  const { subscription } = useSubscription();
  const [blockedByPaywall, setBlockedByPaywall] = useState(false);

  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [inviteEmailFailed, setInviteEmailFailed] = useState(false);
  const [showTypeSheet, setShowTypeSheet] = useState(false);
  const [showStageSheet, setShowStageSheet] = useState(false);
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null);

  // Step 3 — contractor selection
  const [contractors, setContractors] = useState<ContractorRow[]>([]);
  const [contractorSearch, setContractorSearch] = useState("");
  const [selectedContractors, setSelectedContractors] = useState<Set<string>>(new Set());
  const [pendingEmails, setPendingEmails] = useState<string[]>([]);
  const [emailInput, setEmailInput] = useState("");
  const [contractorLoading, setContractorLoading] = useState(false);
  const [invitingContractors, setInvitingContractors] = useState(false);

  const loadContractors = useCallback(async () => {
    setContractorLoading(true);
    try {
      const res = await apiFetch("/contractors/available");
      const data = await safeJson<ContractorRow[]>(res);
      setContractors(data);
    } catch {
      setContractors([]);
    } finally {
      setContractorLoading(false);
    }
  }, []);

  useEffect(() => {
    if (step === 3) loadContractors();
  }, [step, loadContractors]);

  useEffect(() => {
    if (visible && subscription !== null && subscription.status !== "active") {
      setBlockedByPaywall(true);
    } else if (!visible) {
      setBlockedByPaywall(false);
    }
  }, [visible, subscription?.status]);

  function updateForm(key: keyof FormState, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleClose() {
    setStep(1);
    setForm(INITIAL_FORM);
    setInviteCode(null);
    setInviteEmailFailed(false);
    setCreatedProjectId(null);
    setContractors([]);
    setContractorSearch("");
    setSelectedContractors(new Set());
    setPendingEmails([]);
    setEmailInput("");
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
    const res = await apiFetch("/invites", {
      method: "POST",
      body: JSON.stringify({ projectId, role: "client", email }),
    });
    const data = await safeJson<{ code: string }>(res);
    if (!res.ok) throw new Error("Failed to create invite");
    return data.code;
  }

  function toggleContractor(id: string) {
    setSelectedContractors((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function addPendingEmail() {
    const email = emailInput.trim().toLowerCase();
    if (!email || pendingEmails.includes(email)) { setEmailInput(""); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      Alert.alert("Invalid email", "Please enter a valid email address.");
      return;
    }
    setPendingEmails((prev) => [...prev, email]);
    setEmailInput("");
  }

  function removePendingEmail(email: string) {
    setPendingEmails((prev) => prev.filter((e) => e !== email));
  }

  async function handleInviteAndContinue() {
    if (selectedContractors.size === 0 && pendingEmails.length === 0) {
      setStep(4);
      return;
    }
    if (!createdProjectId) { setStep(4); return; }
    setInvitingContractors(true);
    try {
      const invitePromises: Promise<unknown>[] = [];

      for (const contractorId of selectedContractors) {
        const contractor = contractors.find((c) => c.id === contractorId);
        invitePromises.push(
          apiFetch("/invites", {
            method: "POST",
            body: JSON.stringify({
              projectId: createdProjectId,
              role: "contractor",
              email: contractor?.email,
            }),
          }).catch(() => null),
        );
      }

      for (const email of pendingEmails) {
        invitePromises.push(
          apiFetch("/invites", {
            method: "POST",
            body: JSON.stringify({ projectId: createdProjectId, role: "contractor", email }),
          }).catch(() => null),
        );
      }

      await Promise.all(invitePromises);
    } catch {
      // non-fatal
    } finally {
      setInvitingContractors(false);
      setStep(4);
    }
  }

  const paddingTop = Platform.OS === "web" ? insets.top + 67 : insets.top + 16;

  const stepTitles: Record<Step, string> = {
    1: "Project Details",
    2: "Invite Client",
    3: "Add your team",
    4: "Project Created!",
  };

  const filteredContractors = contractors
    .filter((c) => {
      const q = contractorSearch.toLowerCase();
      return !q || c.fullName.toLowerCase().includes(q) || (c.companyName ?? "").toLowerCase().includes(q);
    })
    .sort((a, b) => (b.workedWithBuilder ? 1 : 0) - (a.workedWithBuilder ? 1 : 0));

  return (
    <>
      <PaywallModal
        visible={visible && blockedByPaywall}
        onClose={() => { setBlockedByPaywall(false); onClose(); }}
        onSubscribed={() => setBlockedByPaywall(false)}
        variant={user?.role === "contractor" ? "contractor" : "builder"}
      />
      <Modal visible={visible && !blockedByPaywall} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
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
                {stepTitles[step]}
              </Text>
              <View style={{ width: 22 }} />
            </View>

            {/* Step indicator — 4 dots */}
            <View style={[styles.stepBar, { backgroundColor: colors.navBackground }]}>
              {([1, 2, 3, 4] as Step[]).map((s) => (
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

              {/* STEP 3 — Add Contractors */}
              {step === 3 && (
                <View style={styles.stepContent}>
                  <Text style={[styles.stepTitle, { color: colors.foreground }]}>Add your team</Text>
                  <Text style={[styles.stepSub, { color: colors.mutedForeground }]}>
                    Invite contractors to this project
                  </Text>

                  {/* Search */}
                  <View style={[styles.searchRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                    <Ionicons name="search-outline" size={16} color={colors.mutedForeground} />
                    <TextInput
                      style={[styles.searchInput, { color: colors.foreground }]}
                      value={contractorSearch}
                      onChangeText={setContractorSearch}
                      placeholder="Search by name or company…"
                      placeholderTextColor={colors.mutedForeground}
                    />
                  </View>

                  {/* Contractor list */}
                  {contractorLoading ? (
                    <ActivityIndicator color="#f97316" style={{ marginVertical: 20 }} />
                  ) : filteredContractors.length === 0 ? (
                    <Text style={[styles.emptyHint, { color: colors.mutedForeground }]}>
                      {contractorSearch ? "No contractors match your search." : "No contractors found in the system yet."}
                    </Text>
                  ) : (
                    filteredContractors.map((c) => {
                      const selected = selectedContractors.has(c.id);
                      return (
                        <Pressable
                          key={c.id}
                          onPress={() => toggleContractor(c.id)}
                          style={({ pressed }) => [
                            styles.contractorRow,
                            {
                              backgroundColor: selected ? "#f9731610" : colors.card,
                              borderColor: selected ? "#f97316" : colors.border,
                              opacity: pressed ? 0.85 : 1,
                            },
                          ]}
                        >
                          <View style={[styles.avatar, { backgroundColor: selected ? "#f97316" : colors.muted }]}>
                            <Text style={[styles.avatarText, { color: selected ? "#fff" : colors.mutedForeground }]}>
                              {c.fullName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                            </Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <View style={styles.contractorNameRow}>
                              <Text style={[styles.contractorName, { color: colors.foreground }]}>{c.fullName}</Text>
                              {c.workedWithBuilder && (
                                <View style={styles.workedPill}>
                                  <Text style={styles.workedPillText}>Worked with you</Text>
                                </View>
                              )}
                            </View>
                            {c.companyName ? (
                              <Text style={[styles.contractorCompany, { color: colors.mutedForeground }]}>{c.companyName}</Text>
                            ) : null}
                          </View>
                          <View style={[
                            styles.checkbox,
                            {
                              backgroundColor: selected ? "#f97316" : "transparent",
                              borderColor: selected ? "#f97316" : colors.border,
                            },
                          ]}>
                            {selected && <Ionicons name="checkmark" size={13} color="#fff" />}
                          </View>
                        </Pressable>
                      );
                    })
                  )}

                  {/* Add by email */}
                  <Text style={[styles.fieldLabel, { color: colors.mutedForeground, marginTop: 16 }]}>
                    Add by email
                  </Text>
                  <Text style={[styles.skipHint, { color: colors.mutedForeground, marginTop: 0, marginBottom: 8 }]}>
                    Invite a contractor not yet in the system
                  </Text>
                  <View style={styles.emailRow}>
                    <TextInput
                      style={[styles.emailInput, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                      value={emailInput}
                      onChangeText={setEmailInput}
                      placeholder="contractor@company.com"
                      placeholderTextColor={colors.mutedForeground}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      onSubmitEditing={addPendingEmail}
                      returnKeyType="done"
                    />
                    <Pressable
                      onPress={addPendingEmail}
                      style={({ pressed }) => [styles.addEmailBtn, { opacity: pressed ? 0.8 : 1 }]}
                    >
                      <Text style={styles.addEmailBtnText}>Add</Text>
                    </Pressable>
                  </View>

                  {/* Pending email pills */}
                  {pendingEmails.length > 0 && (
                    <View style={styles.pillsRow}>
                      {pendingEmails.map((email) => (
                        <View key={email} style={[styles.pill, { backgroundColor: colors.card, borderColor: colors.border }]}>
                          <Text style={[styles.pillText, { color: colors.foreground }]} numberOfLines={1}>{email}</Text>
                          <Pressable onPress={() => removePendingEmail(email)} hitSlop={6}>
                            <Ionicons name="close-circle" size={15} color={colors.mutedForeground} />
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              )}

              {/* STEP 4 — Success */}
              {step === 4 && (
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

                  {inviteEmailFailed && (
                    <View style={[styles.codeBox, { backgroundColor: colors.card, borderColor: "#f59e0b50" }]}>
                      <Ionicons name="mail-unread-outline" size={28} color="#f59e0b" />
                      <Text style={[styles.codeLabel, { color: "#f59e0b" }]}>EMAIL NOT SENT</Text>
                      <Text style={[styles.codeHint, { color: colors.mutedForeground }]}>
                        The invite email could not be sent. You can share the invite code manually from the project settings once the project is open.
                      </Text>
                    </View>
                  )}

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
                <View style={styles.footerRow}>
                  <Pressable
                    style={({ pressed }) => [styles.btnSecondary, { borderColor: colors.border, opacity: pressed ? 0.75 : 1 }]}
                    onPress={() => setStep(4)}
                    disabled={invitingContractors}
                  >
                    <Text style={[styles.btnSecondaryText, { color: colors.mutedForeground }]}>Skip for now</Text>
                  </Pressable>
                  <Pressable
                    style={({ pressed }) => [styles.btnPrimary, { flex: 1, opacity: pressed || invitingContractors ? 0.85 : 1 }]}
                    onPress={handleInviteAndContinue}
                    disabled={invitingContractors}
                  >
                    {invitingContractors ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <>
                        <Text style={styles.btnPrimaryText}>
                          {selectedContractors.size + pendingEmails.length > 0
                            ? `Add & Continue (${selectedContractors.size + pendingEmails.length})`
                            : "Add & Continue"}
                        </Text>
                        <Ionicons name="arrow-forward" size={16} color="#fff" />
                      </>
                    )}
                  </Pressable>
                </View>
              )}
              {step === 4 && (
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

      {/* Project Type picker */}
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
    paddingBottom: 16,
  },
  stepDot: { height: 8, borderRadius: 4 },
  scroll: { flex: 1 },
  scrollContent: { padding: 20 },
  stepContent: { gap: 4 },
  stepTitle: { fontSize: 20, fontFamily: "Inter_700Bold", marginBottom: 4 },
  stepSub: { fontSize: 14, fontFamily: "Inter_400Regular", marginBottom: 16, lineHeight: 20 },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#94a3b8", marginBottom: 6, marginTop: 8 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    marginBottom: 4,
  },
  textArea: { minHeight: 80, textAlignVertical: "top" },
  selectInput: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  selectText: { fontSize: 15, fontFamily: "Inter_400Regular", flex: 1 },
  row: { flexDirection: "row", gap: 12 },
  infoBox: { flexDirection: "row", gap: 10, alignItems: "flex-start", borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 12 },
  infoText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  skipHint: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 4, marginBottom: 16 },
  footer: { borderTopWidth: 1, padding: 16 },
  footerRow: { flexDirection: "row", gap: 10 },
  btnPrimary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#f97316",
    borderRadius: 12,
    paddingVertical: 14,
  },
  btnPrimaryText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  btnSecondary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  btnSecondaryText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  successIcon: { alignItems: "center", marginBottom: 12, marginTop: 20 },
  codeBox: { borderWidth: 1, borderRadius: 12, padding: 16, gap: 8, marginTop: 16, alignItems: "center" },
  codeLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  codeValue: { fontSize: 28, fontFamily: "Inter_700Bold", color: "#f97316", letterSpacing: 4 },
  codeHint: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center" },
  sheetOverlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: "60%" },
  sheetHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: "#94a3b8", alignSelf: "center", marginBottom: 16 },
  sheetTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 12 },
  sheetRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, borderBottomWidth: 1 },
  sheetRowText: { fontSize: 15, fontFamily: "Inter_400Regular" },
  // Step 3 — contractor styles
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  emptyHint: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", marginVertical: 20 },
  contractorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  contractorNameRow: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  contractorName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  contractorCompany: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  workedPill: {
    backgroundColor: "#22c55e20",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: "#22c55e",
  },
  workedPillText: { fontSize: 10, color: "#22c55e", fontFamily: "Inter_600SemiBold" },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  emailRow: { flexDirection: "row", gap: 8, marginBottom: 8 },
  emailInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  addEmailBtn: {
    backgroundColor: "#f97316",
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  addEmailBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  pillsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    maxWidth: 220,
  },
  pillText: { fontSize: 12, fontFamily: "Inter_400Regular", flexShrink: 1 },
});

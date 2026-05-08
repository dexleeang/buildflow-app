import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { apiFetch } from "@/lib/api";

type Priority = "low" | "normal" | "high" | "urgent";

const PRIORITIES: { key: Priority; label: string; color: string }[] = [
  { key: "low", label: "Low", color: "#94a3b8" },
  { key: "normal", label: "Normal", color: "#64748b" },
  { key: "high", label: "High", color: "#f59e0b" },
  { key: "urgent", label: "Urgent", color: "#ef4444" },
];

interface ProjectMember {
  id: string;
  name: string;
  role: string;
}

interface AddTodoModalProps {
  visible: boolean;
  projectId: string;
  projectMembers: ProjectMember[];
  onClose: () => void;
  onCreated: () => void;
}

export function AddTodoModal({ visible, projectId, projectMembers, onClose, onCreated }: AddTodoModalProps) {
  const colors = useColors();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<Priority>("normal");
  const [assignedTo, setAssignedTo] = useState<string[]>([]);
  const [assignedToNames, setAssignedToNames] = useState<string[]>([]);
  const [checklistItems, setChecklistItems] = useState<string[]>([]);
  const [newCheckItem, setNewCheckItem] = useState("");
  const [saving, setSaving] = useState(false);

  const toggleAssignee = (member: ProjectMember) => {
    if (assignedTo.includes(member.id)) {
      setAssignedTo(assignedTo.filter((id) => id !== member.id));
      setAssignedToNames(assignedToNames.filter((_, i) => assignedTo[i] !== member.id));
    } else {
      setAssignedTo([...assignedTo, member.id]);
      setAssignedToNames([...assignedToNames, member.name]);
    }
  };

  const addCheckItem = () => {
    if (newCheckItem.trim()) {
      setChecklistItems([...checklistItems, newCheckItem.trim()]);
      setNewCheckItem("");
    }
  };

  const removeCheckItem = (i: number) => {
    setChecklistItems(checklistItems.filter((_, idx) => idx !== i));
  };

  const reset = () => {
    setTitle(""); setDescription(""); setDueDate(""); setPriority("normal");
    setAssignedTo([]); setAssignedToNames([]); setChecklistItems([]); setNewCheckItem("");
  };

  const handleSubmit = async () => {
    if (!title.trim()) { Alert.alert("Title required"); return; }
    setSaving(true);
    try {
      const res = await apiFetch("/todos", {
        method: "POST",
        body: JSON.stringify({
          projectId,
          title: title.trim(),
          description: description.trim() || undefined,
          dueDate: dueDate.trim() || undefined,
          priority,
          assignedTo,
          assignedToNames,
          checklistItems: checklistItems.map((label) => ({ label })),
        }),
      });
      if (res.ok) {
        reset(); onCreated(); onClose();
      } else {
        const err = (await res.json()) as { error?: string };
        Alert.alert("Error", err.error ?? "Failed to create task");
      }
    } catch {
      Alert.alert("Error", "Failed to create task");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[s.container, { backgroundColor: colors.background }]}>
        <View style={[s.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => { reset(); onClose(); }}>
            <Text style={[s.cancel, { color: colors.mutedForeground }]}>Cancel</Text>
          </TouchableOpacity>
          <Text style={[s.headerTitle, { color: colors.foreground }]}>New To-Do</Text>
          <TouchableOpacity onPress={handleSubmit} disabled={saving}>
            <Text style={[s.save, { color: saving ? colors.mutedForeground : colors.primary }]}>
              {saving ? "Saving…" : "Save"}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
          <Text style={[s.fieldLabel, { color: colors.mutedForeground }]}>TITLE</Text>
          <TextInput
            style={[s.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
            placeholder="Task title"
            placeholderTextColor={colors.mutedForeground}
            value={title}
            onChangeText={setTitle}
          />

          <Text style={[s.fieldLabel, { color: colors.mutedForeground }]}>DESCRIPTION (optional)</Text>
          <TextInput
            style={[s.input, s.textArea, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
            placeholder="Add details…"
            placeholderTextColor={colors.mutedForeground}
            value={description}
            onChangeText={setDescription}
            multiline
          />

          <Text style={[s.fieldLabel, { color: colors.mutedForeground }]}>DUE DATE (YYYY-MM-DD, optional)</Text>
          <TextInput
            style={[s.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
            placeholder="2025-06-15"
            placeholderTextColor={colors.mutedForeground}
            value={dueDate}
            onChangeText={setDueDate}
          />

          <Text style={[s.fieldLabel, { color: colors.mutedForeground }]}>PRIORITY</Text>
          <View style={s.priorityRow}>
            {PRIORITIES.map((p) => (
              <TouchableOpacity
                key={p.key}
                onPress={() => setPriority(p.key)}
                style={[s.priorityChip, { borderColor: priority === p.key ? p.color : colors.border, backgroundColor: priority === p.key ? `${p.color}22` : colors.card }]}
              >
                <View style={[s.priorityDot, { backgroundColor: p.color }]} />
                <Text style={[s.priorityText, { color: priority === p.key ? p.color : colors.foreground }]}>{p.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {projectMembers.length > 0 && (
            <>
              <Text style={[s.fieldLabel, { color: colors.mutedForeground }]}>ASSIGN TO</Text>
              {projectMembers.map((m) => (
                <TouchableOpacity
                  key={m.id}
                  style={[s.memberRow, { backgroundColor: colors.card, borderColor: assignedTo.includes(m.id) ? colors.primary : colors.border }]}
                  onPress={() => toggleAssignee(m)}
                >
                  <View style={[s.memberAvatar, { backgroundColor: m.role === "builder" ? "#1e3a5f" : m.role === "contractor" ? "#0ea5e9" : "#f97316" }]}>
                    <Text style={s.memberAvatarText}>{m.name.slice(0, 2).toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.memberName, { color: colors.foreground }]}>{m.name}</Text>
                    <Text style={[s.memberRole, { color: colors.mutedForeground }]}>{m.role}</Text>
                  </View>
                  {assignedTo.includes(m.id) && <Ionicons name="checkmark-circle" size={20} color={colors.primary} />}
                </TouchableOpacity>
              ))}
            </>
          )}

          <Text style={[s.fieldLabel, { color: colors.mutedForeground }]}>CHECKLIST (optional)</Text>
          {checklistItems.map((item, i) => (
            <View key={i} style={[s.checkItem, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name="square-outline" size={16} color={colors.mutedForeground} />
              <Text style={[s.checkItemText, { color: colors.foreground }]} numberOfLines={1}>{item}</Text>
              <TouchableOpacity onPress={() => removeCheckItem(i)}>
                <Ionicons name="close-circle-outline" size={16} color="#ef4444" />
              </TouchableOpacity>
            </View>
          ))}
          <View style={[s.checkInputRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <TextInput
              style={[s.checkInput, { color: colors.foreground }]}
              placeholder="Add checklist item…"
              placeholderTextColor={colors.mutedForeground}
              value={newCheckItem}
              onChangeText={setNewCheckItem}
              onSubmitEditing={addCheckItem}
              returnKeyType="done"
            />
            <TouchableOpacity onPress={addCheckItem}>
              <Ionicons name="add-circle" size={22} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1,
    paddingTop: Platform.OS === "ios" ? 56 : 14,
  },
  cancel: { fontSize: 16, fontFamily: "Inter_400Regular" },
  headerTitle: { fontSize: 16, fontFamily: "Inter_700Bold", fontWeight: "700" },
  save: { fontSize: 16, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  body: { padding: 16, gap: 6, paddingBottom: 60 },
  fieldLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginTop: 14, marginBottom: 6 },
  input: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontFamily: "Inter_400Regular" },
  textArea: { minHeight: 72, textAlignVertical: "top" },
  priorityRow: { flexDirection: "row", gap: 8 },
  priorityChip: { flex: 1, flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1.5 },
  priorityDot: { width: 8, height: 8, borderRadius: 4 },
  priorityText: { fontSize: 12, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  memberRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 10, borderWidth: 1, marginBottom: 8 },
  memberAvatar: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  memberAvatarText: { color: "#fff", fontSize: 12, fontFamily: "Inter_700Bold", fontWeight: "700" },
  memberName: { fontSize: 14, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  memberRole: { fontSize: 11, fontFamily: "Inter_400Regular", textTransform: "capitalize" },
  checkItem: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 8, borderWidth: 1, marginBottom: 6 },
  checkItemText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular" },
  checkInputRow: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 8, borderWidth: 1 },
  checkInput: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular" },
});

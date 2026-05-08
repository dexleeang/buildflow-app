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

const CATEGORIES = [
  "Structural", "Roofing", "Plumbing", "Electrical",
  "HVAC", "Appliances", "Finishes", "Other",
];

interface AddWarrantyModalProps {
  visible: boolean;
  projectId: string;
  onClose: () => void;
  onCreated: () => void;
}

export function AddWarrantyModal({ visible, projectId, onClose, onCreated }: AddWarrantyModalProps) {
  const colors = useColors();
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [warrantyProvider, setWarrantyProvider] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setCategory(CATEGORIES[0]);
    setTitle(""); setDescription(""); setStartDate(""); setEndDate(""); setWarrantyProvider(""); setContactInfo("");
  };

  const handleSubmit = async () => {
    if (!title.trim()) { Alert.alert("Title required"); return; }
    if (!description.trim()) { Alert.alert("Description required"); return; }
    if (!startDate.trim()) { Alert.alert("Start date required (YYYY-MM-DD)"); return; }
    if (!endDate.trim()) { Alert.alert("End date required (YYYY-MM-DD)"); return; }

    setSaving(true);
    try {
      const res = await apiFetch("/warranties", {
        method: "POST",
        body: JSON.stringify({
          projectId,
          title: title.trim(),
          description: description.trim(),
          category,
          startDate: startDate.trim(),
          endDate: endDate.trim(),
          warrantyProvider: warrantyProvider.trim() || undefined,
          contactInfo: contactInfo.trim() || undefined,
        }),
      });
      if (res.ok) {
        reset(); onCreated(); onClose();
      } else {
        const e = (await res.json()) as { error?: string };
        Alert.alert("Error", e.error ?? "Failed to create warranty");
      }
    } catch {
      Alert.alert("Error", "Failed to create warranty");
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
          <Text style={[s.headerTitle, { color: colors.foreground }]}>Add Warranty</Text>
          <TouchableOpacity onPress={handleSubmit} disabled={saving}>
            <Text style={[s.save, { color: saving ? colors.mutedForeground : colors.primary }]}>
              {saving ? "Saving…" : "Save"}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
          <Text style={[s.label, { color: colors.mutedForeground }]}>CATEGORY</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.catScroll}>
            {CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => setCategory(c)}
                style={[s.catChip, {
                  backgroundColor: category === c ? colors.primary : colors.card,
                  borderColor: category === c ? colors.primary : colors.border,
                }]}
              >
                <Text style={[s.catChipText, { color: category === c ? "#fff" : colors.foreground }]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={[s.label, { color: colors.mutedForeground }]}>TITLE</Text>
          <TextInput
            style={[s.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
            placeholder="e.g. Roof 10-Year Warranty"
            placeholderTextColor={colors.mutedForeground}
            value={title}
            onChangeText={setTitle}
          />

          <Text style={[s.label, { color: colors.mutedForeground }]}>DESCRIPTION</Text>
          <TextInput
            style={[s.input, s.textArea, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
            placeholder="What does this warranty cover?"
            placeholderTextColor={colors.mutedForeground}
            value={description}
            onChangeText={setDescription}
            multiline
          />

          <Text style={[s.label, { color: colors.mutedForeground }]}>START DATE (YYYY-MM-DD)</Text>
          <TextInput
            style={[s.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
            placeholder="2025-01-01"
            placeholderTextColor={colors.mutedForeground}
            value={startDate}
            onChangeText={setStartDate}
          />

          <Text style={[s.label, { color: colors.mutedForeground }]}>END DATE (YYYY-MM-DD)</Text>
          <TextInput
            style={[s.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
            placeholder="2035-01-01"
            placeholderTextColor={colors.mutedForeground}
            value={endDate}
            onChangeText={setEndDate}
          />

          <Text style={[s.label, { color: colors.mutedForeground }]}>WARRANTY PROVIDER (optional)</Text>
          <TextInput
            style={[s.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
            placeholder="e.g. CertainTeed, Carrier, etc."
            placeholderTextColor={colors.mutedForeground}
            value={warrantyProvider}
            onChangeText={setWarrantyProvider}
          />

          <Text style={[s.label, { color: colors.mutedForeground }]}>CONTACT INFO (optional)</Text>
          <TextInput
            style={[s.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
            placeholder="Phone, email, or website"
            placeholderTextColor={colors.mutedForeground}
            value={contactInfo}
            onChangeText={setContactInfo}
          />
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
  label: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginTop: 14, marginBottom: 6 },
  catScroll: { marginBottom: 4 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, marginRight: 8 },
  catChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  input: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontFamily: "Inter_400Regular" },
  textArea: { minHeight: 72, textAlignVertical: "top" },
});

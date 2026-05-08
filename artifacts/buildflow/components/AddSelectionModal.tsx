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
  "Flooring", "Countertops", "Cabinets", "Fixtures", "Paint",
  "Tile", "Appliances", "Lighting", "Hardware", "Other",
];

interface Option {
  label: string;
  description: string;
  priceImpact: string;
  imageUrl: string;
}

interface AddSelectionModalProps {
  visible: boolean;
  projectId: string;
  onClose: () => void;
  onCreated: () => void;
}

export function AddSelectionModal({ visible, projectId, onClose, onCreated }: AddSelectionModalProps) {
  const colors = useColors();
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [options, setOptions] = useState<Option[]>([
    { label: "", description: "", priceImpact: "", imageUrl: "" },
    { label: "", description: "", priceImpact: "", imageUrl: "" },
  ]);
  const [saving, setSaving] = useState(false);

  const addOption = () => {
    setOptions([...options, { label: "", description: "", priceImpact: "", imageUrl: "" }]);
  };

  const removeOption = (i: number) => {
    if (options.length <= 2) { Alert.alert("Minimum 2 options required"); return; }
    setOptions(options.filter((_, idx) => idx !== i));
  };

  const updateOption = (i: number, field: keyof Option, val: string) => {
    setOptions(options.map((o, idx) => idx === i ? { ...o, [field]: val } : o));
  };

  const handleSubmit = async () => {
    if (!title.trim()) { Alert.alert("Title required"); return; }
    const validOptions = options.filter((o) => o.label.trim());
    if (validOptions.length < 2) { Alert.alert("At least 2 options with labels are required"); return; }

    setSaving(true);
    try {
      const body = {
        projectId,
        category,
        title: title.trim(),
        description: description.trim() || undefined,
        deadline: deadline.trim() || undefined,
        options: validOptions.map((o) => ({
          label: o.label.trim(),
          description: o.description.trim() || undefined,
          priceImpact: o.priceImpact ? parseFloat(o.priceImpact) : 0,
          imageUrl: o.imageUrl.trim() || undefined,
        })),
      };

      const res = await apiFetch("/selections", {
        method: "POST",
        body: JSON.stringify(body),
      });

      if (res.ok) {
        setTitle(""); setDescription(""); setDeadline("");
        setOptions([{ label: "", description: "", priceImpact: "", imageUrl: "" }, { label: "", description: "", priceImpact: "", imageUrl: "" }]);
        onCreated();
        onClose();
      } else {
        const err = (await res.json()) as { error?: string };
        Alert.alert("Error", err.error ?? "Failed to create selection");
      }
    } catch {
      Alert.alert("Error", "Failed to create selection");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[s.container, { backgroundColor: colors.background }]}>
        <View style={[s.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={onClose}>
            <Text style={[s.cancel, { color: colors.mutedForeground }]}>Cancel</Text>
          </TouchableOpacity>
          <Text style={[s.headerTitle, { color: colors.foreground }]}>New Selection</Text>
          <TouchableOpacity onPress={handleSubmit} disabled={saving}>
            <Text style={[s.save, { color: saving ? colors.mutedForeground : colors.primary }]}>
              {saving ? "Saving…" : "Save"}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
          {/* Category */}
          <Text style={[s.label, { color: colors.mutedForeground }]}>CATEGORY</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.catScroll}>
            {CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => setCategory(c)}
                style={[s.catChip, { backgroundColor: category === c ? colors.primary : colors.card, borderColor: category === c ? colors.primary : colors.border }]}
              >
                <Text style={[s.catChipText, { color: category === c ? "#fff" : colors.foreground }]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Title */}
          <Text style={[s.label, { color: colors.mutedForeground }]}>TITLE</Text>
          <TextInput
            style={[s.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
            placeholder="e.g. Kitchen Countertop"
            placeholderTextColor={colors.mutedForeground}
            value={title}
            onChangeText={setTitle}
          />

          {/* Description */}
          <Text style={[s.label, { color: colors.mutedForeground }]}>DESCRIPTION (optional)</Text>
          <TextInput
            style={[s.input, s.textArea, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
            placeholder="Add details about what the client is choosing…"
            placeholderTextColor={colors.mutedForeground}
            value={description}
            onChangeText={setDescription}
            multiline
          />

          {/* Deadline */}
          <Text style={[s.label, { color: colors.mutedForeground }]}>DEADLINE (optional, YYYY-MM-DD)</Text>
          <TextInput
            style={[s.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
            placeholder="2025-06-15"
            placeholderTextColor={colors.mutedForeground}
            value={deadline}
            onChangeText={setDeadline}
          />

          {/* Options */}
          <Text style={[s.label, { color: colors.mutedForeground }]}>OPTIONS (minimum 2)</Text>
          {options.map((opt, i) => (
            <View key={i} style={[s.optionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={s.optionHeader}>
                <Text style={[s.optionNum, { color: colors.primary }]}>Option {i + 1}</Text>
                <TouchableOpacity onPress={() => removeOption(i)}>
                  <Ionicons name="trash-outline" size={16} color="#ef4444" />
                </TouchableOpacity>
              </View>
              <TextInput
                style={[s.optInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                placeholder="Label (e.g. Quartz White)"
                placeholderTextColor={colors.mutedForeground}
                value={opt.label}
                onChangeText={(v) => updateOption(i, "label", v)}
              />
              <TextInput
                style={[s.optInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                placeholder="Description (optional)"
                placeholderTextColor={colors.mutedForeground}
                value={opt.description}
                onChangeText={(v) => updateOption(i, "description", v)}
              />
              <TextInput
                style={[s.optInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
                placeholder="Price impact in $ (e.g. 1200 or -500)"
                placeholderTextColor={colors.mutedForeground}
                value={opt.priceImpact}
                onChangeText={(v) => updateOption(i, "priceImpact", v)}
                keyboardType="numeric"
              />
            </View>
          ))}

          <TouchableOpacity
            style={[s.addOptBtn, { borderColor: colors.border }]}
            onPress={addOption}
          >
            <Ionicons name="add-circle-outline" size={16} color={colors.primary} />
            <Text style={[s.addOptText, { color: colors.primary }]}>Add Option</Text>
          </TouchableOpacity>
        </ScrollView>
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
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    paddingTop: Platform.OS === "ios" ? 56 : 14,
  },
  cancel: { fontSize: 16, fontFamily: "Inter_400Regular" },
  headerTitle: { fontSize: 16, fontFamily: "Inter_700Bold", fontWeight: "700" },
  save: { fontSize: 16, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  body: { padding: 16, gap: 6, paddingBottom: 80 },
  label: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    marginTop: 14,
    marginBottom: 6,
  },
  catScroll: { marginBottom: 4 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  catChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  textArea: { minHeight: 72, textAlignVertical: "top" },
  optionCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 8,
    marginBottom: 10,
  },
  optionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  optionNum: { fontSize: 12, fontFamily: "Inter_700Bold", fontWeight: "700" },
  optInput: {
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  addOptBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: "dashed",
    marginTop: 4,
  },
  addOptText: { fontSize: 13, fontFamily: "Inter_500Medium" },
});

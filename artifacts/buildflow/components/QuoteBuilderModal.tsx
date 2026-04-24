import React, { useState, useRef, useCallback } from "react";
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
  KeyboardAvoidingView,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppData, QuoteCategory, QUOTE_CATEGORY_LABELS, QuoteItem, QuotePreset } from "../context/AppDataContext";
import { useAuth } from "../context/AuthContext";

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
  projectId: string;
  projectAddress?: string;
}

type Step = 0 | 1 | 2;

export default function QuoteBuilderModal({ visible, onClose, projectId, projectAddress }: Props) {
  const { quotePresets, createQuote, createAndSendQuote, addQuotePreset } = useAppData();
  const { user } = useAuth();

  const [step, setStep] = useState<Step>(0);

  const [quoteNumber, setQuoteNumber] = useState("");
  const [companyName, setCompanyName] = useState("Marcus Rivera Contracting");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [address, setAddress] = useState(projectAddress ?? "");
  const [squareFt, setSquareFt] = useState("");
  const [projectType, setProjectType] = useState<"new_build" | "renovation" | "addition" | "commercial" | "other" | "">("");
  const [floors, setFloors] = useState<1 | 2 | 3 | 4>(1);

  const [sent, setSent] = useState(false);
  const [sentToEmail, setSentToEmail] = useState("");

  const [activeCategory, setActiveCategory] = useState<QuoteCategory>("pre_construction");
  const [items, setItems] = useState<QuoteItem[]>([]);

  const [customDesc, setCustomDesc] = useState("");
  const [customPrice, setCustomPrice] = useState("");
  const [customQty, setCustomQty] = useState("1");
  const [saveToLib, setSaveToLib] = useState(false);
  const [dictating, setDictating] = useState(false);

  const [legalText, setLegalText] = useState(
    "Work to be completed in a good and workmanlike manner. All materials to be new unless otherwise noted. " +
    "Owner to provide access to the property at all reasonable times. " +
    "Final payment due upon substantial completion. Any changes to this scope of work must be agreed upon in writing.\n\n" +
    "Acceptance of this quote constitutes agreement to the above terms."
  );

  const [sending, setSending] = useState(false);

  const categoryScrollRef = useRef<ScrollView>(null);

  const reset = useCallback(() => {
    setStep(0);
    setQuoteNumber("");
    setClientName("");
    setClientEmail("");
    setClientPhone("");
    setAddress(projectAddress ?? "");
    setSquareFt("");
    setProjectType("");
    setFloors(1);
    setItems([]);
    setCustomDesc("");
    setCustomPrice("");
    setCustomQty("1");
    setSaveToLib(false);
    setActiveCategory("pre_construction");
    setSent(false);
    setSentToEmail("");
  }, [projectAddress]);

  const handleClose = useCallback(() => {
    reset();
    onClose();
  }, [reset, onClose]);

  const presets = quotePresets.filter((p) => p.category === activeCategory);
  const addedInCategory = items.filter((i) => i.category === activeCategory);

  const subtotal = items.reduce((s, i) => s + i.total, 0);
  const tax = Math.round(subtotal * 0.13);
  const total = subtotal + tax;

  const addPreset = (preset: QuotePreset) => {
    const existing = items.find(
      (i) => i.description === preset.description && i.category === preset.category
    );
    if (existing) {
      Alert.alert("Already added", `"${preset.description}" is already in your quote.`);
      return;
    }
    const item: QuoteItem = {
      id: `qi-${Date.now()}-${Math.random()}`,
      category: preset.category,
      description: preset.description,
      quantity: 1,
      unit: preset.unit,
      unitPrice: preset.defaultUnitPrice,
      total: preset.defaultUnitPrice,
    };
    setItems((prev) => [...prev, item]);
  };

  const removeItem = (id: string) => setItems((prev) => prev.filter((i) => i.id !== id));

  const updateItemPrice = (id: string, val: string) => {
    const price = parseFloat(val) || 0;
    setItems((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, unitPrice: price, total: price * i.quantity } : i
      )
    );
  };

  const updateItemQty = (id: string, val: string) => {
    const qty = parseInt(val, 10) || 1;
    setItems((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, quantity: qty, total: i.unitPrice * qty } : i
      )
    );
  };

  const addCustomItem = () => {
    if (!customDesc.trim()) {
      Alert.alert("Description required", "Enter a description for the line item.");
      return;
    }
    const price = parseFloat(customPrice) || 0;
    const qty = parseInt(customQty, 10) || 1;
    const item: QuoteItem = {
      id: `qi-${Date.now()}-${Math.random()}`,
      category: activeCategory,
      description: customDesc.trim(),
      quantity: qty,
      unit: "ea",
      unitPrice: price,
      total: price * qty,
    };
    setItems((prev) => [...prev, item]);
    if (saveToLib) {
      addQuotePreset({
        category: activeCategory,
        description: customDesc.trim(),
        defaultUnitPrice: price,
        unit: "ea",
      });
    }
    setCustomDesc("");
    setCustomPrice("");
    setCustomQty("1");
    setSaveToLib(false);
  };

  const startDictation = () => {
    if (Platform.OS !== "web") {
      Alert.alert("Voice Dictation", "Voice dictation is available in the web preview.");
      return;
    }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      Alert.alert("Not supported", "Voice dictation requires Chrome or Safari.");
      return;
    }
    const r = new SR();
    r.lang = "en-US";
    r.interimResults = false;
    r.onresult = (e: any) => setCustomDesc(e.results[0][0].transcript);
    r.onerror = () => setDictating(false);
    r.onend = () => setDictating(false);
    setDictating(true);
    r.start();
  };

  const handleSend = async () => {
    if (!quoteNumber.trim()) {
      Alert.alert("Quote number required");
      return;
    }
    if (!squareFt.trim() || isNaN(Number(squareFt)) || Number(squareFt) <= 0) {
      Alert.alert("Square footage required", "Enter the total square footage before sending.");
      return;
    }
    if (items.length === 0) {
      Alert.alert("No items", "Add at least one line item before sending.");
      return;
    }
    setSending(true);
    try {
      createAndSendQuote(
        {
          projectId,
          quoteNumber: quoteNumber.trim(),
          companyName: companyName.trim(),
          clientName: clientName.trim(),
          clientEmail: clientEmail.trim(),
          clientPhone: clientPhone.trim(),
          projectAddress: address.trim(),
          status: "draft",
          items,
          taxRate: 0.13,
          legalText,
          squareFootage: Number(squareFt),
          projectType: projectType || undefined,
          floors,
        },
        user?.fullName ?? "Builder",
        user?.role ?? "builder"
      );
      setSentToEmail(clientEmail.trim());
      setSent(true);
    } finally {
      setSending(false);
    }
  };

  const handleSaveDraft = () => {
    if (items.length === 0 && !quoteNumber.trim()) {
      handleClose();
      return;
    }
    createQuote({
      projectId,
      quoteNumber: quoteNumber.trim() || "DRAFT",
      companyName: companyName.trim(),
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim(),
      clientPhone: clientPhone.trim(),
      projectAddress: address.trim(),
      status: "draft",
      items,
      taxRate: 0.13,
      legalText,
      squareFootage: squareFt ? Number(squareFt) : undefined,
      projectType: projectType || undefined,
      floors,
    });
    handleClose();
  };

  const categoryItemCount = (cat: QuoteCategory) =>
    items.filter((i) => i.category === cat).length;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <View style={s.container}>
          {sent ? (
            <View style={s.successScreen}>
              <Ionicons name="checkmark-circle" size={72} color="#22c55e" />
              <Text style={s.successTitle}>Quote Sent!</Text>
              <Text style={s.successSub}>
                {sentToEmail
                  ? `An email invitation has been sent to\n${sentToEmail}`
                  : `Quote has been sent for ${clientName || "client"} to review and sign.`}
              </Text>
              <Text style={s.successNote}>
                When the client logs into BuildFlow with their email, the quote will appear in their pending approvals for signature.
              </Text>
              <TouchableOpacity style={s.primaryBtn} onPress={handleClose}>
                <Text style={s.primaryBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={s.header}>
                <TouchableOpacity onPress={handleSaveDraft}>
                  <Text style={s.headerLink}>Save Draft</Text>
                </TouchableOpacity>
                <Text style={s.headerTitle}>New Quote</Text>
                <TouchableOpacity onPress={handleClose}>
                  <Text style={s.headerLink}>Cancel</Text>
                </TouchableOpacity>
              </View>

              <View style={s.stepBar}>
                {(["Client Info", "Line Items", "Preview"] as string[]).map((label, i) => (
                  <TouchableOpacity
                    key={label}
                    style={[s.stepItem, step === i && s.stepItemActive]}
                    onPress={() => {
                      if (i === 1 && step === 0 && !quoteNumber.trim()) return;
                      setStep(i as Step);
                    }}
                  >
                    <Text style={[s.stepNum, step === i && s.stepNumActive]}>{i + 1}</Text>
                    <Text style={[s.stepLabel, step === i && s.stepLabelActive]}>{label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {step === 0 && <StepClientInfo {...{ quoteNumber, setQuoteNumber, companyName, setCompanyName, clientName, setClientName, clientEmail, setClientEmail, clientPhone, setClientPhone, address, setAddress, squareFt, setSquareFt, projectType, setProjectType, floors, setFloors, onNext: () => setStep(1) }} />}
              {step === 1 && (
                <StepLineItems
                  categories={CATEGORIES}
                  activeCategory={activeCategory}
                  setActiveCategory={setActiveCategory}
                  presets={presets}
                  addedInCategory={addedInCategory}
                  items={items}
                  addPreset={addPreset}
                  removeItem={removeItem}
                  updateItemPrice={updateItemPrice}
                  updateItemQty={updateItemQty}
                  customDesc={customDesc}
                  setCustomDesc={setCustomDesc}
                  customPrice={customPrice}
                  setCustomPrice={setCustomPrice}
                  customQty={customQty}
                  setCustomQty={setCustomQty}
                  saveToLib={saveToLib}
                  setSaveToLib={setSaveToLib}
                  dictating={dictating}
                  startDictation={startDictation}
                  addCustomItem={addCustomItem}
                  categoryItemCount={categoryItemCount}
                  onBack={() => setStep(0)}
                  onNext={() => setStep(2)}
                  categoryScrollRef={categoryScrollRef}
                />
              )}
              {step === 2 && (
                <StepPreview
                  quoteNumber={quoteNumber}
                  companyName={companyName}
                  clientName={clientName}
                  clientPhone={clientPhone}
                  address={address}
                  items={items}
                  subtotal={subtotal}
                  tax={tax}
                  total={total}
                  legalText={legalText}
                  setLegalText={setLegalText}
                  onBack={() => setStep(1)}
                  onSend={handleSend}
                  sending={sending}
                />
              )}
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const PROJECT_TYPE_OPTIONS: { key: string; label: string }[] = [
  { key: "new_build", label: "New Build" },
  { key: "renovation", label: "Renovation" },
  { key: "addition", label: "Addition" },
  { key: "commercial", label: "Commercial" },
  { key: "other", label: "Other" },
];

const FLOOR_OPTIONS: { value: 1 | 2 | 3 | 4; label: string }[] = [
  { value: 1, label: "1" },
  { value: 2, label: "2" },
  { value: 3, label: "3" },
  { value: 4, label: "4+" },
];

function StepClientInfo({
  quoteNumber, setQuoteNumber,
  companyName, setCompanyName,
  clientName, setClientName,
  clientEmail, setClientEmail,
  clientPhone, setClientPhone,
  address, setAddress,
  squareFt, setSquareFt,
  projectType, setProjectType,
  floors, setFloors,
  onNext,
}: {
  quoteNumber: string; setQuoteNumber: (v: string) => void;
  companyName: string; setCompanyName: (v: string) => void;
  clientName: string; setClientName: (v: string) => void;
  clientEmail: string; setClientEmail: (v: string) => void;
  clientPhone: string; setClientPhone: (v: string) => void;
  address: string; setAddress: (v: string) => void;
  squareFt: string; setSquareFt: (v: string) => void;
  projectType: string; setProjectType: (v: any) => void;
  floors: 1 | 2 | 3 | 4; setFloors: (v: 1 | 2 | 3 | 4) => void;
  onNext: () => void;
}) {
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={s.stepContent} keyboardShouldPersistTaps="handled">
      <Text style={s.sectionTitle}>Quote Details</Text>

      <View style={s.fieldGroup}>
        <Text style={s.fieldLabel}>QUOTE NUMBER *</Text>
        <TextInput
          style={s.input}
          placeholder="e.g. Q-2026-001"
          placeholderTextColor="#64748b"
          value={quoteNumber}
          onChangeText={setQuoteNumber}
        />
      </View>

      <View style={s.fieldGroup}>
        <Text style={s.fieldLabel}>YOUR COMPANY</Text>
        <TextInput
          style={s.input}
          placeholder="Company name"
          placeholderTextColor="#64748b"
          value={companyName}
          onChangeText={setCompanyName}
        />
      </View>

      <Text style={[s.sectionTitle, { marginTop: 24 }]}>Client Information</Text>

      <View style={s.fieldGroup}>
        <Text style={s.fieldLabel}>CLIENT NAME</Text>
        <TextInput
          style={s.input}
          placeholder="Client full name"
          placeholderTextColor="#64748b"
          value={clientName}
          onChangeText={setClientName}
        />
      </View>

      <View style={s.fieldGroup}>
        <Text style={s.fieldLabel}>CLIENT EMAIL *</Text>
        <TextInput
          style={s.input}
          placeholder="client@email.com"
          placeholderTextColor="#64748b"
          value={clientEmail}
          onChangeText={setClientEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <Text style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
          The client will see this quote when they log in with this email
        </Text>
      </View>

      <View style={s.fieldGroup}>
        <Text style={s.fieldLabel}>CLIENT PHONE</Text>
        <TextInput
          style={s.input}
          placeholder="(416) 555-0100"
          placeholderTextColor="#64748b"
          value={clientPhone}
          onChangeText={setClientPhone}
          keyboardType="phone-pad"
        />
      </View>

      <View style={s.fieldGroup}>
        <Text style={s.fieldLabel}>PROJECT ADDRESS</Text>
        <TextInput
          style={s.input}
          placeholder="123 Main St"
          placeholderTextColor="#64748b"
          value={address}
          onChangeText={setAddress}
        />
      </View>

      {/* Project Specs */}
      <Text style={[s.sectionTitle, { marginTop: 24 }]}>Project Specifications</Text>

      <View style={s.fieldGroup}>
        <Text style={s.fieldLabel}>TOTAL SQUARE FOOTAGE (sq ft) *</Text>
        <TextInput
          style={s.input}
          placeholder="e.g. 2400"
          placeholderTextColor="#64748b"
          value={squareFt}
          onChangeText={setSquareFt}
          keyboardType="numeric"
        />
      </View>

      <View style={s.fieldGroup}>
        <Text style={s.fieldLabel}>PROJECT TYPE</Text>
        <View style={s.pillRow}>
          {PROJECT_TYPE_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.key}
              style={[s.pill, projectType === opt.key && s.pillActive]}
              onPress={() => setProjectType(opt.key)}
            >
              <Text style={[s.pillText, projectType === opt.key && s.pillTextActive]}>{opt.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={s.fieldGroup}>
        <Text style={s.fieldLabel}>FLOORS</Text>
        <View style={s.pillRow}>
          {FLOOR_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[s.pill, floors === opt.value && s.pillActive]}
              onPress={() => setFloors(opt.value)}
            >
              <Text style={[s.pillText, floors === opt.value && s.pillTextActive]}>{opt.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <TouchableOpacity
        style={[s.primaryBtn, !quoteNumber.trim() && s.primaryBtnDisabled]}
        onPress={() => {
          if (!quoteNumber.trim()) { Alert.alert("Quote number is required"); return; }
          onNext();
        }}
      >
        <Text style={s.primaryBtnText}>Continue to Line Items →</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function StepLineItems({
  categories, activeCategory, setActiveCategory,
  presets, addedInCategory, items,
  addPreset, removeItem, updateItemPrice, updateItemQty,
  customDesc, setCustomDesc, customPrice, setCustomPrice,
  customQty, setCustomQty,
  saveToLib, setSaveToLib,
  dictating, startDictation, addCustomItem,
  categoryItemCount, onBack, onNext, categoryScrollRef,
}: {
  categories: QuoteCategory[];
  activeCategory: QuoteCategory;
  setActiveCategory: (c: QuoteCategory) => void;
  presets: QuotePreset[];
  addedInCategory: QuoteItem[];
  items: QuoteItem[];
  addPreset: (p: QuotePreset) => void;
  removeItem: (id: string) => void;
  updateItemPrice: (id: string, v: string) => void;
  updateItemQty: (id: string, v: string) => void;
  customDesc: string; setCustomDesc: (v: string) => void;
  customPrice: string; setCustomPrice: (v: string) => void;
  customQty: string; setCustomQty: (v: string) => void;
  saveToLib: boolean; setSaveToLib: (v: boolean) => void;
  dictating: boolean; startDictation: () => void;
  addCustomItem: () => void;
  categoryItemCount: (c: QuoteCategory) => number;
  onBack: () => void; onNext: () => void;
  categoryScrollRef: React.RefObject<ScrollView | null>;
}) {
  const added = items.filter((i) => i.category === activeCategory);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        ref={categoryScrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={s.catScroll}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
      >
        {categories.map((cat) => {
          const count = categoryItemCount(cat);
          return (
            <TouchableOpacity
              key={cat}
              style={[s.catPill, activeCategory === cat && s.catPillActive]}
              onPress={() => setActiveCategory(cat)}
            >
              <Text style={[s.catPillText, activeCategory === cat && s.catPillTextActive]}>
                {QUOTE_CATEGORY_LABELS[cat]}
              </Text>
              {count > 0 && (
                <View style={s.catBadge}>
                  <Text style={s.catBadgeText}>{count}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 16 }} keyboardShouldPersistTaps="handled">
        {presets.length > 0 && (
          <View style={s.presetsCard}>
            <Text style={s.presetsTitle}>Preset Library</Text>
            {presets.map((p) => {
              const alreadyAdded = items.some(
                (i) => i.description === p.description && i.category === p.category
              );
              return (
                <View key={p.id} style={s.presetRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.presetDesc}>{p.description}</Text>
                    <Text style={s.presetPrice}>{p.defaultUnitPrice > 0 ? fmt(p.defaultUnitPrice) : "Custom price"}</Text>
                  </View>
                  <TouchableOpacity
                    style={[s.presetAddBtn, alreadyAdded && s.presetAddBtnDone]}
                    onPress={() => addPreset(p)}
                    disabled={alreadyAdded}
                  >
                    <Text style={[s.presetAddBtnText, alreadyAdded && { color: "#94a3b8" }]}>
                      {alreadyAdded ? "Added" : "+ Add"}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}

        {added.length > 0 && (
          <View style={s.addedCard}>
            <Text style={s.presetsTitle}>Added Items ({added.length})</Text>
            {added.map((item) => (
              <View key={item.id} style={s.addedRow}>
                <TouchableOpacity onPress={() => removeItem(item.id)} style={s.removeBtn}>
                  <Text style={s.removeBtnText}>✕</Text>
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                  <Text style={s.addedDesc}>{item.description}</Text>
                  <View style={s.addedPriceRow}>
                    <Text style={s.addedPriceLabel}>Price $</Text>
                    <TextInput
                      style={s.addedPriceInput}
                      value={item.unitPrice > 0 ? String(item.unitPrice) : ""}
                      onChangeText={(v) => updateItemPrice(item.id, v)}
                      keyboardType="numeric"
                      placeholder="0"
                      placeholderTextColor="#64748b"
                    />
                    <Text style={s.addedPriceLabel}>  Qty</Text>
                    <TextInput
                      style={s.addedPriceInput}
                      value={String(item.quantity)}
                      onChangeText={(v) => updateItemQty(item.id, v)}
                      keyboardType="numeric"
                    />
                    <Text style={s.addedTotal}>{fmt(item.total)}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={s.customCard}>
          <Text style={s.presetsTitle}>Custom Line Item</Text>
          <View style={s.customDescRow}>
            <TextInput
              style={[s.input, { flex: 1, marginBottom: 0 }]}
              placeholder="Description..."
              placeholderTextColor="#64748b"
              value={customDesc}
              onChangeText={setCustomDesc}
              multiline
            />
            <TouchableOpacity
              style={[s.micBtn, dictating && s.micBtnActive]}
              onPress={startDictation}
            >
              <Text style={{ fontSize: 18 }}>🎤</Text>
            </TouchableOpacity>
          </View>
          <View style={s.customPriceRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.fieldLabel}>PRICE ($)</Text>
              <TextInput
                style={s.inputSm}
                placeholder="0.00"
                placeholderTextColor="#64748b"
                value={customPrice}
                onChangeText={setCustomPrice}
                keyboardType="numeric"
              />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.fieldLabel}>QUANTITY</Text>
              <TextInput
                style={s.inputSm}
                placeholder="1"
                placeholderTextColor="#64748b"
                value={customQty}
                onChangeText={setCustomQty}
                keyboardType="numeric"
              />
            </View>
          </View>
          <TouchableOpacity
            style={s.saveLibRow}
            onPress={() => setSaveToLib(!saveToLib)}
          >
            <View style={[s.checkbox, saveToLib && s.checkboxChecked]}>
              {saveToLib && <Text style={s.checkmark}>✓</Text>}
            </View>
            <Text style={s.saveLibText}>Save to preset library for future quotes</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.addLineBtn} onPress={addCustomItem}>
            <Text style={s.addLineBtnText}>+ Add Line Item</Text>
          </TouchableOpacity>
        </View>

        <View style={s.footerTotals}>
          <Text style={s.footerTotal}>Items: {items.length}  |  Subtotal: {fmt(items.reduce((s, i) => s + i.total, 0))}</Text>
        </View>
      </ScrollView>

      <View style={s.navRow}>
        <TouchableOpacity style={s.navBackBtn} onPress={onBack}>
          <Text style={s.navBackBtnText}>← Back</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.primaryBtn, { flex: 1, marginLeft: 8, marginBottom: 0 }]}
          onPress={onNext}
        >
          <Text style={s.primaryBtnText}>Preview Quote →</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function StepPreview({
  quoteNumber, companyName, clientName, clientPhone, address,
  items, subtotal, tax, total,
  legalText, setLegalText,
  onBack, onSend, sending,
}: {
  quoteNumber: string; companyName: string; clientName: string;
  clientPhone: string; address: string;
  items: QuoteItem[]; subtotal: number; tax: number; total: number;
  legalText: string; setLegalText: (v: string) => void;
  onBack: () => void; onSend: () => void; sending: boolean;
}) {
  const categoriesUsed = CATEGORIES.filter((c) => items.some((i) => i.category === c));

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        <View style={s.previewHeader}>
          <Text style={s.previewCompany}>{companyName || "Your Company"}</Text>
          <View style={s.previewHeaderRight}>
            <Text style={s.previewQuoteNum}>Quote #{quoteNumber}</Text>
            <Text style={s.previewDate}>{new Date().toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" })}</Text>
          </View>
        </View>

        {(clientName || address) && (
          <View style={s.previewClientBlock}>
            <Text style={s.previewClientLabel}>PREPARED FOR</Text>
            {clientName ? <Text style={s.previewClientName}>{clientName}</Text> : null}
            {clientPhone ? <Text style={s.previewClientDetail}>{clientPhone}</Text> : null}
            {address ? <Text style={s.previewClientDetail}>{address}</Text> : null}
          </View>
        )}

        {categoriesUsed.map((cat) => {
          const catItems = items.filter((i) => i.category === cat);
          const catTotal = catItems.reduce((s, i) => s + i.total, 0);
          return (
            <View key={cat} style={s.previewCatBlock}>
              <Text style={s.previewCatTitle}>{QUOTE_CATEGORY_LABELS[cat]}</Text>
              {catItems.map((item) => (
                <View key={item.id} style={s.previewItemRow}>
                  <Text style={s.previewItemDesc} numberOfLines={2}>{item.description}</Text>
                  <Text style={s.previewItemPrice}>{fmt(item.total)}</Text>
                </View>
              ))}
              <View style={s.previewCatFooter}>
                <Text style={s.previewCatFooterLabel}>Category Total</Text>
                <Text style={s.previewCatFooterAmt}>{fmt(catTotal)}</Text>
              </View>
            </View>
          );
        })}

        <View style={s.previewTotalsBlock}>
          <View style={s.totalsRow}>
            <Text style={s.totalsLabel}>Subtotal</Text>
            <Text style={s.totalsAmt}>{fmt(subtotal)}</Text>
          </View>
          <View style={s.totalsRow}>
            <Text style={s.totalsLabel}>HST (13%)</Text>
            <Text style={s.totalsAmt}>{fmt(tax)}</Text>
          </View>
          <View style={[s.totalsRow, s.totalsRowTotal]}>
            <Text style={s.totalsFinal}>TOTAL</Text>
            <Text style={s.totalsFinal}>{fmt(total)}</Text>
          </View>
        </View>

        <View style={{ marginTop: 20 }}>
          <Text style={s.fieldLabel}>TERMS & CONDITIONS (editable)</Text>
          <TextInput
            style={[s.input, { height: 120, textAlignVertical: "top" }]}
            value={legalText}
            onChangeText={setLegalText}
            multiline
            numberOfLines={6}
          />
        </View>
      </ScrollView>

      <View style={s.navRow}>
        <TouchableOpacity style={s.navBackBtn} onPress={onBack}>
          <Text style={s.navBackBtnText}>← Back</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.primaryBtn, { flex: 1, marginLeft: 8, marginBottom: 0 }, sending && s.primaryBtnDisabled]}
          onPress={onSend}
          disabled={sending}
        >
          {sending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={s.primaryBtnText}>Send for Signature ✓</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0f172a" },
  successScreen: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 16 },
  successTitle: { fontSize: 26, fontWeight: "700", color: "#fff", textAlign: "center" },
  successSub: { fontSize: 15, color: "#94a3b8", textAlign: "center", lineHeight: 22 },
  successNote: { fontSize: 13, color: "#64748b", textAlign: "center", lineHeight: 20, borderRadius: 10, backgroundColor: "#1e293b", padding: 14 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: Platform.OS === "ios" ? 56 : 20, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: "#1e293b" },
  headerTitle: { fontSize: 17, fontWeight: "700", color: "#f8fafc" },
  headerLink: { fontSize: 15, color: "#f97316" },
  stepBar: { flexDirection: "row", paddingHorizontal: 16, paddingVertical: 12, gap: 4 },
  stepItem: { flex: 1, alignItems: "center", flexDirection: "row", gap: 6, paddingVertical: 8, borderRadius: 8, paddingHorizontal: 8 },
  stepItemActive: { backgroundColor: "#1e293b" },
  stepNum: { width: 22, height: 22, borderRadius: 11, backgroundColor: "#334155", alignItems: "center", justifyContent: "center", textAlign: "center", lineHeight: 22, fontSize: 12, fontWeight: "700", color: "#64748b", overflow: "hidden" },
  stepNumActive: { backgroundColor: "#f97316", color: "#fff" },
  stepLabel: { fontSize: 12, color: "#64748b", flex: 1 },
  stepLabelActive: { color: "#f8fafc", fontWeight: "600" },
  stepContent: { padding: 16, paddingBottom: 40 },
  sectionTitle: { fontSize: 13, fontWeight: "700", color: "#94a3b8", letterSpacing: 1, marginBottom: 12, textTransform: "uppercase" },
  fieldGroup: { marginBottom: 14 },
  fieldLabel: { fontSize: 11, fontWeight: "700", color: "#64748b", letterSpacing: 0.8, marginBottom: 6, textTransform: "uppercase" },
  input: { backgroundColor: "#1e293b", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, color: "#f8fafc", fontSize: 15, borderWidth: 1, borderColor: "#334155", marginBottom: 0 },
  inputSm: { backgroundColor: "#1e293b", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: "#f8fafc", fontSize: 14, borderWidth: 1, borderColor: "#334155" },
  primaryBtn: { backgroundColor: "#f97316", borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 24, marginBottom: 16 },
  primaryBtnDisabled: { opacity: 0.5 },
  primaryBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  catScroll: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#1e293b", maxHeight: 54 },
  catPill: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: "#1e293b", borderWidth: 1, borderColor: "#334155", gap: 6 },
  catPillActive: { backgroundColor: "#f97316", borderColor: "#f97316" },
  catPillText: { fontSize: 13, color: "#94a3b8", fontWeight: "600" },
  catPillTextActive: { color: "#fff" },
  catBadge: { backgroundColor: "#0f172a", borderRadius: 10, minWidth: 18, height: 18, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  catBadgeText: { fontSize: 11, fontWeight: "700", color: "#f97316" },
  presetsCard: { margin: 12, backgroundColor: "#1e293b", borderRadius: 12, padding: 12 },
  addedCard: { marginHorizontal: 12, marginBottom: 12, backgroundColor: "#162032", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#f9731620" },
  customCard: { marginHorizontal: 12, marginBottom: 12, backgroundColor: "#1e293b", borderRadius: 12, padding: 12 },
  presetsTitle: { fontSize: 12, fontWeight: "700", color: "#94a3b8", letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 10 },
  presetRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#334155" },
  presetDesc: { fontSize: 14, color: "#f8fafc", flex: 1 },
  presetPrice: { fontSize: 12, color: "#f97316", marginTop: 2 },
  presetAddBtn: { backgroundColor: "#f97316", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  presetAddBtnDone: { backgroundColor: "#1e293b", borderWidth: 1, borderColor: "#334155" },
  presetAddBtnText: { fontSize: 13, fontWeight: "700", color: "#fff" },
  addedRow: { flexDirection: "row", alignItems: "flex-start", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#1e293b", gap: 8 },
  removeBtn: { marginTop: 2, width: 24, height: 24, borderRadius: 12, backgroundColor: "#334155", alignItems: "center", justifyContent: "center" },
  removeBtnText: { fontSize: 11, color: "#94a3b8", fontWeight: "700" },
  addedDesc: { fontSize: 13, color: "#f8fafc", marginBottom: 4 },
  addedPriceRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  addedPriceLabel: { fontSize: 12, color: "#64748b" },
  addedPriceInput: { backgroundColor: "#0f172a", borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, color: "#f8fafc", fontSize: 13, width: 72, borderWidth: 1, borderColor: "#334155" },
  addedTotal: { fontSize: 13, fontWeight: "700", color: "#f97316", marginLeft: 4 },
  customDescRow: { flexDirection: "row", gap: 8, marginBottom: 10, alignItems: "flex-end" },
  micBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#334155", alignItems: "center", justifyContent: "center" },
  micBtnActive: { backgroundColor: "#f97316" },
  customPriceRow: { flexDirection: "row", gap: 0, marginBottom: 10 },
  saveLibRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  checkbox: { width: 20, height: 20, borderRadius: 4, borderWidth: 2, borderColor: "#475569", alignItems: "center", justifyContent: "center" },
  checkboxChecked: { backgroundColor: "#f97316", borderColor: "#f97316" },
  checkmark: { fontSize: 13, color: "#fff", fontWeight: "700" },
  saveLibText: { fontSize: 13, color: "#94a3b8" },
  addLineBtn: { backgroundColor: "#334155", borderRadius: 10, paddingVertical: 12, alignItems: "center" },
  addLineBtnText: { fontSize: 15, fontWeight: "700", color: "#f8fafc" },
  footerTotals: { marginHorizontal: 12, padding: 12, backgroundColor: "#1e293b", borderRadius: 12, alignItems: "flex-end" },
  footerTotal: { fontSize: 14, color: "#94a3b8" },
  navRow: { flexDirection: "row", padding: 16, paddingBottom: Platform.OS === "ios" ? 32 : 16, borderTopWidth: 1, borderTopColor: "#1e293b", gap: 8 },
  navBackBtn: { backgroundColor: "#1e293b", borderRadius: 12, paddingVertical: 14, paddingHorizontal: 20, alignItems: "center" },
  navBackBtnText: { fontSize: 15, color: "#94a3b8", fontWeight: "600" },
  previewHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: "#1e293b" },
  previewCompany: { fontSize: 20, fontWeight: "800", color: "#f8fafc", flex: 1 },
  previewHeaderRight: { alignItems: "flex-end" },
  previewQuoteNum: { fontSize: 15, fontWeight: "700", color: "#f97316" },
  previewDate: { fontSize: 13, color: "#64748b", marginTop: 2 },
  previewClientBlock: { backgroundColor: "#1e293b", borderRadius: 10, padding: 12, marginBottom: 16 },
  previewClientLabel: { fontSize: 11, fontWeight: "700", color: "#64748b", letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 6 },
  previewClientName: { fontSize: 16, fontWeight: "600", color: "#f8fafc" },
  previewClientDetail: { fontSize: 14, color: "#94a3b8", marginTop: 2 },
  previewCatBlock: { marginBottom: 16, backgroundColor: "#1e293b", borderRadius: 12, overflow: "hidden" },
  previewCatTitle: { fontSize: 13, fontWeight: "700", color: "#fff", backgroundColor: "#f97316", paddingHorizontal: 14, paddingVertical: 8, textTransform: "uppercase", letterSpacing: 0.5 },
  previewItemRow: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#0f172a" },
  previewItemDesc: { fontSize: 13, color: "#cbd5e1", flex: 1, paddingRight: 8 },
  previewItemPrice: { fontSize: 13, fontWeight: "600", color: "#f8fafc" },
  previewCatFooter: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 8, backgroundColor: "#162032" },
  previewCatFooterLabel: { fontSize: 12, color: "#64748b", fontWeight: "600" },
  previewCatFooterAmt: { fontSize: 13, fontWeight: "700", color: "#f97316" },
  previewTotalsBlock: { backgroundColor: "#1e293b", borderRadius: 12, padding: 16, marginBottom: 8 },
  totalsRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 },
  totalsRowTotal: { borderTopWidth: 1, borderTopColor: "#334155", marginTop: 6, paddingTop: 12 },
  totalsLabel: { fontSize: 14, color: "#94a3b8" },
  totalsAmt: { fontSize: 14, color: "#f8fafc" },
  totalsFinal: { fontSize: 18, fontWeight: "800", color: "#f97316" },

  // Project Specs pills
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: "#1e293b", borderWidth: 1, borderColor: "#334155" },
  pillActive: { backgroundColor: "#f97316", borderColor: "#f97316" },
  pillText: { fontSize: 13, color: "#94a3b8", fontWeight: "600" },
  pillTextActive: { color: "#fff" },
});

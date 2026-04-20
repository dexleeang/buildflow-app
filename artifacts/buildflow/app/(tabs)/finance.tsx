import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { VoiceMicButton } from "@/components/VoiceMicButton";
import { useAuth } from "@/context/AuthContext";
import { useAppData, type Invoice, type Quote } from "@/context/AppDataContext";
import { StatusBadge } from "@/components/StatusBadge";

export default function FinanceScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { invoices, quotes, getUserProjects, getProjectById, sendQuoteForSignature } = useAppData();
  const [filter, setFilter] = useState("all");

  if (!user) return null;

  const projects = getUserProjects(user.id, user.role);
  const projectIds = new Set(projects.map((p) => p.id));

  const userInvoices = invoices.filter((inv) => projectIds.has(inv.projectId));
  const userQuotes = quotes.filter((q) => projectIds.has(q.projectId));

  const filtered = userInvoices.filter(
    (inv) => filter === "all" || inv.status === filter
  );

  const totalInvoiced = userInvoices.reduce((s, i) => s + i.total, 0);
  const totalPaid = userInvoices.reduce((s, i) => s + i.amountPaid, 0);
  const totalOutstanding = totalInvoiced - totalPaid;
  const overdueAmount = userInvoices
    .filter((i) => i.status === "overdue")
    .reduce((s, i) => s + (i.total - i.amountPaid), 0);

  const fmt = (amount: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(amount);

  const statusFilters = ["all", "draft", "sent", "paid", "overdue", "partial"];

  const statusColor = (inv: Invoice) => {
    if (inv.status === "paid") return "#22c55e";
    if (inv.status === "overdue") return "#ef4444";
    if (inv.status === "partial") return "#f59e0b";
    if (inv.status === "sent") return "#0ea5e9";
    return colors.mutedForeground;
  };

  const handlePayIntent = (inv: Invoice) => {
    Alert.alert(
      "Mark Payment Intent",
      `You're about to confirm intent to pay ${fmt(inv.total - inv.amountPaid)} for ${inv.invoiceNumber}. Your builder will be notified.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Confirm Intent",
          onPress: () =>
            Alert.alert("Confirmed", "Your payment intent has been recorded. Your builder will follow up."),
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.navBackground,
            paddingTop: Platform.OS === "web" ? insets.top + 67 : insets.top + 16,
          },
        ]}
      >
        <Text style={styles.headerTitle}>Finance</Text>
        <VoiceMicButton />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Platform.OS === "web" ? 120 : insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Summary Cards */}
        <View style={[styles.summaryCard, { backgroundColor: colors.navBackground }]}>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Total Invoiced</Text>
              <Text style={styles.summaryValue}>{fmt(totalInvoiced)}</Text>
            </View>
            <View style={[styles.summaryDivider, { backgroundColor: "#334155" }]} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Paid</Text>
              <Text style={[styles.summaryValue, { color: "#22c55e" }]}>
                {fmt(totalPaid)}
              </Text>
            </View>
          </View>
          <View style={[styles.summaryDividerH, { backgroundColor: "#334155" }]} />
          <View style={styles.summaryGrid}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Outstanding</Text>
              <Text style={[styles.summaryValue, { color: "#f97316" }]}>
                {fmt(totalOutstanding)}
              </Text>
            </View>
            <View style={[styles.summaryDivider, { backgroundColor: "#334155" }]} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Overdue</Text>
              <Text
                style={[
                  styles.summaryValue,
                  { color: overdueAmount > 0 ? "#ef4444" : "#22c55e" },
                ]}
              >
                {overdueAmount > 0 ? fmt(overdueAmount) : "None"}
              </Text>
            </View>
          </View>
        </View>

        {/* Quote Summary */}
        {userQuotes.length > 0 && (
          <View style={[styles.quoteCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.quoteHeader}>
              <Ionicons name="document-text-outline" size={18} color={colors.primary} />
              <Text style={[styles.quoteTitle, { color: colors.foreground }]}>
                Quotes
              </Text>
            </View>
            {userQuotes.map((q) => {
              const project = getProjectById(q.projectId);
              const isDraft = q.status === "draft";
              const canSend = isDraft && (user.role === "builder" || user.role === "contractor");
              return (
                <View key={q.id} style={[styles.quoteRow, isDraft && { flexWrap: "wrap", rowGap: 8 }]}>
                  <View style={{ flex: 1, minWidth: 120 }}>
                    <Text style={[styles.quoteName, { color: colors.foreground }]} numberOfLines={1}>
                      {q.quoteNumber ? `#${q.quoteNumber} · ` : ""}{project?.name}
                    </Text>
                    <StatusBadge status={q.status} size="sm" />
                  </View>
                  <View style={{ alignItems: "flex-end", gap: 6 }}>
                    <Text style={[styles.quoteAmount, { color: colors.foreground }]}>
                      {fmt(q.total)}
                    </Text>
                    {canSend && (
                      <Pressable
                        onPress={() =>
                          Alert.alert(
                            "Send for Signature",
                            `Send quote ${q.quoteNumber} (${fmt(q.total)}) to the client for signing?`,
                            [
                              { text: "Cancel", style: "cancel" },
                              {
                                text: "Send",
                                onPress: () => {
                                  sendQuoteForSignature(q.id, user.name, user.role);
                                  Alert.alert("Sent!", "Quote has been sent for client signature.");
                                },
                              },
                            ]
                          )
                        }
                        style={({ pressed }) => [
                          styles.sendBtn,
                          { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 },
                        ]}
                      >
                        <Ionicons name="send-outline" size={12} color="#fff" />
                        <Text style={styles.sendBtnText}>Send for Signature</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterRow}
          contentContainerStyle={styles.filterContent}
        >
          {statusFilters.map((f) => (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={[
                styles.filterChip,
                { backgroundColor: filter === f ? colors.primary : colors.muted },
              ]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  { color: filter === f ? "#fff" : colors.mutedForeground },
                ]}
              >
                {f === "all" ? "All Invoices" : f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Invoice List */}
        {filtered.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={44} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              No invoices found
            </Text>
          </View>
        ) : (
          filtered.map((inv) => {
            const project = getProjectById(inv.projectId);
            const outstanding = inv.total - inv.amountPaid;
            return (
              <View
                key={inv.id}
                style={[
                  styles.invoiceCard,
                  {
                    backgroundColor: colors.card,
                    borderColor:
                      inv.status === "overdue"
                        ? "#fca5a5"
                        : colors.border,
                  },
                ]}
              >
                <View style={styles.invoiceTop}>
                  <View>
                    <Text style={[styles.invoiceNum, { color: colors.foreground }]}>
                      {inv.invoiceNumber}
                    </Text>
                    <Text
                      style={[styles.invoiceProject, { color: colors.mutedForeground }]}
                      numberOfLines={1}
                    >
                      {project?.name}
                    </Text>
                  </View>
                  <StatusBadge status={inv.status} />
                </View>

                <View style={[styles.invoiceMeta, { borderColor: colors.muted }]}>
                  <View style={styles.invoiceMetaItem}>
                    <Text style={[styles.invoiceMetaLabel, { color: colors.mutedForeground }]}>
                      Issued
                    </Text>
                    <Text style={[styles.invoiceMetaValue, { color: colors.foreground }]}>
                      {new Date(inv.issuedDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </Text>
                  </View>
                  <View style={styles.invoiceMetaItem}>
                    <Text style={[styles.invoiceMetaLabel, { color: colors.mutedForeground }]}>
                      Due
                    </Text>
                    <Text
                      style={[
                        styles.invoiceMetaValue,
                        { color: inv.status === "overdue" ? "#ef4444" : colors.foreground },
                      ]}
                    >
                      {new Date(inv.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </Text>
                  </View>
                  <View style={styles.invoiceMetaItem}>
                    <Text style={[styles.invoiceMetaLabel, { color: colors.mutedForeground }]}>
                      Total
                    </Text>
                    <Text style={[styles.invoiceMetaValue, { color: colors.foreground }]}>
                      {fmt(inv.total)}
                    </Text>
                  </View>
                  {inv.amountPaid > 0 && (
                    <View style={styles.invoiceMetaItem}>
                      <Text style={[styles.invoiceMetaLabel, { color: colors.mutedForeground }]}>
                        Paid
                      </Text>
                      <Text style={[styles.invoiceMetaValue, { color: "#22c55e" }]}>
                        {fmt(inv.amountPaid)}
                      </Text>
                    </View>
                  )}
                </View>

                {(inv.status === "sent" ||
                  inv.status === "overdue" ||
                  inv.status === "partial") &&
                  user.role === "client" && (
                    <Pressable
                      style={({ pressed }) => [
                        styles.payBtn,
                        {
                          backgroundColor:
                            inv.status === "overdue" ? "#ef4444" : colors.primary,
                          opacity: pressed ? 0.85 : 1,
                        },
                      ]}
                      onPress={() => handlePayIntent(inv)}
                    >
                      <Ionicons name="card-outline" size={16} color="#fff" />
                      <Text style={styles.payBtnText}>
                        {inv.status === "overdue" ? "Pay Now (Overdue)" : `Pay ${fmt(outstanding)}`}
                      </Text>
                    </Pressable>
                  )}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
  },
  content: { padding: 16 },
  summaryCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  summaryGrid: {
    flexDirection: "row",
    alignItems: "center",
  },
  summaryItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
  },
  summaryLabel: {
    fontSize: 12,
    color: "#94a3b8",
    fontFamily: "Inter_400Regular",
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
  },
  summaryDivider: {
    width: 1,
    height: 40,
  },
  summaryDividerH: {
    height: 1,
    marginVertical: 4,
  },
  quoteCard: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    marginBottom: 16,
    gap: 10,
  },
  quoteHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  quoteTitle: {
    fontSize: 15,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  quoteRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  quoteName: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    marginBottom: 3,
    flex: 1,
  },
  quoteAmount: {
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  filterRow: { marginBottom: 12, maxHeight: 48 },
  filterContent: { gap: 8, paddingVertical: 4 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: "500",
    fontFamily: "Inter_500Medium",
  },
  invoiceCard: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  invoiceTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  invoiceNum: {
    fontSize: 15,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    marginBottom: 2,
  },
  invoiceProject: { fontSize: 12, fontFamily: "Inter_400Regular" },
  invoiceMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    borderTopWidth: 1,
    paddingTop: 12,
    marginBottom: 12,
  },
  invoiceMetaItem: { gap: 3, minWidth: 60 },
  invoiceMetaLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  invoiceMetaValue: {
    fontSize: 13,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  payBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  payBtnText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  sendBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  sendBtnText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  empty: {
    alignItems: "center",
    paddingTop: 60,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    marginTop: 8,
  },
});

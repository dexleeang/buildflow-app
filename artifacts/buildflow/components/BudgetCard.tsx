import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useColors } from "@/hooks/useColors";

interface BudgetCardProps {
  budgetEstimated: number;
  budgetApprovedChanges: number;
  budgetInvoiced: number;
  budgetPaid: number;
  role?: string;
}

function fmt(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export function BudgetCard({ budgetEstimated, budgetApprovedChanges, budgetInvoiced, budgetPaid, role }: BudgetCardProps) {
  const colors = useColors();

  const totalContract = budgetEstimated + budgetApprovedChanges;
  const outstanding = totalContract - budgetPaid;
  const paidPct = totalContract > 0 ? Math.min(100, Math.round((budgetPaid / totalContract) * 100)) : 0;

  const isContractor = role === "contractor";

  if (isContractor) {
    return (
      <View style={[s.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[s.header, { color: colors.mutedForeground }]}>PROJECT BUDGET</Text>
        <View style={s.row}>
          <Text style={[s.label, { color: colors.mutedForeground }]}>Total Contract Value</Text>
          <Text style={[s.valueBold, { color: colors.foreground }]}>{fmt(totalContract)}</Text>
        </View>
        <View style={s.row}>
          <Text style={[s.label, { color: colors.mutedForeground }]}>Amount Paid</Text>
          <Text style={[s.value, { color: "#22c55e" }]}>{fmt(budgetPaid)}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[s.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[s.header, { color: colors.mutedForeground }]}>PROJECT BUDGET</Text>

      <View style={s.row}>
        <Text style={[s.label, { color: colors.mutedForeground }]}>Original Contract</Text>
        <Text style={[s.value, { color: colors.foreground }]}>{fmt(budgetEstimated)}</Text>
      </View>

      <View style={s.row}>
        <Text style={[s.label, { color: colors.mutedForeground }]}>Approved Changes</Text>
        <Text style={[s.value, { color: budgetApprovedChanges >= 0 ? "#f59e0b" : "#22c55e" }]}>
          {budgetApprovedChanges >= 0 ? "+" : ""}{fmt(budgetApprovedChanges)}
        </Text>
      </View>

      <View style={[s.divider, { backgroundColor: colors.border }]} />

      <View style={s.row}>
        <Text style={[s.labelBold, { color: colors.foreground }]}>Total Contract Value</Text>
        <Text style={[s.valueBold, { color: colors.foreground }]}>{fmt(totalContract)}</Text>
      </View>

      <View style={[s.divider, { backgroundColor: colors.border }]} />

      <View style={s.row}>
        <Text style={[s.label, { color: colors.mutedForeground }]}>Amount Invoiced</Text>
        <Text style={[s.value, { color: colors.foreground }]}>{fmt(budgetInvoiced)}</Text>
      </View>

      <View style={s.row}>
        <Text style={[s.label, { color: colors.mutedForeground }]}>Amount Paid</Text>
        <Text style={[s.value, { color: "#22c55e" }]}>{fmt(budgetPaid)}</Text>
      </View>

      <View style={s.row}>
        <Text style={[s.labelBold, { color: colors.foreground }]}>Outstanding Balance</Text>
        <Text style={[s.valueBold, { color: outstanding > 0 ? "#ef4444" : "#22c55e" }]}>{fmt(outstanding)}</Text>
      </View>

      {/* Progress bar */}
      <View style={[s.progressTrack, { backgroundColor: colors.muted }]}>
        <View style={[s.progressFill, { width: `${paidPct}%` as any }]} />
      </View>
      <Text style={[s.pctLabel, { color: colors.mutedForeground }]}>{paidPct}% paid</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
    gap: 10,
  },
  header: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.1,
    marginBottom: 2,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  labelBold: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  value: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  valueBold: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
  },
  divider: {
    height: 1,
    marginVertical: 2,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
    marginTop: 6,
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
    backgroundColor: "#f59e0b",
  },
  pctLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    textAlign: "right",
    marginTop: 2,
  },
});

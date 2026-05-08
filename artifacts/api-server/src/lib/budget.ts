import { db, projectsTable, changeOrdersTable, invoicesTable, selectionsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { sql } from "drizzle-orm";

/**
 * Recomputes project budget fields from scratch by querying all approved change orders,
 * selection budget impacts, paid invoices, and created invoices.
 * Safe to call after any budget-affecting operation.
 */
export async function recalculateProjectBudget(projectId: string): Promise<void> {
  const [approvedCOs] = await db
    .select({ total: sql<number>`COALESCE(SUM(${changeOrdersTable.costImpact}), 0)::int` })
    .from(changeOrdersTable)
    .where(and(eq(changeOrdersTable.projectId, projectId), eq(changeOrdersTable.status, "approved")));

  const [selectionImpact] = await db
    .select({ total: sql<number>`COALESCE(SUM(${selectionsTable.budgetImpact}), 0)::int` })
    .from(selectionsTable)
    .where(and(eq(selectionsTable.projectId, projectId), sql`${selectionsTable.selectedOptionId} IS NOT NULL`));

  const [allInvoices] = await db
    .select({ total: sql<number>`COALESCE(SUM(${invoicesTable.total}), 0)::int` })
    .from(invoicesTable)
    .where(eq(invoicesTable.projectId, projectId));

  const [paidInvoices] = await db
    .select({ total: sql<number>`COALESCE(SUM(${invoicesTable.amountPaid}), 0)::int` })
    .from(invoicesTable)
    .where(and(eq(invoicesTable.projectId, projectId), eq(invoicesTable.status, "paid")));

  const budgetApprovedChanges = (approvedCOs?.total ?? 0) + (selectionImpact?.total ?? 0);
  const budgetInvoiced = allInvoices?.total ?? 0;
  const budgetPaid = paidInvoices?.total ?? 0;

  await db
    .update(projectsTable)
    .set({ budgetApprovedChanges, budgetInvoiced, budgetPaid })
    .where(eq(projectsTable.id, projectId));
}

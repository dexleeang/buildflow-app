import { db, projectsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

export async function getUserProjectIds(userId: string, role: string): Promise<string[]> {
  let rows: { id: string }[];
  if (role === "builder") {
    rows = await db
      .select({ id: projectsTable.id })
      .from(projectsTable)
      .where(eq(projectsTable.builderId, userId));
  } else if (role === "contractor") {
    rows = await db
      .select({ id: projectsTable.id })
      .from(projectsTable)
      .where(sql`${projectsTable.contractorIds} @> ${JSON.stringify([userId])}::jsonb`);
  } else {
    rows = await db
      .select({ id: projectsTable.id })
      .from(projectsTable)
      .where(eq(projectsTable.clientId, userId));
  }
  return rows.map((r) => r.id);
}

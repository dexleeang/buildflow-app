import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, projectsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/contractors/available", async (req, res) => {
  const { userId: builderId } = req.user!;

  const contractors = await db
    .select({
      id: usersTable.id,
      fullName: usersTable.fullName,
      email: usersTable.email,
      companyName: usersTable.companyName,
    })
    .from(usersTable)
    .where(eq(usersTable.role, "contractor"));

  const builderProjects = await db
    .select({ contractorIds: projectsTable.contractorIds })
    .from(projectsTable)
    .where(eq(projectsTable.builderId, builderId));

  const workedWithIds = new Set(
    builderProjects.flatMap((p) => p.contractorIds ?? []),
  );

  const result = contractors.map((c) => ({
    ...c,
    workedWithBuilder: workedWithIds.has(c.id),
  }));

  return res.json(result);
});

export default router;

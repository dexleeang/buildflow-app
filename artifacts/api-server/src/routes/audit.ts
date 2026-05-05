import { Router, type IRouter, type Request, type Response } from "express";
import { db, projectAuditLogTable, projectsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

async function checkProjectAccess(projectId: string, userId: string, role: string): Promise<boolean> {
  const [proj] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId)).limit(1);
  if (!proj) return false;
  return (
    (role === "builder" && proj.builderId === userId) ||
    (role === "contractor" && (proj.contractorIds as string[]).includes(userId)) ||
    (role === "client" && proj.clientId === userId)
  );
}

router.get("/projects/:id/audit", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  const projectId = req.params.id as string;
  try {
    const ok = await checkProjectAccess(projectId, userId, role);
    if (!ok) { res.status(403).json({ error: "Forbidden" }); return; }
    const rows = await db.select().from(projectAuditLogTable).where(eq(projectAuditLogTable.projectId, projectId));
    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "GET /projects/:id/audit failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const CreateAuditBody = z.object({
  event:     z.string().min(1),
  actor:     z.string().min(1),
  timestamp: z.string().optional(),
});

router.post("/projects/:id/audit", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  const projectId = req.params.id as string;
  const parsed = CreateAuditBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  try {
    const ok = await checkProjectAccess(projectId, userId, role);
    if (!ok) { res.status(403).json({ error: "Forbidden" }); return; }

    const id = `pa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const [row] = await db
      .insert(projectAuditLogTable)
      .values({
        id,
        projectId,
        event:     parsed.data.event,
        actor:     parsed.data.actor,
        timestamp: parsed.data.timestamp ? new Date(parsed.data.timestamp) : new Date(),
      })
      .returning();
    res.status(201).json(row);
  } catch (err) {
    req.log.error({ err }, "POST /projects/:id/audit failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

import { Router, type IRouter, type Request, type Response } from "express";
import { db, projectsTable } from "@workspace/db";
import { eq, or, sql } from "drizzle-orm";
import { z } from "zod";
import { isProjectAdmin } from "../lib/projectAdmin.js";

const router: IRouter = Router();

function projectsForUser(userId: string, role: string) {
  if (role === "builder") return eq(projectsTable.builderId, userId);
  if (role === "contractor") return or(
    sql`${projectsTable.contractorIds} @> ${JSON.stringify([userId])}::jsonb`,
    eq(projectsTable.builderId, userId),
  );
  return eq(projectsTable.clientId, userId);
}

router.get("/projects", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  try {
    const rows = await db.select().from(projectsTable).where(projectsForUser(userId, role));
    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "GET /projects failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/projects/:id", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  try {
    const [row] = await db
      .select()
      .from(projectsTable)
      .where(eq(projectsTable.id, req.params.id as string))
      .limit(1);
    if (!row) { res.status(404).json({ error: "Project not found" }); return; }

    const hasAccess =
      (role === "builder" && row.builderId === userId) ||
      (role === "contractor" && (
        (row.contractorIds as string[]).includes(userId) ||
        row.builderId === userId ||
        row.contractorAdminId === userId
      )) ||
      (role === "client" && row.clientId === userId);

    if (!hasAccess) { res.status(403).json({ error: "Forbidden" }); return; }
    res.json(row);
  } catch (err) {
    req.log.error({ err }, "GET /projects/:id failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const CreateProjectBody = z.object({
  name:              z.string().min(1),
  address:           z.string().min(1),
  clientId:          z.string().optional(),
  clientEmail:       z.string().email().optional().or(z.literal("")),
  clientName:        z.string().optional(),
  contractorIds:     z.array(z.string()).default([]),
  status:            z.enum(["planning", "active", "on_hold", "completed"]).default("planning"),
  stage:             z.string().default("Pre-Construction"),
  completionPercent: z.number().int().min(0).max(100).default(0),
  startDate:         z.string().min(1),
  estimatedEndDate:  z.string().min(1),
  description:       z.string().default(""),
  projectType:       z.string().optional(),
  squareFootage:     z.number().int().positive().optional(),
  floors:            z.number().int().positive().optional(),
});

router.post("/projects", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role === "client") { res.status(403).json({ error: "Forbidden" }); return; }

  const parsed = CreateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }

  try {
    const id = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const clientId = parsed.data.clientId ?? userId;
    const { clientId: _omit, ...rest } = parsed.data;

    const ownerRole = role === "contractor" ? "contractor" : "builder";
    const contractorAdminId = role === "contractor" ? userId : null;

    const [row] = await db
      .insert(projectsTable)
      .values({
        id,
        builderId: userId,
        clientId,
        ownerRole,
        ...(contractorAdminId ? { contractorAdminId } : {}),
        ...rest,
      } as any)
      .returning();
    res.status(201).json(row);
  } catch (err) {
    req.log.error({ err }, "POST /projects failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const UpdateStatusBody = z.object({
  status: z.enum(["planning", "active", "on_hold", "completed"]),
});

router.patch("/projects/:id/status", async (req: Request, res: Response): Promise<void> => {
  const { userId } = req.user!;
  const parsed = UpdateStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  try {
    const projectId = req.params.id as string;
    const [existing] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId)).limit(1);
    if (!existing) { res.status(404).json({ error: "Project not found" }); return; }
    if (!isProjectAdmin(existing, userId)) { res.status(403).json({ error: "Forbidden" }); return; }
    const [row] = await db
      .update(projectsTable)
      .set({ status: parsed.data.status })
      .where(eq(projectsTable.id, projectId))
      .returning();
    res.json(row);
  } catch (err) {
    req.log.error({ err }, "PATCH /projects/:id/status failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

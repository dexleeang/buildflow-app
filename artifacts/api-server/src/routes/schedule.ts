import { Router, type IRouter, type Request, type Response } from "express";
import { db, scheduleItemsTable, projectsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

router.get("/projects/:id/schedule", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  const projectId = req.params.id as string;
  try {
    const [proj] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId)).limit(1);
    if (!proj) { res.status(404).json({ error: "Project not found" }); return; }

    const hasAccess =
      (role === "builder" && proj.builderId === userId) ||
      (role === "contractor" && (proj.contractorIds as string[]).includes(userId)) ||
      (role === "client" && proj.clientId === userId);
    if (!hasAccess) { res.status(403).json({ error: "Forbidden" }); return; }

    const rows = await db.select().from(scheduleItemsTable).where(eq(scheduleItemsTable.projectId, projectId));
    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "GET /projects/:id/schedule failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const CreateScheduleBody = z.object({
  projectId:   z.string().min(1),
  title:       z.string().min(1),
  description: z.string().optional(),
  startDate:   z.string().min(1),
  endDate:     z.string().min(1),
  status:      z.enum(["upcoming", "in_progress", "delayed", "completed"]).default("upcoming"),
  assignedTo:  z.array(z.string()).optional(),
});

router.post("/schedule", async (req: Request, res: Response): Promise<void> => {
  const { role } = req.user!;
  if (role === "client") { res.status(403).json({ error: "Forbidden" }); return; }

  const parsed = CreateScheduleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }
  try {
    const id = `sched-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const [row] = await db.insert(scheduleItemsTable).values({ id, ...parsed.data }).returning();
    res.status(201).json(row);
  } catch (err) {
    req.log.error({ err }, "POST /schedule failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const UpdateScheduleBody = z.object({
  status: z.enum(["upcoming", "in_progress", "delayed", "completed"]).optional(),
  title:  z.string().optional(),
});

router.patch("/schedule/:id", async (req: Request, res: Response): Promise<void> => {
  const parsed = UpdateScheduleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  try {
    const [row] = await db
      .update(scheduleItemsTable)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .set(parsed.data as any)
      .where(eq(scheduleItemsTable.id, req.params.id as string))
      .returning();
    if (!row) { res.status(404).json({ error: "Schedule item not found" }); return; }
    res.json(row);
  } catch (err) {
    req.log.error({ err }, "PATCH /schedule/:id failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

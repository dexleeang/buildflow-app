import { Router, type IRouter, type Request, type Response } from "express";
import { db, calendarEventsTable } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getUserProjectIds } from "../lib/db-helpers.js";

const router: IRouter = Router();

router.get("/calendar-events", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  try {
    const projectIds = await getUserProjectIds(userId, role);
    if (projectIds.length === 0) { res.json([]); return; }
    const rows = await db.select().from(calendarEventsTable).where(inArray(calendarEventsTable.projectId, projectIds));
    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "GET /calendar-events failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const CreateCalendarEventBody = z.object({
  projectId:     z.string().min(1),
  title:         z.string().min(1),
  type:          z.enum(["milestone", "site_visit", "inspection", "delivery", "meeting", "personal_note"]),
  description:   z.string().optional(),
  date:          z.string().min(1),
  time:          z.string().optional(),
  visibility:    z.enum(["everyone", "private"]).default("everyone"),
  createdBy:     z.string().min(1),
  createdByName: z.string().min(1),
  createdByRole: z.enum(["builder", "contractor", "client"]),
});

router.post("/calendar-events", async (req: Request, res: Response): Promise<void> => {
  const parsed = CreateCalendarEventBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }
  try {
    const id = `ce-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const [row] = await db.insert(calendarEventsTable).values({ id, ...parsed.data }).returning();
    res.status(201).json(row);
  } catch (err) {
    req.log.error({ err }, "POST /calendar-events failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/calendar-events/:id", async (req: Request, res: Response): Promise<void> => {
  try {
    const [row] = await db
      .delete(calendarEventsTable)
      .where(eq(calendarEventsTable.id, req.params.id as string))
      .returning();
    if (!row) { res.status(404).json({ error: "Event not found" }); return; }
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "DELETE /calendar-events/:id failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

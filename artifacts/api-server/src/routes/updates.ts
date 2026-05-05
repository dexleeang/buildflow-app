import { Router, type IRouter, type Request, type Response } from "express";
import { db, dailyUpdatesTable, projectsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

router.get("/projects/:id/updates", async (req: Request, res: Response): Promise<void> => {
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

    const rows = await db.select().from(dailyUpdatesTable).where(eq(dailyUpdatesTable.projectId, projectId));
    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "GET /projects/:id/updates failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const UpdatePhotoSchema = z.object({
  id:       z.string(),
  label:    z.string().optional(),
  color:    z.string(),
  category: z.string().optional(),
  uri:      z.string().optional(),
});

const CreateUpdateBody = z.object({
  projectId:       z.string().min(1),
  authorId:        z.string().min(1),
  authorName:      z.string().min(1),
  authorRole:      z.string().min(1),
  date:            z.string().min(1),
  title:           z.string().optional(),
  content:         z.string().min(1),
  weather:         z.string().optional(),
  blockers:        z.string().optional(),
  photos:          z.array(UpdatePhotoSchema).default([]),
  category:        z.string().optional(),
  isOfficialUpdate: z.boolean().optional(),
  voicePosted:     z.boolean().optional(),
});

router.post("/updates", async (req: Request, res: Response): Promise<void> => {
  const parsed = CreateUpdateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }
  try {
    const id = `upd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const [row] = await db
      .insert(dailyUpdatesTable)
      .values({ id, ...parsed.data })
      .returning();
    res.status(201).json(row);
  } catch (err) {
    req.log.error({ err }, "POST /updates failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

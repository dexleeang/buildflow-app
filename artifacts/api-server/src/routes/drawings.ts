import { Router, type IRouter, type Request, type Response } from "express";
import { db, drawingsTable, projectsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

type DrawingRow = typeof drawingsTable.$inferSelect;

function mapDrawing(row: DrawingRow) {
  return {
    id:             row.id,
    projectId:      row.projectId,
    name:           row.name,
    category:       row.category,
    version:        row.version ?? 1,
    versionNote:    row.versionNote ?? undefined,
    fileType:       row.fileType,
    uploadedBy:     row.uploadedById,
    uploadedByName: row.uploadedByName,
    uploadedByRole: row.uploadedByRole,
    uploadedAt:     row.uploadedAt?.toISOString() ?? new Date().toISOString(),
    baseDrawingId:  row.baseDrawingId ?? row.id,
    url:            row.url ?? undefined,
  };
}

router.get("/projects/:id/drawings", async (req: Request, res: Response): Promise<void> => {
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

    const rows = await db.select().from(drawingsTable).where(eq(drawingsTable.projectId, projectId));
    res.json(rows.map(mapDrawing));
  } catch (err) {
    req.log.error({ err }, "GET /projects/:id/drawings failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const CreateDrawingBody = z.object({
  projectId:      z.string().min(1),
  name:           z.string().min(1),
  category:       z.enum(["architectural", "structural", "electrical", "plumbing", "hvac", "civil", "landscape", "other"]),
  version:        z.number().int().min(1).default(1),
  versionNote:    z.string().optional(),
  fileType:       z.enum(["pdf", "dwg", "png", "jpg"]),
  uploadedBy:     z.string().min(1),
  uploadedByName: z.string().min(1),
  uploadedByRole: z.string().min(1),
  baseDrawingId:  z.string().optional(),
  url:            z.string().optional(),
});

router.post("/drawings", async (req: Request, res: Response): Promise<void> => {
  const { role } = req.user!;
  if (role === "client") { res.status(403).json({ error: "Forbidden" }); return; }

  const parsed = CreateDrawingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }
  try {
    const id = `drw-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const { uploadedBy, ...rest } = parsed.data;
    const [row] = await db
      .insert(drawingsTable)
      .values({
        id,
        ...rest,
        uploadedById:  uploadedBy,
        baseDrawingId: parsed.data.baseDrawingId ?? id,
      })
      .returning();
    res.status(201).json(mapDrawing(row));
  } catch (err) {
    req.log.error({ err }, "POST /drawings failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

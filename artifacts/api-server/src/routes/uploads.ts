import { Router, Request, Response, NextFunction } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";
import { db, filesTable, projectsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

const router = Router();

const uploadsDir = path.resolve(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// ── Multer — any file type, 50 MB ─────────────────────────────────────────────

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const projectId = req.body?.projectId ?? "general";
    const projectDir = path.join(uploadsDir, projectId);
    if (!fs.existsSync(projectDir)) fs.mkdirSync(projectDir, { recursive: true });
    cb(null, projectDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || "";
    cb(null, `${randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
});

// ── POST /files/upload ────────────────────────────────────────────────────────

router.post(
  "/files/upload",
  (req: Request, res: Response, next: NextFunction) => {
    upload.single("file")(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        res.status(400).json({ error: err.message });
        return;
      }
      if (err instanceof Error) {
        res.status(400).json({ error: err.message });
        return;
      }
      next();
    });
  },
  async (req: Request, res: Response): Promise<void> => {
    const { userId, role } = req.user!;
    if (!req.file) { res.status(400).json({ error: "No file uploaded" }); return; }

    const projectId = req.body?.projectId as string | undefined;
    if (!projectId) { res.status(400).json({ error: "projectId is required" }); return; }

    try {
      const [proj] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId)).limit(1);
      if (!proj) { res.status(404).json({ error: "Project not found" }); return; }

      const isBuilder = role === "builder" && proj.builderId === userId;
      const isContractor = role === "contractor" && ((proj.contractorIds as string[]).includes(userId) || proj.contractorAdminId === userId);
      if (!isBuilder && !isContractor) { res.status(403).json({ error: "Forbidden" }); return; }

      const folder = (req.body?.folder as string | undefined) ?? "General";
      const description = req.body?.description as string | undefined;

      const url = `/uploads/${projectId}/${req.file.filename}`;
      const id = `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      const [row] = await db.insert(filesTable).values({
        id,
        projectId,
        uploadedBy: userId,
        uploadedByName: req.body?.uploaderName ?? "Unknown",
        uploadedByRole: role,
        fileName: req.file.originalname,
        fileType: req.file.mimetype,
        fileSize: req.file.size,
        url,
        folder,
        description,
      }).returning();

      res.status(201).json(row);
    } catch (err) {
      req.log.error({ err }, "POST /files/upload failed");
      res.status(500).json({ error: "Internal server error" });
    }
  },
);

// ── GET /files/:projectId ─────────────────────────────────────────────────────

router.get("/files/:projectId", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  const projectId = req.params.projectId as string;

  try {
    const [proj] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId)).limit(1);
    if (!proj) { res.status(404).json({ error: "Project not found" }); return; }

    const isBuilder = role === "builder" && proj.builderId === userId;
    const isContractor = role === "contractor" && ((proj.contractorIds as string[]).includes(userId) || proj.contractorAdminId === userId);
    const isClient = role === "client" && proj.clientId === userId;
    if (!isBuilder && !isContractor && !isClient) { res.status(403).json({ error: "Forbidden" }); return; }

    const rows = await db.select().from(filesTable).where(eq(filesTable.projectId, projectId));

    // Group by folder
    const grouped: Record<string, typeof rows> = {};
    for (const row of rows) {
      const f = row.folder ?? "General";
      if (!grouped[f]) grouped[f] = [];
      grouped[f].push(row);
    }

    res.json({ files: rows, grouped });
  } catch (err) {
    req.log.error({ err }, "GET /files/:projectId failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── DELETE /files/:id ─────────────────────────────────────────────────────────

router.delete("/files/:id", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;

  try {
    const [file] = await db.select().from(filesTable).where(eq(filesTable.id, req.params.id as string)).limit(1);
    if (!file) { res.status(404).json({ error: "File not found" }); return; }

    const [proj] = await db.select().from(projectsTable).where(eq(projectsTable.id, file.projectId)).limit(1);
    if (!proj) { res.status(404).json({ error: "Project not found" }); return; }

    const isUploader = file.uploadedBy === userId;
    const isBuilder = role === "builder" && proj.builderId === userId;
    if (!isUploader && !isBuilder) { res.status(403).json({ error: "Forbidden" }); return; }

    await db.delete(filesTable).where(eq(filesTable.id, file.id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "DELETE /files/:id failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── PATCH /files/:id ─────────────────────────────────────────────────────────

const UpdateFileBody = z.object({
  folder:      z.string().optional(),
  description: z.string().optional(),
});

router.patch("/files/:id", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  const parsed = UpdateFileBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid body" }); return; }

  try {
    const [file] = await db.select().from(filesTable).where(eq(filesTable.id, req.params.id as string)).limit(1);
    if (!file) { res.status(404).json({ error: "File not found" }); return; }

    const [proj] = await db.select().from(projectsTable).where(eq(projectsTable.id, file.projectId)).limit(1);
    if (!proj) { res.status(404).json({ error: "Project not found" }); return; }

    const isUploader = file.uploadedBy === userId;
    const isBuilder = role === "builder" && proj.builderId === userId;
    if (!isUploader && !isBuilder) { res.status(403).json({ error: "Forbidden" }); return; }

    const [updated] = await db.update(filesTable).set(parsed.data).where(eq(filesTable.id, file.id)).returning();
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "PATCH /files/:id failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Legacy PDF upload ─────────────────────────────────────────────────────────

const pdfUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || ".pdf";
      cb(null, `${randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === "application/pdf") cb(null, true);
    else cb(new Error("Only PDF files are allowed"));
  },
});

router.post(
  "/uploads/pdf",
  (req: Request, res: Response, next: NextFunction) => {
    pdfUpload.single("file")(req, res, (err) => {
      if (err instanceof multer.MulterError) { res.status(400).json({ error: err.message }); return; }
      if (err instanceof Error) { res.status(400).json({ error: err.message }); return; }
      next();
    });
  },
  (req: Request, res: Response) => {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    return res.json({ url: `/uploads/${req.file.filename}` });
  },
);

export default router;

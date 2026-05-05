import { Router, type IRouter, type Request, type Response } from "express";
import { db, messagesTable, projectsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { z } from "zod";
import { getUserProjectIds } from "../lib/db-helpers.js";

const router: IRouter = Router();

router.get("/projects/:id/messages", async (req: Request, res: Response): Promise<void> => {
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

    const rows = await db.select().from(messagesTable).where(eq(messagesTable.projectId, projectId));
    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "GET /projects/:id/messages failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const CreateMessageBody = z.object({
  projectId:   z.string().min(1),
  threadId:    z.string().min(1),
  senderId:    z.string().min(1),
  senderName:  z.string().min(1),
  senderRole:  z.string().min(1),
  content:     z.string().min(1),
  attachments: z.array(z.unknown()).optional(),
});

router.post("/messages", async (req: Request, res: Response): Promise<void> => {
  const parsed = CreateMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }
  try {
    const id = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const [row] = await db
      .insert(messagesTable)
      .values({
        id: id,
        projectId:   parsed.data.projectId,
        threadId:    parsed.data.threadId,
        senderId:    parsed.data.senderId,
        senderName:  parsed.data.senderName,
        senderRole:  parsed.data.senderRole,
        content:     parsed.data.content,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        attachments: (parsed.data.attachments ?? []) as any,
        isRead:      false,
      })
      .returning();
    res.status(201).json(row);
  } catch (err) {
    req.log.error({ err }, "POST /messages failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const MarkReadBody = z.object({
  projectId: z.string().min(1),
  userId:    z.string().min(1),
});

router.patch("/messages/read", async (req: Request, res: Response): Promise<void> => {
  const parsed = MarkReadBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  try {
    await db
      .update(messagesTable)
      .set({ isRead: true })
      .where(
        and(
          eq(messagesTable.projectId, parsed.data.projectId),
          sql`${messagesTable.senderId} != ${parsed.data.userId}`
        )
      );
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "PATCH /messages/read failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

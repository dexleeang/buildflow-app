import { Router, type IRouter, type Request, type Response } from "express";
import { db, approvalsTable } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getUserProjectIds } from "../lib/db-helpers.js";

const router: IRouter = Router();

router.get("/approvals", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  try {
    const projectIds = await getUserProjectIds(userId, role);
    if (projectIds.length === 0) { res.json([]); return; }
    const rows = await db.select().from(approvalsTable).where(inArray(approvalsTable.projectId, projectIds));
    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "GET /approvals failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const CreateApprovalBody = z.object({
  projectId:       z.string().min(1),
  type:            z.enum(["quote", "change_order", "file"]),
  title:           z.string().min(1),
  submittedBy:     z.string().min(1),
  submittedByRole: z.string().min(1),
  priceImpact:     z.number().default(0),
  scheduleImpact:  z.number().default(0),
  status:          z.enum(["pending", "approved", "rejected"]).default("pending"),
  description:     z.string().optional(),
  quoteId:         z.string().optional(),
});

router.post("/approvals", async (req: Request, res: Response): Promise<void> => {
  const parsed = CreateApprovalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }
  try {
    const id = `appr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const [row] = await db.insert(approvalsTable).values({ id, ...parsed.data }).returning();
    res.status(201).json(row);
  } catch (err) {
    req.log.error({ err }, "POST /approvals failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const UpdateApprovalBody = z.object({
  status: z.enum(["pending", "approved", "rejected"]),
});

router.patch("/approvals/:id", async (req: Request, res: Response): Promise<void> => {
  const parsed = UpdateApprovalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  try {
    const [row] = await db
      .update(approvalsTable)
      .set({ status: parsed.data.status })
      .where(eq(approvalsTable.id, req.params.id as string))
      .returning();
    if (!row) { res.status(404).json({ error: "Approval not found" }); return; }
    res.json(row);
  } catch (err) {
    req.log.error({ err }, "PATCH /approvals/:id failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const SignApprovalBody = z.object({
  signedName:       z.string().min(1),
  signatureType:    z.enum(["typed", "drawn"]),
  signatureComment: z.string().optional(),
});

router.patch("/approvals/:id/sign", async (req: Request, res: Response): Promise<void> => {
  const parsed = SignApprovalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  try {
    const [row] = await db
      .update(approvalsTable)
      .set({
        status:           "approved",
        signedName:       parsed.data.signedName,
        signatureType:    parsed.data.signatureType,
        signatureComment: parsed.data.signatureComment,
        signedAt:         new Date(),
      })
      .where(eq(approvalsTable.id, req.params.id as string))
      .returning();
    if (!row) { res.status(404).json({ error: "Approval not found" }); return; }
    res.json(row);
  } catch (err) {
    req.log.error({ err }, "PATCH /approvals/:id/sign failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

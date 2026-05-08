import { Router, type IRouter, type Request, type Response } from "express";
import { db, changeOrdersTable, projectsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { recalculateProjectBudget } from "../lib/budget.js";

const router: IRouter = Router();

router.get("/projects/:id/change-orders", async (req: Request, res: Response): Promise<void> => {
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

    const rows = await db.select().from(changeOrdersTable).where(eq(changeOrdersTable.projectId, projectId));
    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "GET /projects/:id/change-orders failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const CreateChangeOrderBody = z.object({
  projectId:       z.string().min(1),
  title:           z.string().min(1),
  description:     z.string().min(1),
  costImpact:      z.number().default(0),
  timeImpact:      z.number().default(0),
  status:          z.enum(["draft", "submitted", "approved", "rejected"]).default("submitted"),
  submittedBy:     z.string().min(1),
  submittedByRole: z.string().min(1),
});

router.post("/change-orders", async (req: Request, res: Response): Promise<void> => {
  const parsed = CreateChangeOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }
  try {
    const id = `co-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const [row] = await db.insert(changeOrdersTable).values({ id, ...parsed.data }).returning();
    res.status(201).json(row);
  } catch (err) {
    req.log.error({ err }, "POST /change-orders failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const UpdateChangeOrderBody = z.object({
  status: z.enum(["draft", "submitted", "approved", "rejected"]),
});

router.patch("/change-orders/:id", async (req: Request, res: Response): Promise<void> => {
  const parsed = UpdateChangeOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  try {
    const [row] = await db
      .update(changeOrdersTable)
      .set({ status: parsed.data.status })
      .where(eq(changeOrdersTable.id, req.params.id as string))
      .returning();
    if (!row) { res.status(404).json({ error: "Change order not found" }); return; }

    if (parsed.data.status === "approved") {
      await recalculateProjectBudget(row.projectId);
    }

    res.json(row);
  } catch (err) {
    req.log.error({ err }, "PATCH /change-orders/:id failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

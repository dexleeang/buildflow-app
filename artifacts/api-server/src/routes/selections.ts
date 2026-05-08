import { Router, type IRouter, type Request, type Response } from "express";
import { db, selectionsTable, projectsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { recalculateProjectBudget } from "../lib/budget.js";

const router: IRouter = Router();

// ── List selections for a project ─────────────────────────────────────────────

router.get("/selections/:projectId", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  const projectId = req.params.projectId as string;

  try {
    const [proj] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId)).limit(1);
    if (!proj) { res.status(404).json({ error: "Project not found" }); return; }

    const isBuilder = role === "builder" && proj.builderId === userId;
    const isContractor = role === "contractor" && ((proj.contractorIds as string[]).includes(userId) || proj.contractorAdminId === userId);
    const isClient = role === "client" && proj.clientId === userId;
    if (!isBuilder && !isContractor && !isClient) {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    const rows = await db.select().from(selectionsTable).where(eq(selectionsTable.projectId, projectId));
    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "GET /selections/:projectId failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Create a selection ────────────────────────────────────────────────────────

const SelectionOptionSchema = z.object({
  label:       z.string().min(1),
  description: z.string().optional(),
  priceImpact: z.number().optional(),
  imageUrl:    z.string().optional(),
  notes:       z.string().optional(),
});

const CreateSelectionBody = z.object({
  projectId:   z.string().min(1),
  category:    z.string().min(1),
  title:       z.string().min(1),
  description: z.string().optional(),
  deadline:    z.string().optional(),
  options:     z.array(SelectionOptionSchema).min(2, "Minimum 2 options required"),
});

router.post("/selections", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role === "client") { res.status(403).json({ error: "Forbidden" }); return; }

  const parsed = CreateSelectionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }

  try {
    const [proj] = await db.select().from(projectsTable).where(eq(projectsTable.id, parsed.data.projectId)).limit(1);
    if (!proj) { res.status(404).json({ error: "Project not found" }); return; }

    const isBuilder = role === "builder" && proj.builderId === userId;
    const isAdminContractor = role === "contractor" && proj.contractorAdminId === userId;
    if (!isBuilder && !isAdminContractor) {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    const id = `sel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const options = parsed.data.options.map((opt, i) => ({
      id: `opt-${Date.now()}-${i}`,
      ...opt,
      priceImpact: opt.priceImpact ?? 0,
    }));

    const [row] = await db
      .insert(selectionsTable)
      .values({
        id,
        projectId:   parsed.data.projectId,
        createdBy:   userId,
        category:    parsed.data.category,
        title:       parsed.data.title,
        description: parsed.data.description,
        deadline:    parsed.data.deadline,
        options:     options as Record<string, unknown>[],
        status:      "pending",
      })
      .returning();

    res.status(201).json(row);
  } catch (err) {
    req.log.error({ err }, "POST /selections failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Choose an option (client or builder on behalf) ────────────────────────────

const ChooseBody = z.object({ optionId: z.string().min(1) });

router.patch("/selections/:id/choose", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  const parsed = ChooseBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }

  try {
    const [sel] = await db.select().from(selectionsTable).where(eq(selectionsTable.id, req.params.id as string)).limit(1);
    if (!sel) { res.status(404).json({ error: "Selection not found" }); return; }
    if (sel.status === "locked") { res.status(400).json({ error: "Selection is locked" }); return; }

    const [proj] = await db.select().from(projectsTable).where(eq(projectsTable.id, sel.projectId)).limit(1);
    if (!proj) { res.status(404).json({ error: "Project not found" }); return; }

    const isClient = role === "client" && proj.clientId === userId;
    const isBuilder = role === "builder" && proj.builderId === userId;
    if (!isClient && !isBuilder) { res.status(403).json({ error: "Forbidden" }); return; }

    type SelectionOption = { id: string; priceImpact?: number };
    const options = (sel.options as unknown as SelectionOption[]) ?? [];
    const chosen = options.find((o) => o.id === parsed.data.optionId);
    if (!chosen) { res.status(400).json({ error: "Option not found on this selection" }); return; }

    const priceImpactCents = Math.round((chosen.priceImpact ?? 0) * 100);

    const [updated] = await db
      .update(selectionsTable)
      .set({
        selectedOptionId: parsed.data.optionId,
        selectedAt:       new Date(),
        selectedBy:       userId,
        status:           "decided",
        budgetImpact:     priceImpactCents,
      })
      .where(eq(selectionsTable.id, sel.id))
      .returning();

    if (priceImpactCents !== 0) {
      await recalculateProjectBudget(sel.projectId);
    }

    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "PATCH /selections/:id/choose failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Approve a selection ───────────────────────────────────────────────────────

router.patch("/selections/:id/approve", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role !== "builder") { res.status(403).json({ error: "Builder only" }); return; }

  try {
    const [sel] = await db.select().from(selectionsTable).where(eq(selectionsTable.id, req.params.id as string)).limit(1);
    if (!sel) { res.status(404).json({ error: "Selection not found" }); return; }

    const [proj] = await db.select().from(projectsTable).where(and(eq(projectsTable.id, sel.projectId), eq(projectsTable.builderId, userId))).limit(1);
    if (!proj) { res.status(403).json({ error: "Forbidden" }); return; }

    const [updated] = await db
      .update(selectionsTable)
      .set({ status: "approved", approvedAt: new Date(), approvedBy: userId })
      .where(eq(selectionsTable.id, sel.id))
      .returning();

    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "PATCH /selections/:id/approve failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Lock a selection ──────────────────────────────────────────────────────────

router.patch("/selections/:id/lock", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role !== "builder") { res.status(403).json({ error: "Builder only" }); return; }

  try {
    const [sel] = await db.select().from(selectionsTable).where(eq(selectionsTable.id, req.params.id as string)).limit(1);
    if (!sel) { res.status(404).json({ error: "Selection not found" }); return; }

    const [proj] = await db.select().from(projectsTable).where(and(eq(projectsTable.id, sel.projectId), eq(projectsTable.builderId, userId))).limit(1);
    if (!proj) { res.status(403).json({ error: "Forbidden" }); return; }

    const [updated] = await db
      .update(selectionsTable)
      .set({ status: "locked", lockedAt: new Date() })
      .where(eq(selectionsTable.id, sel.id))
      .returning();

    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "PATCH /selections/:id/lock failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Delete a selection ────────────────────────────────────────────────────────

router.delete("/selections/:id", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role !== "builder") { res.status(403).json({ error: "Builder only" }); return; }

  try {
    const [sel] = await db.select().from(selectionsTable).where(eq(selectionsTable.id, req.params.id as string)).limit(1);
    if (!sel) { res.status(404).json({ error: "Selection not found" }); return; }

    const [proj] = await db.select().from(projectsTable).where(and(eq(projectsTable.id, sel.projectId), eq(projectsTable.builderId, userId))).limit(1);
    if (!proj) { res.status(403).json({ error: "Forbidden" }); return; }

    if (sel.status !== "pending" || sel.selectedOptionId) {
      res.status(400).json({ error: "Can only delete pending selections with no chosen option" }); return;
    }

    await db.delete(selectionsTable).where(eq(selectionsTable.id, sel.id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "DELETE /selections/:id failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

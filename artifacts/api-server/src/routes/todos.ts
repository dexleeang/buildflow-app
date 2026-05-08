import { Router, type IRouter, type Request, type Response } from "express";
import { db, todosTable, projectsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

// ── List todos for a project ──────────────────────────────────────────────────

router.get("/todos/:projectId", async (req: Request, res: Response): Promise<void> => {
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

    let rows;
    if (isBuilder) {
      rows = await db.select().from(todosTable).where(eq(todosTable.projectId, projectId));
    } else if (isContractor) {
      rows = await db
        .select()
        .from(todosTable)
        .where(and(
          eq(todosTable.projectId, projectId),
          sql`(${todosTable.createdBy} = ${userId} OR ${todosTable.assignedTo} @> ${JSON.stringify([userId])}::jsonb)`
        ));
    } else {
      rows = await db
        .select()
        .from(todosTable)
        .where(and(eq(todosTable.projectId, projectId), eq(todosTable.visibleToClient, true)));
    }

    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "GET /todos/:projectId failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Create a todo ─────────────────────────────────────────────────────────────

const ChecklistItemSchema = z.object({
  label: z.string().min(1),
});

const CreateTodoBody = z.object({
  projectId:       z.string().min(1),
  title:           z.string().min(1),
  description:     z.string().optional(),
  dueDate:         z.string().optional(),
  priority:        z.enum(["low", "normal", "high", "urgent"]).default("normal"),
  assignedTo:      z.array(z.string()).default([]),
  assignedToNames: z.array(z.string()).default([]),
  checklistItems:  z.array(ChecklistItemSchema).default([]),
  visibleToClient: z.boolean().default(false),
});

router.post("/todos", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role === "client") { res.status(403).json({ error: "Forbidden" }); return; }

  const parsed = CreateTodoBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }

  try {
    const [proj] = await db.select().from(projectsTable).where(eq(projectsTable.id, parsed.data.projectId)).limit(1);
    if (!proj) { res.status(404).json({ error: "Project not found" }); return; }

    const isBuilder = role === "builder" && proj.builderId === userId;
    const isAdminContractor = role === "contractor" && proj.contractorAdminId === userId;
    if (!isBuilder && !isAdminContractor) { res.status(403).json({ error: "Forbidden" }); return; }

    const id = `todo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const checklistItems = parsed.data.checklistItems.map((item, i) => ({
      id:          `ci-${Date.now()}-${i}`,
      label:       item.label,
      completed:   false,
      completedAt: null,
    }));

    const [row] = await db
      .insert(todosTable)
      .values({
        id,
        projectId:       parsed.data.projectId,
        createdBy:       userId,
        title:           parsed.data.title,
        description:     parsed.data.description,
        dueDate:         parsed.data.dueDate,
        priority:        parsed.data.priority,
        assignedTo:      parsed.data.assignedTo as string[],
        assignedToNames: parsed.data.assignedToNames as string[],
        checklistItems:  checklistItems as Record<string, unknown>[],
        visibleToClient: parsed.data.visibleToClient,
      })
      .returning();

    res.status(201).json(row);
  } catch (err) {
    req.log.error({ err }, "POST /todos failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Update a todo ─────────────────────────────────────────────────────────────

const UpdateTodoBody = z.object({
  title:           z.string().min(1).optional(),
  description:     z.string().optional(),
  dueDate:         z.string().optional(),
  priority:        z.enum(["low", "normal", "high", "urgent"]).optional(),
  assignedTo:      z.array(z.string()).optional(),
  assignedToNames: z.array(z.string()).optional(),
  status:          z.enum(["open", "in_progress", "completed"]).optional(),
  visibleToClient: z.boolean().optional(),
});

router.patch("/todos/:id", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;

  const parsed = UpdateTodoBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }

  try {
    const [todo] = await db.select().from(todosTable).where(eq(todosTable.id, req.params.id as string)).limit(1);
    if (!todo) { res.status(404).json({ error: "Todo not found" }); return; }

    const [proj] = await db.select().from(projectsTable).where(eq(projectsTable.id, todo.projectId)).limit(1);
    if (!proj) { res.status(404).json({ error: "Project not found" }); return; }

    const isBuilder = role === "builder" && proj.builderId === userId;
    const isAdminContractor = role === "contractor" && proj.contractorAdminId === userId;
    const isAssignee = (todo.assignedTo as string[]).includes(userId);
    if (!isBuilder && !isAdminContractor && !isAssignee) { res.status(403).json({ error: "Forbidden" }); return; }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updates: Record<string, any> = { ...parsed.data };
    if (parsed.data.status === "completed") {
      updates.completedAt = new Date();
      updates.completedBy = userId;
    }

    const [updated] = await db
      .update(todosTable)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .set(updates as any)
      .where(eq(todosTable.id, todo.id))
      .returning();

    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "PATCH /todos/:id failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Update a single checklist item ────────────────────────────────────────────

const ChecklistUpdateBody = z.object({
  itemId:    z.string().min(1),
  completed: z.boolean(),
});

router.patch("/todos/:id/checklist", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;

  const parsed = ChecklistUpdateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }

  try {
    const [todo] = await db.select().from(todosTable).where(eq(todosTable.id, req.params.id as string)).limit(1);
    if (!todo) { res.status(404).json({ error: "Todo not found" }); return; }

    const [proj] = await db.select().from(projectsTable).where(eq(projectsTable.id, todo.projectId)).limit(1);
    if (!proj) { res.status(404).json({ error: "Project not found" }); return; }

    const hasAccess =
      (role === "builder" && proj.builderId === userId) ||
      (role === "contractor" && ((proj.contractorIds as string[]).includes(userId) || proj.contractorAdminId === userId)) ||
      (todo.assignedTo as string[]).includes(userId);
    if (!hasAccess) { res.status(403).json({ error: "Forbidden" }); return; }

    type ChecklistItem = { id: string; label: string; completed: boolean; completedAt: string | null };
    const items = (todo.checklistItems as unknown as ChecklistItem[]) ?? [];
    const updated = items.map((item) => {
      if (item.id === parsed.data.itemId) {
        return { ...item, completed: parsed.data.completed, completedAt: parsed.data.completed ? new Date().toISOString() : null };
      }
      return item;
    });

    const allDone = updated.length > 0 && updated.every((i) => i.completed);

    const [row] = await db
      .update(todosTable)
      .set({
        checklistItems: updated as Record<string, unknown>[],
        ...(allDone ? { status: "completed", completedAt: new Date(), completedBy: userId } : {}),
      })
      .where(eq(todosTable.id, todo.id))
      .returning();

    res.json(row);
  } catch (err) {
    req.log.error({ err }, "PATCH /todos/:id/checklist failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Delete a todo ─────────────────────────────────────────────────────────────

router.delete("/todos/:id", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role !== "builder") { res.status(403).json({ error: "Builder only" }); return; }

  try {
    const [todo] = await db.select().from(todosTable).where(eq(todosTable.id, req.params.id as string)).limit(1);
    if (!todo) { res.status(404).json({ error: "Todo not found" }); return; }

    const [proj] = await db.select().from(projectsTable).where(and(eq(projectsTable.id, todo.projectId), eq(projectsTable.builderId, userId))).limit(1);
    if (!proj) { res.status(403).json({ error: "Forbidden" }); return; }

    await db.delete(todosTable).where(eq(todosTable.id, todo.id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "DELETE /todos/:id failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── My tasks (contractor across all projects) ─────────────────────────────────

router.get("/todos/my-tasks/urgent", async (req: Request, res: Response): Promise<void> => {
  const { userId } = req.user!;

  try {
    const rows = await db
      .select()
      .from(todosTable)
      .where(sql`
        ${todosTable.assignedTo} @> ${JSON.stringify([userId])}::jsonb
        AND ${todosTable.status} != 'completed'
      `)
      .limit(10);

    const sorted = rows.sort((a, b) => {
      const pOrder = { urgent: 0, high: 1, normal: 2, low: 3 };
      const pa = pOrder[a.priority as keyof typeof pOrder] ?? 2;
      const pb = pOrder[b.priority as keyof typeof pOrder] ?? 2;
      if (pa !== pb) return pa - pb;
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return 0;
    });

    res.json(sorted.slice(0, 3));
  } catch (err) {
    req.log.error({ err }, "GET /todos/my-tasks/urgent failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

import { Router, type IRouter, type Request, type Response } from "express";
import { db, timeClockTable, projectsTable, usersTable } from "@workspace/db";
import { eq, and, isNull, sql } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

// ── Clock In ──────────────────────────────────────────────────────────────────

const ClockInBody = z.object({
  projectId:     z.string().min(1),
  locationLat:   z.number().optional(),
  locationLng:   z.number().optional(),
  locationLabel: z.string().optional(),
  notes:         z.string().optional(),
});

router.post("/timeclock/clock-in", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role === "client") { res.status(403).json({ error: "Forbidden" }); return; }

  const parsed = ClockInBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }

  try {
    const [proj] = await db
      .select({ id: projectsTable.id, name: projectsTable.name, builderId: projectsTable.builderId })
      .from(projectsTable)
      .where(eq(projectsTable.id, parsed.data.projectId))
      .limit(1);
    if (!proj) { res.status(404).json({ error: "Project not found" }); return; }

    const [existing] = await db
      .select()
      .from(timeClockTable)
      .where(and(eq(timeClockTable.userId, userId), isNull(timeClockTable.clockOutAt)))
      .limit(1);
    if (existing) {
      res.status(400).json({ error: "You are already clocked in. Clock out first." });
      return;
    }

    const [user] = await db.select({ fullName: usersTable.fullName }).from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    const userName = user?.fullName ?? "Unknown";

    const id = `tc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const [entry] = await db
      .insert(timeClockTable)
      .values({
        id,
        projectId: parsed.data.projectId,
        userId,
        userName,
        userRole: role,
        clockInAt: new Date(),
        locationLat: parsed.data.locationLat,
        locationLng: parsed.data.locationLng,
        locationLabel: parsed.data.locationLabel,
        notes: parsed.data.notes,
      })
      .returning();

    res.status(201).json(entry);
  } catch (err) {
    req.log.error({ err }, "POST /timeclock/clock-in failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Clock Out ─────────────────────────────────────────────────────────────────

const ClockOutBody = z.object({
  entryId: z.string().min(1),
  notes:   z.string().optional(),
});

router.post("/timeclock/clock-out", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role === "client") { res.status(403).json({ error: "Forbidden" }); return; }

  const parsed = ClockOutBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }

  try {
    const [entry] = await db
      .select()
      .from(timeClockTable)
      .where(and(eq(timeClockTable.id, parsed.data.entryId), eq(timeClockTable.userId, userId), isNull(timeClockTable.clockOutAt)))
      .limit(1);
    if (!entry) { res.status(404).json({ error: "Open clock-in entry not found" }); return; }

    const now = new Date();
    const diffMs = now.getTime() - new Date(entry.clockInAt).getTime();
    const durationMinutes = Math.round(diffMs / 60000);

    const [updated] = await db
      .update(timeClockTable)
      .set({
        clockOutAt: now,
        durationMinutes,
        notes: parsed.data.notes ?? entry.notes,
      })
      .where(eq(timeClockTable.id, entry.id))
      .returning();

    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "POST /timeclock/clock-out failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Get all entries for a project ─────────────────────────────────────────────

router.get("/timeclock/project/:projectId", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  const projectId = req.params.projectId as string;

  if (role === "client") { res.status(403).json({ error: "Forbidden" }); return; }

  try {
    const [proj] = await db
      .select()
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId))
      .limit(1);
    if (!proj) { res.status(404).json({ error: "Project not found" }); return; }

    const isBuilder = role === "builder" && proj.builderId === userId;
    const isContractorOnProject = role === "contractor" && (proj.contractorIds as string[]).includes(userId);
    const isAdminContractor = role === "contractor" && proj.contractorAdminId === userId;
    if (!isBuilder && !isContractorOnProject && !isAdminContractor) {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    let rows;
    if (isBuilder) {
      rows = await db.select().from(timeClockTable).where(eq(timeClockTable.projectId, projectId));
    } else {
      rows = await db.select().from(timeClockTable).where(
        and(eq(timeClockTable.projectId, projectId), eq(timeClockTable.userId, userId))
      );
    }
    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "GET /timeclock/project/:projectId failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Get active clock-in entry for current user ────────────────────────────────

router.get("/timeclock/active", async (req: Request, res: Response): Promise<void> => {
  const { userId } = req.user!;
  try {
    const [entry] = await db
      .select()
      .from(timeClockTable)
      .where(and(eq(timeClockTable.userId, userId), isNull(timeClockTable.clockOutAt)))
      .limit(1);
    res.json(entry ?? null);
  } catch (err) {
    req.log.error({ err }, "GET /timeclock/active failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Summary per user for a project ───────────────────────────────────────────

router.get("/timeclock/summary/:projectId", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  const projectId = req.params.projectId as string;

  if (role !== "builder") { res.status(403).json({ error: "Builder only" }); return; }

  try {
    const [proj] = await db
      .select()
      .from(projectsTable)
      .where(and(eq(projectsTable.id, projectId), eq(projectsTable.builderId, userId)))
      .limit(1);
    if (!proj) { res.status(404).json({ error: "Project not found or forbidden" }); return; }

    const rows = await db
      .select({
        userId:        timeClockTable.userId,
        userName:      timeClockTable.userName,
        totalMinutes:  sql<number>`COALESCE(SUM(${timeClockTable.durationMinutes}), 0)::int`,
        entryCount:    sql<number>`COUNT(*)::int`,
      })
      .from(timeClockTable)
      .where(eq(timeClockTable.projectId, projectId))
      .groupBy(timeClockTable.userId, timeClockTable.userName);

    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "GET /timeclock/summary/:projectId failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

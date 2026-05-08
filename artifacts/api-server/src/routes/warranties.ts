import { Router, type IRouter, type Request, type Response } from "express";
import { db, warrantiesTable, projectsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

// ── Helpers ───────────────────────────────────────────────────────────────────

function updateExpiringStatus(warranties: typeof warrantiesTable.$inferSelect[]): typeof warrantiesTable.$inferSelect[] {
  const now = new Date();
  const thirtyDays = 30 * 24 * 3600 * 1000;
  return warranties.map((w) => {
    if (w.status !== "active") return w;
    const end = new Date(w.endDate);
    if (end < now) return { ...w, status: "expired" };
    if (end.getTime() - now.getTime() < thirtyDays) return { ...w, status: "expiring_soon" };
    return w;
  });
}

// ── GET /warranties/:projectId ────────────────────────────────────────────────

router.get("/warranties/:projectId", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  const projectId = req.params.projectId as string;

  try {
    const [proj] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId)).limit(1);
    if (!proj) { res.status(404).json({ error: "Project not found" }); return; }

    const isBuilder = role === "builder" && proj.builderId === userId;
    const isContractor = role === "contractor" && ((proj.contractorIds as string[]).includes(userId) || proj.contractorAdminId === userId);
    const isClient = role === "client" && proj.clientId === userId;
    if (!isBuilder && !isContractor && !isClient) { res.status(403).json({ error: "Forbidden" }); return; }

    const rows = await db.select().from(warrantiesTable).where(eq(warrantiesTable.projectId, projectId));
    const checked = updateExpiringStatus(rows);

    // Persist any status upgrades
    for (const w of checked) {
      const orig = rows.find((r) => r.id === w.id);
      if (orig && orig.status !== w.status) {
        await db.update(warrantiesTable).set({ status: w.status }).where(eq(warrantiesTable.id, w.id));
      }
    }

    res.json(checked);
  } catch (err) {
    req.log.error({ err }, "GET /warranties/:projectId failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /warranties ──────────────────────────────────────────────────────────

const CreateWarrantyBody = z.object({
  projectId:        z.string().min(1),
  title:            z.string().min(1),
  description:      z.string().min(1),
  category:         z.string().min(1),
  startDate:        z.string().min(1),
  endDate:          z.string().min(1),
  warrantyProvider: z.string().optional(),
  contactInfo:      z.string().optional(),
  documentUrl:      z.string().optional(),
});

router.post("/warranties", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role === "client") { res.status(403).json({ error: "Forbidden" }); return; }

  const parsed = CreateWarrantyBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid body", details: parsed.error.issues }); return; }

  try {
    const [proj] = await db.select().from(projectsTable).where(eq(projectsTable.id, parsed.data.projectId)).limit(1);
    if (!proj) { res.status(404).json({ error: "Project not found" }); return; }

    const isBuilder = role === "builder" && proj.builderId === userId;
    const isAdminContractor = role === "contractor" && proj.contractorAdminId === userId;
    if (!isBuilder && !isAdminContractor) { res.status(403).json({ error: "Forbidden" }); return; }

    const id = `warr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const [row] = await db.insert(warrantiesTable).values({ id, createdBy: userId, ...parsed.data }).returning();
    res.status(201).json(row);
  } catch (err) {
    req.log.error({ err }, "POST /warranties failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /warranties/:id/claim ────────────────────────────────────────────────

const ClaimBody = z.object({ description: z.string().min(1), claimedByName: z.string().min(1) });

router.post("/warranties/:id/claim", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role !== "client") { res.status(403).json({ error: "Client only" }); return; }

  const parsed = ClaimBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid body" }); return; }

  try {
    const [warranty] = await db.select().from(warrantiesTable).where(eq(warrantiesTable.id, req.params.id as string)).limit(1);
    if (!warranty) { res.status(404).json({ error: "Warranty not found" }); return; }
    if (warranty.status === "expired") { res.status(400).json({ error: "Warranty has expired" }); return; }

    const [proj] = await db.select().from(projectsTable).where(and(eq(projectsTable.id, warranty.projectId), eq(projectsTable.clientId, userId))).limit(1);
    if (!proj) { res.status(403).json({ error: "Forbidden" }); return; }

    type Claim = { id: string; description: string; reportedAt: string; reportedBy: string; resolvedAt?: string; resolution?: string };
    const claims = (warranty.claimsLog as unknown as Claim[]) ?? [];
    const newClaim: Claim = {
      id:          `claim-${Date.now()}`,
      description: parsed.data.description,
      reportedAt:  new Date().toISOString(),
      reportedBy:  parsed.data.claimedByName,
    };
    claims.push(newClaim);

    const [updated] = await db
      .update(warrantiesTable)
      .set({ claimsLog: claims as Record<string, unknown>[], status: "claimed" })
      .where(eq(warrantiesTable.id, warranty.id))
      .returning();

    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "POST /warranties/:id/claim failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── PATCH /warranties/:id/resolve ─────────────────────────────────────────────

const ResolveBody = z.object({ resolution: z.string().min(1) });

router.patch("/warranties/:id/resolve", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role !== "builder") { res.status(403).json({ error: "Builder only" }); return; }

  const parsed = ResolveBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid body" }); return; }

  try {
    const [warranty] = await db.select().from(warrantiesTable).where(eq(warrantiesTable.id, req.params.id as string)).limit(1);
    if (!warranty) { res.status(404).json({ error: "Warranty not found" }); return; }

    const [proj] = await db.select().from(projectsTable).where(and(eq(projectsTable.id, warranty.projectId), eq(projectsTable.builderId, userId))).limit(1);
    if (!proj) { res.status(403).json({ error: "Forbidden" }); return; }

    type Claim = { id: string; description: string; reportedAt: string; reportedBy: string; resolvedAt?: string; resolution?: string };
    const claims = (warranty.claimsLog as unknown as Claim[]) ?? [];
    const lastOpen = [...claims].reverse().find((c) => !c.resolvedAt);
    if (lastOpen) {
      lastOpen.resolvedAt = new Date().toISOString();
      lastOpen.resolution = parsed.data.resolution;
    }

    const [updated] = await db
      .update(warrantiesTable)
      .set({ claimsLog: claims as Record<string, unknown>[], status: "active" })
      .where(eq(warrantiesTable.id, warranty.id))
      .returning();

    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "PATCH /warranties/:id/resolve failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

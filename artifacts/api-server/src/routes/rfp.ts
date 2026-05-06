import { Router, type IRouter, type Request, type Response } from "express";
import { db, rfpsTable, rfpResponsesTable, rfpInvitesTable, projectsTable, usersTable } from "@workspace/db";
import { eq, and, inArray } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const TRADE_CATEGORIES = [
  "Demolition", "Framing", "Plumbing", "Electrical", "HVAC",
  "Roofing", "Insulation", "Drywall", "Finishing", "General",
] as const;

const STAGES = [
  "Pre-Construction", "Foundation", "Framing", "Rough-In",
  "Insulation", "Drywall", "Finishing", "Final Inspections",
] as const;

// ── POST /rfps ────────────────────────────────────────────────────────────────
const CreateRfpBody = z.object({
  projectId:            z.string().min(1),
  title:                z.string().min(1),
  description:          z.string().default(""),
  tradeCategory:        z.enum(TRADE_CATEGORIES),
  stage:                z.enum(STAGES),
  scopeOfWork:          z.string().min(1),
  budgetEstimate:       z.number().int().positive().optional(),
  dueDate:              z.string().min(1),
  inviteAll:            z.boolean().default(false),
  specificContractorIds: z.array(z.string()).default([]),
});

router.post("/rfps", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role !== "builder") { res.status(403).json({ error: "Builder only" }); return; }

  const parsed = CreateRfpBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }
  const { projectId, title, description, tradeCategory, stage, scopeOfWork, budgetEstimate, dueDate, inviteAll, specificContractorIds } = parsed.data;

  try {
    const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId)).limit(1);
    if (!project) { res.status(404).json({ error: "Project not found" }); return; }
    if (project.builderId !== userId) { res.status(403).json({ error: "Forbidden" }); return; }

    const id = `rfp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const [rfp] = await db.insert(rfpsTable).values({
      id, projectId, title, description, tradeCategory, stage, scopeOfWork,
      budgetEstimate: budgetEstimate ?? null,
      dueDate, inviteAll, createdBy: userId,
    }).returning();

    // Determine which contractors to invite
    let contractorIds: string[] = [];
    if (inviteAll) {
      const contractors = await db
        .select({ id: usersTable.id })
        .from(usersTable)
        .where(eq(usersTable.role, "contractor"));
      contractorIds = contractors.map((c) => c.id);
    } else {
      contractorIds = specificContractorIds;
    }

    // Create rfp_invite records
    if (contractorIds.length > 0) {
      const inviteValues = contractorIds.map((cId) => ({
        id: `rfpi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${cId.slice(-4)}`,
        rfpId: id,
        contractorId: cId,
      }));
      await db.insert(rfpInvitesTable).values(inviteValues);
    }

    req.log.info({ rfpId: id, inviteCount: contractorIds.length }, "RFP created");
    res.status(201).json({ ...rfp, inviteCount: contractorIds.length });
  } catch (err) {
    req.log.error({ err }, "POST /rfps failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /rfps/project/:projectId ──────────────────────────────────────────────
router.get("/rfps/project/:projectId", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role === "client") { res.status(403).json({ error: "Forbidden" }); return; }

  const projectId = req.params.projectId as string;
  try {
    const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId)).limit(1);
    if (!project) { res.status(404).json({ error: "Project not found" }); return; }

    let rfps;
    if (role === "builder") {
      rfps = await db.select().from(rfpsTable).where(eq(rfpsTable.projectId, projectId));
    } else {
      // Contractor sees only RFPs they were invited to
      const invites = await db
        .select({ rfpId: rfpInvitesTable.rfpId })
        .from(rfpInvitesTable)
        .where(eq(rfpInvitesTable.contractorId, userId));
      const invitedRfpIds = invites.map((i) => i.rfpId);
      if (invitedRfpIds.length === 0) { res.json([]); return; }
      rfps = await db
        .select()
        .from(rfpsTable)
        .where(and(eq(rfpsTable.projectId, projectId), inArray(rfpsTable.id, invitedRfpIds)));
    }

    // Attach response counts for builders
    const rfpsWithCounts = await Promise.all(rfps.map(async (rfp) => {
      if (role === "builder") {
        const responses = await db.select().from(rfpResponsesTable).where(eq(rfpResponsesTable.rfpId, rfp.id));
        return { ...rfp, responseCount: responses.length };
      }
      // Contractor: attach their submission status
      const [myInvite] = await db
        .select()
        .from(rfpInvitesTable)
        .where(and(eq(rfpInvitesTable.rfpId, rfp.id), eq(rfpInvitesTable.contractorId, userId)))
        .limit(1);
      const [myResponse] = await db
        .select()
        .from(rfpResponsesTable)
        .where(and(eq(rfpResponsesTable.rfpId, rfp.id), eq(rfpResponsesTable.contractorId, userId)))
        .limit(1);
      return { ...rfp, inviteStatus: myInvite?.status ?? "pending", myResponse: myResponse ?? null };
    }));

    res.json(rfpsWithCounts);
  } catch (err) {
    req.log.error({ err }, "GET /rfps/project/:projectId failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /rfps/:id ─────────────────────────────────────────────────────────────
router.get("/rfps/:id", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role === "client") { res.status(403).json({ error: "Forbidden" }); return; }

  try {
    const [rfp] = await db.select().from(rfpsTable).where(eq(rfpsTable.id, req.params.id as string)).limit(1);
    if (!rfp) { res.status(404).json({ error: "RFP not found" }); return; }

    if (role === "builder") {
      const responses = await db.select().from(rfpResponsesTable).where(eq(rfpResponsesTable.rfpId, rfp.id));
      const invites = await db.select().from(rfpInvitesTable).where(eq(rfpInvitesTable.rfpId, rfp.id));
      res.json({ ...rfp, responses, invites });
    } else {
      // Contractor: verify they were invited
      const [invite] = await db
        .select()
        .from(rfpInvitesTable)
        .where(and(eq(rfpInvitesTable.rfpId, rfp.id), eq(rfpInvitesTable.contractorId, userId)))
        .limit(1);
      if (!invite) { res.status(403).json({ error: "Not invited to this RFP" }); return; }

      const [myResponse] = await db
        .select()
        .from(rfpResponsesTable)
        .where(and(eq(rfpResponsesTable.rfpId, rfp.id), eq(rfpResponsesTable.contractorId, userId)))
        .limit(1);
      res.json({ ...rfp, myResponse: myResponse ?? null, inviteStatus: invite.status });
    }
  } catch (err) {
    req.log.error({ err }, "GET /rfps/:id failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /rfps/:id/respond ────────────────────────────────────────────────────
const RespondBody = z.object({
  totalAmount: z.number().int().positive(),
  notes:       z.string().optional(),
  lineItems:   z.array(z.unknown()).default([]),
  pdfUrl:      z.string().optional(),
});

router.post("/rfps/:id/respond", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role !== "contractor") { res.status(403).json({ error: "Contractor only" }); return; }

  const parsed = RespondBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }

  try {
    const rfpId = req.params.id as string;
    const [rfp] = await db.select().from(rfpsTable).where(eq(rfpsTable.id, rfpId)).limit(1);
    if (!rfp) { res.status(404).json({ error: "RFP not found" }); return; }

    const [invite] = await db
      .select()
      .from(rfpInvitesTable)
      .where(and(eq(rfpInvitesTable.rfpId, rfpId), eq(rfpInvitesTable.contractorId, userId)))
      .limit(1);
    if (!invite) { res.status(403).json({ error: "Not invited to this RFP" }); return; }

    // Check for existing response
    const [existing] = await db
      .select()
      .from(rfpResponsesTable)
      .where(and(eq(rfpResponsesTable.rfpId, rfpId), eq(rfpResponsesTable.contractorId, userId)))
      .limit(1);
    if (existing) { res.status(400).json({ error: "Already submitted a response" }); return; }

    const [contractor] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);

    const responseId = `rfpr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const [response] = await db.insert(rfpResponsesTable).values({
      id: responseId,
      rfpId,
      contractorId: userId,
      contractorName: contractor?.fullName ?? "Unknown",
      contractorCompany: contractor?.companyName ?? null,
      totalAmount: parsed.data.totalAmount,
      notes: parsed.data.notes ?? null,
      pdfUrl: parsed.data.pdfUrl ?? null,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      lineItems: parsed.data.lineItems as any,
    }).returning();

    await db
      .update(rfpInvitesTable)
      .set({ status: "responded" })
      .where(eq(rfpInvitesTable.id, invite.id));

    res.status(201).json(response);
  } catch (err) {
    req.log.error({ err }, "POST /rfps/:id/respond failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /rfps/:id/award ──────────────────────────────────────────────────────
const AwardBody = z.object({
  contractorId: z.string().min(1),
  responseId:   z.string().min(1),
});

router.post("/rfps/:id/award", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role !== "builder") { res.status(403).json({ error: "Builder only" }); return; }

  const parsed = AwardBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  try {
    const rfpId = req.params.id as string;
    const [rfp] = await db.select().from(rfpsTable).where(eq(rfpsTable.id, rfpId)).limit(1);
    if (!rfp) { res.status(404).json({ error: "RFP not found" }); return; }

    const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, rfp.projectId)).limit(1);
    if (!project || project.builderId !== userId) { res.status(403).json({ error: "Forbidden" }); return; }

    // Mark winning response as awarded
    await db
      .update(rfpResponsesTable)
      .set({ status: "awarded" })
      .where(eq(rfpResponsesTable.id, parsed.data.responseId));

    // Reject all other responses
    const allResponses = await db.select().from(rfpResponsesTable).where(eq(rfpResponsesTable.rfpId, rfpId));
    const losers = allResponses.filter((r) => r.id !== parsed.data.responseId);
    for (const loser of losers) {
      await db.update(rfpResponsesTable).set({ status: "rejected" }).where(eq(rfpResponsesTable.id, loser.id));
    }

    // Update RFP status
    await db
      .update(rfpsTable)
      .set({ status: "awarded", awardedContractorId: parsed.data.contractorId })
      .where(eq(rfpsTable.id, rfpId));

    // Add contractor to project if not already there
    const existing = (project.contractorIds as string[]) ?? [];
    if (!existing.includes(parsed.data.contractorId)) {
      await db
        .update(projectsTable)
        .set({ contractorIds: [...existing, parsed.data.contractorId] })
        .where(eq(projectsTable.id, rfp.projectId));
    }

    req.log.info({ rfpId, winnerId: parsed.data.contractorId }, "RFP awarded");
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "POST /rfps/:id/award failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /rfps/:id/responses ───────────────────────────────────────────────────
router.get("/rfps/:id/responses", async (req: Request, res: Response): Promise<void> => {
  const { role } = req.user!;
  if (role !== "builder") { res.status(403).json({ error: "Builder only" }); return; }

  try {
    const rfpId = req.params.id as string;
    const responses = await db.select().from(rfpResponsesTable).where(eq(rfpResponsesTable.rfpId, rfpId));
    res.json(responses);
  } catch (err) {
    req.log.error({ err }, "GET /rfps/:id/responses failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /contractors/available ────────────────────────────────────────────────
router.get("/contractors/available", async (req: Request, res: Response): Promise<void> => {
  const { role } = req.user!;
  if (role !== "builder") { res.status(403).json({ error: "Builder only" }); return; }

  try {
    const contractors = await db
      .select({
        id:          usersTable.id,
        fullName:    usersTable.fullName,
        companyName: usersTable.companyName,
        email:       usersTable.email,
      })
      .from(usersTable)
      .where(eq(usersTable.role, "contractor"));

    res.json(contractors);
  } catch (err) {
    req.log.error({ err }, "GET /contractors/available failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

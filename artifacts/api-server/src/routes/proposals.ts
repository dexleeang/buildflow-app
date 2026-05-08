import { Router, type IRouter, type Request, type Response } from "express";
import { db, proposalsTable, projectsTable } from "@workspace/db";
import { eq, or, sql, inArray } from "drizzle-orm";
import { z } from "zod";
import { anthropic } from "@workspace/integrations-anthropic-ai";
import { logger } from "../lib/logger.js";
import { getUserProjectIds } from "../lib/db-helpers.js";

const router: IRouter = Router();

// ── CRUD routes ───────────────────────────────────────────────────────────────

router.get("/proposals", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  try {
    let rows;
    if (role === "builder" || role === "contractor") {
      rows = await db.select().from(proposalsTable).where(eq(proposalsTable.senderId, userId));
    } else {
      const projectIds = await getUserProjectIds(userId, role);
      if (projectIds.length === 0) { res.json([]); return; }
      rows = await db
        .select()
        .from(proposalsTable)
        .where(
          sql`${proposalsTable.status} != 'draft' AND ${proposalsTable.senderId} IN (
            SELECT DISTINCT builder_id FROM projects WHERE id = ANY(${projectIds})
          )`
        );
    }
    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "GET /proposals failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const ProposalLineItemSchema = z.object({
  id:          z.string(),
  description: z.string(),
  quantity:    z.number(),
  unit:        z.string(),
  unitPrice:   z.number(),
});

const ProposalAuditEntrySchema = z.object({
  id:        z.string(),
  event:     z.string(),
  actor:     z.string(),
  timestamp: z.string(),
  note:      z.string().optional(),
});

const CreateProposalBody = z.object({
  senderId:               z.string().min(1),
  senderName:             z.string().min(1),
  recipientClientName:    z.string().min(1),
  recipientClientEmail:   z.string().email(),
  recipientClientPhone:   z.string().optional(),
  projectAddress:         z.string().min(1),
  projectSummary:         z.string().min(1),
  lineItems:              z.array(ProposalLineItemSchema).default([]),
  taxRate:                z.number().default(0),
  subtotal:               z.number().default(0),
  tax:                    z.number().default(0),
  total:                  z.number().default(0),
  notes:                  z.string().optional(),
  validDays:              z.union([z.literal(7), z.literal(14), z.literal(30), z.literal(60)]).default(30),
  estimatedDuration:      z.string().optional(),
  status:                 z.enum(["draft", "sent", "accepted", "declined", "changes_requested"]).default("draft"),
  sentAt:                 z.string().optional(),
  acceptedAt:             z.string().optional(),
  declinedAt:             z.string().optional(),
  changesRequestedAt:     z.string().optional(),
  changesNote:            z.string().optional(),
  signedName:             z.string().optional(),
  signedAt:               z.string().optional(),
  squareFootage:          z.number().optional(),
  projectType:            z.string().optional(),
  floors:                 z.number().optional(),
  auditLog:               z.array(ProposalAuditEntrySchema).default([]),
});

router.post("/proposals", async (req: Request, res: Response): Promise<void> => {
  const { role } = req.user!;
  if (role === "client") { res.status(403).json({ error: "Forbidden" }); return; }

  const parsed = CreateProposalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }
  try {
    const id = `proposal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const [row] = await db
      .insert(proposalsTable)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .values({
        id,
        ...parsed.data,
        taxRate:   Math.round(parsed.data.taxRate * 100),
        createdAt: new Date(),
        auditLog: [
          ...parsed.data.auditLog,
          { id: `pal-${Date.now()}`, event: `Proposal created by ${parsed.data.senderName}`, actor: parsed.data.senderName, timestamp: now },
        ],
      } as any)
      .returning();

    res.status(201).json(normalizeProposal(row));
  } catch (err) {
    req.log.error({ err }, "POST /proposals failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const UpdateProposalStatusBody = z.object({
  status:      z.enum(["draft", "sent", "accepted", "declined", "changes_requested"]),
  changesNote: z.string().optional(),
  signedName:  z.string().optional(),
  signedAt:    z.string().optional(),
});

router.patch("/proposals/:id/status", async (req: Request, res: Response): Promise<void> => {
  const parsed = UpdateProposalStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  try {
    const proposalId = req.params.id as string;
    const [existing] = await db.select().from(proposalsTable).where(eq(proposalsTable.id, proposalId)).limit(1);
    if (!existing) { res.status(404).json({ error: "Proposal not found" }); return; }

    const now = new Date().toISOString();
    const { status, changesNote, signedName, signedAt } = parsed.data;

    type AuditEntry = { id: string; event: string; actor: string; timestamp: string; note?: string };
    let auditEntry: AuditEntry | null = null;
    const auditLog: AuditEntry[] = (existing.auditLog as AuditEntry[]) ?? [];

    if (status === "accepted" && signedName) {
      auditEntry = { id: `pal-${Date.now()}`, event: `Accepted and signed by ${signedName}`, actor: signedName, timestamp: now, note: `Full name entered: ${signedName}` };
    } else if (status === "declined") {
      auditEntry = { id: `pal-${Date.now()}`, event: `Declined by ${existing.recipientClientName}`, actor: existing.recipientClientName, timestamp: now };
    } else if (status === "changes_requested" && changesNote) {
      auditEntry = { id: `pal-${Date.now()}`, event: `Revision requested by ${existing.recipientClientName}`, actor: existing.recipientClientName, timestamp: now, note: changesNote };
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updates: Record<string, any> = {
      status,
      auditLog: auditEntry ? [...auditLog, auditEntry] : auditLog,
    };
    if (status === "accepted") updates.acceptedAt = now;
    if (status === "declined") updates.declinedAt = now;
    if (status === "changes_requested") updates.changesRequestedAt = now;
    if (changesNote) updates.changesNote = changesNote;
    if (signedName) updates.signedName = signedName;
    if (signedAt) updates.signedAt = signedAt;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [row] = await db.update(proposalsTable).set(updates as any).where(eq(proposalsTable.id, proposalId)).returning();

    if (status === "accepted" && existing.projectId) {
      await db
        .update(projectsTable)
        .set({ status: "active", budgetEstimated: existing.total ?? 0 })
        .where(eq(projectsTable.id, existing.projectId));
    }

    res.json(normalizeProposal(row));
  } catch (err) {
    req.log.error({ err }, "PATCH /proposals/:id/status failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const ViewedBody = z.object({ viewerName: z.string().min(1) });

router.patch("/proposals/:id/viewed", async (req: Request, res: Response): Promise<void> => {
  const parsed = ViewedBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  try {
    const viewedId = req.params.id as string;
    const [existing] = await db.select().from(proposalsTable).where(eq(proposalsTable.id, viewedId)).limit(1);
    if (!existing) { res.status(404).json({ error: "Proposal not found" }); return; }

    const auditLog = (existing.auditLog as { id: string; event: string }[]) ?? [];
    if (auditLog.some((e) => e.event.startsWith("Viewed by"))) {
      res.json(normalizeProposal(existing));
      return;
    }

    const now = new Date().toISOString();
    const entry = { id: `pal-${Date.now()}`, event: `Viewed by ${parsed.data.viewerName}`, actor: parsed.data.viewerName, timestamp: now };
    const [row] = await db
      .update(proposalsTable)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .set({ auditLog: [...auditLog, entry] } as any)
      .where(eq(proposalsTable.id, viewedId))
      .returning();
    res.json(normalizeProposal(row));
  } catch (err) {
    req.log.error({ err }, "PATCH /proposals/:id/viewed failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

type ProposalRow = typeof proposalsTable.$inferSelect;

function normalizeProposal(row: ProposalRow) {
  return {
    ...row,
    taxRate:   (row.taxRate ?? 0) / 100,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : (row.createdAt ?? new Date().toISOString()),
    sentAt:    row.sentAt ?? undefined,
    acceptedAt: row.acceptedAt ?? undefined,
    declinedAt: row.declinedAt ?? undefined,
    changesRequestedAt: row.changesRequestedAt ?? undefined,
    signedAt:  row.signedAt ?? undefined,
  };
}

// ── AI proposal generation ────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are a professional construction estimator assistant.
A builder has given you rough notes about a job.
Convert these notes into a structured proposal in JSON format:
{
  "projectSummary": "professional 2-3 sentence scope description",
  "lineItems": [
    {
      "description": "item name",
      "quantity": number,
      "unit": "hrs/sqft/flat/etc",
      "unitPrice": number
    }
  ],
  "notes": "professional payment terms and warranty note",
  "estimatedDuration": "e.g. 3 weeks"
}
Be realistic with pricing based on industry standards.
Return only valid JSON, no other text.`;

router.post("/generate-proposal", async (req: Request, res: Response): Promise<void> => {
  const { roughNotes } = req.body as { roughNotes?: string };

  if (!roughNotes || typeof roughNotes !== "string" || roughNotes.trim().length < 10) {
    res.status(400).json({ error: "roughNotes must be at least 10 characters" });
    return;
  }

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1000,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: roughNotes.trim() }],
    });

    const textBlock = message.content.find((b: { type: string }) => b.type === "text");
    const rawText = textBlock?.type === "text" ? textBlock.text : "";

    try {
      const parsed = JSON.parse(rawText);
      res.json({ success: true, proposal: parsed });
    } catch {
      logger.warn({ rawText }, "Failed to parse AI proposal JSON, returning raw");
      res.json({ success: true, proposal: null, rawText });
    }
  } catch (err) {
    logger.error({ err }, "Error calling Anthropic API for proposal generation");
    res.status(500).json({ error: "Failed to generate proposal. Please try again." });
  }
});

export default router;

import { Router, type IRouter, type Request, type Response } from "express";
import { db, quotesTable, approvalsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

router.get("/quotes/:projectId", async (req: Request, res: Response): Promise<void> => {
  try {
    const rows = await db.select().from(quotesTable).where(eq(quotesTable.projectId, req.params.projectId as string));
    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "GET /quotes/:projectId failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const QuoteItemSchema = z.object({
  id:          z.string(),
  category:    z.string().optional(),
  description: z.string(),
  quantity:    z.number(),
  unit:        z.string().optional(),
  unitPrice:   z.number(),
  total:       z.number(),
});

const CreateQuoteBody = z.object({
  projectId:     z.string().min(1),
  quoteNumber:   z.string().optional(),
  companyName:   z.string().optional(),
  clientName:    z.string().optional(),
  clientEmail:   z.string().optional(),
  clientPhone:   z.string().optional(),
  projectAddress: z.string().optional(),
  status:        z.enum(["draft", "sent", "approved", "rejected", "revised"]).default("draft"),
  items:         z.array(QuoteItemSchema).default([]),
  subtotal:      z.number().default(0),
  tax:           z.number().default(0),
  taxRate:       z.number().optional(),
  total:         z.number().default(0),
  notes:         z.string().optional(),
  legalText:     z.string().optional(),
  squareFootage: z.number().optional(),
  projectType:   z.string().optional(),
  floors:        z.number().optional(),
});

router.post("/quotes", async (req: Request, res: Response): Promise<void> => {
  const { role } = req.user!;
  if (role === "client") { res.status(403).json({ error: "Forbidden" }); return; }

  const parsed = CreateQuoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }
  try {
    const id = `quote-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const [row] = await db.insert(quotesTable).values({ id, ...parsed.data }).returning();
    res.status(201).json(row);
  } catch (err) {
    req.log.error({ err }, "POST /quotes failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const UpdateQuoteBody = z.object({
  quoteNumber:   z.string().optional(),
  companyName:   z.string().optional(),
  clientName:    z.string().optional(),
  clientEmail:   z.string().optional(),
  clientPhone:   z.string().optional(),
  projectAddress: z.string().optional(),
  status:        z.enum(["draft", "sent", "approved", "rejected", "revised"]).optional(),
  items:         z.array(QuoteItemSchema).optional(),
  subtotal:      z.number().optional(),
  tax:           z.number().optional(),
  taxRate:       z.number().optional(),
  total:         z.number().optional(),
  notes:         z.string().optional(),
  legalText:     z.string().optional(),
  signedName:    z.string().optional(),
  signedAt:      z.string().optional(),
  squareFootage: z.number().optional(),
  projectType:   z.string().optional(),
  floors:        z.number().optional(),
});

router.patch("/quotes/:id", async (req: Request, res: Response): Promise<void> => {
  const parsed = UpdateQuoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  try {
    const [row] = await db
      .update(quotesTable)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .set(parsed.data as any)
      .where(eq(quotesTable.id, req.params.id as string))
      .returning();
    if (!row) { res.status(404).json({ error: "Quote not found" }); return; }
    res.json(row);
  } catch (err) {
    req.log.error({ err }, "PATCH /quotes/:id failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const SendQuoteBody = z.object({
  createdByName: z.string().min(1),
  createdByRole: z.string().min(1),
});

router.patch("/quotes/:id/send", async (req: Request, res: Response): Promise<void> => {
  const parsed = SendQuoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  try {
    const [quote] = await db
      .update(quotesTable)
      .set({ status: "sent", sentAt: new Date() })
      .where(eq(quotesTable.id, req.params.id as string))
      .returning();
    if (!quote) { res.status(404).json({ error: "Quote not found" }); return; }

    const approvalId = `appr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const items = (quote.items as { total: number }[]) ?? [];
    const [approval] = await db
      .insert(approvalsTable)
      .values({
        id:              approvalId,
        projectId:       quote.projectId,
        type:            "quote",
        title:           `Quote ${quote.quoteNumber ?? ""} — ${quote.clientName ?? "Client"}`.trim(),
        submittedBy:     parsed.data.createdByName,
        submittedByRole: parsed.data.createdByRole,
        priceImpact:     quote.total ?? 0,
        scheduleImpact:  0,
        status:          "pending",
        description:     `${items.length} line item${items.length !== 1 ? "s" : ""} — Total: $${(quote.total ?? 0).toLocaleString()}`,
        quoteId:         quote.id,
      })
      .returning();

    res.json({ quote, approval });
  } catch (err) {
    req.log.error({ err }, "PATCH /quotes/:id/send failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

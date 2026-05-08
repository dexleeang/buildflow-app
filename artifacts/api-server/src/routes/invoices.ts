import { Router, type IRouter, type Request, type Response } from "express";
import { db, invoicesTable } from "@workspace/db";
import { inArray } from "drizzle-orm";
import { z } from "zod";
import { getUserProjectIds } from "../lib/db-helpers.js";
import { recalculateProjectBudget } from "../lib/budget.js";

const router: IRouter = Router();

router.get("/invoices", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  try {
    const projectIds = await getUserProjectIds(userId, role);
    if (projectIds.length === 0) { res.json([]); return; }
    const rows = await db.select().from(invoicesTable).where(inArray(invoicesTable.projectId, projectIds));
    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "GET /invoices failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const InvoiceItemSchema = z.object({
  id:          z.string(),
  description: z.string(),
  quantity:    z.number(),
  unitPrice:   z.number(),
  total:       z.number(),
});

const CreateInvoiceBody = z.object({
  projectId:     z.string().min(1),
  invoiceNumber: z.string().min(1),
  status:        z.enum(["draft", "sent", "paid", "overdue", "partial"]).default("draft"),
  items:         z.array(InvoiceItemSchema).default([]),
  subtotal:      z.number().default(0),
  tax:           z.number().default(0),
  total:         z.number().default(0),
  amountPaid:    z.number().default(0),
  dueDate:       z.string().min(1),
  issuedDate:    z.string().min(1),
});

router.post("/invoices", async (req: Request, res: Response): Promise<void> => {
  const { role } = req.user!;
  if (role === "client") { res.status(403).json({ error: "Forbidden" }); return; }

  const parsed = CreateInvoiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }
  try {
    const id = `inv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const [row] = await db.insert(invoicesTable).values({ id, ...parsed.data }).returning();
    await recalculateProjectBudget(parsed.data.projectId);
    res.status(201).json(row);
  } catch (err) {
    req.log.error({ err }, "POST /invoices failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

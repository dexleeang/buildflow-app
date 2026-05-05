import { Router, type IRouter, type Request, type Response } from "express";
import { db, paymentsTable, invoicesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

function getStripeKey(): string | null {
  return process.env.STRIPE_SECRET_KEY ?? null;
}

const CreateIntentBody = z.object({
  invoiceId: z.string().min(1),
});

router.post("/payments/create-intent", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role !== "client") {
    res.status(403).json({ error: "Only clients can initiate payments" });
    return;
  }

  const parsed = CreateIntentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  try {
    const [invoice] = await db
      .select()
      .from(invoicesTable)
      .where(eq(invoicesTable.id, parsed.data.invoiceId))
      .limit(1);

    if (!invoice) { res.status(404).json({ error: "Invoice not found" }); return; }

    const outstanding = (invoice.total ?? 0) - (invoice.amountPaid ?? 0);
    if (outstanding <= 0) {
      res.status(400).json({ error: "Invoice is already fully paid" });
      return;
    }

    const id = `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const stripeKey = getStripeKey();

    if (!stripeKey) {
      const [payment] = await db
        .insert(paymentsTable)
        .values({
          id,
          invoiceId: invoice.id,
          projectId: invoice.projectId,
          amount: outstanding,
          currency: "usd",
          status: "pending",
        })
        .returning();
      res.json({ paymentId: payment.id, clientSecret: null, simulated: true, amount: outstanding });
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const StripeLib = (await import("stripe")).default as any;
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call
    const stripe = new StripeLib(stripeKey, { apiVersion: "2024-11-20.acacia" });

    const intent = await stripe.paymentIntents.create({
      amount: outstanding,
      currency: "usd",
      metadata: { invoiceId: invoice.id, projectId: invoice.projectId, userId },
    });

    const [payment] = await db
      .insert(paymentsTable)
      .values({
        id,
        invoiceId: invoice.id,
        projectId: invoice.projectId,
        amount: outstanding,
        currency: "usd",
        stripePaymentIntentId: intent.id,
        stripeClientSecret: intent.client_secret,
        status: "pending",
      })
      .returning();

    res.json({ paymentId: payment.id, clientSecret: intent.client_secret, simulated: false, amount: outstanding });
  } catch (err) {
    req.log.error({ err }, "POST /payments/create-intent failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const ConfirmBody = z.object({
  paymentId: z.string().min(1),
});

router.post("/payments/confirm", async (req: Request, res: Response): Promise<void> => {
  const parsed = ConfirmBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  try {
    const [payment] = await db
      .select()
      .from(paymentsTable)
      .where(eq(paymentsTable.id, parsed.data.paymentId))
      .limit(1);

    if (!payment) { res.status(404).json({ error: "Payment not found" }); return; }
    if (payment.status === "succeeded") {
      res.json({ success: true, alreadyConfirmed: true });
      return;
    }

    await db
      .update(paymentsTable)
      .set({ status: "succeeded", confirmedAt: new Date() })
      .where(eq(paymentsTable.id, payment.id));

    const [invoice] = await db
      .select()
      .from(invoicesTable)
      .where(eq(invoicesTable.id, payment.invoiceId))
      .limit(1);

    if (invoice) {
      const newPaid = (invoice.amountPaid ?? 0) + payment.amount;
      const newStatus = newPaid >= (invoice.total ?? 0) ? "paid" : "partial";
      await db
        .update(invoicesTable)
        .set({ amountPaid: newPaid, status: newStatus })
        .where(eq(invoicesTable.id, invoice.id));
    }

    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "POST /payments/confirm failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/payments/:invoiceId", async (req: Request, res: Response): Promise<void> => {
  try {
    const payments = await db
      .select()
      .from(paymentsTable)
      .where(eq(paymentsTable.invoiceId, req.params.invoiceId as string));
    res.json(payments);
  } catch (err) {
    req.log.error({ err }, "GET /payments/:invoiceId failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

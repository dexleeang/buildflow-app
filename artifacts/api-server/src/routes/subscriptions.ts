import { Router, type Request, type Response } from "express";
import Stripe from "stripe";
import { db, usersTable, subscriptionsTable, paymentHistoryTable, projectsTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { z } from "zod";
import { randomUUID } from "crypto";

const router = Router();

function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not configured");
  return new Stripe(key, { apiVersion: "2026-04-22.dahlia" });
}

function getPriceId(tier: string): string {
  const map: Record<string, string | undefined> = {
    builder:                  process.env.STRIPE_PRICE_BUILDER,
    contractor_basic:         process.env.STRIPE_PRICE_CONTRACTOR_BASIC,
    contractor_pro_upgrade:   process.env.STRIPE_PRICE_CONTRACTOR_PRO_UPGRADE,
  };
  const priceId = map[tier];
  if (!priceId) throw new Error(`Price ID not configured for tier: ${tier}. Set STRIPE_PRICE_${tier.toUpperCase()} in environment.`);
  return priceId;
}

// GET /subscriptions/pricing — public
router.get("/subscriptions/pricing", (_req: Request, res: Response) => {
  res.json({
    builder: { monthly: 49900, label: "$499/month", tier: "builder" },
    contractor_basic: { monthly: 29900, label: "$299/month", tier: "contractor_basic" },
    contractor_pro_upgrade: { oneTime: 19900, label: "$199 one-time", tier: "contractor_pro_upgrade" },
  });
});

// GET /subscriptions/status — authenticated
router.get("/subscriptions/status", async (req: Request, res: Response): Promise<void> => {
  const { userId } = req.user!;
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) { res.status(404).json({ error: "User not found" }); return; }

    const history = await db
      .select()
      .from(paymentHistoryTable)
      .where(eq(paymentHistoryTable.userId, userId))
      .orderBy(desc(paymentHistoryTable.createdAt))
      .limit(12);

    res.json({
      status: user.subscriptionStatus ?? "free",
      tier: user.subscriptionTier ?? null,
      currentPeriodEnd: user.subscriptionCurrentPeriodEnd?.toISOString() ?? null,
      paymentHistory: history.map((h) => ({
        id: h.id,
        amount: h.amount,
        currency: h.currency,
        status: h.status,
        description: h.description,
        createdAt: h.createdAt?.toISOString() ?? new Date().toISOString(),
      })),
    });
  } catch (err) {
    req.log.error({ err }, "GET /subscriptions/status failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /subscriptions/create-checkout — authenticated
const CheckoutBody = z.object({ tier: z.enum(["builder", "contractor_basic", "contractor_pro_upgrade"]) });

router.post("/subscriptions/create-checkout", async (req: Request, res: Response): Promise<void> => {
  const { userId, email } = req.user!;
  const parsed = CheckoutBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid tier" }); return; }

  try {
    const stripe = getStripe();
    const priceId = getPriceId(parsed.data.tier);
    const isOneTime = parsed.data.tier === "contractor_pro_upgrade";

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    let customerId = user?.stripeCustomerId ?? undefined;

    if (!customerId) {
      const customer = await stripe.customers.create({ email, metadata: { userId } });
      customerId = customer.id;
      await db.update(usersTable).set({ stripeCustomerId: customerId }).where(eq(usersTable.id, userId));
    }

    const returnDomain = process.env.REPLIT_DEV_DOMAIN
      ? `https://${process.env.REPLIT_DEV_DOMAIN}`
      : "http://localhost:3000";

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      mode: isOneTime ? "payment" : "subscription",
      success_url: `${returnDomain}/?subscription=success`,
      cancel_url: `${returnDomain}/?subscription=cancelled`,
      metadata: { userId, tier: parsed.data.tier },
    });

    res.json({ checkoutUrl: session.url });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Checkout failed";
    req.log.error({ err }, "POST /subscriptions/create-checkout failed");
    res.status(500).json({ error: msg });
  }
});

// POST /subscriptions/create-portal-session — authenticated
router.post("/subscriptions/create-portal-session", async (req: Request, res: Response): Promise<void> => {
  const { userId } = req.user!;
  try {
    const stripe = getStripe();
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user?.stripeCustomerId) {
      res.status(400).json({ error: "No Stripe customer on file" });
      return;
    }

    const returnDomain = process.env.STRIPE_PORTAL_RETURN_URL
      ?? (process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : "http://localhost:3000");

    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: returnDomain,
    });

    res.json({ url: session.url });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to create portal session";
    req.log.error({ err }, "POST /subscriptions/create-portal-session failed");
    res.status(500).json({ error: msg });
  }
});

// POST /subscriptions/unlock-rfp — authenticated, contractor only
router.post("/subscriptions/unlock-rfp", async (req: Request, res: Response): Promise<void> => {
  const { userId, role } = req.user!;
  if (role !== "contractor") { res.status(403).json({ error: "Contractors only" }); return; }

  try {
    const stripe = getStripe();
    const priceId = getPriceId("contractor_pro_upgrade");
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);

    let customerId = user?.stripeCustomerId ?? undefined;
    if (!customerId) {
      const customer = await stripe.customers.create({ email: req.user!.email, metadata: { userId } });
      customerId = customer.id;
      await db.update(usersTable).set({ stripeCustomerId: customerId }).where(eq(usersTable.id, userId));
    }

    const returnDomain = process.env.REPLIT_DEV_DOMAIN
      ? `https://${process.env.REPLIT_DEV_DOMAIN}`
      : "http://localhost:3000";

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      mode: "payment",
      success_url: `${returnDomain}/?rfp_unlocked=true`,
      cancel_url: `${returnDomain}/`,
      metadata: { userId, tier: "contractor_pro_upgrade", action: "unlock_rfp" },
    });

    res.json({ checkoutUrl: session.url });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed";
    req.log.error({ err }, "POST /subscriptions/unlock-rfp failed");
    res.status(500).json({ error: msg });
  }
});

// POST /subscriptions/webhook — Stripe webhook (raw body provided by app.ts)
router.post("/subscriptions/webhook", async (req: Request, res: Response): Promise<void> => {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    res.status(400).json({ error: "STRIPE_WEBHOOK_SECRET not configured" });
    return;
  }

  let event: Stripe.Event;
  try {
    const stripe = getStripe();
    const sig = req.headers["stripe-signature"] as string;
    event = stripe.webhooks.constructEvent(req.body as Buffer, sig, webhookSecret);
  } catch (err) {
    req.log.warn({ err }, "Stripe webhook signature verification failed");
    res.status(400).json({ error: "Invalid signature" });
    return;
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
        const tier = session.metadata?.tier;
        if (!userId || !tier) break;

        const now = new Date();
        let periodEnd: Date | null = null;

        if (session.mode === "subscription" && session.subscription) {
          const stripe = getStripe();
          const sub = await stripe.subscriptions.retrieve(session.subscription as string);
          const rawEnd = (sub as unknown as Record<string, number>)["current_period_end"];
          periodEnd = rawEnd ? new Date(rawEnd * 1000) : null;

          await db.update(usersTable).set({
            subscriptionStatus: "active",
            subscriptionTier: tier,
            subscriptionStartedAt: now,
            subscriptionCurrentPeriodEnd: periodEnd,
            stripeCustomerId: session.customer as string ?? undefined,
            stripeSubscriptionId: session.subscription as string ?? undefined,
          }).where(eq(usersTable.id, userId));

          const subId = randomUUID();
          await db.insert(subscriptionsTable).values({
            id: subId,
            userId,
            tier,
            status: "active",
            stripeSubscriptionId: session.subscription as string,
            stripeCustomerId: session.customer as string,
            currentPeriodStart: now,
            currentPeriodEnd: periodEnd,
          });
        } else if (session.mode === "payment" && session.metadata?.action === "unlock_rfp") {
          // One-time RFP unlock — set rfpUnlocked on contractor's admin projects
          await db
            .update(projectsTable)
            .set({ rfpUnlocked: true })
            .where(and(
              eq(projectsTable.contractorAdminId, userId),
              eq(projectsTable.ownerRole, "contractor"),
            ));
        }

        const histId = randomUUID();
        await db.insert(paymentHistoryTable).values({
          id: histId,
          userId,
          amount: session.amount_total ?? 0,
          currency: session.currency ?? "usd",
          status: "succeeded",
          description: `${tier} subscription`,
          stripePaymentIntentId: session.payment_intent as string | undefined,
        });
        break;
      }

      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;
        const [user] = await db
          .select({ id: usersTable.id })
          .from(usersTable)
          .where(eq(usersTable.stripeCustomerId, customerId))
          .limit(1);
        if (!user) break;

        const invoiceRaw = invoice as unknown as Record<string, unknown>;
        const lineEnd = (invoiceRaw["lines"] as any)?.data?.[0]?.period?.end;
        const periodEnd = lineEnd ? new Date(lineEnd * 1000) : null;

        await db.update(usersTable).set({
          subscriptionStatus: "active",
          ...(periodEnd ? { subscriptionCurrentPeriodEnd: periodEnd } : {}),
        }).where(eq(usersTable.id, user.id));

        const histId = randomUUID();
        await db.insert(paymentHistoryTable).values({
          id: histId,
          userId: user.id,
          amount: invoice.amount_paid,
          currency: invoice.currency,
          status: "succeeded",
          description: "Subscription renewal",
        });
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;
        const [user] = await db
          .select({ id: usersTable.id })
          .from(usersTable)
          .where(eq(usersTable.stripeCustomerId, customerId))
          .limit(1);
        if (!user) break;

        await db.update(usersTable).set({ subscriptionStatus: "past_due" }).where(eq(usersTable.id, user.id));

        const histId = randomUUID();
        await db.insert(paymentHistoryTable).values({
          id: histId,
          userId: user.id,
          amount: invoice.amount_due,
          currency: invoice.currency,
          status: "failed",
          description: "Payment failed",
        });
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const customerId = sub.customer as string;
        const [user] = await db
          .select({ id: usersTable.id })
          .from(usersTable)
          .where(eq(usersTable.stripeCustomerId, customerId))
          .limit(1);
        if (!user) break;

        await db.update(usersTable).set({
          subscriptionStatus: "cancelled",
          subscriptionTier: null,
          stripeSubscriptionId: null,
        }).where(eq(usersTable.id, user.id));

        await db.update(subscriptionsTable).set({
          status: "cancelled",
          cancelledAt: new Date(),
        }).where(eq(subscriptionsTable.userId, user.id));
        break;
      }
    }
  } catch (err) {
    req.log.error({ err, eventType: event.type }, "Webhook event processing failed");
  }

  res.json({ received: true });
});

export default router;

import { Router, type IRouter, type Request, type Response } from "express";
import { db, invitesTable, projectsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import nodemailer from "nodemailer";

const router: IRouter = Router();

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

async function sendInviteEmail(
  to: string,
  code: string,
  projectName: string,
  role: string,
  log: Request["log"]
): Promise<void> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) {
    log.info({ to, code }, "SMTP not configured — skipping invite email");
    return;
  }
  const transporter = nodemailer.createTransport({
    host,
    port: 587,
    secure: false,
    auth: { user, pass },
  });
  await transporter.sendMail({
    from: `"BuildFlow" <${user}>`,
    to,
    subject: `You've been invited to join ${projectName} on BuildFlow`,
    text: `You've been invited as a ${role} on ${projectName}.\n\nYour invite code is: ${code}\n\nDownload BuildFlow, create an account, and enter this code when prompted.`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;">
        <h2 style="color:#f97316;">BuildFlow Invite</h2>
        <p>You've been invited as a <strong>${role}</strong> on <strong>${projectName}</strong>.</p>
        <p>Your invite code is:</p>
        <div style="font-size:32px;font-weight:700;letter-spacing:6px;padding:16px 24px;background:#f1f5f9;border-radius:12px;display:inline-block;color:#1e3a5f;">${code}</div>
        <p style="margin-top:24px;color:#64748b;">Download BuildFlow and enter this code when creating your account.</p>
      </div>
    `,
  });
}

const CreateInviteBody = z.object({
  projectId: z.string().min(1),
  role:      z.enum(["client", "contractor"]),
  email:     z.string().email().optional(),
});

router.post("/invites", async (req: Request, res: Response): Promise<void> => {
  const { userId } = req.user!;
  const parsed = CreateInviteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }
  const { projectId, role, email } = parsed.data;

  const [project] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.id, projectId))
    .limit(1);

  if (!project) { res.status(404).json({ error: "Project not found" }); return; }
  if (project.builderId !== userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const code = generateCode();
  const id = `inv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  try {
    const [invite] = await db
      .insert(invitesTable)
      .values({ id, code, projectId, role, email, invitedBy: userId, expiresAt })
      .returning();

    if (email) {
      try {
        await sendInviteEmail(email, code, project.name, role, req.log);
      } catch (err) {
        req.log.warn({ err }, "Failed to send invite email");
      }
    }

    res.status(201).json(invite);
  } catch (err) {
    req.log.error({ err }, "POST /invites failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

const AcceptInviteBody = z.object({
  code: z.string().min(1),
});

router.post("/invites/accept", async (req: Request, res: Response): Promise<void> => {
  const { userId } = req.user!;
  const parsed = AcceptInviteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  try {
    const normalised = parsed.data.code.trim().toUpperCase();
    const [invite] = await db
      .select()
      .from(invitesTable)
      .where(eq(invitesTable.code, normalised))
      .limit(1);

    if (!invite) { res.status(404).json({ error: "Invite code not found" }); return; }
    if (invite.acceptedBy) { res.status(400).json({ error: "Invite code already used" }); return; }
    if (invite.expiresAt && new Date() > invite.expiresAt) {
      res.status(400).json({ error: "Invite code has expired" }); return;
    }

    const [project] = await db
      .select()
      .from(projectsTable)
      .where(eq(projectsTable.id, invite.projectId))
      .limit(1);

    if (!project) { res.status(404).json({ error: "Project not found" }); return; }

    if (invite.role === "client") {
      await db
        .update(projectsTable)
        .set({ clientId: userId })
        .where(eq(projectsTable.id, project.id));
    } else if (invite.role === "contractor") {
      const existing = (project.contractorIds as string[]) ?? [];
      if (!existing.includes(userId)) {
        await db
          .update(projectsTable)
          .set({ contractorIds: [...existing, userId] })
          .where(eq(projectsTable.id, project.id));
      }
    }

    await db
      .update(invitesTable)
      .set({ acceptedBy: userId, acceptedAt: new Date() })
      .where(eq(invitesTable.id, invite.id));

    res.json({ message: "Invite accepted", projectId: project.id, role: invite.role });
  } catch (err) {
    req.log.error({ err }, "POST /invites/accept failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/invites", async (req: Request, res: Response): Promise<void> => {
  const { userId } = req.user!;
  try {
    const invites = await db
      .select()
      .from(invitesTable)
      .where(eq(invitesTable.invitedBy, userId));
    res.json(invites);
  } catch (err) {
    req.log.error({ err }, "GET /invites failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

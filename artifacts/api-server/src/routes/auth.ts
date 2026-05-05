import { Router, type IRouter, type Request, type Response } from "express";
import { db, usersTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authMiddleware } from "../middlewares/auth.js";
import { logger } from "../lib/logger.js";

const router: IRouter = Router();

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET ?? process.env.SESSION_SECRET;
  if (!secret) throw new Error("JWT_SECRET or SESSION_SECRET must be set");
  return secret;
}

function signToken(userId: string, email: string, role: string): string {
  return jwt.sign({ userId, email, role }, getJwtSecret(), { expiresIn: "30d" });
}

function safeUser(row: typeof usersTable.$inferSelect) {
  const { passwordHash: _omit, ...rest } = row;
  return rest;
}

const SignupBody = z.object({
  fullName:    z.string().min(1),
  email:       z.string().email(),
  phone:       z.string().min(1),
  username:    z.string().min(1),
  password:    z.string().min(6),
  role:        z.enum(["client", "builder", "contractor"]),
  companyName: z.string().optional(),
  inviteCode:  z.string().optional(),
});

const LoginBody = z.object({
  email:    z.string().email(),
  password: z.string().min(1),
});

router.post("/auth/signup", async (req: Request, res: Response): Promise<void> => {
  const parsed = SignupBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }
  const { fullName, email, phone, username, password, role, companyName } = parsed.data;

  const [existing] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(sql`lower(${usersTable.email}) = lower(${email}) OR lower(${usersTable.username}) = lower(${username})`)
    .limit(1);

  if (existing) {
    res.status(400).json({ error: "Email or username already in use" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const id = `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const [row] = await db
    .insert(usersTable)
    .values({ id, fullName, email, phone, username, passwordHash, role, companyName })
    .returning();

  if (!row) {
    res.status(500).json({ error: "Failed to create user" });
    return;
  }

  const token = signToken(row.id, row.email, row.role);
  res.status(201).json({ token, user: safeUser(row) });
});

router.post("/auth/login", async (req: Request, res: Response): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const { email, password } = parsed.data;

  const [row] = await db
    .select()
    .from(usersTable)
    .where(sql`lower(${usersTable.email}) = lower(${email})`)
    .limit(1);

  if (!row) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const valid = await bcrypt.compare(password, row.passwordHash ?? "");
  if (!valid) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const token = signToken(row.id, row.email, row.role);
  res.json({ token, user: safeUser(row) });
});

router.get("/auth/me", authMiddleware, async (req: Request, res: Response): Promise<void> => {
  const { userId } = req.user!;
  const [row] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (!row) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(safeUser(row));
});

export default router;

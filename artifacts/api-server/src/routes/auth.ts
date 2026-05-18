import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, gymUsersTable, gymsTable, accessCodesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { signGymToken } from "../lib/jwt.js";

const router = Router();

function generateMemberJoinCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body as { email: string; password: string };
    if (!email || !password) {
      res.status(400).json({ error: "Email and password required" });
      return;
    }

    const user = await db.query.gymUsersTable.findFirst({
      where: eq(gymUsersTable.email, email.toLowerCase().trim()),
    });

    if (!user) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const gym = await db.query.gymsTable.findFirst({
      where: eq(gymsTable.id, user.gymId),
    });

    if (gym?.status === "suspended") {
      res.status(403).json({ error: "Your gym account has been suspended. Please contact support." });
      return;
    }

    const token = signGymToken({
      userId: user.id,
      gymId: user.gymId,
      email: user.email,
      role: user.role,
    });

    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, gymId: user.gymId } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/signup/gym", async (req, res) => {
  try {
    const { name, email, password, gymName, accessCode } = req.body as {
      name: string; email: string; password: string; gymName: string; accessCode: string;
    };

    if (!name || !email || !password || !gymName || !accessCode) {
      res.status(400).json({ error: "All fields required" });
      return;
    }

    const code = await db.query.accessCodesTable.findFirst({
      where: and(eq(accessCodesTable.code, accessCode.toUpperCase()), eq(accessCodesTable.active, true), eq(accessCodesTable.used, false)),
    });

    if (!code) {
      res.status(400).json({ error: "Invalid or already used access code" });
      return;
    }

    const existing = await db.query.gymUsersTable.findFirst({
      where: eq(gymUsersTable.email, email.toLowerCase().trim()),
    });
    if (existing) {
      res.status(400).json({ error: "Email already registered" });
      return;
    }

    const slug = gymName.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-") + "-" + Date.now();
    const memberJoinCode = generateMemberJoinCode();

    const [gym] = await db.insert(gymsTable).values({ name: gymName, slug, memberJoinCode }).returning();
    const passwordHash = await bcrypt.hash(password, 10);
    const [user] = await db.insert(gymUsersTable).values({ gymId: gym.id, email: email.toLowerCase().trim(), passwordHash, name, role: "owner" }).returning();

    await db.update(accessCodesTable).set({ used: true, usedAt: new Date(), usedByGymId: gym.id }).where(eq(accessCodesTable.id, code.id));

    const token = signGymToken({ userId: user.id, gymId: gym.id, email: user.email, role: user.role });
    res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, gymId: gym.id } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/signup/member", async (req, res) => {
  try {
    const { name, email, password, joinCode } = req.body as {
      name: string; email: string; password: string; joinCode: string;
    };

    if (!name || !email || !password || !joinCode) {
      res.status(400).json({ error: "All fields required" });
      return;
    }

    const gym = await db.query.gymsTable.findFirst({
      where: eq(gymsTable.memberJoinCode, joinCode.toUpperCase()),
    });

    if (!gym) {
      res.status(400).json({ error: "Invalid gym join code" });
      return;
    }

    if (gym.status === "suspended") {
      res.status(403).json({ error: "This gym is currently suspended" });
      return;
    }

    const existing = await db.query.gymUsersTable.findFirst({
      where: eq(gymUsersTable.email, email.toLowerCase().trim()),
    });
    if (existing) {
      res.status(400).json({ error: "Email already registered" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [user] = await db.insert(gymUsersTable).values({ gymId: gym.id, email: email.toLowerCase().trim(), passwordHash, name, role: "member" }).returning();

    const expiry = new Date();
    expiry.setMonth(expiry.getMonth() + 1);
    const expiryStr = expiry.toISOString().split("T")[0];

    const { membersTable } = await import("@workspace/db");
    await db.insert(membersTable).values({ gymId: gym.id, name, email: email.toLowerCase().trim(), phone: "", membershipType: "basic", membershipExpiry: expiryStr });

    const token = signGymToken({ userId: user.id, gymId: gym.id, email: user.email, role: user.role });
    res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, gymId: gym.id } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/me", async (req, res) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const { verifyToken } = await import("../lib/jwt.js");
    const payload = verifyToken(auth.slice(7)) as { userId: number; gymId: number; email: string; role: string };
    const user = await db.query.gymUsersTable.findFirst({ where: eq(gymUsersTable.id, payload.userId) });
    if (!user) { res.status(404).json({ error: "User not found" }); return; }
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role, gymId: user.gymId });
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
});

export default router;

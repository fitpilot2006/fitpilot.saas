import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, platformAdminsTable, gymsTable, gymUsersTable, accessCodesTable, gymSubscriptionsTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { requirePlatformAdmin } from "../middlewares/auth.js";
import { signPlatformAdminToken } from "../lib/jwt.js";

const router = Router();

router.post("/auth/bootstrap", async (req, res) => {
  try {
    const existing = await db.query.platformAdminsTable.findFirst();
    if (existing) {
      res.status(409).json({ error: "Platform admin already exists" });
      return;
    }
    const { email, password, name } = req.body as { email: string; password: string; name?: string };
    if (!email || !password) {
      res.status(400).json({ error: "Email and password required" });
      return;
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const [admin] = await db.insert(platformAdminsTable).values({ email, passwordHash, name: name ?? "Platform Admin" }).returning();
    const token = signPlatformAdminToken({ adminId: admin.id, email: admin.email, role: "platform_admin", gymId: 0 });
    res.status(201).json({ token, admin: { id: admin.id, email: admin.email, name: admin.name } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body as { email: string; password: string };
    const admin = await db.query.platformAdminsTable.findFirst({ where: eq(platformAdminsTable.email, email) });
    if (!admin) { res.status(401).json({ error: "Invalid credentials" }); return; }
    const valid = await bcrypt.compare(password, admin.passwordHash);
    if (!valid) { res.status(401).json({ error: "Invalid credentials" }); return; }
    const token = signPlatformAdminToken({ adminId: admin.id, email: admin.email, role: "platform_admin", gymId: 0 });
    res.json({ token, admin: { id: admin.id, email: admin.email, name: admin.name } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.use(requirePlatformAdmin);

router.get("/gyms", async (req, res) => {
  try {
    const gyms = await db.query.gymsTable.findMany({ orderBy: (t, { desc }) => [desc(t.createdAt)] });
    const result = await Promise.all(gyms.map(async g => {
      const members = await db.query.membersTable?.findMany?.({ where: eq((await import("@workspace/db")).membersTable.gymId, g.id) }).catch(() => []);
      return { ...g, memberCount: members?.length ?? 0 };
    }));
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/gyms/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status, plan, name } = req.body;
    const updates: Partial<typeof gymsTable.$inferInsert> = {};
    if (status !== undefined) updates.status = status;
    if (plan !== undefined) updates.plan = plan;
    if (name !== undefined) updates.name = name;
    const [updated] = await db.update(gymsTable).set(updates).where(eq(gymsTable.id, id)).returning();
    if (!updated) { res.status(404).json({ error: "Gym not found" }); return; }
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/access-codes", async (req, res) => {
  try {
    const codes = await db.query.accessCodesTable.findMany({ orderBy: (t, { desc }) => [desc(t.createdAt)] });
    res.json(codes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/access-codes", async (req, res) => {
  try {
    const { label } = req.body as { label?: string };
    function generateCode(): string {
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      let part = () => { let s = ""; for (let i=0;i<4;i++) s+=chars[Math.floor(Math.random()*chars.length)]; return s; };
      return `${part()}-${part()}`;
    }
    const code = generateCode();
    const [created] = await db.insert(accessCodesTable).values({ code, label: label ?? null }).returning();
    res.status(201).json(created);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/access-codes/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(accessCodesTable).where(eq(accessCodesTable.id, id));
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/subscriptions", async (req, res) => {
  try {
    const subs = await db.query.gymSubscriptionsTable.findMany({ orderBy: (t, { desc }) => [desc(t.createdAt)] });
    res.json(subs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/subscriptions", async (req, res) => {
  try {
    const { gymId, plan, startDate, endDate, notes } = req.body;
    const [sub] = await db.insert(gymSubscriptionsTable).values({ gymId, plan, startDate, endDate, notes: notes ?? null }).returning();
    res.status(201).json(sub);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/stats", async (req, res) => {
  try {
    const gyms = await db.query.gymsTable.findMany();
    const totalGyms = gyms.length;
    const activeGyms = gyms.filter(g => g.status === "active").length;
    const suspendedGyms = gyms.filter(g => g.status === "suspended").length;
    const codes = await db.query.accessCodesTable.findMany();
    const unusedCodes = codes.filter(c => !c.used && c.active).length;
    res.json({ totalGyms, activeGyms, suspendedGyms, unusedCodes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

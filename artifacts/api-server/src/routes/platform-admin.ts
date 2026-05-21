import { Router } from "express";
import bcrypt from "bcryptjs";
import {
  db, platformAdminsTable, gymsTable, accessCodesTable,
  gymSubscriptionsTable, membersTable, gymApplicationsTable,
  gymUsersTable,
} from "@workspace/db";
import { eq } from "drizzle-orm";
import { requirePlatformAdmin } from "../middlewares/auth.js";
import { signGymToken, signPlatformAdminToken } from "../lib/jwt.js";

const router = Router();

router.post("/auth/bootstrap", async (req, res) => {
  try {
    const existing = await db.query.platformAdminsTable.findFirst();
    if (existing) { res.status(409).json({ error: "Platform admin already exists" }); return; }
    const { email, password, name } = req.body as { email: string; password: string; name?: string };
    if (!email || !password) { res.status(400).json({ error: "Email and password required" }); return; }
    const passwordHash = await bcrypt.hash(password, 10);
    const [admin] = await db.insert(platformAdminsTable).values({ email, passwordHash, name: name ?? "Platform Admin" }).returning();
    const token = signPlatformAdminToken({ adminId: admin.id, email: admin.email, role: "platform_admin", gymId: 0 });
    res.status(201).json({ token, admin: { id: admin.id, email: admin.email, name: admin.name } });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[bootstrap]", msg);
    res.status(500).json({ error: msg });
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
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[login]", msg);
    res.status(500).json({ error: msg });
  }
});

router.use(requirePlatformAdmin);

router.get("/gyms", async (req, res) => {
  try {
    const gyms = await db.query.gymsTable.findMany({ orderBy: (t, { desc }) => [desc(t.createdAt)] });
    const result = await Promise.all(gyms.map(async g => {
      const members = await db.query.membersTable.findMany({ where: eq(membersTable.gymId, g.id) });
      const activeSub = await db.query.gymSubscriptionsTable.findFirst({
        where: eq(gymSubscriptionsTable.gymId, g.id),
        orderBy: (t, { desc }) => [desc(t.createdAt)],
      });
      return {
        id: g.id, name: g.name, slug: g.slug, plan: g.plan, status: g.status,
        memberJoinCode: g.memberJoinCode, memberLimit: g.memberLimit,
        subscriptionExpiry: g.subscriptionExpiry, createdAt: g.createdAt,
        memberCount: members.length,
        activeMembers: members.filter(m => m.status === "active").length,
        latestSub: activeSub ? { plan: activeSub.plan, endDate: activeSub.endDate, status: activeSub.status } : null,
      };
    }));
    res.json(result);
  } catch (err) { const msg = err instanceof Error ? err.message : String(err); console.error("[gyms]", msg); res.status(500).json({ error: msg }); }
});

router.patch("/gyms/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status, plan, name, memberLimit, subscriptionExpiry } = req.body;
    const updates: Partial<typeof gymsTable.$inferInsert> = {};
    if (status !== undefined) updates.status = status;
    if (plan !== undefined) updates.plan = plan;
    if (name !== undefined) updates.name = name;
    if (memberLimit !== undefined) updates.memberLimit = memberLimit === "" ? null : Number(memberLimit);
    if (subscriptionExpiry !== undefined) updates.subscriptionExpiry = subscriptionExpiry || null;
    const [updated] = await db.update(gymsTable).set(updates).where(eq(gymsTable.id, id)).returning();
    if (!updated) { res.status(404).json({ error: "Gym not found" }); return; }
    res.json(updated);
  } catch (err) { const msg = err instanceof Error ? err.message : String(err); console.error("[gyms patch]", msg); res.status(500).json({ error: msg }); }
});

router.get("/access-codes", async (req, res) => {
  try {
    const codes = await db.query.accessCodesTable.findMany({ orderBy: (t, { desc }) => [desc(t.createdAt)] });
    res.json(codes);
  } catch (err) { const msg = err instanceof Error ? err.message : String(err); console.error("[access-codes]", msg); res.status(500).json({ error: msg }); }
});

router.post("/access-codes", async (req, res) => {
  try {
    const { label } = req.body as { label?: string };
    function generateCode(): string {
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      const part = () => { let s = ""; for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)]; return s; };
      return `${part()}-${part()}`;
    }
    const code = generateCode();
    const [created] = await db.insert(accessCodesTable).values({ code, label: label ?? null }).returning();
    res.status(201).json(created);
  } catch (err) { const msg = err instanceof Error ? err.message : String(err); console.error("[access-codes post]", msg); res.status(500).json({ error: msg }); }
});

router.delete("/access-codes/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(accessCodesTable).where(eq(accessCodesTable.id, id));
    res.status(204).send();
  } catch (err) { const msg = err instanceof Error ? err.message : String(err); console.error("[access-codes delete]", msg); res.status(500).json({ error: msg }); }
});

router.get("/subscriptions", async (req, res) => {
  try {
    const subs = await db.query.gymSubscriptionsTable.findMany({ orderBy: (t, { desc }) => [desc(t.createdAt)] });
    const withGym = await Promise.all(subs.map(async s => {
      const gym = await db.query.gymsTable.findFirst({ where: eq(gymsTable.id, s.gymId) });
      return { ...s, gymName: gym?.name ?? "Unknown" };
    }));
    res.json(withGym);
  } catch (err) { const msg = err instanceof Error ? err.message : String(err); console.error("[subscriptions]", msg); res.status(500).json({ error: msg }); }
});

router.post("/subscriptions", async (req, res) => {
  try {
    const { gymId, plan, startDate, endDate, notes } = req.body;
    if (!gymId || !plan || !startDate || !endDate) {
      res.status(400).json({ error: "gymId, plan, startDate, endDate required" });
      return;
    }
    const [sub] = await db.insert(gymSubscriptionsTable).values({
      gymId: Number(gymId), plan, startDate, endDate, notes: notes ?? null,
    }).returning();
    await db.update(gymsTable).set({ subscriptionExpiry: endDate, plan }).where(eq(gymsTable.id, Number(gymId)));
    res.status(201).json(sub);
  } catch (err) { const msg = err instanceof Error ? err.message : String(err); console.error("[subscriptions post]", msg); res.status(500).json({ error: msg }); }
});

router.get("/stats", async (req, res) => {
  try {
    const [gyms, codes, allMembers, applications] = await Promise.all([
      db.query.gymsTable.findMany(),
      db.query.accessCodesTable.findMany(),
      db.query.membersTable.findMany(),
      db.query.gymApplicationsTable.findMany(),
    ]);
    const totalGyms = gyms.length;
    const activeGyms = gyms.filter(g => g.status === "active").length;
    const suspendedGyms = gyms.filter(g => g.status === "suspended").length;
    const unusedCodes = codes.filter(c => !c.used && c.active).length;
    const totalMembers = allMembers.length;
    const activeMembers = allMembers.filter(m => m.status === "active").length;
    const pendingApplications = applications.filter(a => a.status === "pending").length;
    res.json({ totalGyms, activeGyms, suspendedGyms, unusedCodes, totalMembers, activeMembers, pendingApplications });
  } catch (err) { const msg = err instanceof Error ? err.message : String(err); console.error("[stats]", msg); res.status(500).json({ error: msg }); }
});

// ── GYM APPLICATIONS ──────────────────────────────────────────────────────
router.get("/applications", async (req, res) => {
  try {
    const apps = await db.query.gymApplicationsTable.findMany({
      orderBy: (t, { desc }) => [desc(t.createdAt)],
    });
    res.json(apps);
  } catch (err) { const msg = err instanceof Error ? err.message : String(err); console.error("[applications get]", msg); res.status(500).json({ error: msg }); }
});

router.patch("/applications/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.query.gymApplicationsTable.findFirst({
      where: eq(gymApplicationsTable.id, id),
    });
    if (!existing) { res.status(404).json({ error: "Application not found" }); return; }

    const { action, assignedExpiry, assignedMemberLimit, rejectionReason, planRequest } = req.body;

    if (action === "approve") {
      // Generate an access code for this application
      function generateCode(): string {
        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        const part = () => { let s = ""; for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)]; return s; };
        return `${part()}-${part()}`;
      }
      const code = generateCode();
      // Insert into access_codes table
      await db.insert(accessCodesTable).values({
        code,
        label: `${existing.gymName} — ${existing.ownerName}`,
      });
      // Update application status
      const [updated] = await db.update(gymApplicationsTable).set({
        status: "approved",
        assignedAccessCode: code,
        assignedExpiry: assignedExpiry ?? null,
        assignedMemberLimit: assignedMemberLimit ? Number(assignedMemberLimit) : null,
      }).where(eq(gymApplicationsTable.id, id)).returning();
      res.json(updated);
    } else if (action === "reject") {
      const [updated] = await db.update(gymApplicationsTable).set({
        status: "rejected",
        rejectionReason: rejectionReason ?? null,
      }).where(eq(gymApplicationsTable.id, id)).returning();
      res.json(updated);
    } else {
      // Generic update
      const updates: Partial<typeof gymApplicationsTable.$inferInsert> = {};
      if (assignedExpiry !== undefined) updates.assignedExpiry = assignedExpiry;
      if (assignedMemberLimit !== undefined) updates.assignedMemberLimit = Number(assignedMemberLimit);
      if (planRequest !== undefined) updates.planRequest = planRequest;
      const [updated] = await db.update(gymApplicationsTable).set(updates).where(eq(gymApplicationsTable.id, id)).returning();
      res.json(updated);
    }
  } catch (err) { const msg = err instanceof Error ? err.message : String(err); console.error("[applications patch]", msg); res.status(500).json({ error: msg }); }
});

// ── IMPERSONATE GYM ───────────────────────────────────────────────────────
router.post("/impersonate/:gymId", async (req, res) => {
  try {
    const gymId = Number(req.params.gymId);
    const gym = await db.query.gymsTable.findFirst({ where: eq(gymsTable.id, gymId) });
    if (!gym) { res.status(404).json({ error: "Gym not found" }); return; }
    const owner = await db.query.gymUsersTable.findFirst({
      where: eq(gymUsersTable.gymId, gymId),
    });
    if (!owner) { res.status(404).json({ error: "No users found for this gym" }); return; }
    const token = signGymToken({ userId: owner.id, gymId: owner.gymId, email: owner.email, role: owner.role });
    res.json({
      token,
      user: { id: owner.id, name: owner.name ?? owner.email, email: owner.email, role: owner.role, gymId: owner.gymId },
      gymName: gym.name,
    });
  } catch (err) { const msg = err instanceof Error ? err.message : String(err); console.error("[impersonate]", msg); res.status(500).json({ error: msg }); }
});

// ── CHANGE GYM CREDENTIALS ────────────────────────────────────────────────
router.patch("/gyms/:id/credentials", async (req, res) => {
  try {
    const gymId = Number(req.params.id);
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email && !password) { res.status(400).json({ error: "Provide email or password to update" }); return; }
    const owner = await db.query.gymUsersTable.findFirst({ where: eq(gymUsersTable.gymId, gymId) });
    if (!owner) { res.status(404).json({ error: "No owner found for this gym" }); return; }
    const updates: Partial<typeof gymUsersTable.$inferInsert> = {};
    if (email) updates.email = email.trim().toLowerCase();
    if (password) updates.passwordHash = await bcrypt.hash(password, 10);
    const [updated] = await db.update(gymUsersTable).set(updates).where(eq(gymUsersTable.id, owner.id)).returning();
    res.json({ id: updated.id, email: updated.email, role: updated.role });
  } catch (err) { const msg = err instanceof Error ? err.message : String(err); console.error("[credentials]", msg); res.status(500).json({ error: msg }); }
});

export default router;

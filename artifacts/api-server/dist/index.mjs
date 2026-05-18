import { createRequire } from 'module'; const require = createRequire(import.meta.url);
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/lib/jwt.ts
var jwt_exports = {};
__export(jwt_exports, {
  signGymToken: () => signGymToken,
  signPlatformAdminToken: () => signPlatformAdminToken,
  verifyToken: () => verifyToken
});
import jwt from "jsonwebtoken";
function signGymToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: "7d" });
}
function signPlatformAdminToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: "7d" });
}
function verifyToken(token) {
  return jwt.verify(token, SECRET);
}
var SECRET;
var init_jwt = __esm({
  "src/lib/jwt.ts"() {
    "use strict";
    SECRET = process.env.SESSION_SECRET ?? "dev-secret-change-me";
  }
});

// src/index.ts
import express from "express";
import cors from "cors";

// src/routes/auth.ts
init_jwt();
import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, gymUsersTable, gymsTable, accessCodesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
var router = Router();
function generateMemberJoinCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: "Email and password required" });
      return;
    }
    const user = await db.query.gymUsersTable.findFirst({
      where: eq(gymUsersTable.email, email.toLowerCase().trim())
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
      where: eq(gymsTable.id, user.gymId)
    });
    if (gym?.status === "suspended") {
      res.status(403).json({ error: "Your gym account has been suspended. Please contact support." });
      return;
    }
    const token = signGymToken({
      userId: user.id,
      gymId: user.gymId,
      email: user.email,
      role: user.role
    });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, gymId: user.gymId } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router.post("/signup/gym", async (req, res) => {
  try {
    const { name, email, password, gymName, accessCode } = req.body;
    if (!name || !email || !password || !gymName || !accessCode) {
      res.status(400).json({ error: "All fields required" });
      return;
    }
    const code = await db.query.accessCodesTable.findFirst({
      where: and(eq(accessCodesTable.code, accessCode.toUpperCase()), eq(accessCodesTable.active, true), eq(accessCodesTable.used, false))
    });
    if (!code) {
      res.status(400).json({ error: "Invalid or already used access code" });
      return;
    }
    const existing = await db.query.gymUsersTable.findFirst({
      where: eq(gymUsersTable.email, email.toLowerCase().trim())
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
    await db.update(accessCodesTable).set({ used: true, usedAt: /* @__PURE__ */ new Date(), usedByGymId: gym.id }).where(eq(accessCodesTable.id, code.id));
    const token = signGymToken({ userId: user.id, gymId: gym.id, email: user.email, role: user.role });
    res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, gymId: gym.id } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router.post("/signup/member", async (req, res) => {
  try {
    const { name, email, password, joinCode } = req.body;
    if (!name || !email || !password || !joinCode) {
      res.status(400).json({ error: "All fields required" });
      return;
    }
    const gym = await db.query.gymsTable.findFirst({
      where: eq(gymsTable.memberJoinCode, joinCode.toUpperCase())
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
      where: eq(gymUsersTable.email, email.toLowerCase().trim())
    });
    if (existing) {
      res.status(400).json({ error: "Email already registered" });
      return;
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const [user] = await db.insert(gymUsersTable).values({ gymId: gym.id, email: email.toLowerCase().trim(), passwordHash, name, role: "member" }).returning();
    const expiry = /* @__PURE__ */ new Date();
    expiry.setMonth(expiry.getMonth() + 1);
    const expiryStr = expiry.toISOString().split("T")[0];
    const { membersTable: membersTable4 } = await import("@workspace/db");
    await db.insert(membersTable4).values({ gymId: gym.id, name, email: email.toLowerCase().trim(), phone: "", membershipType: "basic", membershipExpiry: expiryStr });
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
    const { verifyToken: verifyToken2 } = await Promise.resolve().then(() => (init_jwt(), jwt_exports));
    const payload = verifyToken2(auth.slice(7));
    const user = await db.query.gymUsersTable.findFirst({ where: eq(gymUsersTable.id, payload.userId) });
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role, gymId: user.gymId });
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
});
var auth_default = router;

// src/routes/members.ts
import { Router as Router2 } from "express";
import { db as db2, membersTable } from "@workspace/db";
import { eq as eq2, and as and2 } from "drizzle-orm";

// src/middlewares/auth.ts
init_jwt();
function extractToken(req) {
  const auth = req.headers.authorization;
  if (auth?.startsWith("Bearer ")) return auth.slice(7);
  return null;
}
function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const payload = verifyToken(token);
    if (payload.role === "platform_admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    const p = payload;
    req.userId = p.userId;
    req.gymId = p.gymId;
    req.userEmail = p.email;
    req.userRole = p.role;
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}
function requirePlatformAdmin(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const payload = verifyToken(token);
    if (payload.role !== "platform_admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    const p = payload;
    req.adminId = p.adminId;
    req.userEmail = p.email;
    req.userRole = "platform_admin";
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}

// src/routes/members.ts
var router2 = Router2();
router2.use(requireAuth);
router2.get("/", async (req, res) => {
  try {
    const gymId = req.gymId;
    const { status, search } = req.query;
    let members = await db2.query.membersTable.findMany({
      where: eq2(membersTable.gymId, gymId),
      orderBy: (t, { desc }) => [desc(t.joinedAt)]
    });
    if (status) members = members.filter((m) => m.status === status);
    if (search) {
      const s = search.toLowerCase();
      members = members.filter((m) => m.name.toLowerCase().includes(s) || m.email.toLowerCase().includes(s) || m.phone.includes(s));
    }
    res.json(members.map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      phone: m.phone,
      membershipType: m.membershipType,
      membershipExpiry: m.membershipExpiry,
      status: m.status,
      joinedAt: m.joinedAt,
      workoutPlanId: m.workoutPlanId,
      notes: m.notes
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router2.post("/", async (req, res) => {
  try {
    const gymId = req.gymId;
    const { name, email, phone, membershipType, membershipExpiry, workoutPlanId, notes } = req.body;
    if (!name || !email || !phone || !membershipType || !membershipExpiry) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }
    const [member] = await db2.insert(membersTable).values({
      gymId,
      name,
      email,
      phone,
      membershipType,
      membershipExpiry,
      workoutPlanId: workoutPlanId ?? null,
      notes: notes ?? null
    }).returning();
    res.status(201).json({
      id: member.id,
      name: member.name,
      email: member.email,
      phone: member.phone,
      membershipType: member.membershipType,
      membershipExpiry: member.membershipExpiry,
      status: member.status,
      joinedAt: member.joinedAt,
      workoutPlanId: member.workoutPlanId,
      notes: member.notes
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router2.get("/:id", async (req, res) => {
  try {
    const gymId = req.gymId;
    const id = Number(req.params.id);
    const member = await db2.query.membersTable.findFirst({
      where: and2(eq2(membersTable.id, id), eq2(membersTable.gymId, gymId))
    });
    if (!member) {
      res.status(404).json({ error: "Member not found" });
      return;
    }
    res.json({
      id: member.id,
      name: member.name,
      email: member.email,
      phone: member.phone,
      membershipType: member.membershipType,
      membershipExpiry: member.membershipExpiry,
      status: member.status,
      joinedAt: member.joinedAt,
      workoutPlanId: member.workoutPlanId,
      notes: member.notes
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router2.patch("/:id", async (req, res) => {
  try {
    const gymId = req.gymId;
    const id = Number(req.params.id);
    const existing = await db2.query.membersTable.findFirst({
      where: and2(eq2(membersTable.id, id), eq2(membersTable.gymId, gymId))
    });
    if (!existing) {
      res.status(404).json({ error: "Member not found" });
      return;
    }
    const { name, email, phone, membershipType, membershipExpiry, status, workoutPlanId, notes } = req.body;
    const updates = {};
    if (name !== void 0) updates.name = name;
    if (email !== void 0) updates.email = email;
    if (phone !== void 0) updates.phone = phone;
    if (membershipType !== void 0) updates.membershipType = membershipType;
    if (membershipExpiry !== void 0) updates.membershipExpiry = membershipExpiry;
    if (status !== void 0) updates.status = status;
    if (workoutPlanId !== void 0) updates.workoutPlanId = workoutPlanId;
    if (notes !== void 0) updates.notes = notes;
    const [updated] = await db2.update(membersTable).set(updates).where(and2(eq2(membersTable.id, id), eq2(membersTable.gymId, gymId))).returning();
    res.json({
      id: updated.id,
      name: updated.name,
      email: updated.email,
      phone: updated.phone,
      membershipType: updated.membershipType,
      membershipExpiry: updated.membershipExpiry,
      status: updated.status,
      joinedAt: updated.joinedAt,
      workoutPlanId: updated.workoutPlanId,
      notes: updated.notes
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router2.delete("/:id", async (req, res) => {
  try {
    const gymId = req.gymId;
    const id = Number(req.params.id);
    const existing = await db2.query.membersTable.findFirst({
      where: and2(eq2(membersTable.id, id), eq2(membersTable.gymId, gymId))
    });
    if (!existing) {
      res.status(404).json({ error: "Member not found" });
      return;
    }
    await db2.delete(membersTable).where(and2(eq2(membersTable.id, id), eq2(membersTable.gymId, gymId)));
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
var members_default = router2;

// src/routes/attendance.ts
import { Router as Router3 } from "express";
import { db as db3, attendanceTable, membersTable as membersTable2 } from "@workspace/db";
import { eq as eq3, and as and3 } from "drizzle-orm";
var router3 = Router3();
router3.use(requireAuth);
router3.get("/", async (req, res) => {
  try {
    const gymId = req.gymId;
    const { memberId, date } = req.query;
    let records = await db3.query.attendanceTable.findMany({
      where: eq3(attendanceTable.gymId, gymId),
      orderBy: (t, { desc }) => [desc(t.checkInAt)]
    });
    if (memberId) records = records.filter((r) => r.memberId === Number(memberId));
    if (date) {
      const d = new Date(date);
      const start = new Date(d);
      start.setHours(0, 0, 0, 0);
      const end = new Date(d);
      end.setHours(23, 59, 59, 999);
      records = records.filter((r) => r.checkInAt >= start && r.checkInAt <= end);
    }
    res.json(records.map((r) => ({
      id: r.id,
      memberId: r.memberId,
      memberName: r.memberName,
      checkInAt: r.checkInAt,
      checkOutAt: r.checkOutAt,
      notes: r.notes
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router3.get("/today", async (req, res) => {
  try {
    const gymId = req.gymId;
    const now = /* @__PURE__ */ new Date();
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    const records = await db3.query.attendanceTable.findMany({
      where: eq3(attendanceTable.gymId, gymId)
    });
    const todayRecords = records.filter((r) => r.checkInAt >= start && r.checkInAt <= end);
    res.json(todayRecords.map((r) => ({
      id: r.id,
      memberId: r.memberId,
      memberName: r.memberName,
      checkInAt: r.checkInAt,
      checkOutAt: r.checkOutAt,
      notes: r.notes
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router3.post("/", async (req, res) => {
  try {
    const gymId = req.gymId;
    const { memberId, notes } = req.body;
    if (!memberId) {
      res.status(400).json({ error: "memberId required" });
      return;
    }
    const member = await db3.query.membersTable.findFirst({
      where: and3(eq3(membersTable2.id, memberId), eq3(membersTable2.gymId, gymId))
    });
    if (!member) {
      res.status(404).json({ error: "Member not found" });
      return;
    }
    const [record] = await db3.insert(attendanceTable).values({
      gymId,
      memberId,
      memberName: member.name,
      notes: notes ?? null
    }).returning();
    res.status(201).json({
      id: record.id,
      memberId: record.memberId,
      memberName: record.memberName,
      checkInAt: record.checkInAt,
      checkOutAt: record.checkOutAt,
      notes: record.notes
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
var attendance_default = router3;

// src/routes/payments.ts
import { Router as Router4 } from "express";
import { db as db4, paymentsTable } from "@workspace/db";
import { eq as eq4, and as and4 } from "drizzle-orm";
var router4 = Router4();
router4.use(requireAuth);
router4.get("/", async (req, res) => {
  try {
    const gymId = req.gymId;
    const { memberId, status } = req.query;
    let payments = await db4.query.paymentsTable.findMany({
      where: eq4(paymentsTable.gymId, gymId),
      orderBy: (t, { desc }) => [desc(t.createdAt)]
    });
    if (memberId) payments = payments.filter((p) => p.memberId === Number(memberId));
    if (status) payments = payments.filter((p) => p.status === status);
    res.json(payments.map((p) => ({
      id: p.id,
      memberId: p.memberId,
      memberName: p.memberName,
      amount: Number(p.amount),
      status: p.status,
      description: p.description,
      dueDate: p.dueDate,
      paidAt: p.paidAt,
      createdAt: p.createdAt
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router4.post("/", async (req, res) => {
  try {
    const gymId = req.gymId;
    const { memberId, amount, description, dueDate, status } = req.body;
    if (!memberId || amount === void 0 || !dueDate) {
      res.status(400).json({ error: "memberId, amount, dueDate required" });
      return;
    }
    const { membersTable: membersTable4 } = await import("@workspace/db");
    const member = await db4.query.membersTable.findFirst({
      where: and4(eq4(membersTable4.id, memberId), eq4(paymentsTable.gymId, gymId))
    });
    const memberName = member?.name ?? "Unknown";
    const [payment] = await db4.insert(paymentsTable).values({
      gymId,
      memberId,
      memberName,
      amount: String(amount),
      description: description ?? null,
      dueDate,
      status: status ?? "pending"
    }).returning();
    res.status(201).json({
      id: payment.id,
      memberId: payment.memberId,
      memberName: payment.memberName,
      amount: Number(payment.amount),
      status: payment.status,
      description: payment.description,
      dueDate: payment.dueDate,
      paidAt: payment.paidAt,
      createdAt: payment.createdAt
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router4.patch("/:id", async (req, res) => {
  try {
    const gymId = req.gymId;
    const id = Number(req.params.id);
    const existing = await db4.query.paymentsTable.findFirst({
      where: and4(eq4(paymentsTable.id, id), eq4(paymentsTable.gymId, gymId))
    });
    if (!existing) {
      res.status(404).json({ error: "Payment not found" });
      return;
    }
    const { amount, status, description, dueDate, paidAt } = req.body;
    const updates = {};
    if (amount !== void 0) updates.amount = String(amount);
    if (status !== void 0) updates.status = status;
    if (description !== void 0) updates.description = description;
    if (dueDate !== void 0) updates.dueDate = dueDate;
    if (paidAt !== void 0) updates.paidAt = paidAt ? new Date(paidAt) : null;
    const [updated] = await db4.update(paymentsTable).set(updates).where(and4(eq4(paymentsTable.id, id), eq4(paymentsTable.gymId, gymId))).returning();
    res.json({
      id: updated.id,
      memberId: updated.memberId,
      memberName: updated.memberName,
      amount: Number(updated.amount),
      status: updated.status,
      description: updated.description,
      dueDate: updated.dueDate,
      paidAt: updated.paidAt,
      createdAt: updated.createdAt
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
var payments_default = router4;

// src/routes/workout-plans.ts
import { Router as Router5 } from "express";
import { db as db5, workoutPlansTable } from "@workspace/db";
import { eq as eq5, and as and5 } from "drizzle-orm";
var router5 = Router5();
router5.use(requireAuth);
router5.get("/", async (req, res) => {
  try {
    const gymId = req.gymId;
    const plans = await db5.query.workoutPlansTable.findMany({
      where: eq5(workoutPlansTable.gymId, gymId),
      orderBy: (t, { desc }) => [desc(t.createdAt)]
    });
    res.json(plans.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      level: p.level,
      durationWeeks: p.durationWeeks,
      exercises: p.exercises,
      createdAt: p.createdAt
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router5.post("/", async (req, res) => {
  try {
    const gymId = req.gymId;
    const { name, description, level, durationWeeks, exercises } = req.body;
    if (!name || !level || !durationWeeks) {
      res.status(400).json({ error: "name, level, durationWeeks required" });
      return;
    }
    const [plan] = await db5.insert(workoutPlansTable).values({
      gymId,
      name,
      description: description ?? null,
      level,
      durationWeeks,
      exercises: exercises ?? []
    }).returning();
    res.status(201).json({
      id: plan.id,
      name: plan.name,
      description: plan.description,
      level: plan.level,
      durationWeeks: plan.durationWeeks,
      exercises: plan.exercises,
      createdAt: plan.createdAt
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router5.get("/:id", async (req, res) => {
  try {
    const gymId = req.gymId;
    const id = Number(req.params.id);
    const plan = await db5.query.workoutPlansTable.findFirst({
      where: and5(eq5(workoutPlansTable.id, id), eq5(workoutPlansTable.gymId, gymId))
    });
    if (!plan) {
      res.status(404).json({ error: "Workout plan not found" });
      return;
    }
    res.json({
      id: plan.id,
      name: plan.name,
      description: plan.description,
      level: plan.level,
      durationWeeks: plan.durationWeeks,
      exercises: plan.exercises,
      createdAt: plan.createdAt
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router5.patch("/:id", async (req, res) => {
  try {
    const gymId = req.gymId;
    const id = Number(req.params.id);
    const existing = await db5.query.workoutPlansTable.findFirst({
      where: and5(eq5(workoutPlansTable.id, id), eq5(workoutPlansTable.gymId, gymId))
    });
    if (!existing) {
      res.status(404).json({ error: "Workout plan not found" });
      return;
    }
    const { name, description, level, durationWeeks, exercises } = req.body;
    const updates = {};
    if (name !== void 0) updates.name = name;
    if (description !== void 0) updates.description = description;
    if (level !== void 0) updates.level = level;
    if (durationWeeks !== void 0) updates.durationWeeks = durationWeeks;
    if (exercises !== void 0) updates.exercises = exercises;
    const [updated] = await db5.update(workoutPlansTable).set(updates).where(and5(eq5(workoutPlansTable.id, id), eq5(workoutPlansTable.gymId, gymId))).returning();
    res.json({
      id: updated.id,
      name: updated.name,
      description: updated.description,
      level: updated.level,
      durationWeeks: updated.durationWeeks,
      exercises: updated.exercises,
      createdAt: updated.createdAt
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router5.delete("/:id", async (req, res) => {
  try {
    const gymId = req.gymId;
    const id = Number(req.params.id);
    const existing = await db5.query.workoutPlansTable.findFirst({
      where: and5(eq5(workoutPlansTable.id, id), eq5(workoutPlansTable.gymId, gymId))
    });
    if (!existing) {
      res.status(404).json({ error: "Workout plan not found" });
      return;
    }
    await db5.delete(workoutPlansTable).where(and5(eq5(workoutPlansTable.id, id), eq5(workoutPlansTable.gymId, gymId)));
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
var workout_plans_default = router5;

// src/routes/branding.ts
import { Router as Router6 } from "express";
import { db as db6, brandingTable } from "@workspace/db";
import { eq as eq6 } from "drizzle-orm";
var router6 = Router6();
router6.use(requireAuth);
router6.get("/", async (req, res) => {
  try {
    const gymId = req.gymId;
    let branding = await db6.query.brandingTable.findFirst({
      where: eq6(brandingTable.gymId, gymId)
    });
    if (!branding) {
      const { gymsTable: gymsTable3 } = await import("@workspace/db");
      const gym = await db6.query.gymsTable.findFirst({ where: eq6(gymsTable3.id, gymId) });
      const [created] = await db6.insert(brandingTable).values({
        gymId,
        gymName: gym?.name ?? "My Gym",
        primaryColor: "#f97316",
        secondaryColor: "#1e293b"
      }).returning();
      branding = created;
    }
    res.json({
      id: branding.id,
      gymName: branding.gymName,
      tagline: branding.tagline,
      logoUrl: branding.logoUrl,
      bannerUrl: branding.bannerUrl,
      primaryColor: branding.primaryColor,
      secondaryColor: branding.secondaryColor,
      accentColor: branding.accentColor,
      themeName: branding.themeName,
      address: branding.address,
      phone: branding.phone,
      email: branding.email,
      website: branding.website
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router6.put("/", async (req, res) => {
  try {
    const gymId = req.gymId;
    const existing = await db6.query.brandingTable.findFirst({ where: eq6(brandingTable.gymId, gymId) });
    const updates = req.body;
    let branding;
    if (!existing) {
      const [created] = await db6.insert(brandingTable).values({ gymId, ...updates }).returning();
      branding = created;
    } else {
      const [updated] = await db6.update(brandingTable).set(updates).where(eq6(brandingTable.gymId, gymId)).returning();
      branding = updated;
    }
    res.json({
      id: branding.id,
      gymName: branding.gymName,
      tagline: branding.tagline,
      logoUrl: branding.logoUrl,
      bannerUrl: branding.bannerUrl,
      primaryColor: branding.primaryColor,
      secondaryColor: branding.secondaryColor,
      accentColor: branding.accentColor,
      themeName: branding.themeName,
      address: branding.address,
      phone: branding.phone,
      email: branding.email,
      website: branding.website
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
var branding_default = router6;

// src/routes/dashboard.ts
import { Router as Router7 } from "express";
import { db as db7, membersTable as membersTable3, attendanceTable as attendanceTable2, paymentsTable as paymentsTable2, workoutPlansTable as workoutPlansTable2 } from "@workspace/db";
import { eq as eq7, and as and6 } from "drizzle-orm";
var router7 = Router7();
router7.use(requireAuth);
router7.get("/stats", async (req, res) => {
  try {
    const gymId = req.gymId;
    const members = await db7.query.membersTable.findMany({ where: eq7(membersTable3.gymId, gymId) });
    const payments = await db7.query.paymentsTable.findMany({ where: eq7(paymentsTable2.gymId, gymId) });
    const workoutPlans = await db7.query.workoutPlansTable.findMany({ where: eq7(workoutPlansTable2.gymId, gymId) });
    const now = /* @__PURE__ */ new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const todayAttendance = await db7.query.attendanceTable.findMany({
      where: eq7(attendanceTable2.gymId, gymId)
    });
    const todayCount = todayAttendance.filter((a) => a.checkInAt >= startOfDay && a.checkInAt <= endOfDay).length;
    const totalMembers = members.length;
    const activeMembers = members.filter((m) => m.status === "active").length;
    const expiredMembers = members.filter((m) => m.status === "expired").length;
    const newMembersThisMonth = members.filter((m) => m.joinedAt >= startOfMonth).length;
    const paidPayments = payments.filter((p) => p.status === "paid" && p.paidAt && p.paidAt >= startOfMonth);
    const monthlyRevenue = paidPayments.reduce((sum, p) => sum + Number(p.amount), 0);
    const pendingPayments = payments.filter((p) => p.status === "pending" || p.status === "overdue").reduce((sum, p) => sum + Number(p.amount), 0);
    res.json({
      totalMembers,
      activeMembers,
      expiredMembers,
      todayAttendance: todayCount,
      monthlyRevenue,
      pendingPayments,
      totalWorkoutPlans: workoutPlans.length,
      newMembersThisMonth
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router7.get("/expiring-memberships", async (req, res) => {
  try {
    const gymId = req.gymId;
    const members = await db7.query.membersTable.findMany({ where: eq7(membersTable3.gymId, gymId) });
    const now = /* @__PURE__ */ new Date();
    const in30Days = new Date(now);
    in30Days.setDate(in30Days.getDate() + 30);
    const expiring = members.filter((m) => {
      const exp = new Date(m.membershipExpiry);
      return m.status === "active" && exp >= now && exp <= in30Days;
    });
    res.json(expiring.map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      phone: m.phone,
      membershipType: m.membershipType,
      membershipExpiry: m.membershipExpiry,
      status: m.status,
      joinedAt: m.joinedAt,
      workoutPlanId: m.workoutPlanId,
      notes: m.notes
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router7.get("/revenue-chart", async (req, res) => {
  try {
    const gymId = req.gymId;
    const payments = await db7.query.paymentsTable.findMany({
      where: and6(eq7(paymentsTable2.gymId, gymId), eq7(paymentsTable2.status, "paid"))
    });
    const now = /* @__PURE__ */ new Date();
    const result = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const month = d.toLocaleString("default", { month: "short", year: "numeric" });
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
      const revenue = payments.filter((p) => p.paidAt && p.paidAt >= start && p.paidAt <= end).reduce((sum, p) => sum + Number(p.amount), 0);
      result.push({ month, revenue });
    }
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router7.get("/attendance-chart", async (req, res) => {
  try {
    const gymId = req.gymId;
    const records = await db7.query.attendanceTable.findMany({ where: eq7(attendanceTable2.gymId, gymId) });
    const now = /* @__PURE__ */ new Date();
    const result = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const start = new Date(d);
      start.setHours(0, 0, 0, 0);
      const end = new Date(d);
      end.setHours(23, 59, 59, 999);
      const date = d.toISOString().split("T")[0];
      const count2 = records.filter((r) => r.checkInAt >= start && r.checkInAt <= end).length;
      result.push({ date, count: count2 });
    }
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
var dashboard_default = router7;

// src/routes/platform-admin.ts
import { Router as Router8 } from "express";
import bcrypt2 from "bcryptjs";
import { db as db8, platformAdminsTable, gymsTable as gymsTable2, accessCodesTable as accessCodesTable2, gymSubscriptionsTable } from "@workspace/db";
import { eq as eq8 } from "drizzle-orm";
init_jwt();
var router8 = Router8();
router8.post("/auth/bootstrap", async (req, res) => {
  try {
    const existing = await db8.query.platformAdminsTable.findFirst();
    if (existing) {
      res.status(409).json({ error: "Platform admin already exists" });
      return;
    }
    const { email, password, name } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: "Email and password required" });
      return;
    }
    const passwordHash = await bcrypt2.hash(password, 10);
    const [admin] = await db8.insert(platformAdminsTable).values({ email, passwordHash, name: name ?? "Platform Admin" }).returning();
    const token = signPlatformAdminToken({ adminId: admin.id, email: admin.email, role: "platform_admin", gymId: 0 });
    res.status(201).json({ token, admin: { id: admin.id, email: admin.email, name: admin.name } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router8.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const admin = await db8.query.platformAdminsTable.findFirst({ where: eq8(platformAdminsTable.email, email) });
    if (!admin) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const valid = await bcrypt2.compare(password, admin.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const token = signPlatformAdminToken({ adminId: admin.id, email: admin.email, role: "platform_admin", gymId: 0 });
    res.json({ token, admin: { id: admin.id, email: admin.email, name: admin.name } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router8.use(requirePlatformAdmin);
router8.get("/gyms", async (req, res) => {
  try {
    const gyms = await db8.query.gymsTable.findMany({ orderBy: (t, { desc }) => [desc(t.createdAt)] });
    const result = await Promise.all(gyms.map(async (g) => {
      const members = await db8.query.membersTable?.findMany?.({ where: eq8((await import("@workspace/db")).membersTable.gymId, g.id) }).catch(() => []);
      return { ...g, memberCount: members?.length ?? 0 };
    }));
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router8.patch("/gyms/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status, plan, name } = req.body;
    const updates = {};
    if (status !== void 0) updates.status = status;
    if (plan !== void 0) updates.plan = plan;
    if (name !== void 0) updates.name = name;
    const [updated] = await db8.update(gymsTable2).set(updates).where(eq8(gymsTable2.id, id)).returning();
    if (!updated) {
      res.status(404).json({ error: "Gym not found" });
      return;
    }
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router8.get("/access-codes", async (req, res) => {
  try {
    const codes = await db8.query.accessCodesTable.findMany({ orderBy: (t, { desc }) => [desc(t.createdAt)] });
    res.json(codes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router8.post("/access-codes", async (req, res) => {
  try {
    let generateCode2 = function() {
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      let part = () => {
        let s = "";
        for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
        return s;
      };
      return `${part()}-${part()}`;
    };
    var generateCode = generateCode2;
    const { label } = req.body;
    const code = generateCode2();
    const [created] = await db8.insert(accessCodesTable2).values({ code, label: label ?? null }).returning();
    res.status(201).json(created);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router8.delete("/access-codes/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db8.delete(accessCodesTable2).where(eq8(accessCodesTable2.id, id));
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router8.get("/subscriptions", async (req, res) => {
  try {
    const subs = await db8.query.gymSubscriptionsTable.findMany({ orderBy: (t, { desc }) => [desc(t.createdAt)] });
    res.json(subs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router8.post("/subscriptions", async (req, res) => {
  try {
    const { gymId, plan, startDate, endDate, notes } = req.body;
    const [sub] = await db8.insert(gymSubscriptionsTable).values({ gymId, plan, startDate, endDate, notes: notes ?? null }).returning();
    res.status(201).json(sub);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
router8.get("/stats", async (req, res) => {
  try {
    const gyms = await db8.query.gymsTable.findMany();
    const totalGyms = gyms.length;
    const activeGyms = gyms.filter((g) => g.status === "active").length;
    const suspendedGyms = gyms.filter((g) => g.status === "suspended").length;
    const codes = await db8.query.accessCodesTable.findMany();
    const unusedCodes = codes.filter((c) => !c.used && c.active).length;
    res.json({ totalGyms, activeGyms, suspendedGyms, unusedCodes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});
var platform_admin_default = router8;

// src/index.ts
var app = express();
var PORT = Number(process.env.PORT) || 8080;
app.use(cors());
app.use(express.json());
app.get("/api/healthz", (_req, res) => {
  res.json({ status: "ok" });
});
app.use("/api/auth", auth_default);
app.use("/api/members", members_default);
app.use("/api/attendance", attendance_default);
app.use("/api/payments", payments_default);
app.use("/api/workout-plans", workout_plans_default);
app.use("/api/branding", branding_default);
app.use("/api/dashboard", dashboard_default);
app.use("/api/platform-admin", platform_admin_default);
app.listen(PORT, "0.0.0.0", () => {
  console.log(`API server running on port ${PORT}`);
});
var index_default = app;
export {
  index_default as default
};
//# sourceMappingURL=index.mjs.map

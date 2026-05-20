import { Router } from "express";
import { db, membersTable, attendanceTable, paymentsTable, workoutPlansTable, gymsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/stats", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const [members, payments, workoutPlans, gym] = await Promise.all([
      db.query.membersTable.findMany({ where: eq(membersTable.gymId, gymId) }),
      db.query.paymentsTable.findMany({ where: eq(paymentsTable.gymId, gymId) }),
      db.query.workoutPlansTable.findMany({ where: eq(workoutPlansTable.gymId, gymId) }),
      db.query.gymsTable.findFirst({ where: eq(gymsTable.id, gymId) }),
    ]);
    const now = new Date();
    const startOfDay = new Date(now); startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now); endOfDay.setHours(23, 59, 59, 999);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const allAttendance = await db.query.attendanceTable.findMany({ where: eq(attendanceTable.gymId, gymId) });
    const todayCount = allAttendance.filter(a => a.checkInAt >= startOfDay && a.checkInAt <= endOfDay).length;

    const totalMembers = members.length;
    const activeMembers = members.filter(m => m.status === "active").length;
    const expiredMembers = members.filter(m => m.status === "expired").length;
    const newMembersThisMonth = members.filter(m => m.joinedAt >= startOfMonth).length;

    const thisMonthPayments = payments.filter(p => p.createdAt >= startOfMonth && p.status === "paid");
    const monthlyRevenue = thisMonthPayments.reduce((sum, p) => sum + Number(p.amount), 0);
    const pendingPayments = payments.filter(p => p.status !== "paid").reduce((sum, p) => sum + Number(p.amount), 0);

    res.json({
      totalMembers, activeMembers, expiredMembers, todayAttendance: todayCount,
      monthlyRevenue, pendingPayments, totalWorkoutPlans: workoutPlans.length,
      newMembersThisMonth, memberJoinCode: gym?.memberJoinCode ?? null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/expiring-memberships", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const members = await db.query.membersTable.findMany({ where: eq(membersTable.gymId, gymId) });
    const now = new Date();
    const in7Days = new Date(now); in7Days.setDate(in7Days.getDate() + 7);

    const expiring = members.filter(m => {
      const exp = new Date(m.membershipExpiry);
      return m.status === "active" && exp >= now && exp <= in7Days;
    });

    res.json(expiring.map(m => ({
      id: m.id, name: m.name, email: m.email, phone: m.phone,
      membershipType: m.membershipType, membershipExpiry: m.membershipExpiry,
      status: m.status,
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/recent-checkins", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const records = await db.query.attendanceTable.findMany({
      where: eq(attendanceTable.gymId, gymId),
      orderBy: [desc(attendanceTable.checkInAt)],
      limit: 8,
    });
    res.json(records);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/revenue-chart", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const payments = await db.query.paymentsTable.findMany({ where: eq(paymentsTable.gymId, gymId) });
    const now = new Date();
    const result = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const month = d.toLocaleString("default", { month: "short", year: "2-digit" });
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
      const revenue = payments
        .filter(p => p.createdAt >= start && p.createdAt <= end && p.status === "paid")
        .reduce((sum, p) => sum + Number(p.amount), 0);
      result.push({ month, revenue });
    }
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/attendance-chart", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const records = await db.query.attendanceTable.findMany({ where: eq(attendanceTable.gymId, gymId) });
    const now = new Date();
    const result = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now); d.setDate(d.getDate() - i);
      const start = new Date(d); start.setHours(0, 0, 0, 0);
      const end = new Date(d); end.setHours(23, 59, 59, 999);
      const date = d.toISOString().split("T")[0];
      const count = records.filter(r => r.checkInAt >= start && r.checkInAt <= end).length;
      result.push({ date, count });
    }
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

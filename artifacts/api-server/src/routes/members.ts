import { Router } from "express";
import { db, membersTable } from "@workspace/db";
import { eq, and, ilike, or } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const { status, search } = req.query as { status?: string; search?: string };

    let members = await db.query.membersTable.findMany({
      where: eq(membersTable.gymId, gymId),
      orderBy: (t, { desc }) => [desc(t.joinedAt)],
    });

    if (status) members = members.filter(m => m.status === status);
    if (search) {
      const s = search.toLowerCase();
      members = members.filter(m => m.name.toLowerCase().includes(s) || m.email.toLowerCase().includes(s) || m.phone.includes(s));
    }

    res.json(members.map(m => ({
      id: m.id, name: m.name, email: m.email, phone: m.phone,
      membershipType: m.membershipType, membershipExpiry: m.membershipExpiry,
      status: m.status, joinedAt: m.joinedAt, workoutPlanId: m.workoutPlanId, notes: m.notes,
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const { name, email, phone, membershipType, membershipExpiry, workoutPlanId, notes } = req.body;

    if (!name || !email || !phone || !membershipType || !membershipExpiry) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }

    const [member] = await db.insert(membersTable).values({
      gymId, name, email, phone, membershipType, membershipExpiry,
      workoutPlanId: workoutPlanId ?? null, notes: notes ?? null,
    }).returning();

    res.status(201).json({
      id: member.id, name: member.name, email: member.email, phone: member.phone,
      membershipType: member.membershipType, membershipExpiry: member.membershipExpiry,
      status: member.status, joinedAt: member.joinedAt, workoutPlanId: member.workoutPlanId, notes: member.notes,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const id = Number(req.params.id);
    const member = await db.query.membersTable.findFirst({
      where: and(eq(membersTable.id, id), eq(membersTable.gymId, gymId)),
    });
    if (!member) { res.status(404).json({ error: "Member not found" }); return; }
    res.json({
      id: member.id, name: member.name, email: member.email, phone: member.phone,
      membershipType: member.membershipType, membershipExpiry: member.membershipExpiry,
      status: member.status, joinedAt: member.joinedAt, workoutPlanId: member.workoutPlanId, notes: member.notes,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const id = Number(req.params.id);
    const existing = await db.query.membersTable.findFirst({
      where: and(eq(membersTable.id, id), eq(membersTable.gymId, gymId)),
    });
    if (!existing) { res.status(404).json({ error: "Member not found" }); return; }

    const { name, email, phone, membershipType, membershipExpiry, status, workoutPlanId, notes } = req.body;
    const updates: Partial<typeof membersTable.$inferInsert> = {};
    if (name !== undefined) updates.name = name;
    if (email !== undefined) updates.email = email;
    if (phone !== undefined) updates.phone = phone;
    if (membershipType !== undefined) updates.membershipType = membershipType;
    if (membershipExpiry !== undefined) updates.membershipExpiry = membershipExpiry;
    if (status !== undefined) updates.status = status;
    if (workoutPlanId !== undefined) updates.workoutPlanId = workoutPlanId;
    if (notes !== undefined) updates.notes = notes;

    const [updated] = await db.update(membersTable).set(updates).where(and(eq(membersTable.id, id), eq(membersTable.gymId, gymId))).returning();
    res.json({
      id: updated.id, name: updated.name, email: updated.email, phone: updated.phone,
      membershipType: updated.membershipType, membershipExpiry: updated.membershipExpiry,
      status: updated.status, joinedAt: updated.joinedAt, workoutPlanId: updated.workoutPlanId, notes: updated.notes,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const id = Number(req.params.id);
    const existing = await db.query.membersTable.findFirst({
      where: and(eq(membersTable.id, id), eq(membersTable.gymId, gymId)),
    });
    if (!existing) { res.status(404).json({ error: "Member not found" }); return; }
    await db.delete(membersTable).where(and(eq(membersTable.id, id), eq(membersTable.gymId, gymId)));
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

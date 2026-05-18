import { Router } from "express";
import { db, workoutPlansTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const plans = await db.query.workoutPlansTable.findMany({
      where: eq(workoutPlansTable.gymId, gymId),
      orderBy: (t, { desc }) => [desc(t.createdAt)],
    });
    res.json(plans.map(p => ({
      id: p.id, name: p.name, description: p.description, level: p.level,
      durationWeeks: p.durationWeeks, exercises: p.exercises, createdAt: p.createdAt,
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const { name, description, level, durationWeeks, exercises } = req.body;
    if (!name || !level || !durationWeeks) {
      res.status(400).json({ error: "name, level, durationWeeks required" });
      return;
    }
    const [plan] = await db.insert(workoutPlansTable).values({
      gymId, name, description: description ?? null, level, durationWeeks,
      exercises: exercises ?? [],
    }).returning();
    res.status(201).json({
      id: plan.id, name: plan.name, description: plan.description, level: plan.level,
      durationWeeks: plan.durationWeeks, exercises: plan.exercises, createdAt: plan.createdAt,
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
    const plan = await db.query.workoutPlansTable.findFirst({
      where: and(eq(workoutPlansTable.id, id), eq(workoutPlansTable.gymId, gymId)),
    });
    if (!plan) { res.status(404).json({ error: "Workout plan not found" }); return; }
    res.json({
      id: plan.id, name: plan.name, description: plan.description, level: plan.level,
      durationWeeks: plan.durationWeeks, exercises: plan.exercises, createdAt: plan.createdAt,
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
    const existing = await db.query.workoutPlansTable.findFirst({
      where: and(eq(workoutPlansTable.id, id), eq(workoutPlansTable.gymId, gymId)),
    });
    if (!existing) { res.status(404).json({ error: "Workout plan not found" }); return; }

    const { name, description, level, durationWeeks, exercises } = req.body;
    const updates: Partial<typeof workoutPlansTable.$inferInsert> = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (level !== undefined) updates.level = level;
    if (durationWeeks !== undefined) updates.durationWeeks = durationWeeks;
    if (exercises !== undefined) updates.exercises = exercises;

    const [updated] = await db.update(workoutPlansTable).set(updates).where(and(eq(workoutPlansTable.id, id), eq(workoutPlansTable.gymId, gymId))).returning();
    res.json({
      id: updated.id, name: updated.name, description: updated.description, level: updated.level,
      durationWeeks: updated.durationWeeks, exercises: updated.exercises, createdAt: updated.createdAt,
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
    const existing = await db.query.workoutPlansTable.findFirst({
      where: and(eq(workoutPlansTable.id, id), eq(workoutPlansTable.gymId, gymId)),
    });
    if (!existing) { res.status(404).json({ error: "Workout plan not found" }); return; }
    await db.delete(workoutPlansTable).where(and(eq(workoutPlansTable.id, id), eq(workoutPlansTable.gymId, gymId)));
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

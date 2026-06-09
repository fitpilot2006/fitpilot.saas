import { Router } from "express";
import { db, aiWorkoutPlansTable, membersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

// ─── GENERATION LOGIC ────────────────────────────────────────────────────────

interface Exercise { name: string; sets: number; reps: string; rest: string; notes: string; }
interface DayPlan { day: string; focus: string; type: string; exercises: Exercise[]; }
interface GeneratedPlan {
  goal: string; fitnessLevel: string; trainingDays: number;
  weeklySchedule: DayPlan[]; warmup: string; cooldown: string;
  trainingNotes: string; nutritionTip: string;
}

const EXERCISE_DB: Record<string, string[][]> = {
  chest:     [["Barbell Bench Press","Incline Dumbbell Press","Cable Crossover","Push-ups","Dips","Chest Fly"],
              ["Incline Barbell Press","Decline Push-ups","Pec Deck Machine","Dumbbell Pullover"]],
  back:      [["Pull-ups","Barbell Row","Seated Cable Row","Lat Pulldown","Single-Arm Dumbbell Row"],
              ["T-Bar Row","Chest-Supported Row","Face Pulls","Straight-Arm Pulldown"]],
  legs:      [["Barbell Squat","Leg Press","Romanian Deadlift","Leg Curl","Leg Extension","Calf Raises","Walking Lunges"],
              ["Bulgarian Split Squat","Hack Squat","Sumo Deadlift","Glute Bridge","Step-Ups"]],
  shoulders: [["Overhead Press","Lateral Raise","Front Raise","Rear Delt Fly","Shrugs"],
              ["Arnold Press","Cable Lateral Raise","Upright Row","Face Pulls"]],
  triceps:   [["Tricep Pushdown","Overhead Tricep Extension","Skull Crushers","Close-Grip Bench"],
              ["Cable Kickback","Diamond Push-ups","Dips"]],
  biceps:    [["Barbell Curl","Hammer Curl","Incline Dumbbell Curl","Cable Curl"],
              ["Preacher Curl","Concentration Curl","Reverse Curl"]],
  core:      [["Plank","Crunches","Leg Raises","Russian Twists","Cable Crunch"],
              ["Ab Rollout","Hanging Knee Raises","Bicycle Crunches","Side Plank"]],
  cardio:    [["Treadmill Intervals (1 min fast / 1 min walk × 10)","Jump Rope 3×3min","Cycling 20 min"],
              ["HIIT Circuit: Burpees/Box Jumps/Mountain Climbers (30s each × 4)"]],
  fullbody:  [["Deadlift","Barbell Squat","Bench Press","Pull-ups","Overhead Press"],
              ["Romanian Deadlift","Front Squat","Incline Press","Pendlay Row","Push Press"]],
};

const SPLITS: Record<number, { focus: string; groups: string[] }[]> = {
  2: [
    { focus: "Full Body A", groups: ["fullbody","core"] },
    { focus: "Full Body B", groups: ["fullbody","core"] },
  ],
  3: [
    { focus: "Push (Chest / Shoulders / Triceps)", groups: ["chest","shoulders","triceps"] },
    { focus: "Pull (Back / Biceps)", groups: ["back","biceps","core"] },
    { focus: "Legs", groups: ["legs","core"] },
  ],
  4: [
    { focus: "Upper A – Chest & Back", groups: ["chest","back","core"] },
    { focus: "Lower A – Quads & Calves", groups: ["legs","core"] },
    { focus: "Upper B – Shoulders & Arms", groups: ["shoulders","triceps","biceps"] },
    { focus: "Lower B – Hamstrings & Glutes", groups: ["legs","core"] },
  ],
  5: [
    { focus: "Chest & Triceps", groups: ["chest","triceps"] },
    { focus: "Back & Biceps", groups: ["back","biceps"] },
    { focus: "Legs", groups: ["legs","core"] },
    { focus: "Shoulders & Core", groups: ["shoulders","core"] },
    { focus: "Full Body Conditioning", groups: ["fullbody","cardio"] },
  ],
  6: [
    { focus: "Push A – Chest Focus", groups: ["chest","shoulders","triceps"] },
    { focus: "Pull A – Back Emphasis", groups: ["back","biceps"] },
    { focus: "Legs A – Quad Drive", groups: ["legs","core"] },
    { focus: "Push B – Shoulders Focus", groups: ["shoulders","chest","triceps"] },
    { focus: "Pull B – Biceps Emphasis", groups: ["back","biceps","core"] },
    { focus: "Legs B – Posterior Chain", groups: ["legs","core"] },
  ],
};

function protocol(goal: string, level: string): { sets: number; reps: string; rest: string } {
  const isAdv = level === "advanced";
  if (goal === "weight_loss")    return { sets: 3, reps: "12–15",   rest: "45 sec"   };
  if (goal === "muscle_gain")    return { sets: isAdv ? 5 : 4, reps: "8–12",    rest: "60–90 sec" };
  if (goal === "strength")       return { sets: 5, reps: "3–5",     rest: "2–3 min"  };
  return                                { sets: 3, reps: "10–12",   rest: "60 sec"   };
}

function pickExercises(groups: string[], goal: string, level: string, variant: number): Exercise[] {
  const proto = protocol(goal, level);
  const v = variant % 2;
  const exs: Exercise[] = [];

  for (const g of groups) {
    const pool = EXERCISE_DB[g];
    if (!pool) continue;
    const list = pool[v] ?? pool[0];
    const count = g === "core" ? 2 : g === "cardio" ? 1 : g === "fullbody" ? 5 : 3;
    for (let i = 0; i < Math.min(count, list.length); i++) {
      exs.push({
        name: list[i],
        sets: g === "cardio" ? 1 : proto.sets,
        reps: g === "cardio" ? "See notes" : proto.reps,
        rest: g === "core" ? "30 sec" : proto.rest,
        notes: g === "cardio" ? list[i] : (i === 0 ? "Focus on controlled form throughout all reps" : "Full range of motion"),
      });
    }
  }
  return exs;
}

const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];

function generateWorkoutPlan(params: {
  age: number; gender: string; weight: string; height: string;
  fitnessLevel: string; goal: string; trainingDays: number;
}): GeneratedPlan {
  const { fitnessLevel, goal, trainingDays } = params;
  const days = Math.min(Math.max(trainingDays, 2), 6);
  const split = SPLITS[days] ?? SPLITS[3];

  const allDays = [...DAYS];
  const restDays = allDays.length - days;
  const trainingDayIndices: number[] = [];

  if (days <= 3) {
    for (let i = 0; i < days; i++) trainingDayIndices.push(i * Math.floor(7 / days));
  } else if (days === 4) {
    trainingDayIndices.push(0, 1, 3, 4);
  } else if (days === 5) {
    trainingDayIndices.push(0, 1, 2, 3, 5);
  } else {
    trainingDayIndices.push(0, 1, 2, 3, 4, 5);
  }

  const weeklySchedule: DayPlan[] = [];
  let splitIdx = 0;

  for (let d = 0; d < 7; d++) {
    if (trainingDayIndices.includes(d)) {
      const s = split[splitIdx % split.length];
      weeklySchedule.push({
        day: DAYS[d],
        focus: s.focus,
        type: s.groups.includes("cardio") ? "cardio" : "strength",
        exercises: pickExercises(s.groups, goal, fitnessLevel, splitIdx),
      });
      splitIdx++;
    } else {
      weeklySchedule.push({
        day: DAYS[d], focus: "Rest & Recovery", type: "rest",
        exercises: [],
      });
    }
  }

  const notes: Record<string, string> = {
    weight_loss:    "Combine with a caloric deficit of 400–500 kcal/day. Keep rest periods short to maintain elevated heart rate. Add 20–30 min steady-state cardio on rest days if desired.",
    muscle_gain:    "Ensure you eat in a slight caloric surplus (250–500 kcal). Track progressive overload — aim to add weight or a rep each session. Prioritise sleep for recovery.",
    strength:       "Focus on heavy compound lifts. Warm up thoroughly with sub-maximal sets before working sets. Log all weights and aim to break PRs monthly.",
    general_fitness:"Keep intensity moderate. Listen to your body and prioritise consistency over intensity. Aim for 7–9 hours of sleep per night.",
  };

  const tips: Record<string, string> = {
    weight_loss:    "Eat high-protein foods to preserve muscle during the cut — target 1.8–2.2 g/kg of body weight.",
    muscle_gain:    "Don't skip carbohydrates — they fuel your workouts. Aim for 4–6 g/kg of body weight from quality carb sources.",
    strength:       "Creatine monohydrate (3–5 g/day) is the most evidence-backed supplement for strength gains.",
    general_fitness:"Stay hydrated — drink at least 35 ml per kg of body weight daily.",
  };

  return {
    goal, fitnessLevel, trainingDays: days,
    weeklySchedule,
    warmup: "5–10 min light cardio (treadmill or bike) + dynamic stretching: leg swings, arm circles, hip rotations, inchworms × 2 rounds.",
    cooldown: "5 min static stretching — hold each stretch 30–45 sec: quad stretch, hamstring stretch, chest opener, shoulder cross-body, pigeon pose.",
    trainingNotes: notes[goal] ?? notes.general_fitness,
    nutritionTip: tips[goal] ?? tips.general_fitness,
  };
}

// ─── ROUTES ──────────────────────────────────────────────────────────────────

// POST /generate — generate without saving
router.post("/generate", async (req, res) => {
  try {
    const { age, gender, weight, height, fitnessLevel, goal, trainingDays } = req.body;
    if (!age || !gender || !fitnessLevel || !goal || !trainingDays) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }
    const plan = generateWorkoutPlan({ age: Number(age), gender, weight: String(weight), height: String(height), fitnessLevel, goal, trainingDays: Number(trainingDays) });
    res.json({ plan });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Generation failed" });
  }
});

// GET / — list saved plans for gym
router.get("/", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const plans = await db
      .select()
      .from(aiWorkoutPlansTable)
      .where(eq(aiWorkoutPlansTable.gymId, gymId))
      .orderBy(aiWorkoutPlansTable.createdAt);
    res.json(plans.reverse());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST / — save a plan
router.post("/", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const { memberId, memberName, age, gender, weight, height, fitnessLevel, goal, trainingDays, plan } = req.body;
    if (!memberId || !plan) {
      res.status(400).json({ error: "memberId and plan are required" });
      return;
    }
    // Verify member belongs to this gym
    const [member] = await db.select().from(membersTable)
      .where(and(eq(membersTable.id, Number(memberId)), eq(membersTable.gymId, gymId)))
      .limit(1);
    if (!member) {
      res.status(404).json({ error: "Member not found" });
      return;
    }
    const [saved] = await db.insert(aiWorkoutPlansTable).values({
      gymId, memberId: Number(memberId), memberName: memberName ?? member.name,
      age: age ? Number(age) : null, gender: gender ?? null,
      weightVal: weight ? String(weight) : null, heightVal: height ? String(height) : null,
      fitnessLevel: fitnessLevel ?? null, goal: goal ?? null,
      trainingDays: trainingDays ? Number(trainingDays) : null,
      plan,
    }).returning();
    res.status(201).json(saved);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /me — list saved plans for current member
router.get("/me", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const email = req.userEmail!;
    const [member] = await db.select().from(membersTable)
      .where(and(eq(membersTable.gymId, gymId), eq(membersTable.email, email)))
      .limit(1);
    if (!member) { res.json([]); return; }
    const plans = await db.select().from(aiWorkoutPlansTable)
      .where(and(eq(aiWorkoutPlansTable.gymId, gymId), eq(aiWorkoutPlansTable.memberId, member.id)))
      .orderBy(aiWorkoutPlansTable.createdAt);
    res.json(plans.reverse());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /me — save a plan for the current authenticated member
router.post("/me", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const email = req.userEmail!;
    const [member] = await db.select().from(membersTable)
      .where(and(eq(membersTable.gymId, gymId), eq(membersTable.email, email)))
      .limit(1);
    if (!member) { res.status(404).json({ error: "Member not found" }); return; }
    const { age, gender, weight, height, fitnessLevel, goal, trainingDays, plan } = req.body;
    if (!plan) { res.status(400).json({ error: "plan is required" }); return; }
    const [saved] = await db.insert(aiWorkoutPlansTable).values({
      gymId, memberId: member.id, memberName: member.name,
      age: age ? Number(age) : null, gender: gender ?? null,
      weightVal: weight ? String(weight) : null, heightVal: height ? String(height) : null,
      fitnessLevel: fitnessLevel ?? null, goal: goal ?? null,
      trainingDays: trainingDays ? Number(trainingDays) : null,
      plan,
    }).returning();
    res.status(201).json(saved);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /:id — get a specific plan
router.get("/:id", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const id = Number(req.params.id);
    const [plan] = await db.select().from(aiWorkoutPlansTable)
      .where(and(eq(aiWorkoutPlansTable.id, id), eq(aiWorkoutPlansTable.gymId, gymId)))
      .limit(1);
    if (!plan) { res.status(404).json({ error: "Not found" }); return; }
    res.json(plan);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /:id
router.delete("/:id", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const id = Number(req.params.id);
    await db.delete(aiWorkoutPlansTable)
      .where(and(eq(aiWorkoutPlansTable.id, id), eq(aiWorkoutPlansTable.gymId, gymId)));
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

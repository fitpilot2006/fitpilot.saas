import { Router } from "express";
import { db, aiDietPlansTable, membersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

// ─── GENERATION LOGIC ────────────────────────────────────────────────────────

interface FoodItem { food: string; amount: string; calories: number; protein: number; carbs: number; fats: number; }
interface Meal { name: string; time: string; calories: number; protein: number; items: FoodItem[]; }
interface GeneratedDietPlan {
  dailyCalories: number; protein: number; carbs: number; fats: number;
  hydration: string; breakfast: Meal; lunch: Meal; dinner: Meal; snacks: Meal;
  notes: string; tips: string[];
}

function parseWeight(w: string): number {
  const n = parseFloat(w);
  if (w.toLowerCase().includes("lb")) return n * 0.453592;
  return n; // assume kg
}
function parseHeight(h: string): number {
  const ft = h.match(/(\d+)'(\d+)/);
  if (ft) return parseInt(ft[1]) * 30.48 + parseInt(ft[2]) * 2.54;
  const n = parseFloat(h);
  if (n < 10) return n * 100; // metres
  return n; // cm
}

function calcMacros(kcal: number, goal: string): { protein: number; carbs: number; fats: number } {
  let pr = 0, ch = 0, fa = 0;
  if (goal === "weight_loss")    { pr = 0.40; ch = 0.35; fa = 0.25; }
  else if (goal === "muscle_gain") { pr = 0.30; ch = 0.50; fa = 0.20; }
  else if (goal === "strength")  { pr = 0.35; ch = 0.45; fa = 0.20; }
  else                           { pr = 0.30; ch = 0.40; fa = 0.30; }
  return {
    protein: Math.round((kcal * pr) / 4),
    carbs:   Math.round((kcal * ch) / 4),
    fats:    Math.round((kcal * fa) / 9),
  };
}

const MEAL_TEMPLATES: Record<string, { breakfast: FoodItem[][]; lunch: FoodItem[][]; dinner: FoodItem[][]; snacks: FoodItem[][]; }> = {
  weight_loss: {
    breakfast: [
      [
        { food: "Egg whites (6)", amount: "180g", calories: 94, protein: 20, carbs: 2, fats: 0 },
        { food: "Oatmeal (dry)", amount: "50g", calories: 190, protein: 7, carbs: 34, fats: 3 },
        { food: "Blueberries", amount: "100g", calories: 57, protein: 1, carbs: 14, fats: 0 },
        { food: "Black coffee", amount: "240ml", calories: 5, protein: 0, carbs: 1, fats: 0 },
      ],
      [
        { food: "Greek yogurt (0%)", amount: "200g", calories: 104, protein: 18, carbs: 7, fats: 1 },
        { food: "Banana", amount: "1 medium", calories: 89, protein: 1, carbs: 23, fats: 0 },
        { food: "Almonds", amount: "20g", calories: 116, protein: 4, carbs: 3, fats: 10 },
      ],
    ],
    lunch: [
      [
        { food: "Grilled chicken breast", amount: "180g", calories: 297, protein: 56, carbs: 0, fats: 6 },
        { food: "Mixed green salad", amount: "150g", calories: 35, protein: 3, carbs: 6, fats: 0 },
        { food: "Cherry tomatoes", amount: "80g", calories: 14, protein: 1, carbs: 3, fats: 0 },
        { food: "Olive oil dressing", amount: "10ml", calories: 88, protein: 0, carbs: 0, fats: 10 },
      ],
    ],
    dinner: [
      [
        { food: "Salmon fillet", amount: "160g", calories: 331, protein: 36, carbs: 0, fats: 20 },
        { food: "Steamed broccoli", amount: "200g", calories: 68, protein: 6, carbs: 13, fats: 1 },
        { food: "Cauliflower rice", amount: "150g", calories: 38, protein: 3, carbs: 8, fats: 0 },
      ],
      [
        { food: "Lean ground turkey (93%)", amount: "180g", calories: 234, protein: 36, carbs: 0, fats: 9 },
        { food: "Stir-fry vegetables", amount: "200g", calories: 80, protein: 5, carbs: 16, fats: 1 },
        { food: "Brown rice", amount: "100g cooked", calories: 111, protein: 3, carbs: 23, fats: 1 },
      ],
    ],
    snacks: [
      [
        { food: "Protein shake (whey)", amount: "1 scoop / 300ml water", calories: 130, protein: 25, carbs: 5, fats: 2 },
        { food: "Celery sticks", amount: "100g", calories: 14, protein: 1, carbs: 3, fats: 0 },
      ],
    ],
  },
  muscle_gain: {
    breakfast: [
      [
        { food: "Whole eggs", amount: "3 large", calories: 213, protein: 18, carbs: 2, fats: 15 },
        { food: "Oatmeal (dry)", amount: "80g", calories: 304, protein: 11, carbs: 54, fats: 5 },
        { food: "Banana", amount: "1 large", calories: 121, protein: 1, carbs: 31, fats: 0 },
        { food: "Whole milk", amount: "200ml", calories: 122, protein: 7, carbs: 10, fats: 7 },
      ],
    ],
    lunch: [
      [
        { food: "Chicken breast", amount: "220g", calories: 363, protein: 68, carbs: 0, fats: 8 },
        { food: "White rice (cooked)", amount: "200g", calories: 260, protein: 5, carbs: 57, fats: 0 },
        { food: "Avocado", amount: "½ fruit", calories: 120, protein: 2, carbs: 6, fats: 11 },
        { food: "Broccoli", amount: "150g", calories: 51, protein: 4, carbs: 10, fats: 1 },
      ],
    ],
    dinner: [
      [
        { food: "Sirloin steak (lean)", amount: "200g", calories: 342, protein: 52, carbs: 0, fats: 14 },
        { food: "Sweet potato", amount: "250g", calories: 215, protein: 4, carbs: 50, fats: 0 },
        { food: "Asparagus", amount: "150g", calories: 34, protein: 4, carbs: 6, fats: 0 },
        { food: "Olive oil", amount: "10ml", calories: 88, protein: 0, carbs: 0, fats: 10 },
      ],
    ],
    snacks: [
      [
        { food: "Mass gainer / Protein shake", amount: "1 serving", calories: 280, protein: 30, carbs: 30, fats: 5 },
        { food: "Peanut butter", amount: "30g", calories: 188, protein: 8, carbs: 6, fats: 16 },
        { food: "Rice cakes", amount: "2 cakes", calories: 70, protein: 1, carbs: 16, fats: 0 },
      ],
    ],
  },
  strength: {
    breakfast: [
      [
        { food: "Whole eggs", amount: "4 large", calories: 284, protein: 24, carbs: 2, fats: 20 },
        { food: "Sourdough toast", amount: "2 slices", calories: 200, protein: 8, carbs: 38, fats: 2 },
        { food: "Smoked salmon", amount: "80g", calories: 130, protein: 18, carbs: 0, fats: 6 },
        { food: "Orange juice", amount: "200ml", calories: 88, protein: 1, carbs: 21, fats: 0 },
      ],
    ],
    lunch: [
      [
        { food: "Lean beef mince (10% fat)", amount: "200g", calories: 320, protein: 44, carbs: 0, fats: 14 },
        { food: "Pasta (cooked)", amount: "200g", calories: 260, protein: 9, carbs: 52, fats: 2 },
        { food: "Tomato sauce", amount: "100g", calories: 35, protein: 2, carbs: 8, fats: 0 },
        { food: "Parmesan", amount: "20g", calories: 79, protein: 7, carbs: 1, fats: 5 },
      ],
    ],
    dinner: [
      [
        { food: "Salmon fillet", amount: "200g", calories: 414, protein: 45, carbs: 0, fats: 25 },
        { food: "Quinoa (cooked)", amount: "200g", calories: 240, protein: 9, carbs: 43, fats: 4 },
        { food: "Roasted vegetables", amount: "200g", calories: 100, protein: 4, carbs: 20, fats: 2 },
      ],
    ],
    snacks: [
      [
        { food: "Protein shake + creatine", amount: "1 scoop + 5g", calories: 140, protein: 26, carbs: 5, fats: 2 },
        { food: "Mixed nuts", amount: "40g", calories: 240, protein: 8, carbs: 8, fats: 20 },
      ],
    ],
  },
  general_fitness: {
    breakfast: [
      [
        { food: "Greek yogurt", amount: "200g", calories: 130, protein: 17, carbs: 9, fats: 3 },
        { food: "Mixed berries", amount: "100g", calories: 57, protein: 1, carbs: 14, fats: 0 },
        { food: "Granola", amount: "40g", calories: 179, protein: 4, carbs: 28, fats: 6 },
        { food: "Orange", amount: "1 medium", calories: 62, protein: 1, carbs: 15, fats: 0 },
      ],
    ],
    lunch: [
      [
        { food: "Grilled chicken", amount: "180g", calories: 297, protein: 56, carbs: 0, fats: 6 },
        { food: "Mixed salad", amount: "150g", calories: 35, protein: 3, carbs: 6, fats: 0 },
        { food: "Brown rice (cooked)", amount: "150g", calories: 167, protein: 4, carbs: 35, fats: 1 },
        { food: "Hummus", amount: "50g", calories: 118, protein: 4, carbs: 10, fats: 7 },
      ],
    ],
    dinner: [
      [
        { food: "Baked cod fillet", amount: "180g", calories: 189, protein: 41, carbs: 0, fats: 2 },
        { food: "Sweet potato mash", amount: "200g", calories: 172, protein: 3, carbs: 40, fats: 0 },
        { food: "Green beans", amount: "150g", calories: 53, protein: 3, carbs: 12, fats: 0 },
        { food: "Olive oil drizzle", amount: "5ml", calories: 44, protein: 0, carbs: 0, fats: 5 },
      ],
    ],
    snacks: [
      [
        { food: "Apple", amount: "1 medium", calories: 95, protein: 0, carbs: 25, fats: 0 },
        { food: "String cheese", amount: "28g", calories: 80, protein: 7, carbs: 1, fats: 5 },
      ],
    ],
  },
};

function scaleMeal(items: FoodItem[], targetKcal: number): { items: FoodItem[]; calories: number; protein: number } {
  const baseKcal = items.reduce((s, i) => s + i.calories, 0);
  const factor = targetKcal / baseKcal;
  const scaled = items.map(i => ({
    ...i,
    calories: Math.round(i.calories * factor),
    protein:  Math.round(i.protein * factor),
    carbs:    Math.round(i.carbs * factor),
    fats:     Math.round(i.fats * factor),
  }));
  return {
    items: scaled,
    calories: Math.round(targetKcal),
    protein:  scaled.reduce((s, i) => s + i.protein, 0),
  };
}

function generateDietPlan(params: {
  age: number; gender: string; weight: string; height: string; goal: string;
}): GeneratedDietPlan {
  const { age, gender, goal } = params;
  const wKg  = parseWeight(params.weight);
  const hCm  = parseHeight(params.height);

  let bmr = 10 * wKg + 6.25 * hCm - 5 * age;
  bmr += gender === "male" ? 5 : -161;
  const tdee = bmr * 1.55;

  let kcal = tdee;
  if (goal === "weight_loss")  kcal = tdee - 500;
  if (goal === "muscle_gain")  kcal = tdee + 300;
  kcal = Math.round(Math.max(1400, kcal));

  const { protein, carbs, fats } = calcMacros(kcal, goal);
  const tpl = MEAL_TEMPLATES[goal] ?? MEAL_TEMPLATES.general_fitness;
  const v = Math.floor(Math.random() * 2);

  const bfRaw = (tpl.breakfast[v] ?? tpl.breakfast[0]);
  const luRaw = (tpl.lunch[0]);
  const diRaw = (tpl.dinner[v] ?? tpl.dinner[0]);
  const snRaw = (tpl.snacks[0]);

  const bfKcal   = Math.round(kcal * 0.25);
  const luKcal   = Math.round(kcal * 0.35);
  const diKcal   = Math.round(kcal * 0.30);
  const snKcal   = kcal - bfKcal - luKcal - diKcal;

  const bf = scaleMeal(bfRaw, bfKcal);
  const lu = scaleMeal(luRaw, luKcal);
  const di = scaleMeal(diRaw, diKcal);
  const sn = scaleMeal(snRaw, snKcal);

  const hydration = `${Math.round(wKg * 0.035 * 10) / 10} – ${Math.round(wKg * 0.04 * 10) / 10} litres per day (add ~500ml for every hour of training)`;

  const notes: Record<string, string> = {
    weight_loss:    "Aim for a consistent 400–500 kcal daily deficit. High protein intake preserves lean muscle while you lose fat. Avoid crash dieting — sustainable loss is 0.5–1 kg/week.",
    muscle_gain:    "Eat in a controlled surplus and time carbohydrates around workouts (within 1–2 hrs pre/post). Don't neglect vegetables for micronutrients.",
    strength:       "Pre-workout meals should be carb-rich for fuel. Post-workout protein is critical within 30–60 min of finishing your session.",
    general_fitness:"Balance is key — enjoy a wide variety of whole foods, minimise ultra-processed products, and don't obsess over exact numbers.",
  };

  const tips: Record<string, string[]> = {
    weight_loss:    ["Track calories for at least 2 weeks to build awareness", "Eat slowly and wait 20 min before going for seconds", "Replace sugary drinks with water, black coffee, or herbal tea", "Prioritise sleep — poor sleep increases hunger hormones"],
    muscle_gain:    ["Don't skip carbs — they're your muscles' primary fuel source", "Eat within 60 min post-workout for optimal muscle protein synthesis", "Creatine monohydrate (5g/day) is proven to enhance strength and mass", "Progressive overload in the gym drives muscle growth — nutrition supports it"],
    strength:       ["Carbohydrates are critical for maximal strength output", "Time your largest meal 2–3 hours before training", "Consider creatine and beta-alanine for performance support", "Adequate rest between sessions is part of the programme"],
    general_fitness:["Cook more meals at home — it's healthier and cheaper", "The 80/20 rule: eat well 80% of the time and don't stress the rest", "Variety in your diet ensures you get a full range of micronutrients", "Stay consistent rather than perfect"],
  };

  return {
    dailyCalories: kcal, protein, carbs, fats,
    hydration,
    breakfast: { name: "Breakfast", time: "7:00 – 8:00 AM", calories: bf.calories, protein: bf.protein, items: bf.items },
    lunch:     { name: "Lunch",     time: "12:00 – 1:00 PM", calories: lu.calories, protein: lu.protein, items: lu.items },
    dinner:    { name: "Dinner",    time: "6:30 – 7:30 PM", calories: di.calories, protein: di.protein, items: di.items },
    snacks:    { name: "Snacks",    time: "10:00 AM & 3:30 PM", calories: sn.calories, protein: sn.protein, items: sn.items },
    notes: notes[goal] ?? notes.general_fitness,
    tips:  tips[goal]  ?? tips.general_fitness,
  };
}

// ─── ROUTES ──────────────────────────────────────────────────────────────────

router.post("/generate", async (req, res) => {
  try {
    const { age, gender, weight, height, goal } = req.body;
    if (!age || !gender || !goal) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }
    const plan = generateDietPlan({ age: Number(age), gender, weight: String(weight || "70kg"), height: String(height || "170cm"), goal });
    res.json({ plan });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Generation failed" });
  }
});

router.get("/", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const plans = await db.select().from(aiDietPlansTable).where(eq(aiDietPlansTable.gymId, gymId)).orderBy(aiDietPlansTable.createdAt);
    res.json(plans.reverse());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const { memberId, memberName, age, gender, weight, height, goal, plan } = req.body;
    if (!memberId || !plan) {
      res.status(400).json({ error: "memberId and plan are required" });
      return;
    }
    const [member] = await db.select().from(membersTable)
      .where(and(eq(membersTable.id, Number(memberId)), eq(membersTable.gymId, gymId)))
      .limit(1);
    if (!member) { res.status(404).json({ error: "Member not found" }); return; }

    const [saved] = await db.insert(aiDietPlansTable).values({
      gymId, memberId: Number(memberId), memberName: memberName ?? member.name,
      age: age ? Number(age) : null, gender: gender ?? null,
      weightVal: weight ? String(weight) : null, heightVal: height ? String(height) : null,
      goal: goal ?? null, plan,
    }).returning();
    res.status(201).json(saved);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/me", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const email = req.userEmail!;
    const [member] = await db.select().from(membersTable)
      .where(and(eq(membersTable.gymId, gymId), eq(membersTable.email, email)))
      .limit(1);
    if (!member) { res.json([]); return; }
    const plans = await db.select().from(aiDietPlansTable)
      .where(and(eq(aiDietPlansTable.gymId, gymId), eq(aiDietPlansTable.memberId, member.id)))
      .orderBy(aiDietPlansTable.createdAt);
    res.json(plans.reverse());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/me", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const email = req.userEmail!;
    const [member] = await db.select().from(membersTable)
      .where(and(eq(membersTable.gymId, gymId), eq(membersTable.email, email)))
      .limit(1);
    if (!member) { res.status(404).json({ error: "Member not found" }); return; }
    const { age, gender, weight, height, goal, plan } = req.body;
    if (!plan) { res.status(400).json({ error: "plan is required" }); return; }
    const [saved] = await db.insert(aiDietPlansTable).values({
      gymId, memberId: member.id, memberName: member.name,
      age: age ? Number(age) : null, gender: gender ?? null,
      weightVal: weight ? String(weight) : null, heightVal: height ? String(height) : null,
      goal: goal ?? null, plan,
    }).returning();
    res.status(201).json(saved);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const id = Number(req.params.id);
    const [plan] = await db.select().from(aiDietPlansTable)
      .where(and(eq(aiDietPlansTable.id, id), eq(aiDietPlansTable.gymId, gymId)))
      .limit(1);
    if (!plan) { res.status(404).json({ error: "Not found" }); return; }
    res.json(plan);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const id = Number(req.params.id);
    await db.delete(aiDietPlansTable).where(and(eq(aiDietPlansTable.id, id), eq(aiDietPlansTable.gymId, gymId)));
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

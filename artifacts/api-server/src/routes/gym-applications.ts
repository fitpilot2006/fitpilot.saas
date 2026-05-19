import { Router } from "express";
import { db } from "@workspace/db";
import { gymApplicationsTable } from "@workspace/db";

const router = Router();

router.post("/", async (req, res) => {
  try {
    const { gymName, ownerName, phone, countryCode, email, address, planRequest, notes } = req.body;
    if (!gymName || !ownerName || !phone || !email) {
      res.status(400).json({ error: "gymName, ownerName, phone, email required" });
      return;
    }
    const [app] = await db.insert(gymApplicationsTable).values({
      gymName: gymName.trim(),
      ownerName: ownerName.trim(),
      phone: phone.trim(),
      countryCode: (countryCode ?? "+1").trim(),
      email: email.trim().toLowerCase(),
      address: address ? address.trim() : null,
      planRequest: planRequest ?? "starter",
      notes: notes ? notes.trim() : null,
    }).returning();
    res.status(201).json({ id: app.id, message: "Application submitted. The platform admin will review it shortly." });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[gym-applications post]", msg);
    res.status(500).json({ error: msg });
  }
});

export default router;

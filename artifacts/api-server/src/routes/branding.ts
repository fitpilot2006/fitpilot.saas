import { Router } from "express";
import { db, brandingTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    const gymId = req.gymId!;
    let branding = await db.query.brandingTable.findFirst({
      where: eq(brandingTable.gymId, gymId),
    });

    if (!branding) {
      const { gymsTable } = await import("@workspace/db");
      const gym = await db.query.gymsTable.findFirst({ where: eq(gymsTable.id, gymId) });
      const [created] = await db.insert(brandingTable).values({
        gymId,
        gymName: gym?.name ?? "My Gym",
        primaryColor: "#f97316",
        secondaryColor: "#1e293b",
      }).returning();
      branding = created;
    }

    res.json({
      id: branding.id, gymName: branding.gymName, tagline: branding.tagline,
      logoUrl: branding.logoUrl, bannerUrl: branding.bannerUrl,
      primaryColor: branding.primaryColor, secondaryColor: branding.secondaryColor,
      accentColor: branding.accentColor, themeName: branding.themeName,
      address: branding.address, phone: branding.phone, email: branding.email, website: branding.website,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/", async (req, res) => {
  try {
    const gymId = req.gymId!;
    const existing = await db.query.brandingTable.findFirst({ where: eq(brandingTable.gymId, gymId) });

    const updates = req.body;
    let branding;

    if (!existing) {
      const [created] = await db.insert(brandingTable).values({ gymId, ...updates }).returning();
      branding = created;
    } else {
      const [updated] = await db.update(brandingTable).set(updates).where(eq(brandingTable.gymId, gymId)).returning();
      branding = updated;
    }

    res.json({
      id: branding.id, gymName: branding.gymName, tagline: branding.tagline,
      logoUrl: branding.logoUrl, bannerUrl: branding.bannerUrl,
      primaryColor: branding.primaryColor, secondaryColor: branding.secondaryColor,
      accentColor: branding.accentColor, themeName: branding.themeName,
      address: branding.address, phone: branding.phone, email: branding.email, website: branding.website,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

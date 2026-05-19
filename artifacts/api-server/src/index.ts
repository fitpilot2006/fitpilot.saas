import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import authRouter from "./routes/auth.js";
import membersRouter from "./routes/members.js";
import attendanceRouter from "./routes/attendance.js";
import paymentsRouter from "./routes/payments.js";
import workoutPlansRouter from "./routes/workout-plans.js";
import brandingRouter from "./routes/branding.js";
import dashboardRouter from "./routes/dashboard.js";
import platformAdminRouter from "./routes/platform-admin.js";
import notificationsRouter from "./routes/notifications.js";
import uploadRouter from "./routes/upload.js";
import gymApplicationsRouter from "./routes/gym-applications.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const PORT = Number(process.env.PORT) || 8080;

app.use(cors());
app.use(express.json());

const uploadsDir = path.resolve(process.cwd(), "uploads");
app.use("/uploads", express.static(uploadsDir));

app.get("/api/healthz", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/members", membersRouter);
app.use("/api/attendance", attendanceRouter);
app.use("/api/payments", paymentsRouter);
app.use("/api/workout-plans", workoutPlansRouter);
app.use("/api/branding", brandingRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/platform-admin", platformAdminRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/upload", uploadRouter);
app.use("/api/gym-applications", gymApplicationsRouter);

app.listen(PORT, "0.0.0.0", () => {
  console.log(`API server running on port ${PORT}`);
});

export default app;

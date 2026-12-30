import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { env } from "./config/env.js";
import { getRootStatus } from "./controllers/health.controller.js";
import {
  errorHandler,
  notFoundHandler,
} from "./middlewares/error.middleware.js";
import analyticsRoutes from "./routes/analytics.routes.js";
import authRoutes from "./routes/auth.routes.js";
import detectionRoutes from "./routes/detection.routes.js";
import faceRegistrationRoutes from "./routes/faceRegistration.routes.js";
import faceVerificationRoutes from "./routes/faceVerification.routes.js";
import healthRoutes from "./routes/health.routes.js";
import historyRoutes from "./routes/history.routes.js";
import userRoutes from "./routes/user.routes.js";

const app = express();

app.set("trust proxy", 1);

app.use(helmet());

app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
    exposedHeaders: ["Content-Disposition"],
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests, please try again later.",
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts, please try again later.",
  },
});

app.use("/api", apiLimiter);

app.get("/", getRootStatus);
app.use("/api", healthRoutes);
app.use("/api/v1", healthRoutes);
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/v1/auth", authLimiter, authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api", detectionRoutes);
app.use("/api/v1", detectionRoutes);
app.use("/api", historyRoutes);
app.use("/api/v1", historyRoutes);
app.use("/api/v1", analyticsRoutes);
app.use("/api/v1/face-registration", faceRegistrationRoutes);
app.use("/api/v1/face-auth", faceVerificationRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;

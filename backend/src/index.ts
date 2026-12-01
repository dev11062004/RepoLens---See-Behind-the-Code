import "dotenv/config";
import express from "express";
import cors from "cors";
import { analyzeRouter } from "./routes/analyze";
import { qaRouter } from "./routes/qa";
import { ingestRouter } from "./routes/ingest";
import { onboardRouter } from "./routes/onboard";
import { authRouter } from "./routes/auth";
import { errorHandler } from "./middleware/errorHandler";
import { prisma, testConnection, ensureAuthTables } from "./db/client";

process.on("uncaughtException", (err) => {
  console.error("[UNCAUGHT EXCEPTION]", err.message);
  console.error(err.stack);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("[UNHANDLED REJECTION]", reason);
});

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

const PORT = parseInt(process.env.PORT || "4000");
const REQUEST_BODY_LIMIT = process.env.REQUEST_BODY_LIMIT || "8mb";
const ALLOWED_ORIGINS = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, "");
      if (ALLOWED_ORIGINS.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error("CORS_ORIGIN_BLOCKED"));
    },
  }),
);
app.use(express.json({ limit: REQUEST_BODY_LIMIT }));
app.use(express.urlencoded({ extended: true, limit: REQUEST_BODY_LIMIT }));

// Request logger
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

app.get(["/health", "/healthz", "/api/healthcheck"], (_req, res) => {
  res.json({
    success: true,
    status: "ok",
    service: "backend",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api", analyzeRouter);
app.use("/api", qaRouter);
app.use("/api", ingestRouter);
app.use("/api", onboardRouter);
app.use("/api", authRouter);

// 404 handler
app.use((_req, res) => {
  res
    .status(404)
    .json({ success: false, error: "Route not found", code: "NOT_FOUND" });
});

app.use(errorHandler);

const server = app.listen(PORT, async () => {
  console.log(`[Server] Running on http://localhost:${PORT}`);
  console.log(`[Server] Request body limit: ${REQUEST_BODY_LIMIT}`);
  console.log(
    `[Server] GitHub token: ${process.env.GITHUB_TOKEN ? "✓ loaded" : "✗ missing"}`,
  );
  console.log(
    `[Server] Gemini key: ${process.env.GEMINI_API_KEY ? "✓ loaded" : "✗ missing"}`,
  );
  await testConnection();
  await ensureAuthTables();
});

async function shutdown(signal: string) {
  console.log(`[Server] ${signal} received; shutting down gracefully`);
  server.close(async () => {
    await prisma.$disconnect().catch(() => {});
    process.exit(0);
  });
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));

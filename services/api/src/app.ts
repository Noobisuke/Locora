import "express-async-errors"; // forwards errors from async routes to the error handler
import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { config } from "./config";
import { prisma } from "./db";
import { authRouter } from "./routes/auth";
import { catalogRouter } from "./routes/catalog";
import { addressRouter } from "./routes/addresses";
import { cartRouter, wishlistRouter } from "./routes/cart";
import { orderRouter } from "./routes/orders";
import { sellerRouter } from "./routes/seller";
import { adminRouter } from "./routes/admin";
import { deliveryRouter } from "./routes/delivery";
import { paymentRouter, razorpayWebhook } from "./routes/payments";
import { reviewRouter } from "./routes/reviews";
import { expireUnpaidOrders } from "./lib/expire";
import { mailConfigured } from "./lib/mailer";

const app = express();

// ---- CORS ----
// Comma-separated list of exact origins. A wildcard host is allowed, e.g. "https://*.vercel.app"
// (useful for Vercel preview deployments). Trailing slashes are tolerated.
const allowed = config.CORS_ORIGINS.split(",").map((s) => s.trim().replace(/\/+$/, "")).filter(Boolean);

function originAllowed(origin: string): boolean {
  const clean = origin.replace(/\/+$/, "");
  return allowed.some((rule) => {
    if (rule === clean) return true;
    if (!rule.includes("*")) return false;
    // Turn "https://*.vercel.app" into an anchored regex: https://[^/]+\.vercel\.app
    const pattern = new RegExp("^" + rule.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]+") + "$");
    return pattern.test(clean);
  });
}

// Add CORS header to all responses to prevent some CSRF attacks
// This is in addition to the CORS middleware above
app.use((_req, res, next) => {
  // Only set in production to avoid interfering with local dev
  if (config.NODE_ENV === "production") {
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Cross-Origin-Embedder-Policy", "same-origin");
  }
  next();
});

// Hosting platforms (Render, Railway, Fly, Vercel...) put a proxy in front of the app. Without this,
// every user appears to come from the proxy's IP and they all share ONE rate-limit bucket.
if (config.NODE_ENV === "production") app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({
  // Let browsers cache the CORS preflight (OPTIONS) answer. Without this, Chrome re-sends it every 5 seconds,
  // which doubles the number of serverless invocations for every logged-in request.
  maxAge: 86400,
  origin(origin, callback) {
    // No Origin header = mobile app, curl, health checks, server-to-server. CORS does not apply.
    if (!origin || originAllowed(origin)) return callback(null, true);
    return callback(null, false);
  },
}));
// Responses vary by Origin because CORS is echoed per allowed origin. Without this, an edge cache
// could serve one origin's header to another. It also keeps cached catalogue responses separated.
app.use((_req, res, next) => { res.vary("Origin"); next(); });

// Security headers - prevent MIME-type sniffing, XSS, and other common attacks
// These are in addition to helmet() which is already applied earlier
app.use((_req, res, next) => {
  // Prevent XSS attacks via Content-Type sniffing
  res.setHeader("X-Content-Type-Options", "nosniff");
  // Referrer policy - only send referrer to same-origin destinations
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  // Cache control for API responses - prevent sensitive data caching
  if (_req.baseUrl?.startsWith("/api/")) {
    res.setHeader("Cache-Control", "no-store, max-age=0");
  }
  next();
});

// Webhook must see the RAW body (for signature check), so it is registered BEFORE express.json().
app.post("/api/payments/razorpay/webhook", express.raw({ type: "application/json", limit: "100kb" }), razorpayWebhook);
app.use(express.json({ limit: "100kb" }));
app.use(morgan(config.NODE_ENV === "production" ? "combined" : "dev")); // logs request lines only, not bodies

app.get("/api/health", async (_req, res) => {
  try { await prisma.$queryRaw`SELECT 1`; res.json({ status: "ok", database: "up", emailChecks: { abstract: Boolean(process.env.ABSTRACT_EMAIL_API_KEY), mailProvider: mailConfigured() } }); }
  catch { res.status(503).json({ status: "degraded", database: "down" }); }
});

// Serverless replacement for the timer in index.ts: at most once per 5 minutes per running instance.
let lastExpire = 0;
app.use(["/api/orders", "/api/cart", "/api/products"], async (_req: Request, _res: Response, next: NextFunction) => {
  if (process.env.VERCEL && Date.now() - lastExpire > 5 * 60_000) {
    lastExpire = Date.now();
    // Never make a shopper wait for housekeeping: run it in the background. Only the orders routes wait for it,
    // because those are the ones that show the cancelled status.
    const job = expireUnpaidOrders().catch((e) => console.error("expire job error", e));
    if (_req.baseUrl === "/api/orders") await job;
  }
  next();
});

// Rate limit all API routes to prevent abuse
// 200 requests per 15 minutes per IP in production, 300 in development
const apiLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: config.NODE_ENV === "production" ? 200 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Rate limit exceeded. Please try again later." }
});

// Apply rate limiter to all API routes
app.use("/api", apiLimiter);

// Apply rate limiters to auth routes
// Login: 30 attempts per 15 minutes (production), 300 (development)
// Password reset is covered by the same /api/auth limiter above
app.use("/api/auth", rateLimit({ windowMs: 15 * 60_000, limit: config.NODE_ENV === "production" ? 30 : 300, standardHeaders: true, legacyHeaders: false }), authRouter);
app.use("/api", catalogRouter);
app.use("/api", reviewRouter);
app.use("/api/addresses", addressRouter);
app.use("/api/cart", cartRouter);
app.use("/api/wishlist", wishlistRouter);
app.use("/api/orders", orderRouter);
app.use("/api/seller", sellerRouter);
app.use("/api/admin", adminRouter);
app.use("/api/delivery", deliveryRouter);
app.use("/api/payments", paymentRouter);

app.use((_req, res) => res.status(404).json({ error: "Not found" }));
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if ((err as { code?: string }).code === "LIMIT_FILE_SIZE") return res.status(413).json({ error: "Image is too large (max 5 MB)" });
  console.error(err); // server log only; client gets a safe message
  // Always return generic error to client; full details are logged server-side only
  const isProduction = config.NODE_ENV === "production";
  const statusCode = (err as { status?: number }).status ?? 500;
  const errorDetail = isProduction
    ? "Internal server error"
    : // In development, include message but truncate to avoid leaking stack traces
      err.message?.slice(0, 200);
  res.status(statusCode).json({ error: errorDetail ?? "Something went wrong" });
});

export { app };
export default app;

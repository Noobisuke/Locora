import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { Role } from "@prisma/client";
import { config } from "../config";
import { prisma } from "../db";

export interface AuthUser { id: string; role: Role }
declare global { namespace Express { interface Request { user?: AuthUser } } }

// Short-lived per-instance cache so every request does not pay a database round trip just to re-read the user.
// Role changes and deactivation still take effect within USER_TTL_MS.
const USER_TTL_MS = 20_000;
const userCache = new Map<string, { at: number; user: { id: string; role: Role; isActive: boolean; emailVerifiedAt: Date | null } }>();

async function loadUser(id: string) {
  const hit = userCache.get(id);
  if (hit && Date.now() - hit.at < USER_TTL_MS) return hit.user;
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true, isActive: true, emailVerifiedAt: true } });
  if (user) {
    if (userCache.size > 500) userCache.clear();
    userCache.set(id, { at: Date.now(), user });
  }
  return user;
}
export const forgetCachedUser = (id: string) => { userCache.delete(id); };

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return res.status(401).json({ error: "Authentication required" });
  try {
    const payload = jwt.verify(header.slice(7), config.JWT_SECRET) as { sub: string };
    // Re-read the user so role changes / deactivation apply immediately.
    const user = await loadUser(payload.sub);
    if (!user || !user.isActive) return res.status(401).json({ error: "Invalid session" });
    if (!user.emailVerifiedAt) return res.status(403).json({ error: "Please verify your email first", code: "EMAIL_NOT_VERIFIED" });
    req.user = { id: user.id, role: user.role };
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

export const requireRole = (...roles: Role[]) => (req: Request, res: Response, next: NextFunction) => {
  if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ error: "Forbidden" });
  next();
};

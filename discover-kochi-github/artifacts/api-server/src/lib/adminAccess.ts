import type { NextFunction, Request, Response } from "express";

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const configured = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return configured.includes(email.trim().toLowerCase());
}

export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }
  if (!isAdminEmail(req.user?.email)) {
    res.status(403).json({ error: "Admin access is required." });
    return;
  }
  next();
}

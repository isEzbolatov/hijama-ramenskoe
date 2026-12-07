import "server-only";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { DomainError } from "@/lib/errors";
import { adminLoginSchema } from "@/lib/validation";
import { prisma } from "./db";

export const ADMIN_COOKIE_NAME = "hijama_admin_session";
const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const DUMMY_HASH =
  "00000000000000000000000000000000:" + "0".repeat(128);

export function hashPassword(plain: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(plain, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(plain: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex || !/^[0-9a-f]{128}$/i.test(expectedHex)) return false;

  const expectedBuf = Buffer.from(expectedHex, "hex");
  const actualBuf = scryptSync(plain, salt, 64);
  if (actualBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(actualBuf, expectedBuf);
}

export function hashSessionToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export async function createAdminSession(masterId: string) {
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.adminSession.create({
    data: { masterId, tokenHash, expiresAt }
  });

  return { rawToken, expiresAt };
}

export function setAdminSessionCookie(res: NextResponse, rawToken: string, expiresAt: Date): void {
  res.cookies.set(ADMIN_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt
  });
}

export function clearAdminSessionCookie(res: NextResponse): void {
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0
  });
}

export async function getOptionalMasterSession(): Promise<{
  masterId: string;
  sessionId: string;
} | null> {
  const store = await cookies();
  const rawToken = store.get(ADMIN_COOKIE_NAME)?.value;
  if (!rawToken || rawToken.length < 16) return null;

  const session = await prisma.adminSession.findUnique({
    where: { tokenHash: hashSessionToken(rawToken) },
    select: { id: true, masterId: true, expiresAt: true }
  });

  if (!session || session.expiresAt <= new Date()) {
    return null;
  }
  return { masterId: session.masterId, sessionId: session.id };
}

export async function requireMasterSession(): Promise<{
  masterId: string;
  sessionId: string;
}> {
  const session = await getOptionalMasterSession();
  if (!session) {
    throw new DomainError("UNAUTHORIZED", 401, "Требуется авторизация в кабинете мастера");
  }
  return session;
}

export async function destroyCurrentSession(): Promise<void> {
  const store = await cookies();
  const rawToken = store.get(ADMIN_COOKIE_NAME)?.value;
  if (!rawToken) return;
  await prisma.adminSession.deleteMany({
    where: { tokenHash: hashSessionToken(rawToken) }
  });
}

export async function authenticateMaster(rawInput: unknown) {
  const input = adminLoginSchema.parse(rawInput);
  const master = await prisma.master.findUnique({
    where: { adminLogin: input.login },
    select: { id: true, slug: true, displayName: true, passwordHash: true }
  });

  const isValid = verifyPassword(input.password, master?.passwordHash ?? DUMMY_HASH);
  if (!master || !isValid) {
    throw new DomainError("UNAUTHORIZED", 401, "Неверный логин или пароль");
  }

  return { masterId: master.id, slug: master.slug, displayName: master.displayName };
}

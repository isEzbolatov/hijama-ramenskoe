import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { mockCookieStore, mockPrisma } = vi.hoisted(() => ({
  mockCookieStore: { get: vi.fn() },
  mockPrisma: {
    master: { findUnique: vi.fn() },
    adminSession: { create: vi.fn(), findUnique: vi.fn(), deleteMany: vi.fn() },
    booking: { findMany: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn() },
    $queryRaw: vi.fn()
  }
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => mockCookieStore)
}));
vi.mock("@/server/db", () => ({ prisma: mockPrisma }));

import { updateMasterBookingStatus } from "@/server/admin-bookings";
import {
  ADMIN_COOKIE_NAME,
  authenticateMaster,
  hashPassword,
  hashSessionToken,
  requireMasterSession,
  verifyPassword
} from "@/server/auth";
import { checkRateLimit } from "@/server/rate-limit";

describe("admin auth & status machine", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("hashes and verifies passwords in salt:hash format safely", () => {
    const stored = hashPassword("superSecret123");
    expect(verifyPassword("superSecret123", stored)).toBe(true);
    expect(verifyPassword("wrongPassword", stored)).toBe(false);
    expect(verifyPassword("anything", "corrupt_format")).toBe(false);
    expect(verifyPassword("anything", "salt:nothex!")).toBe(false);
    expect(verifyPassword("anything", "salt:a")).toBe(false);
    expect(verifyPassword("anything", "salt:ab")).toBe(false);
  });

  it("authenticateMaster rejects wrong credentials uniformly and accepts valid", async () => {
    const stored = hashPassword("validPass99");
    mockPrisma.master.findUnique.mockResolvedValue({
      id: "m_1",
      slug: "ramenskoe",
      displayName: "Центр",
      passwordHash: stored
    });

    await expect(
      authenticateMaster({ login: "master", password: "validPass99" })
    ).resolves.toEqual({ masterId: "m_1", slug: "ramenskoe", displayName: "Центр" });

    await expect(
      authenticateMaster({ login: "master", password: "badPassword" })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED", statusCode: 401 });
  });

  it("requireMasterSession rejects missing or expired session cookie with 401", async () => {
    mockCookieStore.get.mockReturnValue(undefined);
    await expect(requireMasterSession()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      statusCode: 401
    });

    mockCookieStore.get.mockReturnValue({ name: ADMIN_COOKIE_NAME, value: "a".repeat(32) });
    mockPrisma.adminSession.findUnique.mockResolvedValue({
      id: "sess_1",
      masterId: "m_1",
      expiresAt: new Date(Date.now() - 60_000)
    });
    await expect(requireMasterSession()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      statusCode: 401
    });

    const validRaw = "b".repeat(32);
    mockCookieStore.get.mockReturnValue({ name: ADMIN_COOKIE_NAME, value: validRaw });
    mockPrisma.adminSession.findUnique.mockResolvedValueOnce({
      id: "sess_2",
      masterId: "m_1",
      expiresAt: new Date(Date.now() + 60_000)
    });
    await expect(requireMasterSession()).resolves.toEqual({ masterId: "m_1", sessionId: "sess_2" });
    expect(mockPrisma.adminSession.findUnique).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { tokenHash: hashSessionToken(validRaw) }
      })
    );
  });

  it("enforces status machine (409 on cancelled -> CONFIRMED) and tenant isolation (404 IDOR)", async () => {
    mockPrisma.booking.updateMany.mockResolvedValueOnce({ count: 1 });
    mockPrisma.booking.findFirst.mockResolvedValueOnce({
      id: "bk_1",
      status: "CONFIRMED",
      updatedAt: new Date()
    });
    await expect(
      updateMasterBookingStatus({
        masterId: "m_1",
        bookingId: "bk_1",
        rawInput: { status: "CONFIRMED" }
      })
    ).resolves.toMatchObject({ id: "bk_1", status: "CONFIRMED" });
    expect(mockPrisma.booking.updateMany).toHaveBeenNthCalledWith(1, {
      where: { id: "bk_1", masterId: "m_1", status: { in: ["NEW"] } },
      data: { status: "CONFIRMED" }
    });

    // Terminal state CANCELLED_BY_CLIENT -> CONFIRMED => 409
    mockPrisma.booking.updateMany.mockResolvedValueOnce({ count: 0 });
    mockPrisma.booking.findFirst.mockResolvedValueOnce({
      id: "bk_2",
      status: "CANCELLED_BY_CLIENT"
    });
    await expect(
      updateMasterBookingStatus({
        masterId: "m_1",
        bookingId: "bk_2",
        rawInput: { status: "CONFIRMED" }
      })
    ).rejects.toMatchObject({ code: "INVALID_STATUS_TRANSITION", statusCode: 409 });

    // Foreign masterId (IDOR) => 404
    mockPrisma.booking.updateMany.mockResolvedValueOnce({ count: 0 });
    mockPrisma.booking.findFirst.mockResolvedValueOnce(null);
    await expect(
      updateMasterBookingStatus({
        masterId: "m_other",
        bookingId: "bk_1",
        rawInput: { status: "CANCELLED_BY_MASTER" }
      })
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
    expect(mockPrisma.booking.updateMany).toHaveBeenNthCalledWith(3, {
      where: { id: "bk_1", masterId: "m_other", status: { in: ["NEW", "CONFIRMED"] } },
      data: { status: "CANCELLED_BY_MASTER" }
    });
    expect(mockPrisma.booking.findFirst).toHaveBeenLastCalledWith({
      where: { id: "bk_1", masterId: "m_other" },
      select: { id: true, status: true }
    });
  });

  it("enforces login rate limit (429)", async () => {
    mockPrisma.$queryRaw.mockResolvedValueOnce([{ count: 11 }]);
    await expect(checkRateLimit("login:1.2.3.4", 10, 15 * 60_000)).rejects.toMatchObject({
      code: "RATE_LIMITED",
      statusCode: 429
    });
  });
});

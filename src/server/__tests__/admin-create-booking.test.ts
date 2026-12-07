import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { mockTx, mockPrisma } = vi.hoisted(() => {
  const tx = {
    $executeRaw: vi.fn(),
    service: { findFirst: vi.fn() },
    blockedSlot: { findFirst: vi.fn() },
    booking: { findFirst: vi.fn(), create: vi.fn() }
  };
  return {
    mockTx: tx,
    mockPrisma: {
      $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx))
    }
  };
});

vi.mock("@/server/db", () => ({ prisma: mockPrisma }));

import { adminCreateBookingSchema } from "@/lib/validation";
import { createMasterBooking } from "@/server/admin-bookings";

describe("createMasterBooking", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.$executeRaw.mockResolvedValue(1);
    mockTx.blockedSlot.findFirst.mockResolvedValue(null);
    mockTx.booking.findFirst.mockResolvedValue(null);
  });

  it("acquires advisory lock, normalizes phone, creates CONFIRMED booking with computed endAt", async () => {
    mockTx.service.findFirst.mockResolvedValue({ id: "srv_3", title: "Фитобочка", durationMinutes: 60 });
    mockTx.booking.create.mockImplementation(async ({ data }) => ({
      id: "bk_manual_1",
      clientName: data.clientName,
      clientPhone: data.clientPhone,
      contactChannel: data.contactChannel,
      telegramUsername: null,
      comment: data.comment,
      source: data.source,
      status: data.status,
      startAt: data.startAt,
      endAt: data.endAt,
      service: { id: "srv_3", title: "Фитобочка", durationMinutes: 60 }
    }));

    const res = await createMasterBooking({
      masterId: "m_1",
      rawInput: {
        serviceId: "srv_3",
        startAtIso: "2026-12-08T09:00:00.000Z",
        clientName: "Абдуллах",
        clientPhone: "8 (916) 504-33-18",
        contactChannel: "WHATSAPP",
        comment: "Записался по звонку"
      }
    });

    expect(mockTx.$executeRaw).toHaveBeenCalledTimes(1);
    expect(mockTx.service.findFirst).toHaveBeenCalledWith({
      where: { id: "srv_3", masterId: "m_1" },
      select: { id: true, title: true, durationMinutes: true }
    });
    expect(res.status).toBe("CONFIRMED");
    expect(res.clientPhone).toBe("+79165043318");
    expect(res.endAtIso).toBe("2026-12-08T10:00:00.000Z");
  });

  it("rejects foreign serviceId with 404 NOT_FOUND", async () => {
    mockTx.service.findFirst.mockResolvedValue(null);

    await expect(
      createMasterBooking({
        masterId: "m_other",
        rawInput: {
          serviceId: "srv_foreign",
          startAtIso: "2026-12-08T09:00:00.000Z",
          clientName: "Абдуллах",
          clientPhone: "+79165043318"
        }
      })
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
  });

  it("rejects overlapping booking or manual block with 409 SLOT_TAKEN", async () => {
    mockTx.service.findFirst.mockResolvedValue({ id: "srv_1", title: "Хиджама", durationMinutes: 60 });
    mockTx.booking.findFirst.mockResolvedValueOnce({ id: "bk_existing" });

    await expect(
      createMasterBooking({
        masterId: "m_1",
        rawInput: {
          serviceId: "srv_1",
          startAtIso: "2026-12-08T09:00:00.000Z",
          clientName: "Руслан",
          clientPhone: "+79165043318"
        }
      })
    ).rejects.toMatchObject({ code: "SLOT_TAKEN", statusCode: 409 });

    mockTx.booking.findFirst.mockResolvedValueOnce(null);
    mockTx.blockedSlot.findFirst.mockResolvedValueOnce({ id: "blk_1" });

    await expect(
      createMasterBooking({
        masterId: "m_1",
        rawInput: {
          serviceId: "srv_1",
          startAtIso: "2026-12-08T09:00:00.000Z",
          clientName: "Руслан",
          clientPhone: "+79165043318"
        }
      })
    ).rejects.toMatchObject({ code: "SLOT_TAKEN", statusCode: 409 });
  });

  it("validates required client name and phone format in adminCreateBookingSchema", () => {
    expect(
      adminCreateBookingSchema.safeParse({
        serviceId: "srv_1",
        startAtIso: "2026-12-08T09:00:00.000Z",
        clientName: "А",
        clientPhone: "123"
      }).success
    ).toBe(false);
  });
});

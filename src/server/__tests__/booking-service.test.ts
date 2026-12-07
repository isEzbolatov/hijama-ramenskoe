import { beforeEach, describe, expect, it, vi } from "vitest";
import { DomainError } from "@/lib/errors";
import { localDateTimeToUtc } from "@/lib/slot-engine";

vi.mock("server-only", () => ({}));

const { mockNotifyNew, mockNotifyCancel, mockTx, mockPrisma } = vi.hoisted(() => {
  const tx = {
    $executeRaw: vi.fn().mockResolvedValue(1),
    service: { findFirst: vi.fn() },
    workingSchedule: { findUnique: vi.fn() },
    blockedSlot: { findFirst: vi.fn() },
    booking: { findFirst: vi.fn(), create: vi.fn() }
  };

  return {
    mockNotifyNew: vi.fn().mockResolvedValue(undefined),
    mockNotifyCancel: vi.fn().mockResolvedValue(undefined),
    mockTx: tx,
    mockPrisma: {
      master: { findUnique: vi.fn() },
      service: { findFirst: vi.fn() },
      workingSchedule: { findMany: vi.fn() },
      blockedSlot: { findMany: vi.fn() },
      booking: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        updateMany: vi.fn()
      },
      $queryRaw: vi.fn(),
      $transaction: vi.fn(async (cb: (client: typeof tx) => Promise<unknown>) => cb(tx))
    }
  };
});

vi.mock("@/server/telegram-bot", () => ({
  verifyTelegramInitData: vi.fn().mockReturnValue(null),
  notifyMasterNewBooking: mockNotifyNew,
  notifyMasterBookingCancelled: mockNotifyCancel
}));

vi.mock("@/server/db", () => ({ prisma: mockPrisma }));

import {
  cancelBookingByToken,
  createPublicBooking,
  getPublicSlots
} from "@/server/booking-service";
import { checkRateLimit } from "@/server/rate-limit";

const MOSCOW = "Europe/Moscow";
const MASTER_BASE = {
  id: "master_1",
  displayName: "Центр Хиджамы",
  timezone: MOSCOW,
  slotStepMinutes: 30,
  telegramChatId: "123456"
};

function tomorrowStartIso(minutes = 11 * 60): string {
  const now = new Date();
  const tomorrow = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 2));
  const ymd = tomorrow.toISOString().slice(0, 10);
  return localDateTimeToUtc(ymd, minutes, MOSCOW).toISOString();
}

describe("booking-service & rate-limit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.master.findUnique.mockResolvedValue(MASTER_BASE);
    mockPrisma.service.findFirst.mockResolvedValue({ id: "srv_1", durationMinutes: 45 });
    mockTx.service.findFirst.mockResolvedValue({
      id: "srv_1",
      title: "Классическая хиджама",
      durationMinutes: 45
    });
    mockTx.workingSchedule.findUnique.mockResolvedValue({
      dayOfWeek: 1,
      isWorking: true,
      startMinutes: 10 * 60,
      endMinutes: 20 * 60,
      breakStartMinutes: 13 * 60,
      breakEndMinutes: 14 * 60
    });
    mockTx.blockedSlot.findFirst.mockResolvedValue(null);
    mockTx.booking.findFirst.mockResolvedValue(null);
  });

  it("getPublicSlots queries only startAt/endAt without PII", async () => {
    mockPrisma.workingSchedule.findMany.mockResolvedValue([
      {
        dayOfWeek: 1,
        isWorking: true,
        startMinutes: 600,
        endMinutes: 1200,
        breakStartMinutes: null,
        breakEndMinutes: null
      }
    ]);
    mockPrisma.blockedSlot.findMany.mockResolvedValue([]);
    mockPrisma.booking.findMany.mockResolvedValue([]);

    const res = await getPublicSlots({ slug: "ramenskoe", serviceId: "srv_1", days: 3 });
    expect(res.timezone).toBe(MOSCOW);
    expect(res.days).toHaveLength(3);
    expect(mockPrisma.booking.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ select: { startAt: true, endAt: true } })
    );
  });

  it("createPublicBooking creates NEW booking with advisory lock and notifies master", async () => {
    const startAtIso = tomorrowStartIso(11 * 60);
    const startAt = new Date(startAtIso);
    const endAt = new Date(startAt.getTime() + 45 * 60_000);
    mockTx.booking.create.mockResolvedValue({
      id: "bk_1",
      cancelToken: "tok_1234567890abcdef1234",
      clientName: "Ибрагим",
      clientPhone: "+79165551234",
      contactChannel: "WHATSAPP",
      comment: null,
      status: "NEW",
      startAt,
      endAt
    });

    const result = await createPublicBooking({
      slug: "ramenskoe",
      rawInput: {
        serviceId: "srv_1",
        startAtIso,
        clientName: "Ибрагим",
        clientPhone: "8 (916) 555-12-34",
        contactChannel: "WHATSAPP"
      }
    });

    expect(mockTx.$executeRaw).toHaveBeenCalledTimes(1);
    expect(mockTx.workingSchedule.findUnique).toHaveBeenCalledTimes(1);
    expect(result.status).toBe("NEW");
    expect(result.bookingUrl).toBe("/b/tok_1234567890abcdef1234");
    expect(mockNotifyNew).toHaveBeenCalledTimes(1);
  });

  it("createPublicBooking throws 409 SLOT_TAKEN when overlapping booking or block exists", async () => {
    mockTx.booking.findFirst.mockResolvedValue({ id: "existing_bk" });

    await expect(
      createPublicBooking({
        slug: "ramenskoe",
        rawInput: {
          serviceId: "srv_1",
          startAtIso: tomorrowStartIso(11 * 60),
          clientName: "Али",
          clientPhone: "+79161112233",
          contactChannel: "TELEGRAM"
        }
      })
    ).rejects.toMatchObject({ code: "SLOT_TAKEN", statusCode: 409 });

    mockTx.booking.findFirst.mockResolvedValue(null);
    mockTx.blockedSlot.findFirst.mockResolvedValue({ id: "blk_1" });

    await expect(
      createPublicBooking({
        slug: "ramenskoe",
        rawInput: {
          serviceId: "srv_1",
          startAtIso: tomorrowStartIso(11 * 60),
          clientName: "Али",
          clientPhone: "+79161112233",
          contactChannel: "TELEGRAM"
        }
      })
    ).rejects.toMatchObject({ code: "SLOT_TAKEN", statusCode: 409 });
  });

  it("cancelBookingByToken is atomic and avoids double-notifying on repeated calls", async () => {
    const startAt = new Date(tomorrowStartIso(11 * 60));
    const endAt = new Date(startAt.getTime() + 45 * 60_000);
    const ticketRow = {
      id: "bk_1",
      cancelToken: "tok_1234567890abcdef1234",
      clientName: "Ибрагим",
      clientPhone: "+79165551234",
      contactChannel: "WHATSAPP",
      comment: null,
      status: "CANCELLED_BY_CLIENT",
      startAt,
      endAt,
      service: { title: "Классическая хиджама", durationMinutes: 45 },
      master: {
        slug: "ramenskoe",
        displayName: "Центр Хиджамы",
        city: "Раменское",
        addressNote: "ул. Советская",
        whatsappPhone: "79000000000",
        timezone: MOSCOW,
        telegramChatId: "123456"
      }
    };

    mockPrisma.booking.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
    mockPrisma.booking.findUnique.mockResolvedValue(ticketRow);

    const first = await cancelBookingByToken("tok_1234567890abcdef1234");
    const second = await cancelBookingByToken("tok_1234567890abcdef1234");

    expect(first.canCancel).toBe(false);
    expect(second.status).toBe("CANCELLED_BY_CLIENT");
    expect(mockNotifyCancel).toHaveBeenCalledTimes(1);
  });

  it("createPublicBooking rejects misaligned slot and out-of-horizon date with 400 VALIDATION_ERROR", async () => {
    await expect(
      createPublicBooking({
        slug: "ramenskoe",
        rawInput: {
          serviceId: "srv_1",
          startAtIso: tomorrowStartIso(11 * 60 + 10), // 11:10 не кратно шагу 30 мин
          clientName: "Ибрагим",
          clientPhone: "+79161112233",
          contactChannel: "WHATSAPP"
        }
      })
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR", statusCode: 400 });

    const farFuture = new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10);
    await expect(
      createPublicBooking({
        slug: "ramenskoe",
        rawInput: {
          serviceId: "srv_1",
          startAtIso: localDateTimeToUtc(farFuture, 11 * 60, MOSCOW).toISOString(),
          clientName: "Ибрагим",
          clientPhone: "+79161112233",
          contactChannel: "WHATSAPP"
        }
      })
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR", statusCode: 400 });
  });

  it("checkRateLimit throws 429 RATE_LIMITED when count exceeds limit", async () => {
    mockPrisma.$queryRaw.mockResolvedValueOnce([{ count: 8 }]).mockResolvedValueOnce([{ count: 9 }]);

    await expect(checkRateLimit("book:1.2.3.4", 8, 60_000)).resolves.toBeUndefined();
    await expect(checkRateLimit("book:1.2.3.4", 8, 60_000)).rejects.toBeInstanceOf(DomainError);
  });
});

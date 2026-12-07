import "server-only";
import { randomBytes } from "node:crypto";
import { DomainError } from "@/lib/errors";
import { normalizePhone } from "@/lib/phone";
import {
  computeAvailableDays,
  getTimezoneDayBoundsUtc,
  isValidCalendarDate,
  utcToLocalInfo,
  validateAndComputeSlotInterval,
  type SlotValidationReason
} from "@/lib/slot-engine";
import { createBookingSchema } from "@/lib/validation";
import { sendBookingNotificationSafe } from "./booking-ticket";
import { prisma } from "./db";
import { notifyMasterNewBooking, verifyTelegramInitData } from "./telegram-bot";

export { cancelBookingByToken, getBookingByToken } from "./booking-ticket";

const ACTIVE_BOOKING_STATUSES = ["NEW", "CONFIRMED"] as const;

const SLOT_REASON_MESSAGES: Record<SlotValidationReason, string> = {
  INVALID_CONFIG: "Некорректная конфигурация расписания мастера",
  TOO_SOON: "Запись доступна минимум за 15 минут до начала сеанса",
  OUT_OF_HORIZON: "Выбранная дата выходит за пределы 14-дневного графика записи",
  NOT_WORKING: "В выбранный день приём не ведётся",
  OUT_OF_HOURS: "Выбранное время выходит за пределы рабочего дня",
  MISALIGNED_SLOT: "Выбранное время не совпадает с сеткой записи",
  BREAK_OVERLAP: "Выбранное время пересекается с перерывом мастера"
};

export async function getPublicSlots(params: {
  slug: string;
  serviceId: string;
  fromDate?: string;
  days?: number;
}) {
  const master = await prisma.master.findUnique({
    where: { slug: params.slug },
    select: { id: true, timezone: true, slotStepMinutes: true }
  });
  if (!master) throw new DomainError("NOT_FOUND", 404, "Мастер не найден");

  const service = await prisma.service.findFirst({
    where: { id: params.serviceId, masterId: master.id, isActive: true },
    select: { id: true, durationMinutes: true }
  });
  if (!service) throw new DomainError("NOT_FOUND", 404, "Процедура не найдена");

  const nowUtc = new Date();
  const todayLocal = utcToLocalInfo(nowUtc, master.timezone).date;
  const startDate =
    params.fromDate && isValidCalendarDate(params.fromDate) && params.fromDate >= todayLocal
      ? params.fromDate
      : todayLocal;
  const daysCount = Math.min(Math.max(Math.trunc(params.days ?? 14), 1), 14);
  const { startUtc, endUtc } = getTimezoneDayBoundsUtc(startDate, master.timezone, daysCount);

  const [schedules, blocks, bookings] = await Promise.all([
    prisma.workingSchedule.findMany({ where: { masterId: master.id } }),
    prisma.blockedSlot.findMany({
      where: { masterId: master.id, startAt: { lt: endUtc }, endAt: { gt: startUtc } },
      select: { startAt: true, endAt: true }
    }),
    prisma.booking.findMany({
      where: {
        masterId: master.id,
        status: { in: [...ACTIVE_BOOKING_STATUSES] },
        startAt: { lt: endUtc },
        endAt: { gt: startUtc }
      },
      select: { startAt: true, endAt: true }
    })
  ]);

  const days = computeAvailableDays({
    fromDate: startDate,
    daysCount,
    timezone: master.timezone,
    nowUtc,
    slotStepMinutes: master.slotStepMinutes,
    serviceDurationMinutes: service.durationMinutes,
    schedules,
    busyIntervals: [...blocks, ...bookings]
  });

  return { timezone: master.timezone, serviceDurationMinutes: service.durationMinutes, days };
}

export async function createPublicBooking(params: { slug: string; rawInput: unknown }) {
  const input = createBookingSchema.parse(params.rawInput);
  const normalizedPhone = normalizePhone(input.clientPhone);
  if (!normalizedPhone) {
    throw new DomainError("VALIDATION_ERROR", 400, "Укажите корректный номер телефона");
  }

  const tgUser = input.telegramInitData ? verifyTelegramInitData(input.telegramInitData) : null;
  const master = await prisma.master.findUnique({
    where: { slug: params.slug },
    select: { id: true, displayName: true, timezone: true, slotStepMinutes: true, telegramChatId: true }
  });
  if (!master) throw new DomainError("NOT_FOUND", 404, "Мастер не найден");

  const startAt = new Date(input.startAtIso);
  const nowUtc = new Date();
  const localInfo = utcToLocalInfo(startAt, master.timezone);

  const created = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${master.id}))`;

    const service = await tx.service.findFirst({
      where: { id: input.serviceId, masterId: master.id, isActive: true },
      select: { id: true, title: true, durationMinutes: true }
    });
    if (!service) throw new DomainError("NOT_FOUND", 404, "Процедура не найдена");

    const schedule = await tx.workingSchedule.findUnique({
      where: { masterId_dayOfWeek: { masterId: master.id, dayOfWeek: localInfo.isoDayOfWeek } }
    });

    const validation = validateAndComputeSlotInterval({
      startAt,
      durationMinutes: service.durationMinutes,
      slotStepMinutes: master.slotStepMinutes,
      timezone: master.timezone,
      schedule: schedule ?? undefined,
      nowUtc
    });
    if (!validation.ok) {
      throw new DomainError("VALIDATION_ERROR", 400, SLOT_REASON_MESSAGES[validation.reason]);
    }

    const endAt = validation.endAt;
    const [overlappingBlock, overlappingBooking] = await Promise.all([
      tx.blockedSlot.findFirst({
        where: { masterId: master.id, startAt: { lt: endAt }, endAt: { gt: startAt } },
        select: { id: true }
      }),
      tx.booking.findFirst({
        where: {
          masterId: master.id,
          status: { in: [...ACTIVE_BOOKING_STATUSES] },
          startAt: { lt: endAt },
          endAt: { gt: startAt }
        },
        select: { id: true }
      })
    ]);

    if (overlappingBlock || overlappingBooking) {
      throw new DomainError("SLOT_TAKEN", 409, "Это время уже занято. Выберите другое свободное окно.");
    }

    const cancelToken = randomBytes(24).toString("base64url");
    const booking = await tx.booking.create({
      data: {
        masterId: master.id,
        serviceId: service.id,
        cancelToken,
        clientName: input.clientName,
        clientPhone: normalizedPhone,
        contactChannel: input.contactChannel,
        telegramUserId: tgUser?.telegramUserId ?? null,
        telegramUsername: tgUser?.telegramUsername ?? null,
        comment: input.comment?.trim() || null,
        source: tgUser ? "TELEGRAM_MINI_APP" : "WEB",
        status: "NEW",
        startAt,
        endAt
      }
    });

    return { booking, service };
  });

  await sendBookingNotificationSafe(
    notifyMasterNewBooking,
    {
      bookingId: created.booking.id,
      masterChatId: master.telegramChatId,
      masterDisplayName: master.displayName,
      serviceTitle: created.service.title,
      durationMinutes: created.service.durationMinutes,
      startAt: created.booking.startAt,
      timezone: master.timezone,
      clientName: created.booking.clientName,
      clientPhone: created.booking.clientPhone,
      contactChannel: created.booking.contactChannel,
      comment: created.booking.comment
    },
    "new booking"
  );

  return {
    cancelToken: created.booking.cancelToken,
    bookingUrl: `/b/${created.booking.cancelToken}`,
    status: created.booking.status,
    startAtIso: created.booking.startAt.toISOString(),
    endAtIso: created.booking.endAt.toISOString()
  };
}

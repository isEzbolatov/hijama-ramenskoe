import "server-only";
import { randomBytes } from "node:crypto";
import type { BookingStatus } from "@prisma/client";
import { DomainError } from "@/lib/errors";
import { normalizePhone } from "@/lib/phone";
import { getTimezoneDayBoundsUtc, isValidCalendarDate } from "@/lib/slot-engine";
import { adminCreateBookingSchema, updateBookingStatusSchema } from "@/lib/validation";
import { prisma } from "./db";

const VALID_STATUSES = new Set<BookingStatus>([
  "NEW",
  "CONFIRMED",
  "CANCELLED_BY_CLIENT",
  "CANCELLED_BY_MASTER"
]);

export async function listMasterBookings(params: {
  masterId: string;
  date?: string;
  status?: string;
}) {
  const master = await prisma.master.findUnique({
    where: { id: params.masterId },
    select: { id: true, timezone: true }
  });
  if (!master) throw new DomainError("NOT_FOUND", 404, "Мастер не найден");

  let dateFilter: { gte: Date; lt: Date } | undefined;
  if (params.date) {
    if (!isValidCalendarDate(params.date)) {
      throw new DomainError("VALIDATION_ERROR", 400, "Некорректный формат даты YYYY-MM-DD");
    }
    const { startUtc, endUtc } = getTimezoneDayBoundsUtc(params.date, master.timezone, 1);
    dateFilter = { gte: startUtc, lt: endUtc };
  }

  let statusFilter: BookingStatus | undefined;
  if (params.status) {
    if (!VALID_STATUSES.has(params.status as BookingStatus)) {
      throw new DomainError("VALIDATION_ERROR", 400, "Неизвестный статус записи");
    }
    statusFilter = params.status as BookingStatus;
  }

  const bookings = await prisma.booking.findMany({
    where: {
      masterId: params.masterId,
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(dateFilter ? { startAt: dateFilter } : {})
    },
    orderBy: { startAt: "asc" },
    select: {
      id: true,
      clientName: true,
      clientPhone: true,
      contactChannel: true,
      telegramUsername: true,
      comment: true,
      source: true,
      status: true,
      startAt: true,
      endAt: true,
      service: { select: { id: true, title: true, durationMinutes: true } }
    }
  });

  return {
    timezone: master.timezone,
    bookings: bookings.map((b) => ({
      ...b,
      startAtIso: b.startAt.toISOString(),
      endAtIso: b.endAt.toISOString()
    }))
  };
}

export async function updateMasterBookingStatus(params: {
  masterId: string;
  bookingId: string;
  rawInput: unknown;
}) {
  const { status } = updateBookingStatusSchema.parse(params.rawInput);
  const allowedSourceStatuses: BookingStatus[] =
    status === "CONFIRMED" ? ["NEW"] : ["NEW", "CONFIRMED"];

  const updated = await prisma.booking.updateMany({
    where: {
      id: params.bookingId,
      masterId: params.masterId,
      status: { in: allowedSourceStatuses }
    },
    data: { status }
  });

  if (updated.count === 0) {
    const existing = await prisma.booking.findFirst({
      where: { id: params.bookingId, masterId: params.masterId },
      select: { id: true, status: true }
    });
    if (!existing) {
      throw new DomainError("NOT_FOUND", 404, "Запись не найдена");
    }
    throw new DomainError(
      "INVALID_STATUS_TRANSITION",
      409,
      "Статус записи уже изменился и не может быть переведён в выбранное состояние"
    );
  }

  const fresh = await prisma.booking.findFirst({
    where: { id: params.bookingId, masterId: params.masterId },
    select: { id: true, status: true, updatedAt: true }
  });
  return fresh;
}

export async function createMasterBooking(params: { masterId: string; rawInput: unknown }) {
  const input = adminCreateBookingSchema.parse(params.rawInput);
  const normalizedPhone = normalizePhone(input.clientPhone);
  if (!normalizedPhone) {
    throw new DomainError("VALIDATION_ERROR", 400, "Укажите корректный номер телефона");
  }

  const startAt = new Date(input.startAtIso);
  if (Number.isNaN(startAt.getTime())) {
    throw new DomainError("VALIDATION_ERROR", 400, "Некорректная дата и время");
  }

  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${params.masterId}))`;

    const service = await tx.service.findFirst({
      where: { id: input.serviceId, masterId: params.masterId },
      select: { id: true, title: true, durationMinutes: true }
    });
    if (!service) {
      throw new DomainError("NOT_FOUND", 404, "Процедура не найдена");
    }

    const endAt = new Date(startAt.getTime() + service.durationMinutes * 60_000);
    const [overlappingBlock, overlappingBooking] = await Promise.all([
      tx.blockedSlot.findFirst({
        where: { masterId: params.masterId, startAt: { lt: endAt }, endAt: { gt: startAt } },
        select: { id: true }
      }),
      tx.booking.findFirst({
        where: {
          masterId: params.masterId,
          status: { in: ["NEW", "CONFIRMED"] },
          startAt: { lt: endAt },
          endAt: { gt: startAt }
        },
        select: { id: true }
      })
    ]);

    if (overlappingBlock || overlappingBooking) {
      throw new DomainError("SLOT_TAKEN", 409, "Это время уже занято или закрыто.");
    }

    const cancelToken = randomBytes(24).toString("base64url");
    const created = await tx.booking.create({
      data: {
        masterId: params.masterId,
        serviceId: service.id,
        cancelToken,
        clientName: input.clientName,
        clientPhone: normalizedPhone,
        contactChannel: input.contactChannel,
        comment: input.comment?.trim() || null,
        source: "WEB",
        status: "CONFIRMED",
        startAt,
        endAt
      },
      select: {
        id: true,
        clientName: true,
        clientPhone: true,
        contactChannel: true,
        telegramUsername: true,
        comment: true,
        source: true,
        status: true,
        startAt: true,
        endAt: true,
        service: { select: { id: true, title: true, durationMinutes: true } }
      }
    });

    return {
      ...created,
      startAtIso: created.startAt.toISOString(),
      endAtIso: created.endAt.toISOString()
    };
  });
}

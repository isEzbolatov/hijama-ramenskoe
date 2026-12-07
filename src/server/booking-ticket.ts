import "server-only";
import { DomainError } from "@/lib/errors";
import { buildWhatsappLink } from "@/lib/phone";
import { prisma } from "./db";
import { notifyMasterBookingCancelled, type TelegramBookingNotification } from "./telegram-bot";

const ACTIVE_STATUSES = ["NEW", "CONFIRMED"] as const;

export async function sendBookingNotificationSafe(
  fn: (payload: TelegramBookingNotification) => Promise<void>,
  payload: TelegramBookingNotification,
  context: string
) {
  try {
    await fn(payload);
  } catch (err) {
    console.error(`Failed to send Telegram ${context}:`, err);
  }
}

function assertValidToken(token: string) {
  if (!token || token.length < 16 || token.length > 128) {
    throw new DomainError("NOT_FOUND", 404, "Запись не найдена");
  }
}

function formatDateTimeForWhatsapp(dateUtc: Date, timezone: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: timezone,
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit"
  }).format(dateUtc);
}

export async function getBookingByToken(token: string) {
  assertValidToken(token);
  const booking = await prisma.booking.findUnique({
    where: { cancelToken: token },
    select: {
      cancelToken: true,
      clientName: true,
      contactChannel: true,
      status: true,
      startAt: true,
      endAt: true,
      service: { select: { title: true, durationMinutes: true } },
      master: {
        select: { slug: true, displayName: true, city: true, addressNote: true, whatsappPhone: true, timezone: true }
      }
    }
  });
  if (!booking) throw new DomainError("NOT_FOUND", 404, "Запись не найдена");

  const whenText = formatDateTimeForWhatsapp(booking.startAt, booking.master.timezone);
  const waText = `Ассаляму алейкум! Записался к вам на ${booking.service.title} (${whenText}). Имя: ${booking.clientName}.`;

  return {
    cancelToken: booking.cancelToken,
    clientName: booking.clientName,
    contactChannel: booking.contactChannel,
    status: booking.status,
    startAtIso: booking.startAt.toISOString(),
    endAtIso: booking.endAt.toISOString(),
    canCancel: booking.status === "NEW" || booking.status === "CONFIRMED",
    service: booking.service,
    master: {
      slug: booking.master.slug,
      displayName: booking.master.displayName,
      city: booking.master.city,
      addressNote: booking.master.addressNote,
      timezone: booking.master.timezone
    },
    whatsappUrl: buildWhatsappLink(booking.master.whatsappPhone, waText)
  };
}

export async function cancelBookingByToken(token: string) {
  assertValidToken(token);
  const updated = await prisma.booking.updateMany({
    where: { cancelToken: token, status: { in: [...ACTIVE_STATUSES] } },
    data: { status: "CANCELLED_BY_CLIENT" }
  });

  if (updated.count === 1) {
    const info = await prisma.booking.findUnique({
      where: { cancelToken: token },
      select: {
        id: true,
        clientName: true,
        clientPhone: true,
        contactChannel: true,
        comment: true,
        startAt: true,
        service: { select: { title: true, durationMinutes: true } },
        master: { select: { displayName: true, timezone: true, telegramChatId: true } }
      }
    });
    if (info) {
      await sendBookingNotificationSafe(
        notifyMasterBookingCancelled,
        {
          bookingId: info.id,
          masterChatId: info.master.telegramChatId,
          masterDisplayName: info.master.displayName,
          serviceTitle: info.service.title,
          durationMinutes: info.service.durationMinutes,
          startAt: info.startAt,
          timezone: info.master.timezone,
          clientName: info.clientName,
          clientPhone: info.clientPhone,
          contactChannel: info.contactChannel,
          comment: info.comment
        },
        "cancellation"
      );
    }
  }

  return getBookingByToken(token);
}

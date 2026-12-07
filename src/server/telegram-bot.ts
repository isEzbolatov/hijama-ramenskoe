import "server-only";

export interface TelegramBookingNotification {
  bookingId: string;
  masterChatId: string | null;
  masterDisplayName: string;
  serviceTitle: string;
  durationMinutes: number;
  startAt: Date;
  timezone: string;
  clientName: string;
  clientPhone: string;
  contactChannel: "WHATSAPP" | "TELEGRAM" | "PHONE";
  comment: string | null;
}

export interface VerifiedTelegramUser {
  telegramUserId: string;
  telegramUsername: string | null;
}

// Заглушки этапов 03–06: боевая реализация HMAC и Bot API подключается на Этапе 07.
export function verifyTelegramInitData(initData: string): VerifiedTelegramUser | null {
  void initData;
  return null;
}

export async function notifyMasterNewBooking(payload: TelegramBookingNotification): Promise<void> {
  void payload;
}

export async function notifyMasterBookingCancelled(
  payload: TelegramBookingNotification
): Promise<void> {
  void payload;
}

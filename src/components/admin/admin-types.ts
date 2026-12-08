import { buildWhatsappLink, normalizePhone } from "@/lib/phone";

export type AdminTab = "bookings" | "schedule" | "services" | "settings";
export type BookingStatus = "NEW" | "CONFIRMED" | "CANCELLED_BY_CLIENT" | "CANCELLED_BY_MASTER";
export type ContactChannel = "WHATSAPP" | "TELEGRAM" | "PHONE";

export interface AdminMasterHeader {
  slug: string;
  displayName: string;
  city: string;
  timezone: string;
}

export interface AdminBookingItem {
  id: string;
  clientName: string;
  clientPhone: string;
  contactChannel: ContactChannel;
  telegramUsername: string | null;
  comment: string | null;
  status: BookingStatus;
  startAtIso: string;
  endAtIso: string;
  service: { id: string; title: string; durationMinutes: number };
}

export interface AdminBlockItem {
  id: string;
  startAtIso: string;
  endAtIso: string;
  reason: string | null;
}

export interface AdminServiceItem {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  sortOrder: number;
  isActive: boolean;
}

export interface QuickActionPreset {
  mode: "book" | "block";
  date?: string;
  hourLabel?: string;
}

export const STATUS_META: Record<BookingStatus, { label: string; shortLabel: string; cls: string }> = {
  NEW: {
    label: "Новая запись",
    shortLabel: "Новая",
    cls: "bg-[#F5EAE2] text-[#73452A] border-[#E4C9B8]"
  },
  CONFIRMED: {
    label: "Подтверждена",
    shortLabel: "Подтв.",
    cls: "bg-[#EAF1D6] text-[#2E3E10] border-[#CFE0A8]"
  },
  CANCELLED_BY_CLIENT: {
    label: "Отменил клиент",
    shortLabel: "Отм. клиент",
    cls: "bg-[#EAECE0] text-[#474E37] border-[#26310E]/12"
  },
  CANCELLED_BY_MASTER: {
    label: "Отменил мастер",
    shortLabel: "Отм. мастер",
    cls: "bg-[#FCEEEC] text-[#8E291C] border-[#F0C8C1]"
  }
};

export const CHANNEL_LABEL: Record<ContactChannel, string> = {
  WHATSAPP: "WhatsApp",
  TELEGRAM: "Telegram",
  PHONE: "Звонок"
};

export function formatBookingParts(iso: string, timezone: string) {
  const date = new Date(iso);
  const time = new Intl.DateTimeFormat("ru-RU", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
  const day = new Intl.DateTimeFormat("ru-RU", {
    timeZone: timezone,
    weekday: "short",
    day: "numeric",
    month: "short"
  }).format(date);
  return { time, day, full: `${day}, ${time}` };
}

export function formatTimeRange(startAtIso: string, endAtIso: string, timezone: string): string {
  const fmt = new Intl.DateTimeFormat("ru-RU", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit"
  });
  return `${fmt.format(new Date(startAtIso))}–${fmt.format(new Date(endAtIso))}`;
}

export function formatLongDateRu(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  const formatted = new Intl.DateTimeFormat("ru-RU", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long"
  }).format(d);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatShortHeaderDateRu(dateStr: string, todayStr: string): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  const dm = new Intl.DateTimeFormat("ru-RU", {
    timeZone: "UTC",
    day: "numeric",
    month: "short"
  }).format(d);
  if (dateStr === todayStr) return `Сегодня, ${dm}`;
  const wd = new Intl.DateTimeFormat("ru-RU", {
    timeZone: "UTC",
    weekday: "short"
  }).format(d);
  const capWd = wd.charAt(0).toUpperCase() + wd.slice(1);
  return `${capWd}, ${dm}`;
}

export function getContactHref(
  b: AdminBookingItem,
  timezone: string
): { href: string; label: string; external: boolean } {
  if (b.contactChannel === "WHATSAPP") {
    const text = `Ассаляму алейкум, ${b.clientName}! По вашей записи на ${b.service.title} (${formatBookingParts(b.startAtIso, timezone).full}).`;
    return { href: buildWhatsappLink(b.clientPhone, text), label: "WhatsApp", external: true };
  }
  if (b.contactChannel === "TELEGRAM" && b.telegramUsername) {
    const cleanUser = b.telegramUsername.replace(/^@+/, "");
    return { href: `https://t.me/${encodeURIComponent(cleanUser)}`, label: `@${cleanUser}`, external: true };
  }
  return { href: `tel:${b.clientPhone}`, label: b.clientPhone, external: false };
}

export function getClientHistory(
  selected: AdminBookingItem,
  allBookings: AdminBookingItem[]
): AdminBookingItem[] {
  const targetPhone = normalizePhone(selected.clientPhone) ?? selected.clientPhone;
  return allBookings
    .filter((item) => {
      if (item.id === selected.id) return false;
      const itemPhone = normalizePhone(item.clientPhone) ?? item.clientPhone;
      return itemPhone === targetPhone;
    })
    .sort((a, b) => new Date(b.startAtIso).getTime() - new Date(a.startAtIso).getTime());
}

export function buildVisitOrdinalMap(allBookings: AdminBookingItem[]): Map<string, number> {
  const countsByPhone = new Map<string, number>();
  const ordinals = new Map<string, number>();
  const activeSorted = allBookings
    .filter((b) => b.status === "NEW" || b.status === "CONFIRMED")
    .sort((a, b) => new Date(a.startAtIso).getTime() - new Date(b.startAtIso).getTime());

  for (const b of activeSorted) {
    const key = normalizePhone(b.clientPhone) ?? b.clientPhone;
    const next = (countsByPhone.get(key) ?? 0) + 1;
    countsByPhone.set(key, next);
    ordinals.set(b.id, next);
  }
  return ordinals;
}

export function pluralRu(count: number, one: string, few: string, many: string): string {
  const mod100 = Math.abs(count) % 100;
  const mod10 = mod100 % 10;
  if (mod100 >= 11 && mod100 <= 14) return `${count} ${many}`;
  if (mod10 === 1) return `${count} ${one}`;
  if (mod10 >= 2 && mod10 <= 4) return `${count} ${few}`;
  return `${count} ${many}`;
}

import type { ScheduleDay } from "@/lib/slot-engine";
import { isValidCalendarDate } from "@/lib/slot-engine";
import type { AdminBlockItem, AdminBookingItem } from "./admin-types";
import { buildDayTimeline } from "./day-timeline";

export function parseHhmm(hhmm: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!m) return null;
  const h = Number(m[1]);
  const mins = Number(m[2]);
  return h >= 0 && h <= 23 && mins >= 0 && mins <= 59 ? h * 60 + mins : null;
}

export function addOneHour(hhmm: string): string {
  const next = Math.min(23 * 60, (parseHhmm(hhmm) ?? 720) + 60);
  return `${String(Math.floor(next / 60)).padStart(2, "0")}:${String(next % 60).padStart(2, "0")}`;
}

export function getFreeHoursForDate(params: {
  date: string;
  timezone: string;
  scheduleDays: ScheduleDay[];
  bookings: AdminBookingItem[];
  blocks: AdminBlockItem[];
  stepMinutes: number;
}): string[] {
  if (!isValidCalendarDate(params.date)) return [];
  const tl = buildDayTimeline({
    dateStr: params.date,
    timezone: params.timezone,
    scheduleDays: params.scheduleDays,
    bookings: params.bookings,
    blocks: params.blocks,
    stepMinutes: params.stepMinutes
  });
  return tl.rows.filter((r) => r.kind === "free").map((r) => r.hourLabel);
}

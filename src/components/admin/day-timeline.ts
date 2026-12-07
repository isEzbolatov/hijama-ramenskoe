import {
  localDateTimeToUtc,
  utcToLocalInfo,
  type ScheduleDay
} from "@/lib/slot-engine";
import type { AdminBlockItem, AdminBookingItem } from "./admin-types";

export type TimelineRow =
  | { kind: "booking"; hourLabel: string; startMinutes: number; booking: AdminBookingItem }
  | { kind: "block"; hourLabel: string; startMinutes: number; block: AdminBlockItem }
  | { kind: "break"; hourLabel: string; endLabel: string; startMinutes: number }
  | { kind: "free"; hourLabel: string; startMinutes: number; startAtIso: string };

function minutesToHhmm(mins: number): string {
  const safe = Math.max(0, Math.min(23 * 60 + 59, mins));
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

export function buildDayTimeline(params: {
  dateStr: string;
  timezone: string;
  scheduleDays: ScheduleDay[];
  bookings: AdminBookingItem[];
  blocks: AdminBlockItem[];
  stepMinutes?: number;
}): { rows: TimelineRow[]; freeCount: number; isWorkingDay: boolean } {
  const { dateStr, timezone, scheduleDays, bookings, blocks } = params;
  const step = Math.max(30, params.stepMinutes ?? 60);
  const dow = new Date(`${dateStr}T12:00:00Z`).getUTCDay();
  const isoDow = dow === 0 ? 7 : dow;
  const dayRule = scheduleDays.find((d) => d.dayOfWeek === isoDow);

  const dayBookings = bookings.filter(
    (b) =>
      (b.status === "NEW" || b.status === "CONFIRMED") &&
      utcToLocalInfo(new Date(b.startAtIso), timezone).date === dateStr
  );

  const dayStartUtc = localDateTimeToUtc(dateStr, 0, timezone);
  const dayEndUtc = localDateTimeToUtc(dateStr, 1440, timezone);
  const dayBlocks = blocks.filter((bl) => {
    const s = new Date(bl.startAtIso);
    const e = new Date(bl.endAtIso);
    return s < dayEndUtc && e > dayStartUtc;
  });

  if (!dayRule || !dayRule.isWorking) {
    const bookingRows: TimelineRow[] = dayBookings.map((b) => {
      const info = utcToLocalInfo(new Date(b.startAtIso), timezone);
      return {
        kind: "booking",
        hourLabel: minutesToHhmm(info.minutesOfDay),
        startMinutes: info.minutesOfDay,
        booking: b
      };
    });
    return { rows: bookingRows, freeCount: 0, isWorkingDay: false };
  }

  const rows: TimelineRow[] = [];
  const usedBookingIds = new Set<string>();
  let freeCount = 0;

  for (let mins = dayRule.startMinutes; mins + step <= dayRule.endMinutes; mins += step) {
    const slotStart = localDateTimeToUtc(dateStr, mins, timezone);
    const slotEnd = localDateTimeToUtc(dateStr, mins + step, timezone);
    const hourLabel = minutesToHhmm(mins);

    const matchingBooking = dayBookings.find((b) => {
      const bs = new Date(b.startAtIso);
      const be = new Date(b.endAtIso);
      return bs < slotEnd && be > slotStart;
    });

    if (matchingBooking) {
      if (!usedBookingIds.has(matchingBooking.id)) {
        usedBookingIds.add(matchingBooking.id);
        const info = utcToLocalInfo(new Date(matchingBooking.startAtIso), timezone);
        rows.push({
          kind: "booking",
          hourLabel: minutesToHhmm(info.minutesOfDay),
          startMinutes: info.minutesOfDay,
          booking: matchingBooking
        });
      }
      continue;
    }

    const isBreak =
      dayRule.breakStartMinutes !== null &&
      dayRule.breakEndMinutes !== null &&
      mins < dayRule.breakEndMinutes &&
      mins + step > dayRule.breakStartMinutes;

    if (isBreak) {
      const alreadyHasBreak = rows.some((r) => r.kind === "break");
      if (!alreadyHasBreak && dayRule.breakStartMinutes !== null && dayRule.breakEndMinutes !== null) {
        rows.push({
          kind: "break",
          hourLabel: minutesToHhmm(dayRule.breakStartMinutes),
          endLabel: minutesToHhmm(dayRule.breakEndMinutes),
          startMinutes: dayRule.breakStartMinutes
        });
      }
      continue;
    }

    const matchingBlock = dayBlocks.find((bl) => {
      const bs = new Date(bl.startAtIso);
      const be = new Date(bl.endAtIso);
      return bs < slotEnd && be > slotStart;
    });

    if (matchingBlock) {
      rows.push({
        kind: "block",
        hourLabel,
        startMinutes: mins,
        block: matchingBlock
      });
      continue;
    }

    freeCount += 1;
    rows.push({
      kind: "free",
      hourLabel,
      startMinutes: mins,
      startAtIso: slotStart.toISOString()
    });
  }

  for (const b of dayBookings) {
    if (!usedBookingIds.has(b.id)) {
      const info = utcToLocalInfo(new Date(b.startAtIso), timezone);
      rows.push({
        kind: "booking",
        hourLabel: minutesToHhmm(info.minutesOfDay),
        startMinutes: info.minutesOfDay,
        booking: b
      });
    }
  }

  rows.sort((a, b) => a.startMinutes - b.startMinutes);
  return { rows, freeCount, isWorkingDay: true };
}

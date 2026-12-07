const DAYS_RU = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
const MONTHS_RU = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface ScheduleDay {
  dayOfWeek: number; // 1 (Пн) .. 7 (Вс)
  isWorking: boolean;
  startMinutes: number; // 0..1439
  endMinutes: number; // 1..1440
  breakStartMinutes: number | null;
  breakEndMinutes: number | null;
}

export interface BusyInterval {
  startAt: Date;
  endAt: Date;
}

export interface SlotItem {
  startAtIso: string;
  timeLabel: string;
}

export interface AvailableDay {
  date: string;
  isoDayOfWeek: number;
  label: string;
  shortLabel: string;
  slots: SlotItem[];
}

export type SlotValidationReason =
  | "INVALID_CONFIG"
  | "TOO_SOON"
  | "OUT_OF_HORIZON"
  | "NOT_WORKING"
  | "OUT_OF_HOURS"
  | "MISALIGNED_SLOT"
  | "BREAK_OVERLAP";

export type ValidateSlotResult = { ok: true; endAt: Date } | { ok: false; reason: SlotValidationReason };

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function getTzFormatter(timezone: string): Intl.DateTimeFormat {
  let fmt = formatterCache.get(timezone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23"
    });
    formatterCache.set(timezone, fmt);
  }
  return fmt;
}

export function isValidTimeZone(tz: string): boolean {
  if (!tz || tz.length > 64) return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function isValidCalendarDate(dateStr: string): boolean {
  if (!DATE_RE.test(dateStr)) return false;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function addCalendarDays(dateStr: string, offsetDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${dt.getUTCFullYear()}-${mm}-${dd}`;
}

function getIsoDayOfWeek(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return dow === 0 ? 7 : dow;
}

function getTimeZoneOffsetMs(utcMs: number, timezone: string): number {
  const truncatedMs = Math.floor(utcMs / 1000) * 1000;
  const parts = getTzFormatter(timezone).formatToParts(new Date(truncatedMs));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const wallAsUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return wallAsUtc - truncatedMs;
}

export function localDateTimeToUtc(dateStr: string, minutesOfDay: number, timezone: string): Date {
  const dayOffset = Math.floor(minutesOfDay / 1440);
  const mins = ((minutesOfDay % 1440) + 1440) % 1440;
  const targetDate = dayOffset === 0 ? dateStr : addCalendarDays(dateStr, dayOffset);
  const [y, m, d] = targetDate.split("-").map(Number);
  const guessUtc = Date.UTC(y, m - 1, d, Math.floor(mins / 60), mins % 60, 0, 0);
  const utcPass1 = guessUtc - getTimeZoneOffsetMs(guessUtc, timezone);
  return new Date(guessUtc - getTimeZoneOffsetMs(utcPass1, timezone));
}

export function utcToLocalInfo(dateUtc: Date, timezone: string): { date: string; minutesOfDay: number; isoDayOfWeek: number } {
  const parts = getTzFormatter(timezone).formatToParts(dateUtc);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  const date = `${get("year")}-${get("month")}-${get("day")}`;
  return { date, minutesOfDay: Number(get("hour")) * 60 + Number(get("minute")), isoDayOfWeek: getIsoDayOfWeek(date) };
}

export function getTimezoneDayBoundsUtc(fromDate: string, timezone: string, daysCount: number) {
  return {
    startUtc: localDateTimeToUtc(fromDate, 0, timezone),
    endUtc: localDateTimeToUtc(addCalendarDays(fromDate, daysCount), 0, timezone)
  };
}

export function validateAndComputeSlotInterval(params: {
  startAt: Date;
  durationMinutes: number;
  slotStepMinutes: number;
  timezone: string;
  schedule: ScheduleDay | undefined;
  nowUtc: Date;
  maxHorizonDays?: number;
  minLeadMinutes?: number;
}): ValidateSlotResult {
  const { startAt, durationMinutes, slotStepMinutes, timezone, schedule, nowUtc, maxHorizonDays = 14, minLeadMinutes = 15 } = params;

  if (!Number.isInteger(slotStepMinutes) || slotStepMinutes < 5 || slotStepMinutes > 120 || !Number.isInteger(durationMinutes) || durationMinutes < 10 || durationMinutes > 240) {
    return { ok: false, reason: "INVALID_CONFIG" };
  }
  if (startAt.getUTCSeconds() !== 0 || startAt.getUTCMilliseconds() !== 0) return { ok: false, reason: "MISALIGNED_SLOT" };
  if (startAt.getTime() < nowUtc.getTime() + minLeadMinutes * 60_000) return { ok: false, reason: "TOO_SOON" };

  const todayLocal = utcToLocalInfo(nowUtc, timezone).date;
  const maxDateLocal = addCalendarDays(todayLocal, maxHorizonDays - 1);
  const local = utcToLocalInfo(startAt, timezone);
  if (local.date < todayLocal || local.date > maxDateLocal) return { ok: false, reason: "OUT_OF_HORIZON" };
  if (!schedule || !schedule.isWorking) return { ok: false, reason: "NOT_WORKING" };

  const endAt = new Date(startAt.getTime() + durationMinutes * 60_000);
  const endLocal = utcToLocalInfo(endAt, timezone);
  const isExactMidnightNext = endLocal.date === addCalendarDays(local.date, 1) && endLocal.minutesOfDay === 0;
  if (endLocal.date !== local.date && !isExactMidnightNext) return { ok: false, reason: "OUT_OF_HOURS" };

  const slotEndMin = isExactMidnightNext ? 1440 : endLocal.minutesOfDay;
  if (local.minutesOfDay < schedule.startMinutes || slotEndMin > schedule.endMinutes) return { ok: false, reason: "OUT_OF_HOURS" };
  if ((local.minutesOfDay - schedule.startMinutes) % slotStepMinutes !== 0) return { ok: false, reason: "MISALIGNED_SLOT" };

  if (schedule.breakStartMinutes != null && schedule.breakEndMinutes != null && local.minutesOfDay < schedule.breakEndMinutes && slotEndMin > schedule.breakStartMinutes) {
    return { ok: false, reason: "BREAK_OVERLAP" };
  }

  return { ok: true, endAt };
}

function formatDayLabels(dateStr: string, todayLocal: string) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const jsDow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const base = `${d} ${MONTHS_RU[m - 1]}`;
  if (dateStr === todayLocal) return { label: `Сегодня, ${base}`, shortLabel: "Сегодня" };
  if (dateStr === addCalendarDays(todayLocal, 1)) return { label: `Завтра, ${base}`, shortLabel: "Завтра" };
  const text = `${DAYS_RU[jsDow]}, ${base}`;
  return { label: text, shortLabel: text };
}

export function computeAvailableDays(params: {
  fromDate?: string;
  daysCount?: number;
  timezone: string;
  nowUtc: Date;
  slotStepMinutes: number;
  serviceDurationMinutes: number;
  schedules: ScheduleDay[];
  busyIntervals: BusyInterval[];
  maxHorizonDays?: number;
  minLeadMinutes?: number;
}): AvailableDay[] {
  const { timezone, nowUtc, slotStepMinutes, serviceDurationMinutes, schedules, busyIntervals, maxHorizonDays = 14, minLeadMinutes = 15 } = params;
  const daysCount = Math.min(Math.max(params.daysCount ?? 14, 1), maxHorizonDays);
  const todayLocal = utcToLocalInfo(nowUtc, timezone).date;
  const startDate = params.fromDate && isValidCalendarDate(params.fromDate) && params.fromDate >= todayLocal ? params.fromDate : todayLocal;
  const scheduleByDow = new Map(schedules.map((s) => [s.dayOfWeek, s]));
  const result: AvailableDay[] = [];

  for (let i = 0; i < daysCount; i += 1) {
    const dateStr = addCalendarDays(startDate, i);
    const isoDayOfWeek = getIsoDayOfWeek(dateStr);
    const schedule = scheduleByDow.get(isoDayOfWeek);
    const { label, shortLabel } = formatDayLabels(dateStr, todayLocal);
    const slots: SlotItem[] = [];

    if (schedule?.isWorking && slotStepMinutes >= 5) {
      for (let m = schedule.startMinutes; m + serviceDurationMinutes <= schedule.endMinutes; m += slotStepMinutes) {
        const startAt = localDateTimeToUtc(dateStr, m, timezone);
        const actual = utcToLocalInfo(startAt, timezone);
        if (actual.date !== dateStr || actual.minutesOfDay !== m) continue;

        const v = validateAndComputeSlotInterval({ startAt, durationMinutes: serviceDurationMinutes, slotStepMinutes, timezone, schedule, nowUtc, maxHorizonDays, minLeadMinutes });
        if (!v.ok) continue;

        if (!busyIntervals.some((b) => startAt < b.endAt && v.endAt > b.startAt)) {
          const hh = String(Math.floor(m / 60)).padStart(2, "0");
          const mm = String(m % 60).padStart(2, "0");
          slots.push({ startAtIso: startAt.toISOString(), timeLabel: `${hh}:${mm}` });
        }
      }
    }

    result.push({ date: dateStr, isoDayOfWeek, label, shortLabel, slots });
  }

  return result;
}

import { describe, expect, it } from "vitest";
import {
  computeAvailableDays,
  getTimezoneDayBoundsUtc,
  localDateTimeToUtc,
  validateAndComputeSlotInterval,
  type ScheduleDay
} from "@/lib/slot-engine";

const MOSCOW = "Europe/Moscow";

const BASE_SCHEDULES: ScheduleDay[] = [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => ({
  dayOfWeek,
  isWorking: dayOfWeek !== 7,
  startMinutes: 10 * 60,
  endMinutes: 20 * 60,
  breakStartMinutes: dayOfWeek === 7 ? null : 13 * 60,
  breakEndMinutes: dayOfWeek === 7 ? null : 14 * 60
}));

describe("slot-engine", () => {
  it("excludes break overlaps, blocked intervals, and variable-duration booking overlaps (35 vs 50 min)", () => {
    // 2026-12-07 is Monday; 09:00 MSK = 06:00 UTC
    const nowUtc = new Date("2026-12-07T06:00:00.000Z");
    const busyBookingStart = localDateTimeToUtc("2026-12-07", 10 * 60 + 30, MOSCOW); // 10:30 MSK
    const busyBookingEnd = new Date(busyBookingStart.getTime() + 50 * 60_000); // 11:20 MSK

    const manualBlockStart = localDateTimeToUtc("2026-12-07", 15 * 60, MOSCOW); // 15:00 MSK
    const manualBlockEnd = localDateTimeToUtc("2026-12-07", 16 * 60, MOSCOW); // 16:00 MSK

    const days = computeAvailableDays({
      fromDate: "2026-12-07",
      daysCount: 7,
      timezone: MOSCOW,
      nowUtc,
      slotStepMinutes: 30,
      serviceDurationMinutes: 45,
      schedules: BASE_SCHEDULES,
      busyIntervals: [
        { startAt: busyBookingStart, endAt: busyBookingEnd },
        { startAt: manualBlockStart, endAt: manualBlockEnd }
      ]
    });

    const mondaySlots = days[0].slots.map((s) => s.timeLabel);
    // 10:00..10:45 overlaps 10:30..11:20; 10:30 & 11:00 overlap; 11:30 is free!
    expect(mondaySlots).not.toContain("10:00");
    expect(mondaySlots).not.toContain("10:30");
    expect(mondaySlots).not.toContain("11:00");
    expect(mondaySlots).toContain("11:30");

    // 12:30..13:15 overlaps break 13:00..14:00; 13:00 & 13:30 overlap break
    expect(mondaySlots).not.toContain("12:30");
    expect(mondaySlots).not.toContain("13:00");
    expect(mondaySlots).not.toContain("13:30");
    expect(mondaySlots).toContain("12:00");
    expect(mondaySlots).toContain("14:00");

    // 14:30..15:15 overlaps 15:00..16:00 block; 16:00 is free
    expect(mondaySlots).not.toContain("14:30");
    expect(mondaySlots).not.toContain("15:00");
    expect(mondaySlots).not.toContain("15:30");
    expect(mondaySlots).toContain("16:00");

    // Last valid start for 45-min service ending <= 20:00 is 19:00
    expect(mondaySlots).toContain("19:00");
    expect(mondaySlots).not.toContain("19:30");

    // Sunday (index 6) is non-working
    expect(days[6].isoDayOfWeek).toBe(7);
    expect(days[6].slots).toEqual([]);
  });

  it("rejects past slots, <15m lead time, misaligned minutes/seconds, and >14 day horizon", () => {
    const nowUtc = localDateTimeToUtc("2026-12-07", 11 * 60 + 50, MOSCOW); // 11:50 MSK
    const monSchedule = BASE_SCHEDULES[0];

    // 12:00 MSK is only 10m away -> TOO_SOON
    expect(
      validateAndComputeSlotInterval({
        startAt: localDateTimeToUtc("2026-12-07", 12 * 60, MOSCOW),
        durationMinutes: 45,
        slotStepMinutes: 30,
        timezone: MOSCOW,
        schedule: monSchedule,
        nowUtc
      })
    ).toEqual({ ok: false, reason: "TOO_SOON" });

    // 12:07 MSK -> MISALIGNED_SLOT
    expect(
      validateAndComputeSlotInterval({
        startAt: localDateTimeToUtc("2026-12-08", 10 * 60 + 7, MOSCOW),
        durationMinutes: 45,
        slotStepMinutes: 30,
        timezone: MOSCOW,
        schedule: monSchedule,
        nowUtc
      })
    ).toEqual({ ok: false, reason: "MISALIGNED_SLOT" });

    // Non-zero seconds -> MISALIGNED_SLOT
    const withSeconds = localDateTimeToUtc("2026-12-08", 10 * 60, MOSCOW);
    withSeconds.setUTCSeconds(15);
    expect(
      validateAndComputeSlotInterval({
        startAt: withSeconds,
        durationMinutes: 45,
        slotStepMinutes: 30,
        timezone: MOSCOW,
        schedule: monSchedule,
        nowUtc
      })
    ).toEqual({ ok: false, reason: "MISALIGNED_SLOT" });

    // 15th calendar day from 2026-12-07 (2026-12-21) -> OUT_OF_HORIZON
    expect(
      validateAndComputeSlotInterval({
        startAt: localDateTimeToUtc("2026-12-21", 10 * 60, MOSCOW),
        durationMinutes: 45,
        slotStepMinutes: 30,
        timezone: MOSCOW,
        schedule: monSchedule,
        nowUtc
      })
    ).toEqual({ ok: false, reason: "OUT_OF_HORIZON" });
  });

  it("supports endMinutes = 1440 (24:00) and handles DST spring-forward in America/New_York", () => {
    // 2026-03-08 is DST spring-forward day in America/New_York (02:00 jumps to 03:00)
    const ny = "America/New_York";
    const nowUtc = localDateTimeToUtc("2026-03-08", 0, ny);
    const dstSchedule: ScheduleDay[] = [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => ({
      dayOfWeek,
      isWorking: true,
      startMinutes: 60, // 01:00
      endMinutes: 240, // 04:00
      breakStartMinutes: null,
      breakEndMinutes: null
    }));

    const dstDays = computeAvailableDays({
      fromDate: "2026-03-08",
      daysCount: 1,
      timezone: ny,
      nowUtc,
      slotStepMinutes: 30,
      serviceDurationMinutes: 30,
      schedules: dstSchedule,
      busyIntervals: []
    });

    const times = dstDays[0].slots.map((s) => s.timeLabel);
    expect(times).toContain("01:00");
    expect(times).toContain("01:30");
    expect(times).not.toContain("02:00");
    expect(times).not.toContain("02:30");
    expect(times).toContain("03:00");
    expect(times).toContain("03:30");

    // Check 1440 (24:00) shift end in Moscow
    const lateShift: ScheduleDay = {
      dayOfWeek: 1,
      isWorking: true,
      startMinutes: 22 * 60,
      endMinutes: 1440,
      breakStartMinutes: null,
      breakEndMinutes: null
    };
    const res = validateAndComputeSlotInterval({
      startAt: localDateTimeToUtc("2026-12-07", 23 * 60, MOSCOW),
      durationMinutes: 60,
      slotStepMinutes: 30,
      timezone: MOSCOW,
      schedule: lateShift,
      nowUtc: localDateTimeToUtc("2026-12-07", 12 * 60, MOSCOW)
    });
    expect(res.ok).toBe(true);

    const bounds = getTimezoneDayBoundsUtc("2026-12-07", MOSCOW, 2);
    expect(bounds.startUtc.toISOString()).toBe("2026-12-06T21:00:00.000Z");
    expect(bounds.endUtc.toISOString()).toBe("2026-12-08T21:00:00.000Z");
  });
});

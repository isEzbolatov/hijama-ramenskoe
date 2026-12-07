import { describe, expect, it } from "vitest";
import { buildDayTimeline } from "@/components/admin/day-timeline";
import { localDateTimeToUtc } from "@/lib/slot-engine";

describe("buildDayTimeline", () => {
  const tz = "Europe/Moscow";
  const dateStr = "2026-12-08"; // Tuesday (isoDow = 2)

  it("merges bookings, lunch break, manual blocks, and free hourly slots in order", () => {
    const start10 = localDateTimeToUtc(dateStr, 10 * 60, tz);
    const end11 = localDateTimeToUtc(dateStr, 11 * 60, tz);
    const blkStart = localDateTimeToUtc(dateStr, 14 * 60, tz);
    const blkEnd = localDateTimeToUtc(dateStr, 15 * 60, tz);

    const res = buildDayTimeline({
      dateStr,
      timezone: tz,
      scheduleDays: [
        {
          dayOfWeek: 2,
          isWorking: true,
          startMinutes: 10 * 60,
          endMinutes: 16 * 60,
          breakStartMinutes: 13 * 60,
          breakEndMinutes: 14 * 60
        }
      ],
      bookings: [
        {
          id: "b1",
          clientName: "Тимур",
          clientPhone: "+79991112233",
          contactChannel: "WHATSAPP",
          telegramUsername: null,
          comment: null,
          status: "NEW",
          startAtIso: start10.toISOString(),
          endAtIso: end11.toISOString(),
          service: { id: "s3", title: "Фитобочка", durationMinutes: 60 }
        }
      ],
      blocks: [
        {
          id: "blk1",
          startAtIso: blkStart.toISOString(),
          endAtIso: blkEnd.toISOString(),
          reason: "Личные дела"
        }
      ]
    });

    expect(res.isWorkingDay).toBe(true);
    expect(res.freeCount).toBe(3); // 11:00, 12:00, 15:00
    expect(res.rows.map((r) => `${r.hourLabel}:${r.kind}`)).toEqual([
      "10:00:booking",
      "11:00:free",
      "12:00:free",
      "13:00:break",
      "14:00:block",
      "15:00:free"
    ]);
  });

  it("marks non-working day cleanly with zero free slots", () => {
    const res = buildDayTimeline({
      dateStr: "2026-12-13", // Sunday (isoDow = 7)
      timezone: tz,
      scheduleDays: [
        {
          dayOfWeek: 7,
          isWorking: false,
          startMinutes: 10 * 60,
          endMinutes: 18 * 60,
          breakStartMinutes: null,
          breakEndMinutes: null
        }
      ],
      bookings: [],
      blocks: []
    });

    expect(res.isWorkingDay).toBe(false);
    expect(res.freeCount).toBe(0);
    expect(res.rows).toEqual([]);
  });
});

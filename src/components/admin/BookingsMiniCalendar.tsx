"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import type { QuickActionPreset } from "./admin-types";
import { FreeHoursCard } from "./FreeHoursCard";

interface BookingsMiniCalendarProps {
  selectedDate: string;
  todayStr: string;
  bookingDatesSet: Set<string>;
  offWeekdaysSet: Set<number>;
  freeHours: string[];
  isWorkingDay: boolean;
  onSelectDate: (dateStr: string) => void;
  onQuickAction: (preset: QuickActionPreset) => void;
}

const WEEK_LABELS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

function formatMonthTitle(year: number, monthIdx: number): string {
  const raw = new Intl.DateTimeFormat("ru-RU", {
    timeZone: "UTC",
    month: "long",
    year: "numeric"
  }).format(new Date(Date.UTC(year, monthIdx, 15)));
  const clean = raw.replace(/\s?г\.?$/, "");
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export function BookingsMiniCalendar({
  selectedDate,
  todayStr,
  bookingDatesSet,
  offWeekdaysSet,
  freeHours,
  isWorkingDay,
  onSelectDate,
  onQuickAction
}: BookingsMiniCalendarProps) {
  const [monthOverride, setMonthOverride] = useState<{ anchor: string; year: number; month: number } | null>(null);

  const viewYm =
    monthOverride && monthOverride.anchor === selectedDate
      ? { year: monthOverride.year, month: monthOverride.month }
      : { year: Number(selectedDate.slice(0, 4)), month: Number(selectedDate.slice(5, 7)) - 1 };

  const cells = useMemo(() => {
    const first = new Date(Date.UTC(viewYm.year, viewYm.month, 1, 12));
    const daysInMonth = new Date(Date.UTC(viewYm.year, viewYm.month + 1, 0, 12)).getUTCDate();
    const firstDow = first.getUTCDay();
    const leadBlanks = firstDow === 0 ? 6 : firstDow - 1;
    const out: Array<null | { dateStr: string; day: number; isOff: boolean; hasDot: boolean }> = [];

    for (let i = 0; i < leadBlanks; i += 1) out.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateStr = `${viewYm.year}-${String(viewYm.month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const d = new Date(Date.UTC(viewYm.year, viewYm.month, day, 12)).getUTCDay();
      const isoDow = d === 0 ? 7 : d;
      out.push({
        dateStr,
        day,
        isOff: offWeekdaysSet.has(isoDow),
        hasDot: bookingDatesSet.has(dateStr)
      });
    }
    return out;
  }, [viewYm.year, viewYm.month, offWeekdaysSet, bookingDatesSet]);

  function shiftMonth(delta: number) {
    const next = new Date(Date.UTC(viewYm.year, viewYm.month + delta, 1, 12));
    setMonthOverride({
      anchor: selectedDate,
      year: next.getUTCFullYear(),
      month: next.getUTCMonth()
    });
  }

  return (
    <div className="space-y-3">
      <section className="rounded-[24px] border border-[#26310E]/10 bg-white p-4 shadow-[0_14px_30px_-22px_rgba(31,38,18,0.18)]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#1F2612]">{formatMonthTitle(viewYm.year, viewYm.month)}</h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Предыдущий месяц"
              onClick={() => shiftMonth(-1)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#F4F5EE] text-[#334014] transition hover:bg-[#EAECE0] active:scale-95"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Следующий месяц"
              onClick={() => shiftMonth(1)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#F4F5EE] text-[#334014] transition hover:bg-[#EAECE0] active:scale-95"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#555C44]">
          {WEEK_LABELS.map((w) => (
            <span key={w} className="py-1">
              {w}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 tabular-nums">
          {cells.map((cell, idx) => {
            if (!cell) return <span key={`b-${idx}`} aria-hidden="true" className="h-9" />;
            const isSelected = cell.dateStr === selectedDate;
            const isToday = cell.dateStr === todayStr;

            return (
              <button
                key={cell.dateStr}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setMonthOverride(null);
                  onSelectDate(cell.dateStr);
                }}
                className={`flex h-9 cursor-pointer flex-col items-center justify-center rounded-xl text-xs transition active:scale-[0.93] ${
                  isSelected
                    ? "bg-[#334014] font-semibold text-white"
                    : isToday
                    ? "border border-[#334014]/35 bg-[#EAF1D6]/60 font-semibold text-[#1F2612] hover:bg-[#EAF1D6]"
                    : cell.isOff
                    ? "bg-[#F4F5EE] font-medium text-[#4E553D] hover:bg-[#EAECE0]"
                    : "font-medium text-[#1F2612] hover:bg-[#F4F5EE]"
                }`}
              >
                <span className="leading-none">{cell.day}</span>
                <span
                  className={`mt-1 h-1 w-1 rounded-full ${
                    cell.hasDot
                      ? isSelected
                        ? "bg-[#D7E59A]"
                        : "bg-[#627319]"
                      : "bg-transparent"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </section>

      <FreeHoursCard
        selectedDate={selectedDate}
        freeHours={freeHours}
        isWorkingDay={isWorkingDay}
        onQuickAction={onQuickAction}
      />
    </div>
  );
}

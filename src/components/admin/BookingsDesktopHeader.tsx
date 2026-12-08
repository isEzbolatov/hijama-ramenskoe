"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { addCalendarDays } from "@/lib/slot-engine";
import { formatLongDateRu, pluralRu } from "./admin-types";

interface BookingsDesktopHeaderProps {
  selectedDate: string;
  weekStart: string;
  bookingDatesSet: Set<string>;
  dayActiveCount: number;
  newTotalCount: number;
  freeHoursCount: number;
  onSelectDate: (dateStr: string) => void;
  onShiftWeek: (deltaDays: number) => void;
}

const DOW_SHORT = ["", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export function BookingsDesktopHeader({
  selectedDate,
  weekStart,
  bookingDatesSet,
  dayActiveCount,
  newTotalCount,
  freeHoursCount,
  onSelectDate,
  onShiftWeek
}: BookingsDesktopHeaderProps) {
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const dateStr = addCalendarDays(weekStart, i);
    const dow = new Date(`${dateStr}T12:00:00Z`).getUTCDay();
    const isoDow = dow === 0 ? 7 : dow;
    return {
      dateStr,
      dowLabel: DOW_SHORT[isoDow],
      dayNum: Number(dateStr.slice(8, 10)),
      has: bookingDatesSet.has(dateStr)
    };
  });

  return (
    <div className="hidden space-y-3 rounded-[26px] border border-[#26310E]/10 bg-white p-5 shadow-[0_14px_30px_-22px_rgba(31,38,18,0.18)] lg:block">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#1F2612]">
          {formatLongDateRu(selectedDate)}
        </h2>
        <div className="flex items-center gap-2 tabular-nums">
          <span className="rounded-full border border-[#26310E]/10 bg-[#F4F5EE] px-3 py-1 text-xs font-semibold text-[#1F2612]">
            На день: {dayActiveCount}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              newTotalCount > 0 ? "bg-[#F5EAE2] text-[#73452A]" : "bg-[#F4F5EE] text-[#4E553D]"
            }`}
          >
            Новых: {newTotalCount}
          </span>
          <span className="rounded-full bg-[#EAF1D6] px-3 py-1 text-xs font-semibold text-[#2E3E10]">
            Свободно: {pluralRu(freeHoursCount, "час", "часа", "часов")}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Предыдущая неделя"
          onClick={() => onShiftWeek(-7)}
          className="flex h-11 w-10 shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-[#26310E]/10 bg-[#F4F5EE] text-[#1F2612] transition hover:bg-[#EAECE0] active:scale-95"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <div className="grid flex-1 grid-cols-7 gap-2 tabular-nums">
          {weekDays.map((d) => {
            const active = selectedDate === d.dateStr;
            return (
              <button
                key={d.dateStr}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectDate(d.dateStr)}
                className={`flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border text-xs font-semibold transition active:scale-[0.96] ${
                  active
                    ? "border-[#334014] bg-[#334014] text-white"
                    : "border-[#26310E]/8 bg-[#F4F5EE] text-[#4E553D] hover:bg-[#EAECE0] hover:text-[#1F2612]"
                }`}
              >
                <span>{d.dowLabel}</span>
                <strong className={active ? "text-white" : "text-[#1F2612]"}>{d.dayNum}</strong>
                {d.has && <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-[#D7E59A]" : "bg-[#627319]"}`} />}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          aria-label="Следующая неделя"
          onClick={() => onShiftWeek(7)}
          className="flex h-11 w-10 shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-[#26310E]/10 bg-[#F4F5EE] text-[#1F2612] transition hover:bg-[#EAECE0] active:scale-95"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

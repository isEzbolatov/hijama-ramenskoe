"use client";

import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { AvailableDay } from "@/lib/slot-engine";

interface MonthGridCardProps {
  visibleMonthKey: string;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  dayMap: Map<string, AvailableDay>;
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
}

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const MONTHS_NOM = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
];

function buildMonthCells(year: number, monthIndex: number): Array<string | null> {
  const firstDow = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const leadingBlanks = firstDow === 0 ? 6 : firstDow - 1;
  const totalDays = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells: Array<string | null> = Array(leadingBlanks).fill(null);
  const mm = String(monthIndex + 1).padStart(2, "0");
  for (let d = 1; d <= totalDays; d += 1) {
    cells.push(`${year}-${mm}-${String(d).padStart(2, "0")}`);
  }
  return cells;
}

export function MonthGridCard({
  visibleMonthKey,
  canPrev,
  canNext,
  onPrev,
  onNext,
  dayMap,
  selectedDate,
  onSelectDate
}: MonthGridCardProps) {
  const [visYear, visMonthNum] = visibleMonthKey ? visibleMonthKey.split("-").map(Number) : [2026, 1];
  const monthCells = visibleMonthKey ? buildMonthCells(visYear, visMonthNum - 1) : [];

  return (
    <div className="rounded-[26px] border border-[#26310E]/10 bg-white p-4 shadow-[0_16px_34px_-22px_rgba(31,38,18,0.2)]">
      <div className="mb-3.5 flex items-center justify-between px-0.5">
        <button
          type="button"
          aria-label="Предыдущий месяц"
          disabled={!canPrev}
          onClick={onPrev}
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#26310E]/10 bg-[#F4F5EE] text-[#1F2612] transition hover:bg-[#EAECE0] disabled:cursor-default disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <p className="text-[15px] font-semibold text-[#1F2612]">
          {MONTHS_NOM[visMonthNum - 1]} {visYear}
        </p>

        <button
          type="button"
          aria-label="Следующий месяц"
          disabled={!canNext}
          onClick={onNext}
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#26310E]/10 bg-[#F4F5EE] text-[#1F2612] transition hover:bg-[#EAECE0] disabled:cursor-default disabled:opacity-35"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mb-2 grid grid-cols-7 text-center">
        {WEEKDAYS.map((w) => (
          <span key={w} className="py-1 text-xs font-medium text-[#4E553D]">
            {w}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center tabular-nums">
        {monthCells.map((dateStr, idx) => {
          if (!dateStr) return <span key={`blank-${idx}`} className="h-11" />;
          const dayObj = dayMap.get(dateStr);
          const dayNum = Number(dateStr.slice(8, 10));
          const inWindow = Boolean(dayObj);
          const hasSlots = Boolean(dayObj && dayObj.slots.length > 0);
          const isSelected = selectedDate === dateStr;

          return (
            <button
              key={dateStr}
              type="button"
              disabled={!inWindow}
              aria-pressed={isSelected}
              onClick={() => inWindow && onSelectDate(dateStr)}
              className={`relative flex h-11 w-full flex-col items-center justify-center rounded-[12px] text-[13px] transition ${
                !inWindow
                  ? "branja-hatch cursor-default text-[#474E37]"
                  : isSelected
                  ? "cursor-pointer font-semibold text-white"
                  : hasSlots
                  ? "cursor-pointer border border-[#26310E]/10 bg-white font-semibold text-[#1F2612] hover:border-[#334014]/45 hover:bg-[#F4F5EE]"
                  : "branja-hatch cursor-pointer font-medium text-[#474E37] hover:ring-1 hover:ring-[#26310E]/20"
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="branjaSelectedDay"
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  className="absolute inset-0 rounded-[12px] bg-[#334014] shadow-[0_10px_20px_-8px_rgba(38,49,14,0.48)]"
                />
              )}
              <span className="relative z-10 leading-none">{dayNum}</span>
              {hasSlots && (
                <span
                  className={`relative z-10 mt-1 h-1 w-1 rounded-full ${
                    isSelected ? "bg-[#D7E59A]" : "bg-[#627319]"
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

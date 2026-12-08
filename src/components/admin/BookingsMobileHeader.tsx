"use client";

import { Check, ChevronLeft, ChevronRight, Share2 } from "lucide-react";
import { useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { addCalendarDays } from "@/lib/slot-engine";
import { formatShortHeaderDateRu, pluralRu } from "./admin-types";

interface BookingsMobileHeaderProps {
  displayName: string;
  city: string;
  slug: string;
  todayStr: string;
  selectedDate: string;
  weekStartDate: string;
  bookingDatesSet: Set<string>;
  offWeekdaysSet: Set<number>;
  dayActiveCount: number;
  newTotalCount: number;
  freeHoursCount: number;
  onSelectDate: (dateStr: string) => void;
  onShiftWeek: (deltaDays: number) => void;
}

const DOW_SHORT = ["", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export function BookingsMobileHeader({
  displayName,
  city,
  slug,
  todayStr,
  selectedDate,
  weekStartDate,
  bookingDatesSet,
  offWeekdaysSet,
  dayActiveCount,
  newTotalCount,
  freeHoursCount,
  onSelectDate,
  onShiftWeek
}: BookingsMobileHeaderProps) {
  const [copied, setCopied] = useState(false);

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const dateStr = addCalendarDays(weekStartDate, i);
    const dow = new Date(`${dateStr}T12:00:00Z`).getUTCDay();
    const isoDow = dow === 0 ? 7 : dow;
    return {
      dateStr,
      dowLabel: DOW_SHORT[isoDow],
      dayNum: Number(dateStr.slice(8, 10)),
      hasBookings: bookingDatesSet.has(dateStr),
      isOff: offWeekdaysSet.has(isoDow)
    };
  });

  async function handleCopyLink() {
    const isHashApp = window.location.hash.startsWith("#/");
    const url = isHashApp
      ? `${window.location.origin}${window.location.pathname}#/m/${encodeURIComponent(slug)}`
      : `${window.location.origin}/m/${encodeURIComponent(slug)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="forest-header-bg rounded-[28px] p-4 text-white shadow-[0_18px_36px_-20px_rgba(31,38,18,0.52)] lg:hidden">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <BrandLogo
            alt={displayName}
            sizeClass="h-11 w-11"
            ringClass="ring-2 ring-white/85 shadow-md"
          />
          <div className="min-w-0">
            <h1 className="truncate text-[17px] font-semibold leading-tight text-white">
              {formatShortHeaderDateRu(selectedDate, todayStr)}
            </h1>
            <p className="truncate text-xs text-[#E3EAD2]/80">
              {displayName} · {city}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyLink}
          aria-label="Скопировать ссылку на витрину записи"
          className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/12 px-3 text-xs font-semibold text-white transition hover:bg-white/20 active:scale-95"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#D7E59A]" aria-hidden="true" />
              Скопировано
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              Ссылка
            </>
          )}
        </button>
      </div>

      <div className="mt-3.5 grid grid-cols-3 gap-2 tabular-nums">
        <div className="rounded-2xl border border-white/12 bg-white/10 px-3 py-2">
          <span className="block text-[11px] text-[#E3EAD2]/80">На день</span>
          <strong className="mt-0.5 block text-sm font-semibold text-white">
            {pluralRu(dayActiveCount, "запись", "записи", "записей")}
          </strong>
        </div>

        <div
          className={`rounded-2xl border px-3 py-2 ${
            newTotalCount > 0
              ? "border-[#E3B597]/40 bg-[#8C5A3C]/45"
              : "border-white/12 bg-white/10"
          }`}
        >
          <span className="block text-[11px] text-[#F2EAE4]/85">Ждут ответа</span>
          <strong className="mt-0.5 block text-sm font-semibold text-white">
            {pluralRu(newTotalCount, "новая", "новые", "новых")}
          </strong>
        </div>

        <div className="rounded-2xl border border-white/12 bg-white/10 px-3 py-2">
          <span className="block text-[11px] text-[#E3EAD2]/80">Свободно</span>
          <strong className="mt-0.5 block text-sm font-semibold text-white">
            {pluralRu(freeHoursCount, "час", "часа", "часов")}
          </strong>
        </div>
      </div>

      <div className="mt-3.5 flex items-center gap-1.5">
        <button
          type="button"
          aria-label="Предыдущая неделя"
          onClick={() => onShiftWeek(-7)}
          className="flex h-11 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white/8 text-white/85 transition hover:bg-white/16 active:scale-95"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="grid flex-1 grid-cols-7 gap-1 tabular-nums">
          {weekDays.map((d) => {
            const active = selectedDate === d.dateStr;
            return (
              <button
                key={d.dateStr}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectDate(d.dateStr)}
                className={`flex h-13 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[15px] text-[11px] transition active:scale-95 ${
                  active
                    ? "bg-white text-[#26310E] shadow-md"
                    : d.isOff
                    ? "bg-white/5 text-[#E3EAD2]/80 hover:bg-white/10"
                    : "bg-white/8 text-[#E3EAD2] hover:bg-white/16"
                }`}
              >
                <span>{d.dowLabel}</span>
                <strong className={`text-[13px] font-bold leading-none ${active ? "text-[#26310E]" : "text-white"}`}>
                  {d.dayNum}
                </strong>
                <span
                  className={`h-1 w-1 rounded-full ${
                    d.hasBookings ? (active ? "bg-[#627319]" : "bg-[#D7E59A]") : "opacity-0"
                  }`}
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-label="Следующая неделя"
          onClick={() => onShiftWeek(7)}
          className="flex h-11 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white/8 text-white/85 transition hover:bg-white/16 active:scale-95"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

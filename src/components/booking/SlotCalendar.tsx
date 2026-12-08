"use client";

import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, Check, RefreshCw } from "lucide-react";
import { useState } from "react";
import type { AvailableDay } from "@/lib/slot-engine";
import { triggerHaptic } from "@/lib/telegram-webapp";
import { MonthGridCard } from "./MonthGridCard";
import type { SelectedSlot, SlotsApiResponse } from "./types";

interface SlotCalendarProps {
  slug: string;
  serviceId: string;
  selectedSlot: SelectedSlot | null;
  onSelectSlot: (slot: SelectedSlot) => void;
}

async function fetchPublicSlots(slug: string, serviceId: string): Promise<SlotsApiResponse> {
  const res = await fetch(
    `/api/public/masters/${encodeURIComponent(slug)}/slots?serviceId=${encodeURIComponent(serviceId)}&days=14`,
    { cache: "no-store" }
  );
  if (!res.ok) throw new Error("Не удалось загрузить свободное время");
  return res.json();
}

export function SlotCalendar({ slug, serviceId, selectedSlot, onSelectSlot }: SlotCalendarProps) {
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [browsedMonthKey, setBrowsedMonthKey] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["public-slots", slug, serviceId],
    queryFn: () => fetchPublicSlots(slug, serviceId),
    enabled: Boolean(serviceId)
  });

  const days = query.data?.days ?? [];
  const dayMap = new Map<string, AvailableDay>(days.map((d) => [d.date, d]));
  const nearestOpenDay = days.find((d) => d.slots.length > 0) ?? null;
  const activeDay = days.find((d) => d.date === pickedDate) ?? nearestOpenDay ?? days[0] ?? null;

  const monthKeys = Array.from(new Set(days.map((d) => d.date.slice(0, 7))));
  const activeMonthKey = activeDay ? activeDay.date.slice(0, 7) : (monthKeys[0] ?? "");
  const visibleMonthKey =
    browsedMonthKey && monthKeys.includes(browsedMonthKey) ? browsedMonthKey : activeMonthKey;
  const visibleIndex = Math.max(monthKeys.indexOf(visibleMonthKey), 0);

  function selectDay(dateStr: string) {
    triggerHaptic("light");
    setPickedDate(dateStr);
    setBrowsedMonthKey(null);
  }

  return (
    <section aria-labelledby="slots-heading" className="mt-6 space-y-3.5">
      <div className="flex items-baseline justify-between px-0.5">
        <h2 id="slots-heading" className="text-[15px] font-semibold text-[#1F2612]">
          Удобный день и час
        </h2>
        <span className="text-xs font-medium text-[#4E553D]">актуальные окна</span>
      </div>

      {query.isLoading && (
        <div className="rounded-[26px] border border-[#26310E]/10 bg-white p-5">
          <div className="mx-auto h-6 w-36 animate-pulse rounded-full bg-[#EAECE0]" />
          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {Array.from({ length: 21 }).map((_, idx) => (
              <div key={idx} className="h-11 animate-pulse rounded-[12px] bg-[#F4F5EE]" />
            ))}
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-12 animate-pulse rounded-[14px] bg-[#F4F5EE]" />
            ))}
          </div>
        </div>
      )}

      {query.isError && (
        <div className="rounded-[22px] border border-[#F0C8C1] bg-[#FCEEEC] p-4 text-sm text-[#8E291C]">
          <p className="font-semibold">Не удалось загрузить расписание. Проверьте соединение.</p>
          <button
            type="button"
            onClick={() => query.refetch()}
            className="mt-3 inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full bg-[#334014] px-4 text-xs font-semibold text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Обновить
          </button>
        </div>
      )}

      {!query.isLoading && !query.isError && days.length > 0 && activeDay && (
        <>
          {nearestOpenDay && nearestOpenDay.slots[0] && (
            <button
              type="button"
              onClick={() => {
                selectDay(nearestOpenDay.date);
                const first = nearestOpenDay.slots[0];
                if (first) {
                  onSelectSlot({
                    startAtIso: first.startAtIso,
                    dateLabel: nearestOpenDay.label,
                    timeLabel: first.timeLabel
                  });
                }
              }}
              className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[20px] border border-[#26310E]/10 bg-white px-4 py-3 text-left transition hover:border-[#334014]/35"
            >
              <div className="min-w-0">
                <p className="text-xs text-[#4E553D]">Ближайшее окно</p>
                <p className="mt-0.5 truncate text-sm font-semibold text-[#1F2612] tabular-nums">
                  {nearestOpenDay.shortLabel} · {nearestOpenDay.slots.slice(0, 2).map((s) => s.timeLabel).join(" · ")}
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#EAF1D6] px-3 py-1 text-xs font-semibold text-[#2E3E10]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#5B6E18]" aria-hidden="true" />
                Свободно
              </span>
            </button>
          )}

          <MonthGridCard
            visibleMonthKey={visibleMonthKey}
            canPrev={visibleIndex > 0}
            canNext={visibleIndex < monthKeys.length - 1}
            onPrev={() => setBrowsedMonthKey(monthKeys[visibleIndex - 1] ?? null)}
            onNext={() => setBrowsedMonthKey(monthKeys[visibleIndex + 1] ?? null)}
            dayMap={dayMap}
            selectedDate={activeDay.date}
            onSelectDate={selectDay}
          />

          <div className="rounded-[26px] border border-[#26310E]/10 bg-white p-4 shadow-[0_16px_34px_-22px_rgba(31,38,18,0.2)]">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <CalendarDays className="h-4 w-4 shrink-0 text-[#334014]" aria-hidden="true" />
                <p className="truncate text-sm font-semibold text-[#1F2612]">{activeDay.label}</p>
              </div>
              <span className="shrink-0 rounded-full bg-[#EAECE0] px-2.5 py-1 text-xs font-semibold text-[#26310E] tabular-nums">
                {activeDay.slots.length > 0 ? `Свободно: ${activeDay.slots.length}` : "Нет окон"}
              </span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {activeDay.slots.length > 0 ? (
                <motion.div
                  key={activeDay.date}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="grid grid-cols-3 gap-2 tabular-nums"
                >
                  {activeDay.slots.map((slot) => {
                    const isSelected = selectedSlot?.startAtIso === slot.startAtIso;
                    return (
                      <motion.button
                        key={slot.startAtIso}
                        type="button"
                        aria-pressed={isSelected}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => {
                          triggerHaptic("light");
                          onSelectSlot({
                            startAtIso: slot.startAtIso,
                            dateLabel: activeDay.label,
                            timeLabel: slot.timeLabel
                          });
                        }}
                        className={`flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-[14px] border text-sm font-semibold transition ${
                          isSelected
                            ? "border-[#334014] bg-[#334014] text-white shadow-[0_10px_20px_-8px_rgba(38,49,14,0.45)]"
                            : "border-[#26310E]/10 bg-[#F4F5EE] text-[#1F2612] hover:border-[#334014] hover:bg-white"
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        {slot.timeLabel}
                      </motion.button>
                    );
                  })}
                </motion.div>
              ) : (
                <motion.div
                  key={`empty-${activeDay.date}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="branja-hatch rounded-2xl p-4 text-center text-xs font-medium text-[#474E37]"
                >
                  {nearestOpenDay ? (
                    <>
                      <p>На выбранный день свободных часов нет.</p>
                      <button
                        type="button"
                        onClick={() => selectDay(nearestOpenDay.date)}
                        className="mt-3 min-h-[40px] cursor-pointer rounded-full bg-[#334014] px-4 text-xs font-semibold text-white"
                      >
                        Ближайший день: {nearestOpenDay.shortLabel}
                      </button>
                    </>
                  ) : (
                    <p>На ближайшие 14 дней свободных окон пока нет.</p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </>
      )}
    </section>
  );
}

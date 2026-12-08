"use client";

import { Ban, Plus } from "lucide-react";
import type { QuickActionPreset } from "./admin-types";

interface FreeHoursCardProps {
  selectedDate: string;
  freeHours: string[];
  isWorkingDay: boolean;
  compactHeader?: boolean;
  onQuickAction: (preset: QuickActionPreset) => void;
}

function formatShortDay(dateStr: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: "UTC",
    day: "numeric",
    month: "short"
  }).format(new Date(`${dateStr}T12:00:00Z`));
}

export function FreeHoursCard({
  selectedDate,
  freeHours,
  isWorkingDay,
  compactHeader = false,
  onQuickAction
}: FreeHoursCardProps) {
  return (
    <section className="rounded-[24px] border border-[#26310E]/10 bg-white p-4 shadow-[0_14px_30px_-22px_rgba(31,38,18,0.18)]">
      <div className={compactHeader ? "mb-2.5 flex items-center justify-between gap-2" : "mb-2.5"}>
        <div>
          <h2 className="text-sm font-semibold text-[#1F2612]">
            Свободные окна · {formatShortDay(selectedDate)}
          </h2>
          {!compactHeader && (
            <p className="mt-0.5 text-xs text-[#4E553D]">Нажмите на час, чтобы сразу записать клиента</p>
          )}
        </div>

        {compactHeader && (
          <button
            type="button"
            onClick={() => onQuickAction({ mode: "block", date: selectedDate })}
            className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#26310E]/10 bg-[#F4F5EE] px-3 text-xs font-semibold text-[#4E553D] transition hover:bg-[#EAECE0] hover:text-[#1F2612] active:scale-[0.96]"
          >
            <Ban className="h-3 w-3" aria-hidden="true" />
            Закрыть интервал
          </button>
        )}
      </div>

      {freeHours.length === 0 ? (
        <p className="rounded-2xl bg-[#F4F5EE] px-3 py-2.5 text-xs text-[#4E553D]">
          {isWorkingDay ? "На этот день свободных часов не осталось." : "Выходной день по графику."}
        </p>
      ) : (
        <div
          className={
            compactHeader
              ? "flex flex-wrap gap-1.5 tabular-nums"
              : "grid grid-cols-2 gap-1.5 tabular-nums"
          }
        >
          {freeHours.map((hour) => (
            <button
              key={hour}
              type="button"
              onClick={() => onQuickAction({ mode: "book", date: selectedDate, hourLabel: hour })}
              className={
                compactHeader
                  ? "inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-full border border-[#26310E]/12 bg-[#F4F5EE] px-3 text-xs font-semibold text-[#1F2612] transition hover:border-[#334014]/35 hover:bg-[#EAF1D6] active:scale-[0.95]"
                  : "flex min-h-[38px] cursor-pointer items-center justify-between rounded-xl border border-[#26310E]/10 bg-[#F4F5EE] px-3 text-xs font-semibold text-[#1F2612] transition hover:border-[#334014]/35 hover:bg-[#EAF1D6] active:scale-[0.96]"
              }
            >
              <span>{hour}</span>
              <Plus className="h-3.5 w-3.5 text-[#334014]" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      {!compactHeader && (
        <button
          type="button"
          onClick={() => onQuickAction({ mode: "block", date: selectedDate })}
          className="mt-3 flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#26310E]/12 bg-[#F4F5EE] px-4 text-xs font-semibold text-[#1F2612] transition hover:bg-[#EAECE0] active:scale-[0.97]"
        >
          <Ban className="h-3.5 w-3.5 text-[#334014]" aria-hidden="true" />
          Закрыть интервал
        </button>
      )}
    </section>
  );
}

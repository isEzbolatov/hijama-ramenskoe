"use client";

import { Check, MessageCircle, Phone, Plus, Trash2 } from "lucide-react";
import { getServiceTone } from "@/components/booking/ServicePicker";
import {
  CHANNEL_LABEL,
  formatBookingParts,
  getContactHref,
  STATUS_META,
  type AdminBookingItem,
  type QuickActionPreset
} from "./admin-types";
import type { TimelineRow } from "./day-timeline";

interface BookingsDayListProps {
  mode: "hours" | "list";
  selectedDate: string;
  timezone: string;
  timelineRows: TimelineRow[];
  isWorkingDay: boolean;
  filteredList: AdminBookingItem[];
  selectedBookingId: string | null;
  pendingBookingIds: Record<string, boolean>;
  pendingBlockIds: Record<string, boolean>;
  onSelectBooking: (booking: AdminBookingItem) => void;
  onConfirm: (id: string) => void;
  onRemoveBlock: (id: string) => void;
  onQuickAction: (preset: QuickActionPreset) => void;
}

function ServicePill({ title }: { title: string }) {
  const tone = getServiceTone(title);
  const cls =
    tone === "cedar"
      ? "bg-[#F5EAE2] text-[#73452A]"
      : tone === "moss"
      ? "bg-[#E7ECE5] text-[#2C3F28]"
      : "bg-[#EAF1D6] text-[#2E3E10]";
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${cls}`}>{title}</span>;
}

function BookingCardRow({
  booking,
  timeLabel,
  daySub,
  timezone,
  selected,
  isPending,
  onSelect,
  onConfirm
}: {
  booking: AdminBookingItem;
  timeLabel: string;
  daySub?: string;
  timezone: string;
  selected: boolean;
  isPending: boolean;
  onSelect: () => void;
  onConfirm: () => void;
}) {
  const meta = STATUS_META[booking.status];
  const isNew = booking.status === "NEW";
  const contact = getContactHref(booking, timezone);

  return (
    <article
      className={`rounded-[20px] border bg-white p-3.5 transition ${
        selected
          ? "border-[#334014] ring-1 ring-[#334014]/20 shadow-[0_14px_28px_-20px_rgba(38,49,14,0.38)]"
          : isNew
          ? "border-[#8C5A3C]/40 bg-[#FFFDFB]"
          : "border-[#26310E]/10 hover:border-[#334014]/35"
      }`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <button
          type="button"
          onClick={onSelect}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
        >
          <div
            className={`flex h-11 w-13 shrink-0 flex-col items-center justify-center rounded-[14px] tabular-nums ${
              isNew ? "bg-[#F5EAE2] text-[#73452A]" : "bg-[#EFF2E5] text-[#26310E]"
            }`}
          >
            <span className="text-[13px] font-bold leading-none">{timeLabel}</span>
            {daySub && <span className="mt-0.5 text-[10px] font-medium opacity-80">{daySub}</span>}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[14.5px] font-semibold text-[#1F2612]">{booking.clientName}</h3>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#4E553D]">
              <ServicePill title={booking.service.title} />
              <span>{CHANNEL_LABEL[booking.contactChannel]}</span>
            </div>
          </div>
        </button>

        <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${meta.cls}`}>
          {meta.shortLabel}
        </span>
      </div>

      {isNew && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#26310E]/8 pt-2.5">
          <button
            type="button"
            disabled={isPending}
            onClick={onConfirm}
            className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#334014] px-3.5 text-xs font-semibold text-white transition hover:bg-[#26310E] disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Подтвердить
          </button>
          <a
            href={contact.href}
            target={contact.external ? "_blank" : undefined}
            rel={contact.external ? "noopener noreferrer" : undefined}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#26310E]/12 bg-[#F4F5EE] px-3.5 text-xs font-semibold text-[#1F2612] hover:bg-[#EAECE0]"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[#334014]" aria-hidden="true" />
            Чат
          </a>
          <a
            href={`tel:${booking.clientPhone}`}
            aria-label={`Позвонить ${booking.clientName}`}
            className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[#26310E]/12 bg-[#F4F5EE] text-[#1F2612] hover:bg-[#EAECE0]"
          >
            <Phone className="h-3.5 w-3.5 text-[#334014]" aria-hidden="true" />
          </a>
        </div>
      )}
    </article>
  );
}

export function BookingsDayList({
  mode,
  selectedDate,
  timezone,
  timelineRows,
  isWorkingDay,
  filteredList,
  selectedBookingId,
  pendingBookingIds,
  pendingBlockIds,
  onSelectBooking,
  onConfirm,
  onRemoveBlock,
  onQuickAction
}: BookingsDayListProps) {
  if (mode === "list") {
    if (filteredList.length === 0) {
      return (
        <div className="branja-hatch rounded-[22px] border border-[#26310E]/10 p-7 text-center text-sm font-medium text-[#474E37]">
          По выбранным фильтрам записей не найдено.
        </div>
      );
    }

    return (
      <div className="space-y-2.5">
        {filteredList.map((b) => {
          const dt = formatBookingParts(b.startAtIso, timezone);
          return (
            <BookingCardRow
              key={b.id}
              booking={b}
              timeLabel={dt.time}
              daySub={dt.day.split(",")[1]?.trim() || dt.day}
              timezone={timezone}
              selected={selectedBookingId === b.id}
              isPending={Boolean(pendingBookingIds[b.id])}
              onSelect={() => onSelectBooking(b)}
              onConfirm={() => onConfirm(b.id)}
            />
          );
        })}
      </div>
    );
  }

  if (!isWorkingDay && timelineRows.length === 0) {
    return (
      <div className="branja-hatch rounded-[22px] border border-[#26310E]/10 p-6 text-center">
        <p className="text-sm font-semibold text-[#1F2612]">Выходной день по графику</p>
        <p className="mt-1 text-xs text-[#4E553D]">
          Клиенты не видят этот день для записи. При необходимости можно добавить клиента вручную.
        </p>
        <button
          type="button"
          onClick={() => onQuickAction({ mode: "book", date: selectedDate, hourLabel: "12:00" })}
          className="mt-3.5 inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full bg-[#334014] px-4 text-xs font-semibold text-white"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Записать вручную
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {timelineRows.map((row) => {
        if (row.kind === "booking") {
          return (
            <BookingCardRow
              key={`bk-${row.booking.id}`}
              booking={row.booking}
              timeLabel={row.hourLabel}
              timezone={timezone}
              selected={selectedBookingId === row.booking.id}
              isPending={Boolean(pendingBookingIds[row.booking.id])}
              onSelect={() => onSelectBooking(row.booking)}
              onConfirm={() => onConfirm(row.booking.id)}
            />
          );
        }

        if (row.kind === "break") {
          return (
            <div
              key={`brk-${row.startMinutes}`}
              className="branja-hatch flex min-h-[46px] items-center justify-between gap-2 rounded-[16px] border border-[#26310E]/10 px-4 py-2 text-xs font-semibold text-[#474E37]"
            >
              <span className="tabular-nums">
                {row.hourLabel}–{row.endLabel} · Постоянный перерыв
              </span>
              <span className="text-[11px] font-medium">по графику</span>
            </div>
          );
        }

        if (row.kind === "block") {
          return (
            <div
              key={`blk-${row.block.id}-${row.startMinutes}`}
              className="branja-hatch flex min-h-[48px] items-center justify-between gap-2 rounded-[16px] border border-[#26310E]/10 px-4 py-2 text-xs"
            >
              <div className="min-w-0">
                <span className="font-semibold text-[#1F2612] tabular-nums">{row.hourLabel} · Закрыто</span>
                {row.block.reason && (
                  <span className="ml-1.5 text-[#4E553D]">({row.block.reason})</span>
                )}
              </div>
              <button
                type="button"
                disabled={Boolean(pendingBlockIds[row.block.id])}
                onClick={() => onRemoveBlock(row.block.id)}
                className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#26310E]/12 bg-white px-3 text-[11px] font-semibold text-[#8E291C] hover:bg-[#FCEEEC] disabled:opacity-50"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                Снять
              </button>
            </div>
          );
        }

        return (
          <div
            key={`free-${row.startMinutes}`}
            className="flex min-h-[46px] items-center justify-between gap-2 rounded-[16px] border border-dashed border-[#334014]/24 bg-white/55 px-3.5 py-1.5 text-xs"
          >
            <span className="font-semibold text-[#4E553D] tabular-nums">
              {row.hourLabel} · Свободное окно
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => onQuickAction({ mode: "book", date: selectedDate, hourLabel: row.hourLabel })}
                className="min-h-[34px] cursor-pointer rounded-full border border-[#26310E]/12 bg-white px-3 text-[11px] font-semibold text-[#26310E] transition hover:border-[#334014] hover:bg-[#EAF1D6]"
              >
                + Записать
              </button>
              <button
                type="button"
                onClick={() => onQuickAction({ mode: "block", date: selectedDate, hourLabel: row.hourLabel })}
                className="min-h-[34px] cursor-pointer rounded-full border border-[#26310E]/10 bg-[#F4F5EE] px-2.5 text-[11px] font-semibold text-[#4E553D] transition hover:bg-[#EAECE0] hover:text-[#1F2612]"
              >
                Закрыть
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

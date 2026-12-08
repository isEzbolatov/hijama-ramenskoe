"use client";

import { Check, MessageCircle, Phone, Trash2 } from "lucide-react";
import {
  CHANNEL_LABEL,
  formatBookingParts,
  formatTimeRange,
  getContactHref,
  pluralRu,
  STATUS_META,
  type AdminBookingItem
} from "./admin-types";
import type { TimelineRow } from "./day-timeline";
import { ServicePill } from "./ServicePill";

export interface BookingsCrmTableProps {
  mode: "hours" | "list";
  timezone: string;
  rows: TimelineRow[];
  listBookings: AdminBookingItem[];
  visitOrdinalMap: Map<string, number>;
  selectedBookingId: string | null;
  pendingBookingIds: Record<string, boolean>;
  pendingBlockIds: Record<string, boolean>;
  onSelectBooking: (booking: AdminBookingItem) => void;
  onConfirm: (id: string) => void;
  onRemoveBlock: (id: string) => void;
}

function BookingCrmRow({
  booking,
  timeLabel,
  subTimeLabel,
  visitOrdinal,
  timezone,
  selected,
  isPending,
  onSelect,
  onConfirm
}: {
  booking: AdminBookingItem;
  timeLabel: string;
  subTimeLabel?: string;
  visitOrdinal?: number;
  timezone: string;
  selected: boolean;
  isPending: boolean;
  onSelect: () => void;
  onConfirm: () => void;
}) {
  const meta = STATUS_META[booking.status];
  const contact = getContactHref(booking, timezone);
  const canConfirm = booking.status === "NEW";
  const detailSuffix = visitOrdinal
    ? `${visitOrdinal}-й визит · ${CHANNEL_LABEL[booking.contactChannel]}`
    : CHANNEL_LABEL[booking.contactChannel];

  return (
    <div
      className={`flex items-center justify-between gap-2.5 px-3.5 py-3 transition @[600px]:grid @[600px]:grid-cols-[minmax(0,1fr)_178px] @[600px]:items-center @[600px]:gap-3 @[600px]:px-4 ${
        selected ? "bg-[#F7F9F1]" : "hover:bg-[#FAFBF7]"
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        className="flex min-w-0 flex-1 cursor-pointer flex-col gap-1 rounded-xl text-left transition active:scale-[0.99] @[600px]:grid @[600px]:grid-cols-[108px_1.15fr_1fr] @[600px]:items-center @[600px]:gap-3"
      >
        <div className="flex items-center gap-2 @[600px]:block @[600px]:tabular-nums">
          <p className="text-[13.5px] font-bold text-[#1F2612] tabular-nums">{timeLabel}</p>
          <div className="flex items-center gap-1.5 @[600px]:mt-1">
            {subTimeLabel && <span className="text-[11px] font-medium text-[#4E553D]">{subTimeLabel}</span>}
            <span className={`inline-block rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${meta.cls}`}>
              {meta.shortLabel}
            </span>
          </div>
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#1F2612]">{booking.clientName}</p>
          <p className="mt-0.5 truncate text-xs font-medium text-[#4E553D] tabular-nums">{booking.clientPhone}</p>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <ServicePill title={booking.service.title} />
            <span className="text-[11.5px] font-medium text-[#4E553D]">{detailSuffix}</span>
          </div>
          {booking.comment && (
            <p className="mt-1 truncate text-[11.5px] text-[#6E4A34]">{booking.comment}</p>
          )}
        </div>
      </button>

      <div className="flex shrink-0 items-center justify-end gap-1.5">
        {canConfirm && (
          <button
            type="button"
            disabled={isPending}
            onClick={onConfirm}
            aria-label={`Принять запись ${booking.clientName}`}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full bg-[#334014] text-xs font-semibold text-white transition hover:bg-[#26310E] active:scale-[0.96] disabled:opacity-50 @[600px]:w-auto @[600px]:px-3"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden @[600px]:inline">Принять</span>
          </button>
        )}
        <a
          href={contact.href}
          target={contact.external ? "_blank" : undefined}
          rel={contact.external ? "noopener noreferrer" : undefined}
          aria-label={`Написать ${booking.clientName}`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#26310E]/12 bg-[#F4F5EE] text-[#334014] transition hover:bg-[#EAECE0] active:scale-95"
        >
          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
        <a
          href={`tel:${booking.clientPhone}`}
          aria-label={`Позвонить ${booking.clientName}`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#26310E]/12 bg-[#F4F5EE] text-[#334014] transition hover:bg-[#EAECE0] active:scale-95"
        >
          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}

export function BookingsCrmTable(p: BookingsCrmTableProps) {
  const displayRows =
    p.mode === "hours"
      ? p.rows.filter((r) => r.kind !== "free" && !(r.kind === "booking" && r.booking.status === "NEW"))
      : [];
  const hasContent = p.mode === "list" ? p.listBookings.length > 0 : displayRows.length > 0;

  if (!hasContent) {
    return (
      <div className="rounded-[22px] border border-[#26310E]/10 bg-white px-5 py-7 text-center text-sm text-[#4E553D] shadow-[0_14px_30px_-22px_rgba(31,38,18,0.18)]">
        {p.mode === "list"
          ? "По выбранным фильтрам записей не найдено."
          : "Подтверждённых записей на выбранный день пока нет."}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[22px] border border-[#26310E]/10 bg-white shadow-[0_14px_30px_-22px_rgba(31,38,18,0.18)]">
      <div className="hidden grid-cols-[108px_1.15fr_1fr_178px] gap-3 border-b border-[#26310E]/8 bg-[#F4F5EE] px-4 py-2.5 text-[11px] font-semibold text-[#4E553D] @[600px]:grid">
        <span>Время</span>
        <span>Клиент и телефон</span>
        <span>Услуга и детали</span>
        <span className="text-right">Действия</span>
      </div>

      <div className="divide-y divide-[#26310E]/8">
        {p.mode === "list"
          ? p.listBookings.map((b) => {
              const dt = formatBookingParts(b.startAtIso, p.timezone);
              return (
                <BookingCrmRow
                  key={b.id}
                  booking={b}
                  timeLabel={dt.time}
                  subTimeLabel={dt.day.split(",")[1]?.trim() || dt.day}
                  visitOrdinal={p.visitOrdinalMap.get(b.id)}
                  timezone={p.timezone}
                  selected={p.selectedBookingId === b.id}
                  isPending={Boolean(p.pendingBookingIds[b.id])}
                  onSelect={() => p.onSelectBooking(b)}
                  onConfirm={() => p.onConfirm(b.id)}
                />
              );
            })
          : displayRows.map((row) => {
              if (row.kind === "booking") {
                const range = formatTimeRange(row.booking.startAtIso, row.booking.endAtIso, p.timezone);
                return (
                  <BookingCrmRow
                    key={`bk-${row.booking.id}`}
                    booking={row.booking}
                    timeLabel={range}
                    visitOrdinal={p.visitOrdinalMap.get(row.booking.id)}
                    timezone={p.timezone}
                    selected={p.selectedBookingId === row.booking.id}
                    isPending={Boolean(p.pendingBookingIds[row.booking.id])}
                    onSelect={() => p.onSelectBooking(row.booking)}
                    onConfirm={() => p.onConfirm(row.booking.id)}
                  />
                );
              }

              if (row.kind === "break") {
                return (
                  <div
                    key={`brk-${row.startMinutes}`}
                    className="branja-hatch flex items-center justify-between gap-3 px-4 py-2.5 text-xs text-[#4E553D]"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-bold tabular-nums">
                        {row.hourLabel}–{row.endLabel}
                      </span>
                      <span className="font-semibold">Постоянный перерыв по графику</span>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium">Недоступно</span>
                  </div>
                );
              }

              if (row.kind === "block") {
                return (
                  <div
                    key={`blk-${row.block.id}-${row.startMinutes}`}
                    className="branja-hatch flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-[#1F2612] tabular-nums">{row.hourLabel} · Закрыто</span>
                      {row.block.reason && <span className="ml-2 text-[#4E553D]">({row.block.reason})</span>}
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(p.pendingBlockIds[row.block.id])}
                      onClick={() => p.onRemoveBlock(row.block.id)}
                      className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#26310E]/12 bg-white px-3 text-[11px] font-semibold text-[#8E291C] hover:bg-[#FCEEEC] disabled:opacity-50"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      Снять
                    </button>
                  </div>
                );
              }

              return null;
            })}
      </div>

      {p.mode === "list" && p.listBookings.length > 0 && (
        <div className="border-t border-[#26310E]/8 bg-[#F4F5EE] px-4 py-2 text-[11px] font-medium text-[#4E553D] tabular-nums">
          Показано: {pluralRu(p.listBookings.length, "запись", "записи", "записей")}
        </div>
      )}
    </div>
  );
}

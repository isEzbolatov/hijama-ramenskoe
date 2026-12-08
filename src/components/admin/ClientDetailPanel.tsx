"use client";

import { Check, ExternalLink, History, MessageCircle, Phone, X } from "lucide-react";
import { ServiceThumb } from "@/components/booking/ServicePicker";
import {
  CHANNEL_LABEL,
  formatBookingParts,
  getClientHistory,
  getContactHref,
  pluralRu,
  STATUS_META,
  type AdminBookingItem
} from "./admin-types";

interface ClientDetailPanelProps {
  booking: AdminBookingItem;
  allBookings: AdminBookingItem[];
  timezone: string;
  isPending: boolean;
  onConfirm: (id: string) => void;
  onCancel: (id: string) => void;
  onClose?: () => void;
}

export function ClientDetailPanel({
  booking,
  allBookings,
  timezone,
  isPending,
  onConfirm,
  onCancel,
  onClose
}: ClientDetailPanelProps) {
  const meta = STATUS_META[booking.status];
  const dt = formatBookingParts(booking.startAtIso, timezone);
  const contact = getContactHref(booking, timezone);
  const history = getClientHistory(booking, allBookings);
  const totalVisits = history.length + 1;

  return (
    <div className="flex h-full flex-col gap-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-[17px] font-semibold text-[#1F2612]">{booking.clientName}</h3>
          <p className="mt-0.5 text-xs font-medium text-[#4E553D] tabular-nums">
            {booking.clientPhone} · {CHANNEL_LABEL[booking.contactChannel]}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${meta.cls}`}>
            {meta.shortLabel}
          </span>
          {onClose && (
            <button
              type="button"
              aria-label="Закрыть карточку клиента"
              onClick={onClose}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#26310E]/12 bg-[#F4F5EE] text-[#1F2612] transition hover:bg-[#EAECE0]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 rounded-2xl border border-[#26310E]/8 bg-[#F4F5EE] p-3">
        <ServiceThumb title={booking.service.title} className="h-12 w-12 rounded-xl" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#1F2612]">
            {booking.service.title} · {booking.service.durationMinutes} мин
          </p>
          <p className="mt-0.5 text-xs font-medium text-[#4E553D] tabular-nums">{dt.full}</p>
        </div>
      </div>

      {booking.comment && (
        <div className="rounded-2xl border border-[#8C5A3C]/20 bg-[#FAF6F2] px-3.5 py-2.5 text-xs leading-relaxed text-[#3D3129] break-words">
          {booking.comment}
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-[#36401E]">
          <span className="inline-flex items-center gap-1.5">
            <History className="h-3.5 w-3.5 text-[#627319]" aria-hidden="true" />
            История клиента
          </span>
          <span className="text-[#4E553D] tabular-nums">{pluralRu(totalVisits, "визит", "визита", "визитов")}</span>
        </div>

        {history.length === 0 ? (
          <p className="rounded-xl bg-[#F4F5EE] px-3 py-2 text-xs text-[#4E553D]">
            Первый визит по этому номеру телефона.
          </p>
        ) : (
          <div className="max-h-32 space-y-1.5 overflow-y-auto pr-0.5">
            {history.slice(0, 5).map((item) => {
              const itemDt = formatBookingParts(item.startAtIso, timezone);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#F4F5EE] px-3 py-2 text-xs"
                >
                  <span className="truncate font-semibold text-[#1F2612]">{item.service.title}</span>
                  <span className="shrink-0 text-[#4E553D] tabular-nums">{itemDt.full}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-auto space-y-2 pt-2">
        {booking.status === "NEW" && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => onConfirm(booking.id)}
            className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#334014] px-4 text-xs font-semibold text-white shadow-[0_12px_22px_-10px_rgba(38,49,14,0.45)] transition hover:bg-[#26310E] active:scale-[0.98] disabled:opacity-50"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            Подтвердить запись
          </button>
        )}

        <div className="grid grid-cols-2 gap-2">
          <a
            href={contact.href}
            target={contact.external ? "_blank" : undefined}
            rel={contact.external ? "noopener noreferrer" : undefined}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#26310E]/12 bg-[#F4F5EE] px-3 text-xs font-semibold text-[#1F2612] transition hover:bg-[#EAECE0] active:scale-[0.97]"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[#334014]" aria-hidden="true" />
            <span className="truncate">{contact.label}</span>
            {contact.external && <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />}
          </a>

          <a
            href={`tel:${booking.clientPhone}`}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#26310E]/12 bg-[#F4F5EE] px-3 text-xs font-semibold text-[#1F2612] transition hover:bg-[#EAECE0] active:scale-[0.97]"
          >
            <Phone className="h-3.5 w-3.5 text-[#334014]" aria-hidden="true" />
            Позвонить
          </a>
        </div>

        {(booking.status === "NEW" || booking.status === "CONFIRMED") && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => onCancel(booking.id)}
            className="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#F0C8C1] bg-[#FCEEEC] px-4 text-xs font-semibold text-[#8E291C] transition hover:bg-[#F8DFDA] active:scale-[0.98] disabled:opacity-50"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Отменить запись
          </button>
        )}
      </div>
    </div>
  );
}

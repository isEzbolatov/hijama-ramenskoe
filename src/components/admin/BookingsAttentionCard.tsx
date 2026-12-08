"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, MessageCircle, Phone } from "lucide-react";
import { utcToLocalInfo } from "@/lib/slot-engine";
import {
  formatBookingParts,
  formatTimeRange,
  getContactHref,
  pluralRu,
  type AdminBookingItem
} from "./admin-types";
import { ServicePill } from "./ServicePill";

interface BookingsAttentionCardProps {
  newBookings: AdminBookingItem[];
  selectedDate: string;
  timezone: string;
  pendingIds: Record<string, boolean>;
  onSelectBooking: (booking: AdminBookingItem) => void;
  onConfirm: (id: string) => void;
}

export function BookingsAttentionCard({
  newBookings,
  selectedDate,
  timezone,
  pendingIds,
  onSelectBooking,
  onConfirm
}: BookingsAttentionCardProps) {
  if (newBookings.length === 0) return null;

  return (
    <section
      aria-label="Заявки, ожидающие подтверждения"
      className="space-y-2.5 rounded-[22px] border border-[#8C5A3C]/32 bg-[#FAF6F2] p-3.5 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <h2 className="text-[13.5px] font-semibold text-[#73452A]">
          Ждут подтверждения · {pluralRu(newBookings.length, "заявка", "заявки", "заявок")}
        </h2>
        <span className="hidden text-xs font-medium text-[#73452A]/85 @[600px]:inline">
          Ответьте быстрее — выше доверие клиента
        </span>
      </div>

      <div className="space-y-2">
        <AnimatePresence initial={false}>
          {newBookings.map((b) => {
            const dt = formatBookingParts(b.startAtIso, timezone);
            const dateKey = utcToLocalInfo(new Date(b.startAtIso), timezone).date;
            const range = formatTimeRange(b.startAtIso, b.endAtIso, timezone);
            const contact = getContactHref(b, timezone);
            const isPending = Boolean(pendingIds[b.id]);

            return (
              <motion.div
                key={b.id}
                layout
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="flex flex-col gap-2.5 rounded-[16px] border border-[#8C5A3C]/24 bg-white px-3.5 py-3 @[600px]:flex-row @[600px]:items-center @[600px]:justify-between @[600px]:gap-3"
              >
                <button
                  type="button"
                  onClick={() => onSelectBooking(b)}
                  className="flex min-w-0 flex-1 cursor-pointer flex-col gap-1.5 rounded-xl text-left transition active:scale-[0.99] @[600px]:grid @[600px]:grid-cols-[108px_1.1fr_1fr] @[600px]:items-center @[600px]:gap-3"
                >
                  <div className="flex items-center justify-between gap-2 tabular-nums @[600px]:block">
                    <div>
                      <p className="text-[13px] font-bold text-[#1F2612]">
                        {dateKey === selectedDate ? range : `${dt.day.split(",")[1]?.trim() || dt.day} · ${dt.time}`}
                      </p>
                      <p className="text-[11px] font-medium text-[#4E553D] @[600px]:mt-0.5">{b.service.durationMinutes} мин</p>
                    </div>
                    <div className="@[600px]:hidden">
                      <ServicePill title={b.service.title} />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold text-[#1F2612]">{b.clientName}</p>
                    <p className="truncate text-xs font-medium text-[#4E553D] tabular-nums">{b.clientPhone}</p>
                  </div>

                  <div className="min-w-0">
                    <div className="hidden @[600px]:block">
                      <ServicePill title={b.service.title} />
                    </div>
                    {b.comment && (
                      <p className="truncate text-[11.5px] text-[#6E4A34] @[600px]:mt-1">{b.comment}</p>
                    )}
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => onConfirm(b.id)}
                    aria-label={`Принять запись ${b.clientName}`}
                    className="inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#334014] px-3.5 text-xs font-semibold text-white transition hover:bg-[#26310E] active:scale-[0.96] disabled:opacity-50 @[600px]:flex-none"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Принять
                  </button>
                  <a
                    href={contact.href}
                    target={contact.external ? "_blank" : undefined}
                    rel={contact.external ? "noopener noreferrer" : undefined}
                    aria-label={`Написать ${b.clientName}`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#26310E]/12 bg-[#F4F5EE] text-[#334014] transition hover:bg-[#EAECE0] active:scale-95"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <a
                    href={`tel:${b.clientPhone}`}
                    aria-label={`Позвонить ${b.clientName}`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#26310E]/12 bg-[#F4F5EE] text-[#334014] transition hover:bg-[#EAECE0] active:scale-95"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </section>
  );
}

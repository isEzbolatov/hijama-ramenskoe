"use client";

import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle2, Clock, MessageCircle, XCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AmbientOliveBackdrop } from "@/components/AmbientOliveBackdrop";
import { BrandLogo } from "@/components/BrandLogo";
import { ServiceThumb } from "./ServicePicker";

export interface PublicTicketDto {
  cancelToken: string;
  clientName: string;
  contactChannel: "WHATSAPP" | "TELEGRAM" | "PHONE";
  status: "NEW" | "CONFIRMED" | "CANCELLED_BY_CLIENT" | "CANCELLED_BY_MASTER";
  startAtIso: string;
  endAtIso: string;
  canCancel: boolean;
  service: { title: string; durationMinutes: number };
  master: {
    slug: string;
    displayName: string;
    city: string;
    addressNote: string;
    timezone: string;
  };
  whatsappUrl: string;
}

const STATUS_STYLES: Record<PublicTicketDto["status"], { label: string; cls: string; Icon: typeof CheckCircle2 }> = {
  NEW: { label: "Время забронировано · ожидает подтверждения", cls: "bg-[#F5EAE2] text-[#73452A] border-[#E4C9B8]", Icon: Clock },
  CONFIRMED: { label: "Подтверждено мастером", cls: "bg-[#EAF1D6] text-[#2E3E10] border-[#CFE0A8]", Icon: CheckCircle2 },
  CANCELLED_BY_CLIENT: { label: "Отменено вами", cls: "bg-[#EAECE0] text-[#36401E] border-[#26310E]/12", Icon: XCircle },
  CANCELLED_BY_MASTER: { label: "Отменено мастером", cls: "bg-[#FCEEEC] text-[#8E291C] border-[#F0C8C1]", Icon: XCircle }
};

const CHANNEL_LABEL: Record<PublicTicketDto["contactChannel"], string> = {
  WHATSAPP: "WhatsApp",
  TELEGRAM: "Telegram",
  PHONE: "Звонок"
};

function formatTicketTime(startIso: string, timezone: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: timezone,
    weekday: "short",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(startIso));
}

export function BookingTicketClient({ initialTicket }: { initialTicket: PublicTicketDto }) {
  const [ticket, setTicket] = useState<PublicTicketDto>(initialTicket);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const badge = STATUS_STYLES[ticket.status];

  async function handleCancel() {
    setPending(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/public/bookings/${encodeURIComponent(ticket.cancelToken)}/cancel`, {
        method: "POST"
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMsg(json?.error?.message ?? "Не удалось отменить запись");
        return;
      }
      setTicket(json as PublicTicketDto);
      setConfirming(false);
    } catch {
      setErrorMsg("Ошибка сети. Проверьте подключение и попробуйте снова.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-[#F4F5EE]">
      <AmbientOliveBackdrop />

      <main className="relative z-10 mx-auto w-full max-w-[440px] px-4 pb-20 pt-8">
        <div className="mb-4 flex items-center gap-3 px-1">
          <BrandLogo alt={ticket.master.displayName} sizeClass="h-10 w-10" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#1F2612]">{ticket.master.displayName}</p>
            <p className="truncate text-xs text-[#4E553D]">{ticket.master.city}</p>
          </div>
        </div>

        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          className="rounded-[28px] border border-[#26310E]/10 bg-white p-5 shadow-[0_20px_44px_-24px_rgba(31,38,18,0.22)]"
        >
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${badge.cls}`}>
            <badge.Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {badge.label}
          </span>

          <div className="mt-4 flex items-center gap-3.5">
            <ServiceThumb title={ticket.service.title} className="h-14 w-14 rounded-2xl" />
            <div>
              <h1 className="text-xl font-semibold text-[#1F2612]">{ticket.service.title}</h1>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-[#4E553D] tabular-nums">
                <Clock className="h-4 w-4 text-[#334014]" aria-hidden="true" />
                {formatTicketTime(ticket.startAtIso, ticket.master.timezone)}
              </p>
            </div>
          </div>

          <dl className="mt-5 space-y-2.5 rounded-2xl border border-[#26310E]/8 bg-[#F4F5EE] p-4 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-[#4E553D]">Длительность</dt>
              <dd className="font-semibold text-[#1F2612] tabular-nums">{ticket.service.durationMinutes} мин</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#4E553D]">Кабинет</dt>
              <dd className="text-right font-semibold text-[#1F2612]">{ticket.master.displayName} ({ticket.master.city})</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#4E553D]">Ориентир</dt>
              <dd className="text-right font-medium text-[#36401E]">{ticket.master.addressNote}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#4E553D]">Контакт</dt>
              <dd className="font-semibold text-[#1F2612]">{ticket.clientName} · {CHANNEL_LABEL[ticket.contactChannel]}</dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-col gap-2.5">
            <a
              href={ticket.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#334014] px-5 text-sm font-semibold text-white shadow-[0_14px_28px_-12px_rgba(38,49,14,0.45)] transition hover:bg-[#26310E]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Написать мастеру в WhatsApp
            </a>

            {ticket.canCancel && !confirming && (
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="min-h-[46px] w-full cursor-pointer rounded-full border border-[#26310E]/12 bg-[#F4F5EE] px-4 text-sm font-semibold text-[#1F2612] transition hover:bg-[#EAECE0]"
              >
                Отменить запись
              </button>
            )}

            {ticket.canCancel && confirming && (
              <div className="rounded-2xl border border-[#F0C8C1] bg-[#FCEEEC] p-4 text-center">
                <p className="text-xs font-semibold text-[#8E291C]">Освободить это время для других клиентов?</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => setConfirming(false)}
                    className="min-h-[42px] cursor-pointer rounded-full border border-[#26310E]/12 bg-white text-xs font-semibold text-[#1F2612]"
                  >
                    Оставить
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={handleCancel}
                    className="min-h-[42px] cursor-pointer rounded-full bg-[#9E2A1E] text-xs font-semibold text-white disabled:opacity-60"
                  >
                    {pending ? "Отмена..." : "Да, отменить"}
                  </button>
                </div>
              </div>
            )}

            {errorMsg && <p role="alert" className="text-center text-xs font-semibold text-[#9E2A1E]">{errorMsg}</p>}
          </div>

          <p className="mt-4 text-center text-xs text-[#4E553D]">
            Сохраните эту ссылку, чтобы проверить статус или отменить визит.
          </p>

          <Link
            href={`/m/${encodeURIComponent(ticket.master.slug)}`}
            className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-[#334014] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Выбрать другое время
          </Link>
        </motion.section>
      </main>
    </div>
  );
}

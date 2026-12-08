"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Ban, Check, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { isValidCalendarDate, localDateTimeToUtc, utcToLocalInfo } from "@/lib/slot-engine";
import { adminCreateBookingSchema } from "@/lib/validation";
import { adminFetchJson } from "./admin-api";
import type { AdminServiceItem, ContactChannel, QuickActionPreset } from "./admin-types";
import { QuickBlockFields, QuickBookFields } from "./QuickActionFields";

interface QuickActionSheetProps {
  open: boolean;
  preset: QuickActionPreset;
  timezone: string;
  services: AdminServiceItem[];
  onClose: () => void;
}

function parseHhmm(hhmm: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!m) return null;
  const h = Number(m[1]);
  const mins = Number(m[2]);
  return h >= 0 && h <= 23 && mins >= 0 && mins <= 59 ? h * 60 + mins : null;
}

function addOneHour(hhmm: string): string {
  const mins = parseHhmm(hhmm) ?? 720;
  const next = Math.min(23 * 60, mins + 60);
  return `${String(Math.floor(next / 60)).padStart(2, "0")}:${String(next % 60).padStart(2, "0")}`;
}

function QuickActionDialogInner({
  preset,
  timezone,
  services,
  onClose
}: Omit<QuickActionSheetProps, "open">) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const onUnauth = () => router.push("/admin/login");
  const activeServices = useMemo(() => services.filter((s) => s.isActive), [services]);
  const todayStr = useMemo(() => utcToLocalInfo(new Date(), timezone).date, [timezone]);
  const initialHour = preset.hourLabel || "12:00";

  const [mode, setMode] = useState<"book" | "block">(preset.mode);
  const [date, setDate] = useState(preset.date || todayStr);
  const [hourLabel, setHourLabel] = useState(initialHour);
  const [serviceId, setServiceId] = useState(activeServices[0]?.id ?? "");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [contactChannel, setContactChannel] = useState<ContactChannel>("WHATSAPP");
  const [comment, setComment] = useState("");
  const [blockFullDay, setBlockFullDay] = useState(false);
  const [blockEndHour, setBlockEndHour] = useState(() => addOneHour(initialHour));
  const [blockReason, setBlockReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const createBookingMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      adminFetchJson(
        "/api/admin/bookings",
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
        onUnauth
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
      onClose();
    },
    onError: (err: Error) => setFormError(err.message)
  });

  const createBlockMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      adminFetchJson(
        "/api/admin/blocks",
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
        onUnauth
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-blocks"] });
      onClose();
    },
    onError: (err: Error) => setFormError(err.message)
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!isValidCalendarDate(date)) return setFormError("Укажите корректную дату");

    if (mode === "book") {
      const startMins = parseHhmm(hourLabel);
      if (startMins === null) return setFormError("Выберите корректный час");
      const chosenServiceId = serviceId || activeServices[0]?.id || "";
      const parsed = adminCreateBookingSchema.safeParse({
        serviceId: chosenServiceId,
        startAtIso: localDateTimeToUtc(date, startMins, timezone).toISOString(),
        clientName,
        clientPhone,
        contactChannel,
        comment: comment.trim() || undefined
      });
      if (!parsed.success) {
        return setFormError(parsed.error.issues[0]?.message ?? "Проверьте поля формы");
      }
      createBookingMutation.mutate(parsed.data);
      return;
    }

    if (blockFullDay) {
      createBlockMutation.mutate({ fullDay: true, date, reason: blockReason.trim() || undefined });
      return;
    }

    const sMin = parseHhmm(hourLabel);
    const eMin = parseHhmm(blockEndHour);
    if (sMin === null || eMin === null || eMin <= sMin) {
      return setFormError("Время окончания должно быть позже начала");
    }
    createBlockMutation.mutate({
      fullDay: false,
      startAtIso: localDateTimeToUtc(date, sMin, timezone).toISOString(),
      endAtIso: localDateTimeToUtc(date, eMin, timezone).toISOString(),
      reason: blockReason.trim() || undefined
    });
  }

  const busy = createBookingMutation.isPending || createBlockMutation.isPending;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === "book" ? "Быстрая запись клиента" : "Закрыть время"}
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#181F0B]/48 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92dvh] w-full max-w-[460px] overflow-y-auto rounded-t-[30px] bg-white p-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[28px] sm:pb-6">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#D7DACB] sm:hidden" />

        <div className="flex items-center justify-between gap-2">
          <div className="grid flex-1 grid-cols-2 gap-1 rounded-full bg-[#F4F5EE] p-1">
            <button
              type="button"
              aria-pressed={mode === "book"}
              onClick={() => {
                setMode("book");
                setFormError(null);
              }}
              className={`min-h-[38px] cursor-pointer rounded-full text-xs font-semibold transition ${
                mode === "book" ? "bg-[#334014] text-white" : "text-[#4E553D] hover:text-[#1F2612]"
              }`}
            >
              Записать клиента
            </button>
            <button
              type="button"
              aria-pressed={mode === "block"}
              onClick={() => {
                setMode("block");
                setFormError(null);
              }}
              className={`min-h-[38px] cursor-pointer rounded-full text-xs font-semibold transition ${
                mode === "block" ? "bg-[#334014] text-white" : "text-[#4E553D] hover:text-[#1F2612]"
              }`}
            >
              Закрыть время
            </button>
          </div>

          <button
            type="button"
            aria-label="Закрыть окно"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#26310E]/12 bg-[#F4F5EE] text-[#1F2612] hover:bg-[#EAECE0]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {mode === "book" ? (
            <QuickBookFields
              activeServices={activeServices}
              serviceId={serviceId}
              date={date}
              hourLabel={hourLabel}
              clientName={clientName}
              clientPhone={clientPhone}
              contactChannel={contactChannel}
              comment={comment}
              onServiceChange={setServiceId}
              onDateChange={setDate}
              onHourChange={setHourLabel}
              onClientNameChange={setClientName}
              onClientPhoneChange={setClientPhone}
              onChannelChange={setContactChannel}
              onCommentChange={setComment}
            />
          ) : (
            <QuickBlockFields
              blockFullDay={blockFullDay}
              date={date}
              hourLabel={hourLabel}
              blockEndHour={blockEndHour}
              blockReason={blockReason}
              onFullDayChange={setBlockFullDay}
              onDateChange={setDate}
              onStartChange={setHourLabel}
              onEndChange={setBlockEndHour}
              onReasonChange={setBlockReason}
            />
          )}

          {formError && (
            <p role="alert" className="rounded-2xl border border-[#F0C8C1] bg-[#FCEEEC] px-3.5 py-2.5 text-xs font-semibold text-[#8E291C]">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#334014] px-5 text-sm font-semibold text-white shadow-[0_14px_26px_-12px_rgba(38,49,14,0.48)] transition hover:bg-[#26310E] disabled:opacity-50"
          >
            {mode === "book" ? <Check className="h-4 w-4" aria-hidden="true" /> : <Ban className="h-4 w-4" aria-hidden="true" />}
            {busy
              ? "Сохранение..."
              : mode === "book"
              ? `Записать на ${hourLabel}`
              : blockFullDay
              ? "Закрыть весь день"
              : "Закрыть интервал"}
          </button>
        </form>
      </div>
    </div>
  );
}

export function QuickActionSheet(props: QuickActionSheetProps) {
  if (!props.open) return null;
  const presetKey = `${props.preset.mode}-${props.preset.date ?? ""}-${props.preset.hourLabel ?? ""}`;
  return (
    <QuickActionDialogInner
      key={presetKey}
      preset={props.preset}
      timezone={props.timezone}
      services={props.services}
      onClose={props.onClose}
    />
  );
}

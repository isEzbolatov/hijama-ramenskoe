"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Ban, Check, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { isValidCalendarDate, localDateTimeToUtc, utcToLocalInfo, type ScheduleDay } from "@/lib/slot-engine";
import { adminCreateBookingSchema } from "@/lib/validation";
import { adminFetchJson } from "./admin-api";
import type {
  AdminBlockItem,
  AdminBookingItem,
  AdminServiceItem,
  ContactChannel,
  QuickActionPreset
} from "./admin-types";
import { AnimatedModalShell } from "./AnimatedModalShell";
import { addOneHour, getFreeHoursForDate, parseHhmm } from "./quick-action-hours";
import { QuickBlockFields, QuickBookFields } from "./QuickActionFields";

interface QuickActionSheetProps {
  open: boolean;
  preset: QuickActionPreset;
  timezone: string;
  services: AdminServiceItem[];
  onClose: () => void;
}

function QuickActionDialogInner({ preset, timezone, services, onClose }: Omit<QuickActionSheetProps, "open">) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const onUnauth = () => router.push("/admin/login");
  const activeServices = useMemo(() => services.filter((s) => s.isActive), [services]);
  const todayStr = useMemo(() => utcToLocalInfo(new Date(), timezone).date, [timezone]);

  const [mode, setMode] = useState<"book" | "block">(preset.mode);
  const [date, setDate] = useState(preset.date || todayStr);
  const [hourLabel, setHourLabel] = useState(preset.hourLabel || "");
  const [serviceId, setServiceId] = useState(activeServices[0]?.id ?? "");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("+7 ");
  const [contactChannel, setContactChannel] = useState<ContactChannel>("WHATSAPP");
  const [comment, setComment] = useState("");
  const [blockFullDay, setBlockFullDay] = useState(false);
  const [blockStartHour, setBlockStartHour] = useState(preset.hourLabel || "12:00");
  const [blockEndHour, setBlockEndHour] = useState(() => addOneHour(preset.hourLabel || "12:00"));
  const [blockReason, setBlockReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const bookingsQuery = useQuery({
    queryKey: ["admin-bookings"],
    queryFn: () => adminFetchJson<{ bookings: AdminBookingItem[] }>("/api/admin/bookings", undefined, onUnauth)
  });
  const scheduleQuery = useQuery({
    queryKey: ["admin-schedule"],
    refetchOnWindowFocus: false,
    queryFn: () => adminFetchJson<{ schedule: ScheduleDay[] }>("/api/admin/schedule", undefined, onUnauth)
  });
  const blocksQuery = useQuery({
    queryKey: ["admin-blocks"],
    queryFn: () => adminFetchJson<{ blocks: AdminBlockItem[] }>("/api/admin/blocks", undefined, onUnauth)
  });
  const settingsQuery = useQuery({
    queryKey: ["admin-settings"],
    refetchOnWindowFocus: false,
    queryFn: () => adminFetchJson<{ slotStepMinutes?: number }>("/api/admin/settings", undefined, onUnauth)
  });

  const freeBookHours = useMemo(
    () =>
      getFreeHoursForDate({
        date,
        timezone,
        scheduleDays: scheduleQuery.data?.schedule ?? [],
        bookings: bookingsQuery.data?.bookings ?? [],
        blocks: blocksQuery.data?.blocks ?? [],
        stepMinutes: settingsQuery.data?.slotStepMinutes ?? 60
      }),
    [date, timezone, scheduleQuery.data, bookingsQuery.data, blocksQuery.data, settingsQuery.data]
  );

  const selectedBookHour = freeBookHours.includes(hourLabel) ? hourLabel : (freeBookHours[0] ?? "");

  const postMutation = (url: string, invalidateKey: string) => ({
    mutationFn: (payload: Record<string, unknown>) =>
      adminFetchJson(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }, onUnauth),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [invalidateKey] });
      onClose();
    },
    onError: (err: Error) => setFormError(err.message)
  });

  const createBookingMutation = useMutation(postMutation("/api/admin/bookings", "admin-bookings"));
  const createBlockMutation = useMutation(postMutation("/api/admin/blocks", "admin-blocks"));

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!isValidCalendarDate(date)) return setFormError("Укажите корректную дату");

    if (mode === "book") {
      const startMins = parseHhmm(selectedBookHour);
      if (startMins === null) return setFormError("На выбранную дату нет свободных окон");
      const parsed = adminCreateBookingSchema.safeParse({
        serviceId: serviceId || activeServices[0]?.id || "",
        startAtIso: localDateTimeToUtc(date, startMins, timezone).toISOString(),
        clientName,
        clientPhone,
        contactChannel,
        comment: comment.trim() || undefined
      });
      if (!parsed.success) return setFormError(parsed.error.issues[0]?.message ?? "Проверьте поля формы");
      createBookingMutation.mutate(parsed.data);
      return;
    }

    if (blockFullDay) {
      createBlockMutation.mutate({ fullDay: true, date, reason: blockReason.trim() || undefined });
      return;
    }
    const sMin = parseHhmm(blockStartHour);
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
  const noFreeSlots = mode === "book" && !scheduleQuery.isLoading && freeBookHours.length === 0;

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <div className="grid flex-1 grid-cols-2 gap-1 rounded-full bg-[#F4F5EE] p-1">
          {(
            [
              { id: "book", label: "Записать клиента" },
              { id: "block", label: "Закрыть время" }
            ] as const
          ).map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setMode(item.id);
                  setFormError(null);
                }}
                className={`min-h-[38px] cursor-pointer rounded-full text-xs font-semibold transition-all duration-200 ease-out active:scale-[0.97] ${
                  active ? "bg-[#334014] text-white shadow-sm" : "text-[#4E553D] hover:text-[#1F2612]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-label="Закрыть окно"
          onClick={onClose}
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#26310E]/12 bg-[#F4F5EE] text-[#1F2612] transition hover:bg-[#EAECE0] active:scale-95"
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
            hourLabel={selectedBookHour}
            availableHours={freeBookHours}
            hoursEmptyLabel={scheduleQuery.isLoading ? "Загрузка..." : "Нет окон"}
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
            hourLabel={blockStartHour}
            blockEndHour={blockEndHour}
            blockReason={blockReason}
            onFullDayChange={setBlockFullDay}
            onDateChange={setDate}
            onStartChange={setBlockStartHour}
            onEndChange={setBlockEndHour}
            onReasonChange={setBlockReason}
          />
        )}

        {noFreeSlots && !formError && (
          <p className="rounded-2xl border border-[#26310E]/10 bg-[#F4F5EE] px-3.5 py-2.5 text-xs font-medium text-[#4E553D]">
            На эту дату свободных часов нет — выберите другой день.
          </p>
        )}

        {formError && (
          <p role="alert" className="rounded-2xl border border-[#F0C8C1] bg-[#FCEEEC] px-3.5 py-2.5 text-xs font-semibold text-[#8E291C]">
            {formError}
          </p>
        )}

        <motion.button
          type="submit"
          whileTap={{ scale: 0.98 }}
          disabled={busy || noFreeSlots || (mode === "book" && !selectedBookHour)}
          className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#334014] px-5 text-sm font-semibold text-white shadow-[0_14px_26px_-12px_rgba(38,49,14,0.48)] transition-colors hover:bg-[#26310E] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {mode === "book" ? <Check className="h-4 w-4" aria-hidden="true" /> : <Ban className="h-4 w-4" aria-hidden="true" />}
          {busy
            ? "Сохранение..."
            : mode === "book"
            ? selectedBookHour
              ? `Записать на ${selectedBookHour}`
              : "Нет свободных окон"
            : blockFullDay
            ? "Закрыть весь день"
            : "Закрыть интервал"}
        </motion.button>
      </form>
    </>
  );
}

export function QuickActionSheet(props: QuickActionSheetProps) {
  const presetKey = `${props.preset.mode}-${props.preset.date ?? ""}-${props.preset.hourLabel ?? ""}`;
  return (
    <AnimatedModalShell
      open={props.open}
      ariaLabel="Быстрая запись или блокировка времени"
      maxWidthClass="max-w-[460px]"
      onClose={props.onClose}
    >
      <QuickActionDialogInner
        key={presetKey}
        preset={props.preset}
        timezone={props.timezone}
        services={props.services}
        onClose={props.onClose}
      />
    </AnimatedModalShell>
  );
}

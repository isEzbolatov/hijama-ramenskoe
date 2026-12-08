"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Ban, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { isValidCalendarDate, localDateTimeToUtc, utcToLocalInfo } from "@/lib/slot-engine";
import { adminFetchJson } from "./admin-api";
import type { AdminBlockItem } from "./admin-types";

function timeToMinutes(hhmm: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!m) return null;
  const h = Number(m[1]);
  const mins = Number(m[2]);
  return h >= 0 && h <= 23 && mins >= 0 && mins <= 59 ? h * 60 + mins : null;
}

function formatBlockDt(iso: string, timezone: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: timezone,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(iso));
}

export function ManualBlocksCard({ timezone }: { timezone: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [fullDay, setFullDay] = useState(true);
  const [date, setDate] = useState(() => utcToLocalInfo(new Date(), timezone).date);
  const [startTime, setStartTime] = useState("12:00");
  const [endTime, setEndTime] = useState("14:00");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [pendingDeleteIds, setPendingDeleteIds] = useState<Record<string, boolean>>({});
  const onUnauth = () => router.push("/admin/login");

  const blocksQuery = useQuery({
    queryKey: ["admin-blocks"],
    queryFn: () => adminFetchJson<{ blocks: AdminBlockItem[] }>("/api/admin/blocks", undefined, onUnauth)
  });

  const createMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      adminFetchJson<AdminBlockItem>(
        "/api/admin/blocks",
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
        onUnauth
      ),
    onSuccess: () => {
      setFormError(null);
      setReason("");
      setSuccessMsg("Блокировка добавлена");
      queryClient.invalidateQueries({ queryKey: ["admin-blocks"] });
    },
    onError: (err: Error) => {
      setSuccessMsg(null);
      setFormError(err.message);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      adminFetchJson<{ ok: boolean }>(`/api/admin/blocks/${encodeURIComponent(id)}`, { method: "DELETE" }, onUnauth),
    onMutate: (id) => {
      setFormError(null);
      setPendingDeleteIds((prev) => ({ ...prev, [id]: true }));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-blocks"] }),
    onError: (err: Error) => setFormError(err.message),
    onSettled: (_d, _e, id) => {
      setPendingDeleteIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);
    if (!isValidCalendarDate(date)) return setFormError("Укажите корректную дату");
    const cleanReason = reason.trim() || undefined;
    if (fullDay) {
      createMutation.mutate({ fullDay: true, date, reason: cleanReason });
      return;
    }
    const startMin = timeToMinutes(startTime);
    const endMin = timeToMinutes(endTime);
    if (startMin === null || endMin === null || endMin <= startMin) {
      return setFormError("Время окончания должно быть позже начала");
    }
    createMutation.mutate({
      fullDay: false,
      startAtIso: localDateTimeToUtc(date, startMin, timezone).toISOString(),
      endAtIso: localDateTimeToUtc(date, endMin, timezone).toISOString(),
      reason: cleanReason
    });
  }

  const blocks = blocksQuery.data?.blocks ?? [];

  return (
    <section className="space-y-4 rounded-[26px] border border-[#26310E]/10 bg-white p-5 shadow-[0_14px_30px_-22px_rgba(31,38,18,0.18)]">
      <div>
        <h2 className="text-[15px] font-semibold text-[#1F2612]">Быстро закрыть день или перерыв</h2>
        <p className="mt-0.5 text-xs text-[#4E553D]">Закрытое время сразу исчезнет на витрине записи ({timezone}).</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="relative grid grid-cols-2 rounded-full bg-[#F4F5EE] p-1">
          <div aria-hidden="true" className="pointer-events-none absolute inset-1">
            <motion.div
              initial={false}
              animate={{ x: fullDay ? "0%" : "100%" }}
              transition={{ type: "spring", stiffness: 440, damping: 34 }}
              className="h-full w-1/2 rounded-full bg-[#334014]"
            />
          </div>
          {(
            [
              { full: true, label: "Весь день" },
              { full: false, label: "Интервал часов" }
            ] as const
          ).map((item) => {
            const active = fullDay === item.full;
            return (
              <button
                key={item.label}
                type="button"
                aria-pressed={active}
                onClick={() => setFullDay(item.full)}
                className={`relative z-10 min-h-[40px] cursor-pointer rounded-full text-xs font-semibold transition-colors duration-150 active:scale-[0.97] ${
                  active ? "text-white" : "text-[#4E553D] hover:text-[#1F2612]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <label className="block text-xs font-semibold text-[#36401E]">
            Дата
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3 text-xs font-semibold text-[#1F2612] focus:border-[#334014] focus:bg-white focus:outline-none"
            />
          </label>
          {!fullDay && (
            <>
              <label className="block text-xs font-semibold text-[#36401E]">
                С
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3 text-xs font-semibold text-[#1F2612] focus:border-[#334014] focus:bg-white focus:outline-none"
                />
              </label>
              <label className="block text-xs font-semibold text-[#36401E]">
                До
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3 text-xs font-semibold text-[#1F2612] focus:border-[#334014] focus:bg-white focus:outline-none"
                />
              </label>
            </>
          )}
        </div>

        <input
          type="text"
          aria-label="Причина блокировки"
          maxLength={160}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Причина (например: выходной, пятничный намаз, обед)"
          className="min-h-[42px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3.5 text-xs text-[#1F2612] placeholder:text-[#555C44] focus:border-[#334014] focus:bg-white focus:outline-none"
        />

        {formError && <p role="alert" className="text-xs font-semibold text-[#8E291C]">{formError}</p>}
        {successMsg && <p className="text-xs font-semibold text-[#2E3E10]">{successMsg}</p>}

        <button
          type="submit"
          disabled={createMutation.isPending}
          className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#334014] px-5 text-xs font-semibold text-white transition hover:bg-[#26310E] disabled:opacity-50"
        >
          <Ban className="h-3.5 w-3.5" aria-hidden="true" />
          {createMutation.isPending ? "Сохранение..." : "Закрыть для записи"}
        </button>
      </form>

      <div className="space-y-2 border-t border-[#26310E]/10 pt-4">
        <p className="text-xs font-semibold text-[#36401E]">Активные блокировки и перерывы</p>
        {blocksQuery.isLoading && <div className="h-12 animate-pulse rounded-2xl bg-[#F4F5EE]" />}
        {blocksQuery.isError && <p className="text-xs font-semibold text-[#8E291C]">{blocksQuery.error.message}</p>}
        {!blocksQuery.isLoading && !blocksQuery.isError && blocks.length === 0 && (
          <p className="text-xs text-[#4E553D]">Ручных блокировок пока нет.</p>
        )}
        {blocks.map((b) => (
          <div
            key={b.id}
            className="branja-hatch flex items-center justify-between gap-3 rounded-2xl border border-[#26310E]/10 px-3.5 py-2.5 text-xs"
          >
            <div className="min-w-0">
              <p className="font-semibold text-[#1F2612] tabular-nums">
                {formatBlockDt(b.startAtIso, timezone)} — {formatBlockDt(b.endAtIso, timezone)}
              </p>
              {b.reason && <p className="mt-0.5 truncate text-[#4E553D]">{b.reason}</p>}
            </div>
            <button
              type="button"
              disabled={Boolean(pendingDeleteIds[b.id])}
              onClick={() => deleteMutation.mutate(b.id)}
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#26310E]/12 bg-white px-3.5 text-xs font-semibold text-[#8E291C] transition hover:bg-[#FCEEEC] disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Снять
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

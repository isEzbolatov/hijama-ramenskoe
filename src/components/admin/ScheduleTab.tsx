"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ScheduleDay } from "@/lib/slot-engine";
import { weeklyScheduleSchema } from "@/lib/validation";
import { adminFetchJson } from "./admin-api";
import { ManualBlocksCard } from "./ManualBlocksCard";

const DAY_NAMES: Record<number, string> = {
  1: "Понедельник", 2: "Вторник", 3: "Среда", 4: "Четверг", 5: "Пятница", 6: "Суббота", 7: "Воскресенье"
};

function defaultDay(dayOfWeek: number): ScheduleDay {
  return { dayOfWeek, isWorking: dayOfWeek !== 7, startMinutes: 600, endMinutes: 1200, breakStartMinutes: null, breakEndMinutes: null };
}

function normalizeWeek(raw: ScheduleDay[] | undefined): ScheduleDay[] {
  const byDow = new Map((raw ?? []).map((d) => [d.dayOfWeek, d]));
  return [1, 2, 3, 4, 5, 6, 7].map((dow) => byDow.get(dow) ?? defaultDay(dow));
}

function minutesToTime(mins: number): string {
  const c = mins >= 1440 ? 1439 : Math.max(0, mins);
  return `${String(Math.floor(c / 60)).padStart(2, "0")}:${String(c % 60).padStart(2, "0")}`;
}

function timeToMinutes(hhmm: string, fallback: number): number {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm);
  return m ? Number(m[1]) * 60 + Number(m[2]) : fallback;
}

export function ScheduleTab({ timezone }: { timezone: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<ScheduleDay[] | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const onUnauth = () => router.push("/admin/login");

  const scheduleQuery = useQuery({
    queryKey: ["admin-schedule"],
    refetchOnWindowFocus: false,
    queryFn: () => adminFetchJson<{ schedule: ScheduleDay[] }>("/api/admin/schedule", undefined, onUnauth)
  });

  useEffect(() => {
    if (scheduleQuery.data && !dirty) setDraft(normalizeWeek(scheduleQuery.data.schedule));
  }, [scheduleQuery.data, dirty]);

  const saveMutation = useMutation({
    mutationFn: (days: ScheduleDay[]) =>
      adminFetchJson<{ schedule: ScheduleDay[] }>(
        "/api/admin/schedule",
        { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(days) },
        onUnauth
      ),
    onSuccess: (data) => {
      setSaveError(null);
      setSavedMsg("График сохранён");
      setDirty(false);
      setDraft(normalizeWeek(data.schedule));
      queryClient.setQueryData(["admin-schedule"], data);
      queryClient.invalidateQueries({ queryKey: ["admin-schedule"] });
    },
    onError: (err: Error) => {
      setSavedMsg(null);
      setSaveError(err.message);
    }
  });

  function updateDay(dayOfWeek: number, patch: Partial<ScheduleDay>) {
    setDirty(true);
    setSaveError(null);
    setSavedMsg(null);
    setDraft((prev) => (prev ?? normalizeWeek(undefined)).map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, ...patch } : d)));
  }

  function toggleBreak(day: ScheduleDay, enabled: boolean) {
    if (!enabled) return updateDay(day.dayOfWeek, { breakStartMinutes: null, breakEndMinutes: null });
    const start = Math.max(day.startMinutes, Math.min(780, day.endMinutes - 60));
    const end = Math.min(day.endMinutes, start + 60);
    if (end > start) return updateDay(day.dayOfWeek, { breakStartMinutes: start, breakEndMinutes: end });
    const mid = Math.floor((day.startMinutes + day.endMinutes) / 2);
    updateDay(day.dayOfWeek, { breakStartMinutes: day.startMinutes, breakEndMinutes: Math.max(day.startMinutes + 1, mid) });
  }

  function handleSave() {
    if (!draft) return;
    setSaveError(null);
    setSavedMsg(null);
    const parsed = weeklyScheduleSchema.safeParse(draft);
    if (!parsed.success) return setSaveError(parsed.error.issues[0]?.message ?? "Проверьте время работы и перерывов");
    saveMutation.mutate(parsed.data);
  }

  const days = draft ?? normalizeWeek(scheduleQuery.data?.schedule);

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1fr_1.15fr]">
      <ManualBlocksCard timezone={timezone} />

      <section className="space-y-4 rounded-[26px] border border-[#26310E]/10 bg-white p-5 shadow-[0_14px_30px_-22px_rgba(31,38,18,0.18)]">
        <div>
          <h2 className="text-[15px] font-semibold text-[#1F2612]">Недельный график</h2>
          <p className="mt-0.5 text-xs text-[#4E553D]">Рабочие дни, часы приёма и постоянный перерыв ({timezone}).</p>
        </div>

        {scheduleQuery.isLoading && <div className="h-40 animate-pulse rounded-2xl bg-[#F4F5EE]" />}
        {scheduleQuery.isError && <p className="text-xs font-semibold text-[#8E291C]">{scheduleQuery.error.message}</p>}

        {!scheduleQuery.isLoading && !scheduleQuery.isError && (
          <div className="space-y-2.5">
            {days.map((d) => {
              const hasBreak = d.breakStartMinutes !== null && d.breakEndMinutes !== null;
              return (
                <div
                  key={d.dayOfWeek}
                  className={`space-y-2.5 rounded-2xl border border-[#26310E]/10 p-3.5 ${
                    d.isWorking ? "bg-[#F4F5EE]" : "branja-hatch"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#1F2612]">{DAY_NAMES[d.dayOfWeek]}</span>
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#36401E]">
                      <input
                        type="checkbox"
                        checked={d.isWorking}
                        onChange={(e) => updateDay(d.dayOfWeek, { isWorking: e.target.checked })}
                        className="h-4 w-4 accent-[#334014]"
                      />
                      Рабочий
                    </label>
                  </div>

                  {d.isWorking && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <label className="text-xs font-medium text-[#4E553D]">
                          Начало
                          <input
                            type="time"
                            value={minutesToTime(d.startMinutes)}
                            onChange={(e) => updateDay(d.dayOfWeek, { startMinutes: timeToMinutes(e.target.value, d.startMinutes) })}
                            className="mt-1 min-h-[38px] w-full rounded-xl border border-[#26310E]/14 bg-white px-2.5 text-xs font-semibold text-[#1F2612]"
                          />
                        </label>
                        <label className="text-xs font-medium text-[#4E553D]">
                          Конец {d.endMinutes === 1440 ? "(24:00)" : ""}
                          <input
                            type="time"
                            value={minutesToTime(d.endMinutes)}
                            onChange={(e) => updateDay(d.dayOfWeek, { endMinutes: timeToMinutes(e.target.value, d.endMinutes) })}
                            className="mt-1 min-h-[38px] w-full rounded-xl border border-[#26310E]/14 bg-white px-2.5 text-xs font-semibold text-[#1F2612]"
                          />
                        </label>
                      </div>

                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#36401E]">
                        <input
                          type="checkbox"
                          checked={hasBreak}
                          onChange={(e) => toggleBreak(d, e.target.checked)}
                          className="h-4 w-4 accent-[#334014]"
                        />
                        Перерыв
                      </label>

                      {hasBreak && (
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="time"
                            aria-label={`${DAY_NAMES[d.dayOfWeek]} начало перерыва`}
                            value={minutesToTime(d.breakStartMinutes ?? 780)}
                            onChange={(e) => updateDay(d.dayOfWeek, { breakStartMinutes: timeToMinutes(e.target.value, d.breakStartMinutes ?? 780) })}
                            className="min-h-[38px] w-full rounded-xl border border-[#26310E]/14 bg-white px-2.5 text-xs font-semibold text-[#1F2612]"
                          />
                          <input
                            type="time"
                            aria-label={`${DAY_NAMES[d.dayOfWeek]} конец перерыва`}
                            value={minutesToTime(d.breakEndMinutes ?? 840)}
                            onChange={(e) => updateDay(d.dayOfWeek, { breakEndMinutes: timeToMinutes(e.target.value, d.breakEndMinutes ?? 840) })}
                            className="min-h-[38px] w-full rounded-xl border border-[#26310E]/14 bg-white px-2.5 text-xs font-semibold text-[#1F2612]"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {saveError && <p role="alert" className="text-xs font-semibold text-[#8E291C]">{saveError}</p>}
        {savedMsg && <p className="text-xs font-semibold text-[#2E3E10]">{savedMsg}</p>}

        <button
          type="button"
          disabled={saveMutation.isPending || scheduleQuery.isLoading || scheduleQuery.isError}
          onClick={handleSave}
          className="min-h-[48px] w-full cursor-pointer rounded-full bg-[#334014] px-5 text-xs font-semibold text-white transition hover:bg-[#26310E] disabled:opacity-50"
        >
          {saveMutation.isPending ? "Сохранение..." : "Сохранить график"}
        </button>
      </section>
    </div>
  );
}

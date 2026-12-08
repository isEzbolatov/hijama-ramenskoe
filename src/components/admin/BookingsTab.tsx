"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { addCalendarDays, utcToLocalInfo, type ScheduleDay } from "@/lib/slot-engine";
import { adminFetchJson } from "./admin-api";
import type {
  AdminBlockItem,
  AdminBookingItem,
  AdminMasterHeader,
  QuickActionPreset
} from "./admin-types";
import { BookingsDayList } from "./BookingsDayList";
import { BookingsDesktopHeader } from "./BookingsDesktopHeader";
import { BookingsMobileHeader } from "./BookingsMobileHeader";
import { ClientDetailPanel } from "./ClientDetailPanel";
import { buildDayTimeline } from "./day-timeline";

interface BookingsTabProps {
  master: AdminMasterHeader;
  mobileSheetOpen: boolean;
  onMobileSheetOpenChange: (open: boolean) => void;
  onQuickAction: (preset: QuickActionPreset) => void;
}

function getWeekMonday(dateStr: string): string {
  const dow = new Date(`${dateStr}T12:00:00Z`).getUTCDay();
  const isoDow = dow === 0 ? 7 : dow;
  return addCalendarDays(dateStr, -(isoDow - 1));
}

export function BookingsTab({ master, mobileSheetOpen, onMobileSheetOpenChange, onQuickAction }: BookingsTabProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const onUnauth = () => router.push("/admin/login");
  const todayStr = useMemo(() => utcToLocalInfo(new Date(), master.timezone).date, [master.timezone]);

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [weekStart, setWeekStart] = useState(() => getWeekMonday(todayStr));
  const [viewMode, setViewMode] = useState<"hours" | "list">("hours");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingIds, setPendingIds] = useState<Record<string, boolean>>({});
  const [pendingBlockIds, setPendingBlockIds] = useState<Record<string, boolean>>({});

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

  const statusMutation = useMutation({
    mutationFn: (vars: { id: string; status: "CONFIRMED" | "CANCELLED_BY_MASTER" }) =>
      adminFetchJson(
        `/api/admin/bookings/${encodeURIComponent(vars.id)}`,
        { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: vars.status }) },
        onUnauth
      ),
    onMutate: (vars) => {
      setActionError(null);
      setPendingIds((prev) => ({ ...prev, [vars.id]: true }));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-bookings"] }),
    onError: (err: Error) => {
      queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
      setActionError(err.message);
    },
    onSettled: (_d, _e, vars) => {
      setPendingIds((prev) => {
        const next = { ...prev };
        delete next[vars.id];
        return next;
      });
    }
  });

  const deleteBlockMutation = useMutation({
    mutationFn: (id: string) =>
      adminFetchJson<{ ok: boolean }>(`/api/admin/blocks/${encodeURIComponent(id)}`, { method: "DELETE" }, onUnauth),
    onMutate: (id) => {
      setActionError(null);
      setPendingBlockIds((prev) => ({ ...prev, [id]: true }));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-blocks"] }),
    onError: (err: Error) => setActionError(err.message),
    onSettled: (_d, _e, id) => {
      setPendingBlockIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  });

  const allBookings = useMemo(() => bookingsQuery.data?.bookings ?? [], [bookingsQuery.data]);
  const scheduleDays = useMemo(() => scheduleQuery.data?.schedule ?? [], [scheduleQuery.data]);
  const allBlocks = useMemo(() => blocksQuery.data?.blocks ?? [], [blocksQuery.data]);

  const bookingDatesSet = useMemo(() => {
    const set = new Set<string>();
    for (const b of allBookings) {
      if (b.status === "NEW" || b.status === "CONFIRMED") {
        set.add(utcToLocalInfo(new Date(b.startAtIso), master.timezone).date);
      }
    }
    return set;
  }, [allBookings, master.timezone]);

  const offWeekdaysSet = useMemo(() => {
    const set = new Set<number>();
    for (const d of scheduleDays) {
      if (!d.isWorking) set.add(d.dayOfWeek);
    }
    return set;
  }, [scheduleDays]);

  const dayTimeline = useMemo(
    () =>
      buildDayTimeline({
        dateStr: selectedDate,
        timezone: master.timezone,
        scheduleDays,
        bookings: allBookings,
        blocks: allBlocks
      }),
    [selectedDate, master.timezone, scheduleDays, allBookings, allBlocks]
  );

  const dayActiveCount = dayTimeline.rows.filter((r) => r.kind === "booking").length;
  const newTotalCount = allBookings.filter((b) => b.status === "NEW").length;

  const effectiveMode: "hours" | "list" = searchQuery.trim() || statusFilter ? "list" : viewMode;
  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allBookings.filter((b) => {
      if (statusFilter && b.status !== statusFilter) return false;
      if (q) {
        return (
          b.clientName.toLowerCase().includes(q) ||
          b.clientPhone.toLowerCase().includes(q) ||
          b.service.title.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allBookings, searchQuery, statusFilter]);

  const activeBooking = useMemo(() => {
    if (selectedBookingId) {
      const exact = allBookings.find((b) => b.id === selectedBookingId);
      if (exact) return exact;
    }
    const dayFirst = dayTimeline.rows.find((r) => r.kind === "booking");
    if (dayFirst && dayFirst.kind === "booking") return dayFirst.booking;
    return allBookings[0] ?? null;
  }, [allBookings, selectedBookingId, dayTimeline.rows]);

  const isMobileDialogOpen = mobileSheetOpen && Boolean(activeBooking);

  useEffect(() => {
    if (mobileSheetOpen && !activeBooking) {
      onMobileSheetOpenChange(false);
    }
  }, [mobileSheetOpen, activeBooking, onMobileSheetOpenChange]);

  useEffect(() => {
    if (!isMobileDialogOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onMobileSheetOpenChange(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isMobileDialogOpen, onMobileSheetOpenChange]);

  function handleSelectDate(d: string) {
    setSelectedDate(d);
    setViewMode("hours");
  }

  function shiftWeek(delta: number) {
    setWeekStart(addCalendarDays(weekStart, delta));
    setSelectedDate(addCalendarDays(selectedDate, delta));
  }

  return (
    <div className="space-y-4">
      <BookingsMobileHeader
        displayName={master.displayName}
        city={master.city}
        slug={master.slug}
        todayStr={todayStr}
        selectedDate={selectedDate}
        weekStartDate={weekStart}
        bookingDatesSet={bookingDatesSet}
        offWeekdaysSet={offWeekdaysSet}
        dayActiveCount={dayActiveCount}
        newTotalCount={newTotalCount}
        freeHoursCount={dayTimeline.freeCount}
        onSelectDate={handleSelectDate}
        onShiftWeek={shiftWeek}
      />

      <BookingsDesktopHeader
        selectedDate={selectedDate}
        weekStart={weekStart}
        bookingDatesSet={bookingDatesSet}
        dayActiveCount={dayActiveCount}
        newTotalCount={newTotalCount}
        freeHoursCount={dayTimeline.freeCount}
        onSelectDate={handleSelectDate}
        onShiftWeek={shiftWeek}
      />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-[180px] flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4E553D]" aria-hidden="true" />
              <input
                type="search"
                aria-label="Поиск клиента по имени или телефону"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск по имени или телефону..."
                className="min-h-[42px] w-full rounded-full border border-[#26310E]/12 bg-white pl-10 pr-4 text-xs font-medium text-[#1F2612] placeholder:text-[#555C44] focus:border-[#334014] focus:outline-none"
              />
            </label>

            <div className="inline-flex rounded-full border border-[#26310E]/10 bg-[#EAECE0] p-1">
              <button
                type="button"
                aria-pressed={effectiveMode === "hours"}
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("");
                  setViewMode("hours");
                }}
                className={`min-h-[34px] cursor-pointer rounded-full px-3 text-xs font-semibold transition ${
                  effectiveMode === "hours" ? "bg-[#334014] text-white" : "text-[#4E553D]"
                }`}
              >
                Часы
              </button>
              <button
                type="button"
                aria-pressed={effectiveMode === "list"}
                onClick={() => setViewMode("list")}
                className={`min-h-[34px] cursor-pointer rounded-full px-3 text-xs font-semibold transition ${
                  effectiveMode === "list" ? "bg-[#334014] text-white" : "text-[#4E553D]"
                }`}
              >
                Список
              </button>
            </div>
          </div>

          {effectiveMode === "list" && (
            <div className="flex flex-wrap gap-1.5">
              {[
                { value: "", label: "Все" },
                { value: "NEW", label: "Новые" },
                { value: "CONFIRMED", label: "Подтверждены" },
                { value: "CANCELLED_BY_CLIENT", label: "Отм. клиент" },
                { value: "CANCELLED_BY_MASTER", label: "Отм. мастер" }
              ].map((st) => (
                <button
                  key={st.value || "ALL"}
                  type="button"
                  aria-pressed={statusFilter === st.value}
                  onClick={() => setStatusFilter(st.value)}
                  className={`min-h-[36px] cursor-pointer rounded-full border px-3 text-xs font-semibold transition ${
                    statusFilter === st.value
                      ? "border-[#334014] bg-[#334014] text-white"
                      : "border-[#26310E]/10 bg-white text-[#4E553D] hover:bg-[#EAECE0]"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          )}

          {actionError && (
            <div role="alert" className="rounded-2xl border border-[#F0C8C1] bg-[#FCEEEC] px-4 py-3 text-xs font-semibold text-[#8E291C]">
              {actionError}
            </div>
          )}

          {bookingsQuery.isLoading && <div className="h-44 animate-pulse rounded-[24px] bg-white/80" />}
          {bookingsQuery.isError && (
            <div className="rounded-2xl border border-[#F0C8C1] bg-[#FCEEEC] p-4 text-xs font-semibold text-[#8E291C]">
              {bookingsQuery.error.message}
            </div>
          )}

          {!bookingsQuery.isLoading && !bookingsQuery.isError && (
            <BookingsDayList
              mode={effectiveMode}
              selectedDate={selectedDate}
              timezone={master.timezone}
              timelineRows={dayTimeline.rows}
              isWorkingDay={dayTimeline.isWorkingDay}
              filteredList={filteredList}
              selectedBookingId={activeBooking?.id ?? null}
              pendingBookingIds={pendingIds}
              pendingBlockIds={pendingBlockIds}
              onSelectBooking={(b) => {
                setSelectedBookingId(b.id);
                onMobileSheetOpenChange(true);
              }}
              onConfirm={(id) => statusMutation.mutate({ id, status: "CONFIRMED" })}
              onRemoveBlock={(id) => deleteBlockMutation.mutate(id)}
              onQuickAction={onQuickAction}
            />
          )}
        </div>

        <aside className="sticky top-5 hidden rounded-[26px] border border-[#26310E]/10 bg-white p-5 shadow-[0_14px_30px_-22px_rgba(31,38,18,0.18)] lg:block">
          {activeBooking ? (
            <ClientDetailPanel
              booking={activeBooking}
              allBookings={allBookings}
              timezone={master.timezone}
              isPending={Boolean(pendingIds[activeBooking.id])}
              onConfirm={(id) => statusMutation.mutate({ id, status: "CONFIRMED" })}
              onCancel={(id) => statusMutation.mutate({ id, status: "CANCELLED_BY_MASTER" })}
            />
          ) : (
            <p className="py-8 text-center text-xs text-[#4E553D]">
              Нажмите на любую запись в расписании, чтобы открыть карточку клиента и историю визитов.
            </p>
          )}
        </aside>
      </div>

      {isMobileDialogOpen && activeBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Карточка клиента"
          className="fixed inset-0 z-[60] flex items-end justify-center bg-[#181F0B]/48 backdrop-blur-[2px] sm:items-center sm:p-4 lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) onMobileSheetOpenChange(false);
          }}
        >
          <div className="max-h-[88dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[30px] bg-white p-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[28px] sm:pb-6">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#D7DACB] sm:hidden" />
            <ClientDetailPanel
              booking={activeBooking}
              allBookings={allBookings}
              timezone={master.timezone}
              isPending={Boolean(pendingIds[activeBooking.id])}
              onConfirm={(id) => statusMutation.mutate({ id, status: "CONFIRMED" })}
              onCancel={(id) => statusMutation.mutate({ id, status: "CANCELLED_BY_MASTER" })}
              onClose={() => onMobileSheetOpenChange(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

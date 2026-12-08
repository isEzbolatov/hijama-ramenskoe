"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { addCalendarDays, utcToLocalInfo, type ScheduleDay } from "@/lib/slot-engine";
import { adminFetchJson } from "./admin-api";
import {
  buildVisitOrdinalMap,
  type AdminBlockItem,
  type AdminBookingItem
} from "./admin-types";
import { buildDayTimeline } from "./day-timeline";

function getWeekMonday(dateStr: string): string {
  const dow = new Date(`${dateStr}T12:00:00Z`).getUTCDay();
  const isoDow = dow === 0 ? 7 : dow;
  return addCalendarDays(dateStr, -(isoDow - 1));
}

export function useBookingsController(timezone: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const onUnauth = () => router.push("/admin/login");
  const todayStr = useMemo(() => utcToLocalInfo(new Date(), timezone).date, [timezone]);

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

  const settingsQuery = useQuery({
    queryKey: ["admin-settings"],
    refetchOnWindowFocus: false,
    queryFn: () => adminFetchJson<{ slotStepMinutes?: number }>("/api/admin/settings", undefined, onUnauth)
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
  const stepMinutes = settingsQuery.data?.slotStepMinutes ?? 60;

  const visitOrdinalMap = useMemo(() => buildVisitOrdinalMap(allBookings), [allBookings]);

  const newBookingsList = useMemo(
    () =>
      allBookings
        .filter((b) => b.status === "NEW")
        .sort((a, b) => new Date(a.startAtIso).getTime() - new Date(b.startAtIso).getTime()),
    [allBookings]
  );

  const bookingDatesSet = useMemo(() => {
    const set = new Set<string>();
    for (const b of allBookings) {
      if (b.status === "NEW" || b.status === "CONFIRMED") {
        set.add(utcToLocalInfo(new Date(b.startAtIso), timezone).date);
      }
    }
    return set;
  }, [allBookings, timezone]);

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
        timezone,
        scheduleDays,
        bookings: allBookings,
        blocks: allBlocks,
        stepMinutes
      }),
    [selectedDate, timezone, scheduleDays, allBookings, allBlocks, stepMinutes]
  );

  const freeHours = useMemo(
    () => dayTimeline.rows.filter((r) => r.kind === "free").map((r) => r.hourLabel),
    [dayTimeline.rows]
  );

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

  const activeBooking = useMemo(
    () => (selectedBookingId ? allBookings.find((b) => b.id === selectedBookingId) ?? null : null),
    [allBookings, selectedBookingId]
  );

  function handleSelectDate(d: string) {
    setSearchQuery("");
    setStatusFilter("");
    setSelectedDate(d);
    setWeekStart(getWeekMonday(d));
    setViewMode("hours");
  }

  function shiftWeek(delta: number) {
    handleSelectDate(addCalendarDays(selectedDate, delta));
  }

  return {
    todayStr,
    selectedDate,
    weekStart,
    effectiveMode,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    setViewMode,
    actionError,
    bookingsQuery,
    allBookings,
    newBookingsList,
    bookingDatesSet,
    offWeekdaysSet,
    dayTimeline,
    freeHours,
    visitOrdinalMap,
    filteredList,
    activeBooking,
    setSelectedBookingId,
    pendingIds,
    pendingBlockIds,
    confirmBooking: (id: string) => statusMutation.mutate({ id, status: "CONFIRMED" }),
    cancelBooking: (id: string) => statusMutation.mutate({ id, status: "CANCELLED_BY_MASTER" }),
    removeBlock: (id: string) => deleteBlockMutation.mutate(id),
    handleSelectDate,
    shiftWeek
  };
}

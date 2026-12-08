"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Search } from "lucide-react";
import { useEffect } from "react";
import type { AdminBookingItem, AdminMasterHeader, QuickActionPreset } from "./admin-types";
import { AnimatedModalShell } from "./AnimatedModalShell";
import { BookingsAttentionCard } from "./BookingsAttentionCard";
import { BookingsDayList } from "./BookingsDayList";
import { BookingsDesktopHeader } from "./BookingsDesktopHeader";
import { BookingsMiniCalendar } from "./BookingsMiniCalendar";
import { BookingsMobileHeader } from "./BookingsMobileHeader";
import { ClientDetailPanel } from "./ClientDetailPanel";
import { useBookingsController } from "./useBookingsController";

interface BookingsTabProps {
  master: AdminMasterHeader;
  mobileSheetOpen: boolean;
  onMobileSheetOpenChange: (open: boolean) => void;
  onQuickAction: (preset: QuickActionPreset) => void;
}

const STATUS_CHIPS = [
  { value: "", label: "Все" }, { value: "NEW", label: "Новые" },
  { value: "CONFIRMED", label: "Подтверждены" },
  { value: "CANCELLED_BY_CLIENT", label: "Отм. клиент" },
  { value: "CANCELLED_BY_MASTER", label: "Отм. мастер" }
];

export function BookingsTab({ master, mobileSheetOpen, onMobileSheetOpenChange, onQuickAction }: BookingsTabProps) {
  const ctrl = useBookingsController(master.timezone);
  const dayActiveCount = ctrl.dayTimeline.rows.filter((r) => r.kind === "booking").length;
  const isDetailModalOpen = mobileSheetOpen && Boolean(ctrl.activeBooking);

  useEffect(() => {
    if (mobileSheetOpen && !ctrl.activeBooking) onMobileSheetOpenChange(false);
  }, [mobileSheetOpen, ctrl.activeBooking, onMobileSheetOpenChange]);

  const openClientModal = (b: AdminBookingItem) => {
    ctrl.setSelectedBookingId(b.id);
    onMobileSheetOpenChange(true);
  };

  return (
    <div className="space-y-4">
      <div className="enter-hero">
        <BookingsMobileHeader
          displayName={master.displayName}
          city={master.city}
          slug={master.slug}
          todayStr={ctrl.todayStr}
          selectedDate={ctrl.selectedDate}
          weekStartDate={ctrl.weekStart}
          bookingDatesSet={ctrl.bookingDatesSet}
          offWeekdaysSet={ctrl.offWeekdaysSet}
          dayActiveCount={dayActiveCount}
          newTotalCount={ctrl.newBookingsList.length}
          freeHoursCount={ctrl.dayTimeline.freeCount}
          onSelectDate={ctrl.handleSelectDate}
          onShiftWeek={ctrl.shiftWeek}
        />

        <BookingsDesktopHeader
          selectedDate={ctrl.selectedDate}
          weekStart={ctrl.weekStart}
          bookingDatesSet={ctrl.bookingDatesSet}
          dayActiveCount={dayActiveCount}
          newTotalCount={ctrl.newBookingsList.length}
          freeHoursCount={ctrl.dayTimeline.freeCount}
          onSelectDate={ctrl.handleSelectDate}
          onShiftWeek={ctrl.shiftWeek}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1fr_296px]">
        <div className="@container min-w-0 space-y-3.5">
          <AnimatePresence initial={false}>
            {ctrl.effectiveMode === "hours" && ctrl.newBookingsList.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                <div className="enter-rise enter-d1">
                  <BookingsAttentionCard
                    newBookings={ctrl.newBookingsList}
                    selectedDate={ctrl.selectedDate}
                    timezone={master.timezone}
                    pendingIds={ctrl.pendingIds}
                    onSelectBooking={openClientModal}
                    onConfirm={ctrl.confirmBooking}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="enter-rise enter-d2 flex flex-wrap items-center gap-2">
            <label className="relative min-w-[180px] flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4E553D]" aria-hidden="true" />
              <input
                type="search"
                aria-label="Поиск клиента по имени, телефону или процедуре"
                value={ctrl.searchQuery}
                onChange={(e) => ctrl.setSearchQuery(e.target.value)}
                placeholder="Поиск по имени, телефону или процедуре..."
                className="min-h-[42px] w-full rounded-full border border-[#26310E]/12 bg-white pl-10 pr-4 text-xs font-medium text-[#1F2612] placeholder:text-[#555C44] transition focus:border-[#334014] focus:outline-none"
              />
            </label>

            <div className="relative grid grid-cols-2 rounded-full border border-[#26310E]/10 bg-[#EAECE0] p-1">
              <div aria-hidden="true" className="pointer-events-none absolute inset-1">
                <motion.div
                  initial={false}
                  animate={{ x: ctrl.effectiveMode === "hours" ? "0%" : "100%" }}
                  transition={{ type: "spring", stiffness: 440, damping: 34 }}
                  className="h-full w-1/2 rounded-full bg-[#334014]"
                />
              </div>
              {(
                [
                  { id: "hours", label: "На день" },
                  { id: "list", label: "Все записи" }
                ] as const
              ).map((tab) => {
                const active = ctrl.effectiveMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      if (tab.id === "hours") {
                        ctrl.setSearchQuery("");
                        ctrl.setStatusFilter("");
                      }
                      ctrl.setViewMode(tab.id);
                    }}
                    className={`relative z-10 min-h-[34px] cursor-pointer whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-colors duration-150 active:scale-[0.96] ${
                      active ? "text-white" : "text-[#4E553D] hover:text-[#1F2612]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence>
            {ctrl.effectiveMode === "list" && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="flex flex-wrap gap-1.5"
              >
                {STATUS_CHIPS.map((st) => (
                  <button
                    key={st.value || "ALL"}
                    type="button"
                    aria-pressed={ctrl.statusFilter === st.value}
                    onClick={() => ctrl.setStatusFilter(st.value)}
                    className={`min-h-[36px] cursor-pointer rounded-full border px-3 text-xs font-semibold transition active:scale-[0.96] ${
                      ctrl.statusFilter === st.value
                        ? "border-[#334014] bg-[#334014] text-white"
                        : "border-[#26310E]/10 bg-white text-[#4E553D] hover:bg-[#EAECE0]"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {ctrl.actionError && (
            <div role="alert" className="rounded-2xl border border-[#F0C8C1] bg-[#FCEEEC] px-4 py-3 text-xs font-semibold text-[#8E291C]">
              {ctrl.actionError}
            </div>
          )}

          {ctrl.bookingsQuery.isLoading && <div className="h-44 animate-pulse rounded-[24px] bg-white/80" />}
          {ctrl.bookingsQuery.isError && (
            <div className="rounded-2xl border border-[#F0C8C1] bg-[#FCEEEC] p-4 text-xs font-semibold text-[#8E291C]">
              {ctrl.bookingsQuery.error.message}
            </div>
          )}

          {!ctrl.bookingsQuery.isLoading && !ctrl.bookingsQuery.isError && (
            <div className="enter-rise enter-d3">
              <BookingsDayList
                mode={ctrl.effectiveMode}
                selectedDate={ctrl.selectedDate}
                timezone={master.timezone}
                timelineRows={ctrl.dayTimeline.rows}
                freeHours={ctrl.freeHours}
                isWorkingDay={ctrl.dayTimeline.isWorkingDay}
                filteredList={ctrl.filteredList}
                visitOrdinalMap={ctrl.visitOrdinalMap}
                selectedBookingId={ctrl.activeBooking?.id ?? null}
                pendingBookingIds={ctrl.pendingIds}
                pendingBlockIds={ctrl.pendingBlockIds}
                onSelectBooking={openClientModal}
                onConfirm={ctrl.confirmBooking}
                onRemoveBlock={ctrl.removeBlock}
                onQuickAction={onQuickAction}
              />
            </div>
          )}
        </div>

        <aside className="enter-rise enter-d2 sticky top-5 hidden lg:block">
          <BookingsMiniCalendar
            selectedDate={ctrl.selectedDate}
            todayStr={ctrl.todayStr}
            bookingDatesSet={ctrl.bookingDatesSet}
            offWeekdaysSet={ctrl.offWeekdaysSet}
            freeHours={ctrl.freeHours}
            isWorkingDay={ctrl.dayTimeline.isWorkingDay}
            onSelectDate={ctrl.handleSelectDate}
            onQuickAction={onQuickAction}
          />
        </aside>
      </div>

      <AnimatedModalShell
        open={isDetailModalOpen}
        ariaLabel="Карточка клиента"
        maxWidthClass="max-w-[480px]"
        onClose={() => onMobileSheetOpenChange(false)}
      >
        {ctrl.activeBooking && (
          <ClientDetailPanel
            booking={ctrl.activeBooking}
            allBookings={ctrl.allBookings}
            timezone={master.timezone}
            isPending={Boolean(ctrl.pendingIds[ctrl.activeBooking.id])}
            onConfirm={ctrl.confirmBooking}
            onCancel={ctrl.cancelBooking}
            onClose={() => onMobileSheetOpenChange(false)}
          />
        )}
      </AnimatedModalShell>
    </div>
  );
}

"use client";

import type { AdminBookingItem, QuickActionPreset } from "./admin-types";
import { BookingsCrmTable } from "./BookingsCrmTable";
import type { TimelineRow } from "./day-timeline";
import { FreeHoursCard } from "./FreeHoursCard";

interface BookingsDayListProps {
  mode: "hours" | "list";
  selectedDate: string;
  timezone: string;
  timelineRows: TimelineRow[];
  freeHours: string[];
  isWorkingDay: boolean;
  filteredList: AdminBookingItem[];
  visitOrdinalMap: Map<string, number>;
  selectedBookingId: string | null;
  pendingBookingIds: Record<string, boolean>;
  pendingBlockIds: Record<string, boolean>;
  onSelectBooking: (booking: AdminBookingItem) => void;
  onConfirm: (id: string) => void;
  onRemoveBlock: (id: string) => void;
  onQuickAction: (preset: QuickActionPreset) => void;
}

export function BookingsDayList({
  mode,
  selectedDate,
  timezone,
  timelineRows,
  freeHours,
  isWorkingDay,
  filteredList,
  visitOrdinalMap,
  selectedBookingId,
  pendingBookingIds,
  pendingBlockIds,
  onSelectBooking,
  onConfirm,
  onRemoveBlock,
  onQuickAction
}: BookingsDayListProps) {
  if (mode === "list") {
    return (
      <BookingsCrmTable
        mode="list"
        timezone={timezone}
        rows={timelineRows}
        listBookings={filteredList}
        visitOrdinalMap={visitOrdinalMap}
        selectedBookingId={selectedBookingId}
        pendingBookingIds={pendingBookingIds}
        pendingBlockIds={pendingBlockIds}
        onSelectBooking={onSelectBooking}
        onConfirm={onConfirm}
        onRemoveBlock={onRemoveBlock}
      />
    );
  }

  const hasConfirmedOrBlocks = timelineRows.some(
    (r) => r.kind === "block" || (r.kind === "booking" && r.booking.status !== "NEW")
  );
  const hasNewOnOffDay = !isWorkingDay && timelineRows.some((r) => r.kind === "booking" && r.booking.status === "NEW");

  if (!isWorkingDay && !hasConfirmedOrBlocks) {
    return (
      <div className="branja-hatch rounded-[22px] border border-[#26310E]/10 p-6 text-center">
        <p className="text-sm font-semibold text-[#1F2612]">Выходной день по графику</p>
        <p className="mt-1 text-xs leading-relaxed text-[#4E553D]">
          {hasNewOnOffDay
            ? "Неподтверждённая заявка отображается в блоке выше."
            : "Клиенты не видят этот день для записи. Чтобы принимать в этот день, откройте его во вкладке «График»."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <BookingsCrmTable
        mode="hours"
        timezone={timezone}
        rows={timelineRows}
        listBookings={filteredList}
        visitOrdinalMap={visitOrdinalMap}
        selectedBookingId={selectedBookingId}
        pendingBookingIds={pendingBookingIds}
        pendingBlockIds={pendingBlockIds}
        onSelectBooking={onSelectBooking}
        onConfirm={onConfirm}
        onRemoveBlock={onRemoveBlock}
      />

      <div className="lg:hidden">
        <FreeHoursCard
          selectedDate={selectedDate}
          freeHours={freeHours}
          isWorkingDay={isWorkingDay}
          compactHeader
          onQuickAction={onQuickAction}
        />
      </div>
    </div>
  );
}

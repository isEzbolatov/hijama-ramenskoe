"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, CalendarDays, Clock, LayoutGrid, LogOut, Plus, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { adminFetchJson } from "./admin-api";
import type {
  AdminBookingItem,
  AdminMasterHeader,
  AdminServiceItem,
  AdminTab,
  QuickActionPreset
} from "./admin-types";
import { AdminMobileDock } from "./AdminMobileDock";
import { BookingsTab } from "./BookingsTab";
import { QuickActionSheet } from "./QuickActionSheet";
import { ScheduleTab } from "./ScheduleTab";
import { ServicesTab } from "./ServicesTab";
import { SettingsTab } from "./SettingsTab";

const TABS: Array<{ id: AdminTab; label: string; mobileLabel: string; Icon: typeof CalendarDays }> = [
  { id: "bookings", label: "Записи", mobileLabel: "Записи", Icon: CalendarDays },
  { id: "schedule", label: "График и окна", mobileLabel: "График", Icon: Clock },
  { id: "services", label: "Услуги", mobileLabel: "Услуги", Icon: LayoutGrid },
  { id: "settings", label: "Настройки", mobileLabel: "Ещё", Icon: SlidersHorizontal }
];

const PILL_SPRING = { type: "spring" as const, stiffness: 430, damping: 34 };

export function AdminDashboard({ master }: { master: AdminMasterHeader }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<AdminTab>("bookings");
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [detailSheetOpen, setDetailSheetOpen] = useState(false);
  const [quickPreset, setQuickPreset] = useState<QuickActionPreset>({ mode: "book" });
  const onUnauth = () => router.push("/admin/login");

  const servicesQuery = useQuery({
    queryKey: ["admin-services"],
    queryFn: () => adminFetchJson<{ services: AdminServiceItem[] }>("/api/admin/services", undefined, onUnauth)
  });

  const bookingsBadgeQuery = useQuery({
    queryKey: ["admin-bookings"],
    queryFn: () => adminFetchJson<{ bookings: AdminBookingItem[] }>("/api/admin/bookings", undefined, onUnauth)
  });

  const newBookingsCount = (bookingsBadgeQuery.data?.bookings ?? []).filter((b) => b.status === "NEW").length;
  const servicesList = servicesQuery.data?.services ?? [];

  function handleTabChange(nextTab: AdminTab) {
    setDetailSheetOpen(false);
    setActiveTab(nextTab);
  }

  function openQuickSheet(preset: QuickActionPreset) {
    setDetailSheetOpen(false);
    setQuickPreset(preset);
    setQuickOpen(true);
  }

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError(null);
    try {
      const res = await fetch("/api/admin/auth/logout", { method: "POST" });
      if (!res.ok) throw new Error("Не удалось завершить сессию");
      queryClient.clear();
      router.push("/admin/login");
      router.refresh();
    } catch {
      setLogoutError("Ошибка при выходе. Проверьте соединение и попробуйте снова.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-[#F4F5EE]">
      <div aria-hidden="true" className="branja-ambient pointer-events-none fixed inset-0" />

      <div className="relative mx-auto flex min-h-dvh w-full max-w-[1320px] gap-6 px-3.5 pb-36 pt-4 sm:px-5 lg:px-6 lg:pb-10 lg:pt-6">
        <aside className="forest-header-bg sticky top-6 hidden h-[calc(100dvh-3rem)] w-[248px] shrink-0 flex-col justify-between rounded-[28px] p-4 text-white shadow-[0_22px_44px_-22px_rgba(31,38,18,0.55)] lg:flex">
          <div className="space-y-5">
            <div className="flex items-center gap-3 px-1">
              <BrandLogo alt={master.displayName} sizeClass="h-11 w-11" ringClass="ring-2 ring-white/85 shadow-md" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{master.displayName}</p>
                <p className="truncate text-xs text-[#E3EAD2]/75">{master.city}</p>
              </div>
            </div>

            <nav aria-label="Разделы кабинета" className="space-y-1">
              {TABS.map(({ id, label, Icon }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => handleTabChange(id)}
                    className={`relative flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-2xl px-3.5 text-xs font-semibold transition active:scale-[0.98] ${
                      isActive ? "text-white" : "text-[#E3EAD2]/80 hover:bg-white/8 hover:text-white"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="admin-sidebar-pill"
                        transition={PILL_SPRING}
                        className="absolute inset-0 rounded-2xl bg-white/16"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {label}
                    </span>
                    {id === "bookings" && newBookingsCount > 0 && (
                      <span className="relative z-10 rounded-full bg-[#8C5A3C] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                        {newBookingsCount}
                      </span>
                    )}
                    {id === "services" && servicesList.length > 0 && (
                      <span className="relative z-10 text-[11px] text-[#E3EAD2]/70 tabular-nums">
                        {servicesList.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => openQuickSheet({ mode: "book" })}
              className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#8C5A3C] px-4 text-xs font-semibold text-white shadow-md transition hover:bg-[#774B30]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Записать клиента
            </motion.button>

            <Link
              href={`/m/${encodeURIComponent(master.slug)}`}
              className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 text-xs font-semibold text-white transition hover:bg-white/18 active:scale-[0.98]"
            >
              Витрина клиента
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogout}
              className="flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full text-xs font-medium text-[#E3EAD2]/80 transition hover:bg-white/8 hover:text-white active:scale-[0.98] disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              {loggingOut ? "Выход..." : "Выйти"}
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          {activeTab !== "bookings" && (
            <header className="mb-4 flex items-center justify-between gap-3 lg:hidden">
              <div className="flex min-w-0 items-center gap-2.5">
                <BrandLogo alt={master.displayName} sizeClass="h-10 w-10" />
                <div className="min-w-0">
                  <h1 className="truncate text-[17px] font-semibold text-[#1F2612]">
                    {TABS.find((t) => t.id === activeTab)?.label}
                  </h1>
                  <p className="truncate text-xs text-[#4E553D]">{master.displayName}</p>
                </div>
              </div>
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#26310E]/12 bg-white px-3.5 text-xs font-semibold text-[#1F2612] active:scale-[0.97]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Выйти
              </button>
            </header>
          )}

          {logoutError && (
            <p role="alert" className="mb-3 rounded-2xl border border-[#F0C8C1] bg-[#FCEEEC] px-4 py-2.5 text-xs font-semibold text-[#8E291C]">
              {logoutError}
            </p>
          )}

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              {activeTab === "bookings" && (
                <BookingsTab
                  master={master}
                  mobileSheetOpen={detailSheetOpen}
                  onMobileSheetOpenChange={setDetailSheetOpen}
                  onQuickAction={openQuickSheet}
                />
              )}
              {activeTab === "schedule" && <ScheduleTab timezone={master.timezone} />}
              {activeTab === "services" && <ServicesTab />}
              {activeTab === "settings" && <SettingsTab slug={master.slug} />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <AdminMobileDock
        visible={!quickOpen && !detailSheetOpen}
        tabs={TABS}
        activeTab={activeTab}
        newBookingsCount={newBookingsCount}
        onSelectTab={handleTabChange}
        onQuickAdd={() => openQuickSheet({ mode: "book" })}
      />

      <QuickActionSheet
        open={quickOpen}
        preset={quickPreset}
        timezone={master.timezone}
        services={servicesList}
        onClose={() => setQuickOpen(false)}
      />
    </div>
  );
}

"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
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
        {/* Desktop Deep-Olive Left Sidebar */}
        <aside className="forest-header-bg sticky top-6 hidden h-[calc(100dvh-3rem)] w-[248px] shrink-0 flex-col justify-between rounded-[28px] p-4 text-white shadow-[0_22px_44px_-22px_rgba(31,38,18,0.55)] lg:flex">
          <div className="space-y-5">
            <div className="flex items-center gap-3 px-1">
              <BrandLogo
                alt={master.displayName}
                sizeClass="h-11 w-11"
                ringClass="ring-2 ring-white/85 shadow-md"
              />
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
                    className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-2xl px-3.5 text-xs font-semibold transition ${
                      isActive
                        ? "bg-white/16 text-white"
                        : "text-[#E3EAD2]/80 hover:bg-white/8 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {label}
                    </span>
                    {id === "bookings" && newBookingsCount > 0 && (
                      <span className="rounded-full bg-[#8C5A3C] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                        {newBookingsCount}
                      </span>
                    )}
                    {id === "services" && servicesList.length > 0 && (
                      <span className="text-[11px] text-[#E3EAD2]/70 tabular-nums">{servicesList.length}</span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => openQuickSheet({ mode: "book" })}
              className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#8C5A3C] px-4 text-xs font-semibold text-white shadow-md transition hover:bg-[#774B30]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Записать клиента
            </button>

            <Link
              href={`/m/${encodeURIComponent(master.slug)}`}
              className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 text-xs font-semibold text-white transition hover:bg-white/18"
            >
              Витрина клиента
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogout}
              className="flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full text-xs font-medium text-[#E3EAD2]/80 transition hover:bg-white/8 hover:text-white disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              {loggingOut ? "Выход..." : "Выйти"}
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="min-w-0 flex-1">
          {/* Compact Mobile Header for non-bookings tabs */}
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
                className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#26310E]/12 bg-white px-3.5 text-xs font-semibold text-[#1F2612]"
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
        </main>
      </div>

      {/* Mobile Floating Thumb-First Bottom Dock + Cedar FAB (hidden when any sheet is open) */}
      {!quickOpen && !detailSheetOpen && (
        <div className="fixed inset-x-0 bottom-3 z-30 mx-auto flex max-w-[460px] items-center gap-2.5 px-3.5 lg:hidden">
          <nav
            aria-label="Нижняя навигация кабинета"
            className="grid flex-1 grid-cols-4 rounded-full border border-[#26310E]/12 bg-white/95 p-1 shadow-[0_16px_34px_-12px_rgba(31,38,18,0.28)] backdrop-blur-md"
          >
            {TABS.map(({ id, mobileLabel, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => handleTabChange(id)}
                  className={`relative flex min-h-[48px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-semibold transition ${
                    isActive ? "bg-[#334014] text-white" : "text-[#4E553D] hover:text-[#1F2612]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{mobileLabel}</span>
                  {id === "bookings" && newBookingsCount > 0 && !isActive && (
                    <span className="absolute right-3 top-1.5 h-2 w-2 rounded-full bg-[#8C5A3C]" />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            aria-label="Быстро записать клиента или закрыть время"
            onClick={() => openQuickSheet({ mode: "book" })}
            className="flex h-[56px] w-[56px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#8C5A3C] text-white shadow-[0_14px_26px_-8px_rgba(140,90,60,0.58)] transition hover:bg-[#774B30] active:scale-95"
          >
            <Plus className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
      )}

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

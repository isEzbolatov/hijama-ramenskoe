"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Plus, type LucideIcon } from "lucide-react";
import type { AdminTab } from "./admin-types";

interface DockTabItem {
  id: AdminTab;
  mobileLabel: string;
  Icon: LucideIcon;
}

interface AdminMobileDockProps {
  visible: boolean;
  tabs: DockTabItem[];
  activeTab: AdminTab;
  newBookingsCount: number;
  onSelectTab: (tab: AdminTab) => void;
  onQuickAdd: () => void;
}

const SPRING = { type: "spring" as const, stiffness: 430, damping: 34 };

export function AdminMobileDock({
  visible,
  tabs,
  activeTab,
  newBookingsCount,
  onSelectTab,
  onQuickAdd
}: AdminMobileDockProps) {
  const activeIndex = Math.max(0, tabs.findIndex((t) => t.id === activeTab));

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 28, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 22, scale: 0.96 }}
          transition={SPRING}
          className="fixed inset-x-0 bottom-3 z-30 mx-auto flex max-w-[460px] items-center gap-2.5 px-3.5 lg:hidden"
        >
          <nav
            aria-label="Нижняя навигация кабинета"
            className="relative grid flex-1 grid-cols-4 rounded-full border border-[#26310E]/12 bg-white/95 p-1 shadow-[0_16px_34px_-12px_rgba(31,38,18,0.28)] backdrop-blur-md"
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-1">
              <motion.div
                initial={false}
                animate={{ x: `${activeIndex * 100}%` }}
                transition={SPRING}
                className="h-full w-1/4 rounded-full bg-[#334014]"
              />
            </div>

            {tabs.map(({ id, mobileLabel, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => onSelectTab(id)}
                  className={`relative z-10 flex min-h-[48px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-semibold transition-colors duration-150 active:scale-[0.95] ${
                    isActive ? "text-white" : "text-[#4E553D] hover:text-[#1F2612]"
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

          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.92 }}
            transition={SPRING}
            aria-label="Быстро записать клиента или закрыть время"
            onClick={onQuickAdd}
            className="flex h-[56px] w-[56px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#8C5A3C] text-white shadow-[0_14px_26px_-8px_rgba(140,90,60,0.58)] transition-colors hover:bg-[#774B30]"
          >
            <Plus className="h-6 w-6" aria-hidden="true" />
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

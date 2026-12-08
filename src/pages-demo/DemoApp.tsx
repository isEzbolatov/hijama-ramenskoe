"use client";

import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowLeftRight, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { BookingTicketClient } from "@/components/booking/BookingTicketClient";
import { Providers } from "@/components/providers";
import type { DemoState } from "./demo-seed";
import {
  getDemoTicketByToken,
  loadDemoState,
  resetDemoState
} from "./demo-store";

type DemoRoute =
  | { kind: "storefront" }
  | { kind: "admin" }
  | { kind: "ticket"; token: string };

function safeDecode(val: string): string {
  try {
    return decodeURIComponent(val);
  } catch {
    return val;
  }
}

function parseHashRoute(): DemoRoute {
  const raw = window.location.hash.replace(/^#/, "") || "/m/ramenskoe";
  if (raw.startsWith("/admin")) return { kind: "admin" };
  const ticketMatch = raw.match(/^\/b\/([^/?#]+)/);
  if (ticketMatch) return { kind: "ticket", token: safeDecode(ticketMatch[1]) };
  return { kind: "storefront" };
}

function DemoRouterView() {
  const queryClient = useQueryClient();
  const [route, setRoute] = useState<DemoRoute>(() => parseHashRoute());
  const [demo, setDemo] = useState<DemoState>(() => loadDemoState());
  const [resetKey, setResetKey] = useState(0);

  useEffect(() => {
    if (!window.location.hash) {
      window.location.replace("#/m/ramenskoe");
    }
    const onHash = () => setRoute(parseHashRoute());
    const onState = () => {
      setDemo({ ...loadDemoState() });
      queryClient.invalidateQueries();
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("demo-state-updated", onState);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("demo-state-updated", onState);
    };
  }, [queryClient]);

  const activeServices = [...demo.services]
    .filter((s) => s.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((s) => ({
      id: s.id,
      title: s.title,
      description: s.description,
      durationMinutes: s.durationMinutes
    }));

  const isAdmin = route.kind === "admin";
  const ticket = route.kind === "ticket" ? getDemoTicketByToken(route.token) : null;

  function handleReset() {
    const fresh = resetDemoState();
    queryClient.clear();
    setDemo({ ...fresh });
    setResetKey((v) => v + 1);
    window.location.hash = isAdmin ? "#/admin" : "#/m/ramenskoe";
  }

  return (
    <div key={resetKey}>
      {route.kind === "admin" && (
        <AdminDashboard
          master={{
            slug: demo.master.slug,
            displayName: demo.master.displayName,
            city: demo.master.city,
            timezone: demo.master.timezone
          }}
        />
      )}

      {route.kind === "ticket" && ticket && (
        <BookingTicketClient key={ticket.cancelToken} initialTicket={ticket} />
      )}

      {(route.kind === "storefront" || (route.kind === "ticket" && !ticket)) && (
        <BookingFlow
          master={{
            slug: demo.master.slug,
            displayName: demo.master.displayName,
            city: demo.master.city,
            addressNote: demo.master.addressNote,
            prepAssistantEnabled: demo.master.prepAssistantEnabled,
            prepTopics: demo.master.prepTopics,
            disclaimerText: demo.master.disclaimerText,
            services: activeServices
          }}
        />
      )}

      <div
        className={`fixed right-3.5 z-40 flex items-center gap-1.5 ${
          isAdmin ? "bottom-22 lg:bottom-4" : "bottom-4"
        }`}
      >
        <motion.button
          type="button"
          title="Сбросить демо-данные"
          aria-label="Сбросить демо-данные"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.94, rotate: -25 }}
          onClick={handleReset}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#26310E]/14 bg-white/95 text-[#4E553D] shadow-[0_12px_26px_-12px_rgba(31,38,18,0.28)] backdrop-blur-md transition-colors hover:bg-[#EAECE0] hover:text-[#1F2612]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => {
            window.location.hash = isAdmin ? "#/m/ramenskoe" : "#/admin";
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full border border-[#26310E]/14 bg-white/95 px-3.5 py-2 text-xs font-semibold text-[#1F2612] shadow-[0_14px_30px_-12px_rgba(31,38,18,0.3)] backdrop-blur-md transition-colors hover:bg-[#EAECE0]"
        >
          <span className="rounded-full bg-[#334014] px-2 py-0.5 text-[11px] font-semibold text-white">
            ДЕМО
          </span>
          {isAdmin ? (
            <>
              <ArrowLeftRight className="h-3.5 w-3.5 text-[#334014]" aria-hidden="true" />
              <span>
                Витрина<span className="hidden sm:inline"> клиента</span>
              </span>
            </>
          ) : (
            <>
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#334014]" aria-hidden="true" />
              Кабинет мастера
            </>
          )}
        </motion.button>
      </div>
    </div>
  );
}

export function DemoApp() {
  return (
    <Providers>
      <DemoRouterView />
    </Providers>
  );
}

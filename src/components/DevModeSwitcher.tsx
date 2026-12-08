"use client";

import { motion } from "framer-motion";
import { ArrowLeftRight, SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface DevModeSwitcherProps {
  mode: "to-admin" | "to-client";
  clientSlug: string;
}

export function DevModeSwitcher({ mode, clientSlug }: DevModeSwitcherProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSwitch() {
    setErrorMsg(null);
    if (mode === "to-client") {
      router.push(`/m/${encodeURIComponent(clientSlug)}`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/dev/quick-admin-login", { method: "POST" });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMsg(json?.error?.message ?? "Не удалось войти в кабинет");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setErrorMsg("Ошибка соединения с dev-сервером");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className={`fixed right-4 z-40 flex flex-col items-end gap-1.5 ${
        mode === "to-client" ? "bottom-22 lg:bottom-4" : "bottom-4"
      }`}
    >
      {errorMsg && (
        <p
          role="alert"
          className="max-w-[260px] rounded-2xl border border-[#F0C8C1] bg-[#FCEEEC] px-3 py-2 text-xs font-semibold text-[#8E291C] shadow-md"
        >
          {errorMsg}
        </p>
      )}
      <motion.button
        type="button"
        disabled={loading}
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.96 }}
        onClick={handleSwitch}
        className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full border border-[#26310E]/14 bg-white/95 px-3.5 py-2 text-xs font-semibold text-[#1F2612] shadow-[0_14px_30px_-12px_rgba(31,38,18,0.28)] backdrop-blur-md transition-colors hover:bg-[#EAECE0] disabled:opacity-60"
      >
        <span className="rounded-full bg-[#334014] px-2 py-0.5 text-[11px] font-semibold tracking-wide text-white">
          DEV
        </span>
        {mode === "to-admin" ? (
          <>
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#334014]" aria-hidden="true" />
            {loading ? "Вход..." : "Кабинет мастера"}
          </>
        ) : (
          <>
            <ArrowLeftRight className="h-3.5 w-3.5 text-[#334014]" aria-hidden="true" />
            Витрина клиента
          </>
        )}
      </motion.button>
    </div>
  );
}

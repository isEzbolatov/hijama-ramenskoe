"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, type ReactNode } from "react";

interface AnimatedModalShellProps {
  open: boolean;
  ariaLabel: string;
  maxWidthClass?: string;
  onClose: () => void;
  children: ReactNode;
}

export function AnimatedModalShell({
  open,
  ariaLabel,
  maxWidthClass = "max-w-[480px]",
  onClose,
  children
}: AnimatedModalShellProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="fixed inset-0 z-[60] flex items-end justify-center bg-[#181F0B]/48 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 36, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 390, damping: 32, mass: 0.85 }}
            className={`max-h-[90dvh] w-full ${maxWidthClass} overflow-y-auto rounded-t-[30px] bg-white p-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[28px] sm:pb-6`}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#D7DACB] sm:hidden" />
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

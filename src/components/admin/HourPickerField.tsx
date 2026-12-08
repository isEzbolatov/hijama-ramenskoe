"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface HourPickerFieldProps {
  value: string;
  options: string[];
  emptyLabel?: string;
  onChange: (hour: string) => void;
}

export function HourPickerField({
  value,
  options,
  emptyLabel = "Нет окон",
  onChange
}: HourPickerFieldProps) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const disabled = options.length === 0;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  return (
    <div ref={boxRef} className="relative mt-1">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open && !disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        className="flex h-[42px] w-full cursor-pointer items-center justify-between rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3 text-xs font-semibold text-[#1F2612] tabular-nums transition hover:bg-[#EAECE0] focus:border-[#334014] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="truncate">{disabled ? emptyLabel : value}</span>
        {!disabled && (
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#4E553D] transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        )}
      </button>

      <AnimatePresence>
        {open && !disabled && (
          <motion.div
            role="listbox"
            aria-label="Выбор времени"
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
            className="absolute right-0 top-[calc(100%+6px)] z-20 grid w-[228px] grid-cols-3 gap-1.5 rounded-2xl border border-[#26310E]/14 bg-white p-2.5 shadow-[0_18px_36px_-14px_rgba(31,38,18,0.32)] tabular-nums"
          >
            {options.map((h) => {
              const active = h === value;
              return (
                <button
                  key={h}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(h);
                    setOpen(false);
                  }}
                  className={`flex min-h-[34px] cursor-pointer items-center justify-center rounded-xl text-xs font-semibold transition active:scale-[0.95] ${
                    active ? "bg-[#334014] text-white" : "bg-[#F4F5EE] text-[#1F2612] hover:bg-[#EAF1D6]"
                  }`}
                >
                  {h}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

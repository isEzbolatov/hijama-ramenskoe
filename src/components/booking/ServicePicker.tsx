"use client";

import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import Image from "next/image";
import { triggerHaptic } from "@/lib/telegram-webapp";
import type { PublicService } from "./types";

interface ServicePickerProps {
  services: PublicService[];
  selectedServiceId: string;
  onSelect: (serviceId: string) => void;
}

export function getServiceVisual(title: string): string | null {
  if (/фитобоч|бочк|phyto|barrel/i.test(title)) return "/visuals/service-phytobarrel.jpg";
  if (/массаж|massage/i.test(title)) return "/visuals/service-massage.jpg";
  if (/хиджам|hijam/i.test(title)) return "/visuals/service-hijama.jpg";
  return null;
}

export function getServiceTone(title: string): "cedar" | "moss" | "olive" {
  if (/фитобоч|бочк|phyto|barrel/i.test(title)) return "cedar";
  if (/массаж|massage/i.test(title)) return "moss";
  return "olive";
}

export function ServiceThumb({
  title,
  className = "h-14 w-14 rounded-[14px]"
}: {
  title: string;
  className?: string;
}) {
  const src = getServiceVisual(title);
  if (!src) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center bg-[#EAECE0] text-[#334014] ring-1 ring-[#26310E]/10 ${className}`}
      >
        <Sparkles className="h-5 w-5" aria-hidden="true" />
      </div>
    );
  }
  return (
    <div className={`relative shrink-0 overflow-hidden bg-[#EAECE0] ring-1 ring-[#26310E]/10 ${className}`}>
      <Image src={src} alt={title} fill sizes="64px" className="object-cover" />
    </div>
  );
}

export function ServicePicker({ services, selectedServiceId, onSelect }: ServicePickerProps) {
  return (
    <section aria-labelledby="services-heading" className="mt-5">
      <div className="mb-2.5 flex items-baseline justify-between px-0.5">
        <h2 id="services-heading" className="text-[15px] font-semibold text-[#1F2612]">
          Направления
        </h2>
        <span className="text-xs font-medium text-[#4E553D]">приём по часам</span>
      </div>

      <div className="space-y-2.5">
        {services.map((service) => {
          const isSelected = service.id === selectedServiceId;
          const tone = getServiceTone(service.title);
          const inactiveBadge =
            tone === "cedar"
              ? "bg-[#F5EAE2] text-[#73452A]"
              : "bg-[#EAF1D6] text-[#2E3E10]";

          return (
            <motion.button
              key={service.id}
              type="button"
              aria-pressed={isSelected}
              whileTap={{ scale: 0.985 }}
              transition={{ type: "spring", stiffness: 460, damping: 32 }}
              onClick={() => {
                triggerHaptic("light");
                onSelect(service.id);
              }}
              className={`flex w-full cursor-pointer items-center gap-3.5 rounded-[22px] border p-3 text-left transition-colors ${
                isSelected
                  ? "border-[#334014] bg-[#334014] text-white shadow-[0_16px_30px_-14px_rgba(38,49,14,0.45)]"
                  : "border-[#26310E]/10 bg-white text-[#1F2612] hover:border-[#334014]/35"
              }`}
            >
              <ServiceThumb title={service.title} />
              <div className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold leading-tight">
                  {service.title}
                </span>
                {service.description && (
                  <span
                    className={`mt-1 line-clamp-2 block text-xs leading-snug ${
                      isSelected ? "text-white/85" : "text-[#4E553D]"
                    }`}
                  >
                    {service.description}
                  </span>
                )}
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
                  isSelected ? "bg-white/18 text-white" : inactiveBadge
                }`}
              >
                {service.durationMinutes} мин
              </span>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}

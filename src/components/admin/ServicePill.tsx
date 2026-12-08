"use client";

import { getServiceTone } from "@/components/booking/ServicePicker";

export function ServicePill({ title }: { title: string }) {
  const tone = getServiceTone(title);
  const cls =
    tone === "cedar"
      ? "bg-[#F5EAE2] text-[#73452A]"
      : tone === "moss"
      ? "bg-[#E7ECE5] text-[#2C3F28]"
      : "bg-[#EAF1D6] text-[#2E3E10]";
  return <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${cls}`}>{title}</span>;
}

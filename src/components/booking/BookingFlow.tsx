"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, MapPin, ShieldCheck } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AmbientOliveBackdrop } from "@/components/AmbientOliveBackdrop";
import { BrandLogo } from "@/components/BrandLogo";
import { initTelegramWebApp, type TelegramPrefill } from "@/lib/telegram-webapp";
import { BookingForm } from "./BookingForm";
import { PrepAssistant } from "./PrepAssistant";
import { ServicePicker } from "./ServicePicker";
import { SlotCalendar } from "./SlotCalendar";
import type { PublicMaster, SelectedSlot } from "./types";

interface BookingFlowProps {
  master: PublicMaster;
}

export function BookingFlow({ master }: BookingFlowProps) {
  const [selectedServiceId, setSelectedServiceId] = useState<string>(master.services[0]?.id ?? "");
  const [selectedSlot, setSelectedSlot] = useState<SelectedSlot | null>(null);
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);
  const conflictRef = useRef<HTMLDivElement | null>(null);
  const calendarSectionRef = useRef<HTMLDivElement | null>(null);
  const formSectionRef = useRef<HTMLElement | null>(null);
  const [tgPrefill, setTgPrefill] = useState<TelegramPrefill>({
    isMiniApp: false,
    initData: "",
    firstName: "",
    username: ""
  });

  useEffect(() => {
    let active = true;
    initTelegramWebApp().then((prefill) => {
      if (active) setTgPrefill(prefill);
    });
    return () => {
      active = false;
    };
  }, []);

  const selectedService =
    master.services.find((s) => s.id === selectedServiceId) ?? master.services[0] ?? null;

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-[#F4F5EE]">
      <AmbientOliveBackdrop />

      <main className="relative z-10 mx-auto w-full max-w-[440px] px-4 pb-24 pt-5">
        <header className="enter-drop flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo alt={master.displayName} sizeClass="h-11 w-11" ringClass="ring-2 ring-[#334014]/20 shadow-sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#1F2612]">{master.displayName}</p>
              <p className="truncate text-xs text-[#4E553D]">
                {master.city} · {master.addressNote}
              </p>
            </div>
          </div>

          <span
            title={master.city}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#26310E]/10 bg-white/95 text-[#334014]"
          >
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only">{master.city}</span>
          </span>
        </header>

        <h1 className="enter-rise enter-d1 mt-5 text-[28px] font-semibold leading-[1.12] tracking-[-0.03em] text-[#1F2612]">
          Выберите процедуру
          <span className="block font-normal text-[#4E553D]">и свободный час</span>
        </h1>

        <div className="enter-hero enter-d2 relative mt-4 h-[196px] overflow-hidden rounded-[26px] shadow-[0_20px_40px_-20px_rgba(31,38,18,0.34)]">
          <Image
            src="/visuals/studio-interior.jpg"
            alt="Интерьер кабинета хиджамы, массажа и фитобочки"
            fill
            priority
            sizes="(max-width: 480px) 100vw, 440px"
            className="enter-hero-media enter-d2 object-cover"
          />
          <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-b from-[#1F2612]/10 via-[#1F2612]/20 to-[#1C240E]/85 p-4">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#26310E]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#334014]" aria-hidden="true" />
              {tgPrefill.isMiniApp ? "Telegram Mini App" : "Одноразовые расходники"}
            </span>

            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[16px] font-semibold leading-tight text-white">
                  Индивидуальный приём
                </p>
                <p className="mt-0.5 text-xs text-white/85">
                  Хиджама · Массаж · Кедровая фитобочка
                </p>
              </div>
              <button
                type="button"
                aria-label="Перейти к выбору времени"
                onClick={() =>
                  calendarSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-[#334014] transition hover:bg-[#EAF1D6]"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {master.services.length === 0 ? (
          <div className="mt-5 rounded-[24px] border border-[#26310E]/10 bg-white p-6 text-center text-sm text-[#4E553D]">
            У мастера пока нет активных направлений для онлайн-записи.
          </div>
        ) : (
          <>
            <div className="enter-rise enter-d3">
              <ServicePicker
                services={master.services}
                selectedServiceId={selectedServiceId}
                onSelect={(id) => {
                  setSelectedServiceId(id);
                  setSelectedSlot(null);
                  setConflictMessage(null);
                }}
              />
            </div>

            <AnimatePresence>
              {conflictMessage && (
                <motion.div
                  ref={conflictRef}
                  role="alert"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="mt-4 rounded-2xl border border-[#F0C8C1] bg-[#FCEEEC] px-4 py-3 text-xs font-semibold text-[#8E291C]"
                >
                  {conflictMessage}
                </motion.div>
              )}
            </AnimatePresence>

            <div ref={calendarSectionRef} className="enter-rise enter-d4">
              {selectedService && (
                <SlotCalendar
                  key={selectedService.id}
                  slug={master.slug}
                  serviceId={selectedService.id}
                  selectedSlot={selectedSlot}
                  onSelectSlot={(slot) => {
                    setSelectedSlot(slot);
                    setConflictMessage(null);
                    requestAnimationFrame(() => {
                      formSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                    });
                  }}
                />
              )}
            </div>

            <section ref={formSectionRef} aria-labelledby="booking-summary-heading" className="enter-rise enter-d5 mt-6">
              <div className="mb-2.5 flex items-baseline justify-between px-0.5">
                <h2 id="booking-summary-heading" className="text-[15px] font-semibold text-[#1F2612]">
                  Подтверждение записи
                </h2>
                <span className="text-xs font-medium text-[#4E553D]">без регистрации</span>
              </div>

              <div className="rounded-[26px] border border-[#26310E]/10 bg-white p-5 shadow-[0_16px_34px_-22px_rgba(31,38,18,0.2)]">
                {selectedService && selectedSlot ? (
                  <BookingForm
                    slug={master.slug}
                    service={selectedService}
                    selectedSlot={selectedSlot}
                    tgPrefill={tgPrefill}
                    onSlotConflict={(msg) => {
                      setSelectedSlot(null);
                      setConflictMessage(msg);
                      requestAnimationFrame(() => {
                        conflictRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                      });
                    }}
                  />
                ) : (
                  <p className="py-1 text-center text-sm leading-relaxed text-[#4E553D]">
                    Нажмите на свободный час выше, чтобы указать имя и получить подтверждение.
                  </p>
                )}
              </div>
            </section>

            <div className="enter-rise enter-d5">
              <PrepAssistant
                enabled={master.prepAssistantEnabled}
                topics={master.prepTopics}
                disclaimerText={master.disclaimerText}
              />
            </div>
          </>
        )}
      </main>
    </div>
  );
}

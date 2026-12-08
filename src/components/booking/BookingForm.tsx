"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowRight, Check, MessageCircle, Phone, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { PhoneInputField } from "@/components/PhoneInputField";
import { triggerHaptic, type TelegramPrefill } from "@/lib/telegram-webapp";
import { createBookingSchema } from "@/lib/validation";
import { ServiceThumb } from "./ServicePicker";
import type { PublicService, SelectedSlot } from "./types";

const bookingFormSchema = createBookingSchema.pick({
  clientName: true,
  clientPhone: true,
  contactChannel: true,
  comment: true
});

type BookingFormValues = z.infer<typeof bookingFormSchema>;

interface BookingFormProps {
  slug: string;
  service: PublicService;
  selectedSlot: SelectedSlot;
  tgPrefill: TelegramPrefill;
  onSlotConflict: (message: string) => void;
}

const CHANNELS: Array<{ value: BookingFormValues["contactChannel"]; label: string; Icon: typeof MessageCircle }> = [
  { value: "WHATSAPP", label: "WhatsApp", Icon: MessageCircle },
  { value: "TELEGRAM", label: "Telegram", Icon: Send },
  { value: "PHONE", label: "Звонок", Icon: Phone }
];

export function BookingForm({ slug, service, selectedSlot, tgPrefill, onSlotConflict }: BookingFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { register, handleSubmit, setValue, getValues, watch, formState: { errors, dirtyFields } } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: {
      clientName: tgPrefill.firstName,
      clientPhone: "+7 ",
      contactChannel: tgPrefill.isMiniApp ? "TELEGRAM" : "WHATSAPP",
      comment: ""
    }
  });

  const prefillAppliedRef = useRef(false);
  useEffect(() => {
    if (prefillAppliedRef.current || (!tgPrefill.firstName && !tgPrefill.isMiniApp)) return;
    prefillAppliedRef.current = true;
    if (tgPrefill.firstName && !getValues("clientName")) setValue("clientName", tgPrefill.firstName);
    if (tgPrefill.isMiniApp && !dirtyFields.contactChannel) setValue("contactChannel", "TELEGRAM");
  }, [tgPrefill, dirtyFields.contactChannel, getValues, setValue]);

  const mutation = useMutation({
    mutationFn: async (values: BookingFormValues) => {
      const res = await fetch(`/api/public/masters/${encodeURIComponent(slug)}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          serviceId: service.id,
          startAtIso: selectedSlot.startAtIso,
          telegramInitData: tgPrefill.initData || undefined
        })
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = json?.error?.message ?? "Не удалось оформить запись. Попробуйте снова.";
        const err = new Error(msg) as Error & { status?: number };
        err.status = res.status;
        throw err;
      }
      return json as { bookingUrl: string };
    },
    onSuccess: (data) => {
      triggerHaptic("medium");
      queryClient.invalidateQueries({ queryKey: ["public-slots", slug] });
      router.push(data.bookingUrl);
    },
    onError: (err: Error & { status?: number }) => {
      if (err.status === 409) {
        queryClient.invalidateQueries({ queryKey: ["public-slots", slug] });
        onSlotConflict("Это время только что заняли — выберите другой свободный час.");
      }
    }
  });

  const activeChannel = watch("contactChannel");
  const watchedPhone = watch("clientPhone");
  const phoneField = register("clientPhone");

  return (
    <motion.form
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      onSubmit={handleSubmit((values) => mutation.mutate(values))}
      noValidate
      className="space-y-4"
    >
      <div className="flex items-center gap-3 rounded-2xl border border-[#26310E]/10 bg-[#F4F5EE] p-3">
        <ServiceThumb title={service.title} className="h-12 w-12 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#1F2612]">
            {service.title} · {service.durationMinutes} мин
          </p>
          <p className="mt-0.5 text-xs font-medium text-[#4E553D] tabular-nums">
            {selectedSlot.dateLabel}, {selectedSlot.timeLabel}
          </p>
        </div>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#334014] text-white">
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>

      <div>
        <label htmlFor="clientName" className="mb-1.5 block text-xs font-semibold text-[#36401E]">
          Ваше имя
        </label>
        <input
          id="clientName"
          type="text"
          placeholder="Например, Мухаммад"
          autoComplete="name"
          {...register("clientName")}
          className="min-h-[46px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-4 text-base text-[#1F2612] placeholder:text-[#555C44] transition focus:border-[#334014] focus:bg-white focus:outline-none sm:text-sm"
        />
        {errors.clientName && <p className="mt-1 text-xs font-semibold text-[#9E2A1E]">{errors.clientName.message}</p>}
      </div>

      <div>
        <PhoneInputField
          id="clientPhone"
          label="Телефон"
          inputRef={phoneField.ref}
          name={phoneField.name}
          onBlur={phoneField.onBlur}
          autoComplete="tel"
          value={watchedPhone}
          onValueChange={(formatted) =>
            setValue("clientPhone", formatted, { shouldDirty: true, shouldValidate: Boolean(errors.clientPhone) })
          }
          labelClassName="mb-1.5 block text-xs font-semibold text-[#36401E]"
          inputClassName="min-h-[46px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-4 text-base text-[#1F2612] placeholder:text-[#555C44] tabular-nums transition focus:border-[#334014] focus:bg-white focus:outline-none sm:text-sm"
        />
        {errors.clientPhone && <p className="mt-1 text-xs font-semibold text-[#9E2A1E]">{errors.clientPhone.message}</p>}
      </div>

      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#36401E]">
          Куда прислать подтверждение
        </span>
        <div className="grid grid-cols-3 gap-2">
          {CHANNELS.map(({ value, label, Icon }) => {
            const active = activeChannel === value;
            return (
              <motion.button
                key={value}
                type="button"
                aria-pressed={active}
                whileTap={{ scale: 0.96 }}
                onClick={() => setValue("contactChannel", value, { shouldDirty: true })}
                className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-full border text-xs font-semibold transition ${
                  active
                    ? "border-[#334014] bg-[#334014] text-white"
                    : "border-[#26310E]/12 bg-[#F4F5EE] text-[#1F2612] hover:bg-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </motion.button>
            );
          })}
        </div>
      </div>

      <div>
        <label htmlFor="comment" className="mb-1.5 block text-xs font-semibold text-[#36401E]">
          Комментарий (необязательно)
        </label>
        <textarea
          id="comment"
          rows={2}
          placeholder="Пожелания или особенности самочувствия"
          {...register("comment")}
          className="w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-4 py-3 text-base text-[#1F2612] placeholder:text-[#555C44] transition focus:border-[#334014] focus:bg-white focus:outline-none sm:text-sm"
        />
        {errors.comment && <p className="mt-1 text-xs font-semibold text-[#9E2A1E]">{errors.comment.message}</p>}
      </div>

      {mutation.isError && mutation.error.status !== 409 && (
        <p role="alert" className="rounded-2xl border border-[#F0C8C1] bg-[#FCEEEC] px-3.5 py-2.5 text-xs font-semibold text-[#8E291C]">
          {mutation.error.message}
        </p>
      )}

      <motion.button
        type="submit"
        whileTap={{ scale: 0.985 }}
        disabled={mutation.isPending}
        className="flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#334014] px-5 text-sm font-semibold text-white shadow-[0_14px_28px_-12px_rgba(38,49,14,0.45)] transition hover:bg-[#26310E] disabled:opacity-60"
      >
        {mutation.isPending ? "Бронируем время..." : "Подтвердить запись"}
        {!mutation.isPending && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
      </motion.button>
    </motion.form>
  );
}

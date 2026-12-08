"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import type { PrepTopic } from "@/components/booking/types";
import { masterSettingsSchema } from "@/lib/validation";
import { adminFetchJson } from "./admin-api";
import { ShareLinksCard } from "./ShareLinksCard";

interface AdminSettingsResponse {
  displayName: string;
  city: string;
  addressNote: string;
  phone: string;
  whatsappPhone: string;
  telegramUsername: string | null;
  telegramChatId: string | null;
  timezone: string;
  slotStepMinutes: number;
  prepAssistantEnabled: boolean;
  prepTopics: unknown;
  disclaimerText: string;
}

interface SettingsFormValues {
  displayName: string;
  city: string;
  addressNote: string;
  phone: string;
  whatsappPhone: string;
  telegramUsername: string;
  telegramChatId: string;
  timezone: string;
  slotStepMinutes: number;
  prepAssistantEnabled: boolean;
  prepTopics: PrepTopic[];
  disclaimerText: string;
}

const COMMON_TIMEZONES = ["Europe/Moscow", "Europe/Samara", "Asia/Yekaterinburg", "Asia/Novosibirsk", "Asia/Almaty", "Asia/Bishkek", "Asia/Tashkent", "Europe/Minsk"];
const INPUT_CLS = "mt-1 h-[42px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3.5 text-xs font-medium text-[#1F2612] placeholder:text-[#555C44] focus:border-[#334014] focus:bg-white focus:outline-none";

function parsePrepTopics(raw: unknown): PrepTopic[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item, idx) => ({
      id: typeof item.id === "string" && item.id ? item.id.slice(0, 32) : `t${idx + 1}`,
      question: typeof item.question === "string" ? item.question : "",
      answer: typeof item.answer === "string" ? item.answer : ""
    }))
    .slice(0, 10);
}

function toFormValues(data: AdminSettingsResponse): SettingsFormValues {
  return {
    displayName: data.displayName,
    city: data.city,
    addressNote: data.addressNote,
    phone: data.phone,
    whatsappPhone: data.whatsappPhone.startsWith("+") ? data.whatsappPhone : `+${data.whatsappPhone}`,
    telegramUsername: data.telegramUsername ?? "",
    telegramChatId: data.telegramChatId ?? "",
    timezone: data.timezone,
    slotStepMinutes: data.slotStepMinutes,
    prepAssistantEnabled: data.prepAssistantEnabled,
    prepTopics: parsePrepTopics(data.prepTopics),
    disclaimerText: data.disclaimerText
  };
}

export function SettingsTab({ slug }: { slug: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const onUnauth = () => router.push("/admin/login");

  const { register, control, handleSubmit, reset, watch, setValue, formState } = useForm<SettingsFormValues>({
    defaultValues: {
      displayName: "", city: "", addressNote: "", phone: "", whatsappPhone: "",
      telegramUsername: "", telegramChatId: "", timezone: "Europe/Moscow",
      slotStepMinutes: 60, prepAssistantEnabled: true, prepTopics: [], disclaimerText: ""
    }
  });
  const { fields, append, remove } = useFieldArray({ control, name: "prepTopics", keyName: "fieldKey" });

  const settingsQuery = useQuery({
    queryKey: ["admin-settings"],
    refetchOnWindowFocus: false,
    queryFn: () => adminFetchJson<AdminSettingsResponse>("/api/admin/settings", undefined, onUnauth)
  });

  const currentStep = Number(watch("slotStepMinutes")) || 60;
  const savedStep = settingsQuery.data?.slotStepMinutes;
  const stepOptions = Array.from(new Set([60, 90, 120, currentStep, ...(savedStep ? [savedStep] : [])])).sort((a, b) => a - b);

  useEffect(() => {
    if (settingsQuery.data && !formState.isDirty) reset(toFormValues(settingsQuery.data));
  }, [settingsQuery.data, formState.isDirty, reset]);

  const saveMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      adminFetchJson<AdminSettingsResponse>("/api/admin/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }, onUnauth),
    onSuccess: (updated) => {
      setFormError(null);
      setSavedMsg("Настройки сохранены");
      reset(toFormValues(updated));
      queryClient.setQueryData(["admin-settings"], updated);
      queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      router.refresh();
    },
    onError: (err: Error) => {
      setSavedMsg(null);
      setFormError(err.message);
    }
  });

  function onSubmit(values: SettingsFormValues) {
    setFormError(null);
    setSavedMsg(null);
    const parsed = masterSettingsSchema.safeParse({
      ...values,
      telegramUsername: values.telegramUsername.trim() || null,
      telegramChatId: values.telegramChatId.trim() || null,
      slotStepMinutes: Number(values.slotStepMinutes)
    });
    if (!parsed.success) return setFormError(parsed.error.issues[0]?.message ?? "Проверьте корректность полей");
    saveMutation.mutate(parsed.data);
  }

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[0.85fr_1.15fr]">
      <ShareLinksCard slug={slug} />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5 rounded-[26px] border border-[#26310E]/10 bg-white p-5 shadow-[0_14px_30px_-22px_rgba(31,38,18,0.18)]">
        <h2 className="text-[15px] font-semibold text-[#1F2612]">Профиль, Telegram и памятка</h2>
        {settingsQuery.isLoading && <div className="h-40 animate-pulse rounded-2xl bg-[#F4F5EE]" />}
        {settingsQuery.isError && <p className="text-xs font-semibold text-[#8E291C]">{settingsQuery.error.message}</p>}
        {!settingsQuery.isLoading && !settingsQuery.isError && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[#36401E]">Имя / кабинет<input {...register("displayName")} className={INPUT_CLS} /></label>
              <label className="block text-xs font-semibold text-[#36401E]">Город<input {...register("city")} className={INPUT_CLS} /></label>
            </div>
            <label className="block text-xs font-semibold text-[#36401E]">Адрес / ориентир<input {...register("addressNote")} className={INPUT_CLS} /></label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[#36401E]">Телефон<input {...register("phone")} className={INPUT_CLS} /></label>
              <label className="block text-xs font-semibold text-[#36401E]">WhatsApp номер<input {...register("whatsappPhone")} className={INPUT_CLS} /></label>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[#36401E]">Telegram username<input {...register("telegramUsername")} placeholder="@username" className={INPUT_CLS} /></label>
              <label className="block text-xs font-semibold text-[#36401E]">
                Telegram Chat ID для уведомлений
                <input {...register("telegramChatId")} placeholder="Например: 123456789" className={INPUT_CLS} />
                <span className="mt-1 block text-xs font-normal text-[#4E553D]">Откройте бота и отправьте /start — бот пришлёт ваш Chat ID.</span>
              </label>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[#36401E]">
                Часовой пояс (IANA)
                <input {...register("timezone")} list="iana-tz-list" className={INPUT_CLS} />
                <datalist id="iana-tz-list">{COMMON_TIMEZONES.map((tz) => <option key={tz} value={tz} />)}</datalist>
              </label>
              <div>
                <span className="block text-xs font-semibold text-[#36401E]">Шаг сетки слотов</span>
                <div role="group" aria-label="Шаг сетки слотов" className="mt-1 flex gap-1 rounded-full bg-[#F4F5EE] p-1">
                  {stepOptions.map((step) => {
                    const active = currentStep === step;
                    return (
                      <button
                        key={step}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setValue("slotStepMinutes", step, { shouldDirty: true, shouldValidate: true })}
                        className={`relative min-h-[34px] flex-1 cursor-pointer whitespace-nowrap rounded-full px-2 text-xs font-semibold tabular-nums transition active:scale-[0.96] ${
                          active
                            ? "text-white"
                            : "text-[#4E553D] hover:text-[#1F2612]"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="settings-step-pill"
                            transition={{ type: "spring", stiffness: 440, damping: 34 }}
                            className="absolute inset-0 rounded-full bg-[#334014] shadow-sm"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10">{step} мин</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="space-y-3 border-t border-[#26310E]/10 pt-3.5">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#1F2612]">
                <input type="checkbox" {...register("prepAssistantEnabled")} className="h-4 w-4 accent-[#334014]" />
                Показывать блок «Подготовка к сеансу»
              </label>
              {fields.map((field, idx) => (
                <div key={field.fieldKey} className="space-y-2 rounded-2xl border border-[#26310E]/10 bg-[#F4F5EE] p-3">
                  <input type="hidden" {...register(`prepTopics.${idx}.id`)} />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#36401E]">Тема #{idx + 1}</span>
                    <button type="button" onClick={() => remove(idx)} className="min-h-[36px] cursor-pointer rounded-full px-2.5 text-xs font-semibold text-[#8E291C] hover:bg-[#FCEEEC]">Удалить</button>
                  </div>
                  <input aria-label={`Вопрос темы #${idx + 1}`} {...register(`prepTopics.${idx}.question`)} placeholder="Вопрос" className="min-h-[38px] w-full rounded-xl border border-[#26310E]/14 bg-white px-3 text-xs text-[#1F2612]" />
                  <textarea aria-label={`Ответ темы #${idx + 1}`} rows={2} {...register(`prepTopics.${idx}.answer`)} placeholder="Ответ" className="w-full rounded-xl border border-[#26310E]/14 bg-white px-3 py-2 text-xs text-[#1F2612]" />
                </div>
              ))}
              {fields.length < 10 && (
                <button type="button" onClick={() => append({ id: `t${Date.now().toString(36)}`, question: "", answer: "" })} className="min-h-[38px] cursor-pointer rounded-full border border-[#26310E]/14 bg-[#F4F5EE] px-4 text-xs font-semibold text-[#1F2612] hover:bg-[#EAECE0]">
                  + Добавить тему
                </button>
              )}
              <label className="block text-xs font-semibold text-[#36401E]">
                Дисклеймер под памяткой
                <textarea rows={2} {...register("disclaimerText")} className="mt-1 w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3.5 py-2.5 text-xs text-[#1F2612] focus:border-[#334014] focus:bg-white focus:outline-none" />
              </label>
            </div>
          </>
        )}
        {formError && <p role="alert" className="text-xs font-semibold text-[#8E291C]">{formError}</p>}
        {savedMsg && <p className="text-xs font-semibold text-[#2E3E10]">{savedMsg}</p>}
        <button type="submit" disabled={saveMutation.isPending || settingsQuery.isLoading || settingsQuery.isError} className="min-h-[48px] w-full cursor-pointer rounded-full bg-[#334014] px-5 text-xs font-semibold text-white transition hover:bg-[#26310E] active:scale-[0.985] disabled:opacity-50">
          {saveMutation.isPending ? "Сохранение..." : "Сохранить настройки"}
        </button>
      </form>
    </div>
  );
}

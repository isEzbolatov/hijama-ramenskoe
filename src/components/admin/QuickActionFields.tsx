"use client";

import { PhoneInputField } from "@/components/PhoneInputField";
import type { AdminServiceItem, ContactChannel } from "./admin-types";
import { HourPickerField } from "./HourPickerField";

export interface QuickBookFieldsProps {
  activeServices: AdminServiceItem[];
  serviceId: string;
  date: string;
  hourLabel: string;
  availableHours: string[];
  hoursEmptyLabel?: string;
  clientName: string;
  clientPhone: string;
  contactChannel: ContactChannel;
  comment: string;
  onServiceChange: (id: string) => void;
  onDateChange: (val: string) => void;
  onHourChange: (val: string) => void;
  onClientNameChange: (val: string) => void;
  onClientPhoneChange: (val: string) => void;
  onChannelChange: (ch: ContactChannel) => void;
  onCommentChange: (val: string) => void;
}

export function QuickBookFields(p: QuickBookFieldsProps) {
  return (
    <>
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#36401E]">Процедура</span>
        <div className="grid grid-cols-3 gap-1.5">
          {p.activeServices.map((srv) => {
            const active = (p.serviceId || p.activeServices[0]?.id) === srv.id;
            return (
              <button
                key={srv.id}
                type="button"
                aria-pressed={active}
                onClick={() => p.onServiceChange(srv.id)}
                className={`min-h-[40px] cursor-pointer truncate rounded-2xl border px-2 text-xs font-semibold transition active:scale-[0.96] ${
                  active
                    ? "border-[#334014] bg-[#334014] text-white"
                    : "border-[#26310E]/12 bg-[#F4F5EE] text-[#1F2612] hover:bg-[#EAECE0]"
                }`}
              >
                {srv.title}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <label className="block text-xs font-semibold text-[#36401E]">
          Дата
          <input
            type="date"
            value={p.date}
            onChange={(e) => p.onDateChange(e.target.value)}
            className="mt-1 h-[42px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3 text-xs font-semibold text-[#1F2612] focus:border-[#334014] focus:bg-white focus:outline-none"
          />
        </label>
        <div>
          <span className="block text-xs font-semibold text-[#36401E]">Время</span>
          <HourPickerField
            value={p.hourLabel}
            options={p.availableHours}
            emptyLabel={p.hoursEmptyLabel}
            onChange={p.onHourChange}
          />
        </div>
      </div>

      <div>
        <label htmlFor="quick-client-name" className="mb-1 block text-xs font-semibold text-[#36401E]">
          Имя клиента
        </label>
        <input
          id="quick-client-name"
          type="text"
          value={p.clientName}
          onChange={(e) => p.onClientNameChange(e.target.value)}
          placeholder="Например, Абдуллах"
          className="min-h-[44px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3.5 text-sm text-[#1F2612] placeholder:text-[#555C44] focus:border-[#334014] focus:bg-white focus:outline-none"
        />
      </div>

      <PhoneInputField
        id="quick-client-phone"
        label="Телефон"
        value={p.clientPhone}
        onValueChange={p.onClientPhoneChange}
      />

      <div className="grid grid-cols-3 gap-1.5">
        {(["WHATSAPP", "PHONE", "TELEGRAM"] as ContactChannel[]).map((ch) => (
          <button
            key={ch}
            type="button"
            aria-pressed={p.contactChannel === ch}
            onClick={() => p.onChannelChange(ch)}
            className={`min-h-[38px] cursor-pointer rounded-full border text-xs font-semibold transition active:scale-[0.96] ${
              p.contactChannel === ch
                ? "border-[#334014] bg-[#334014] text-white"
                : "border-[#26310E]/12 bg-[#F4F5EE] text-[#1F2612]"
            }`}
          >
            {ch === "WHATSAPP" ? "WhatsApp" : ch === "PHONE" ? "Звонок" : "Telegram"}
          </button>
        ))}
      </div>

      <input
        type="text"
        aria-label="Заметка мастера"
        value={p.comment}
        onChange={(e) => p.onCommentChange(e.target.value)}
        maxLength={400}
        placeholder="Заметка (например: записался по звонку)"
        className="min-h-[42px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3.5 text-xs text-[#1F2612] placeholder:text-[#555C44] focus:border-[#334014] focus:bg-white focus:outline-none"
      />
    </>
  );
}

export interface QuickBlockFieldsProps {
  blockFullDay: boolean;
  date: string;
  hourLabel: string;
  blockEndHour: string;
  blockReason: string;
  onFullDayChange: (val: boolean) => void;
  onDateChange: (val: string) => void;
  onStartChange: (val: string) => void;
  onEndChange: (val: string) => void;
  onReasonChange: (val: string) => void;
}

export function QuickBlockFields(p: QuickBlockFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-2 gap-1 rounded-full bg-[#F4F5EE] p-1">
        {[
          { full: false, label: "Интервал часов" },
          { full: true, label: "Весь день" }
        ].map((item) => {
          const active = p.blockFullDay === item.full;
          return (
            <button
              key={item.label}
              type="button"
              aria-pressed={active}
              onClick={() => p.onFullDayChange(item.full)}
              className={`min-h-[38px] cursor-pointer rounded-full text-xs font-semibold transition-all duration-200 ease-out active:scale-[0.97] ${
                active ? "bg-[#334014] text-white shadow-sm" : "text-[#4E553D] hover:text-[#1F2612]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <label className="block text-xs font-semibold text-[#36401E]">
          Дата
          <input
            type="date"
            value={p.date}
            onChange={(e) => p.onDateChange(e.target.value)}
            className="mt-1 h-[42px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3 text-xs font-semibold text-[#1F2612]"
          />
        </label>
        {!p.blockFullDay && (
          <>
            <label className="block text-xs font-semibold text-[#36401E]">
              С
              <input
                type="time"
                value={p.hourLabel}
                onChange={(e) => p.onStartChange(e.target.value)}
                className="mt-1 h-[42px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3 text-xs font-semibold text-[#1F2612]"
              />
            </label>
            <label className="block text-xs font-semibold text-[#36401E]">
              До
              <input
                type="time"
                value={p.blockEndHour}
                onChange={(e) => p.onEndChange(e.target.value)}
                className="mt-1 h-[42px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3 text-xs font-semibold text-[#1F2612]"
              />
            </label>
          </>
        )}
      </div>

      <input
        type="text"
        aria-label="Причина блокировки"
        value={p.blockReason}
        onChange={(e) => p.onReasonChange(e.target.value)}
        maxLength={160}
        placeholder="Причина (например: личные дела, пятничный намаз)"
        className="min-h-[42px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3.5 text-xs text-[#1F2612] placeholder:text-[#555C44] focus:border-[#334014] focus:bg-white focus:outline-none"
      />
    </>
  );
}

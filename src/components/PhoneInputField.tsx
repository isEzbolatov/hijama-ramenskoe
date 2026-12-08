"use client";

import type { FocusEventHandler, InputHTMLAttributes, Ref } from "react";
import { formatPhoneInput } from "@/lib/phone";

interface PhoneInputFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type" | "inputMode"> {
  id: string;
  label: string;
  value: string;
  onValueChange: (formatted: string) => void;
  inputRef?: Ref<HTMLInputElement>;
  labelClassName?: string;
  inputClassName?: string;
}

export function PhoneInputField({
  id,
  label,
  value,
  onValueChange,
  inputRef,
  onFocus,
  onBlur,
  name,
  labelClassName = "mb-1 block text-xs font-semibold text-[#36401E]",
  inputClassName = "min-h-[44px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-3.5 text-sm text-[#1F2612] placeholder:text-[#555C44] tabular-nums transition focus:border-[#334014] focus:bg-white focus:outline-none",
  ...rest
}: PhoneInputFieldProps) {
  const handleFocus: FocusEventHandler<HTMLInputElement> = (e) => {
    const input = e.currentTarget;
    if (input.value === "+7 ") {
      const len = input.value.length;
      requestAnimationFrame(() => input.setSelectionRange(len, len));
    }
    onFocus?.(e);
  };

  return (
    <div>
      <label htmlFor={id} className={labelClassName}>
        {label}
      </label>
      <input
        ref={inputRef}
        id={id}
        name={name}
        type="tel"
        inputMode="tel"
        value={value}
        onChange={(e) => onValueChange(formatPhoneInput(e.target.value, value))}
        onFocus={handleFocus}
        onBlur={onBlur}
        placeholder="+7 999 123-45-67"
        className={inputClassName}
        {...rest}
      />
      <p className="mt-1 text-[11px] text-[#4E553D]">
        По умолчанию +7; для другой страны замените код (например, +375).
      </p>
    </div>
  );
}

export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("9")) {
    return `+7${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("8")) {
    return `+7${digits.slice(1)}`;
  }
  if (digits.length >= 11 && digits.length <= 15 && !digits.startsWith("0")) {
    return `+${digits}`;
  }
  return null;
}

export function formatPhoneInput(nextValue: string, prevValue = ""): string {
  if (nextValue.length < prevValue.length) {
    return nextValue;
  }

  const lastPlus = nextValue.lastIndexOf("+");
  const slice = lastPlus > 0 ? nextValue.slice(lastPlus) : nextValue;
  const digits = slice.replace(/\D/g, "").slice(0, 15);

  if (!digits) {
    return slice.includes("+") ? "+" : "";
  }

  let normalized = digits;
  const hasPlusPrefix = slice.trimStart().startsWith("+");
  if (!hasPlusPrefix && digits.startsWith("9") && digits.length <= 10) {
    normalized = `7${digits}`;
  } else if (!hasPlusPrefix && digits.length === 11 && digits.startsWith("8")) {
    normalized = `7${digits.slice(1)}`;
  } else if (digits.length === 12 && digits.startsWith("789")) {
    normalized = `7${digits.slice(2)}`;
  }

  if (normalized.startsWith("7")) {
    const rest = normalized.slice(1, 11);
    if (rest.length === 0) return "+7 ";
    if (rest.length <= 3) return `+7 ${rest}`;
    if (rest.length <= 6) return `+7 ${rest.slice(0, 3)} ${rest.slice(3)}`;
    if (rest.length <= 8) return `+7 ${rest.slice(0, 3)} ${rest.slice(3, 6)}-${rest.slice(6)}`;
    return `+7 ${rest.slice(0, 3)} ${rest.slice(3, 6)}-${rest.slice(6, 8)}-${rest.slice(8, 10)}`;
  }

  return `+${normalized}`;
}

export function buildWhatsappLink(whatsappPhone: string, message: string): string {
  const normalized = normalizePhone(whatsappPhone);
  const digits = normalized ? normalized.slice(1) : whatsappPhone.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

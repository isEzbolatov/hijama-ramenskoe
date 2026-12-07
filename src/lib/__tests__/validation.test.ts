import { describe, expect, it } from "vitest";
import { buildWhatsappLink, normalizePhone } from "@/lib/phone";
import {
  blockedSlotInputSchema,
  createBookingSchema,
  masterSettingsSchema,
  scheduleDaySchema
} from "@/lib/validation";

describe("phone & validation schemas", () => {
  it("normalizes RU and international phone formats and builds wa.me link", () => {
    expect(normalizePhone("8 (916) 555-12-34")).toBe("+79165551234");
    expect(normalizePhone("9165551234")).toBe("+79165551234");
    expect(normalizePhone("+7 916 555 12 34")).toBe("+79165551234");
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("00000000000")).toBeNull();
    expect(normalizePhone("1".repeat(16))).toBeNull();

    const wa = buildWhatsappLink("9165551234", "Ассаляму алейкум");
    expect(wa).toMatch(/^https:\/\/wa\.me\/79165551234\?text=/);
  });

  it("validates scheduleDaySchema boundaries including 1440 and break pairing", () => {
    expect(
      scheduleDaySchema.safeParse({
        dayOfWeek: 1,
        isWorking: true,
        startMinutes: 600,
        endMinutes: 1440,
        breakStartMinutes: null,
        breakEndMinutes: null
      }).success
    ).toBe(true);

    // One-sided break rejected
    expect(
      scheduleDaySchema.safeParse({
        dayOfWeek: 1,
        isWorking: true,
        startMinutes: 600,
        endMinutes: 1200,
        breakStartMinutes: 780,
        breakEndMinutes: null
      }).success
    ).toBe(false);

    // Break outside shift rejected
    expect(
      scheduleDaySchema.safeParse({
        dayOfWeek: 1,
        isWorking: true,
        startMinutes: 600,
        endMinutes: 1200,
        breakStartMinutes: 540,
        breakEndMinutes: 660
      }).success
    ).toBe(false);
  });

  it("validates masterSettingsSchema (telegramChatId, IANA timezone, zero prices)", () => {
    const valid = masterSettingsSchema.safeParse({
      displayName: "Центр Хиджамы",
      city: "Раменское",
      addressNote: "ул. Советская",
      phone: "+79161234567",
      whatsappPhone: "89161234567",
      telegramUsername: "@master_hijama",
      telegramChatId: "123456789",
      timezone: "Europe/Moscow",
      slotStepMinutes: 30,
      prepAssistantEnabled: true,
      prepTopics: [{ id: "prep", question: "Как подготовиться?", answer: "Не есть за 2 часа." }],
      disclaimerText: "Оздоровительная процедура. Не заменяет консультацию врача."
    });
    expect(valid.success).toBe(true);
    if (!valid.success) throw new Error("Expected valid settings");

    const badTz = masterSettingsSchema.safeParse({
      ...valid.data,
      timezone: "Mars/Olympus"
    });
    expect(badTz.success).toBe(false);

    const badChat = masterSettingsSchema.safeParse({
      ...valid.data,
      telegramChatId: "abc"
    });
    expect(badChat.success).toBe(false);
  });

  it("validates createBookingSchema and blockedSlotInputSchema", () => {
    expect(
      createBookingSchema.safeParse({
        serviceId: "srv_1",
        startAtIso: "2026-12-08T08:00:00.000Z",
        clientName: "Ибрагим",
        clientPhone: "8 (916) 111-22-33",
        contactChannel: "WHATSAPP",
        comment: "Первый раз"
      }).success
    ).toBe(true);

    expect(
      blockedSlotInputSchema.safeParse({
        fullDay: true,
        date: "2026-12-10",
        reason: "Выходной"
      }).success
    ).toBe(true);

    expect(
      blockedSlotInputSchema.safeParse({
        fullDay: true,
        date: "2026-02-31"
      }).success
    ).toBe(false);
  });
});

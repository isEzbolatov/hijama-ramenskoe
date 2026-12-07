import { z } from "zod";
import { normalizePhone } from "./phone";
import { isValidCalendarDate, isValidTimeZone } from "./slot-engine";

const phoneSchema = z
  .string()
  .trim()
  .min(10, "Укажите корректный номер телефона")
  .max(32, "Слишком длинный номер")
  .refine((val) => normalizePhone(val) !== null, "Укажите корректный номер телефона");

export const prepTopicSchema = z.object({
  id: z.string().trim().min(1).max(32),
  question: z.string().trim().min(2).max(120),
  answer: z.string().trim().min(2).max(600)
});

export const createBookingSchema = z.object({
  serviceId: z.string().trim().min(1, "Выберите процедуру"),
  startAtIso: z.string().datetime({ offset: true, message: "Некорректная дата и время" }),
  clientName: z.string().trim().min(2, "Укажите имя (минимум 2 символа)").max(80),
  clientPhone: phoneSchema,
  contactChannel: z.enum(["WHATSAPP", "TELEGRAM", "PHONE"]),
  comment: z.string().trim().max(400).optional(),
  telegramInitData: z.string().max(4096).optional()
});

export const adminLoginSchema = z.object({
  login: z.string().trim().min(2, "Введите логин").max(64),
  password: z.string().min(6, "Минимум 6 символов").max(128)
});

const serviceFieldsSchema = z.object({
  title: z.string().trim().min(2, "Минимум 2 символа").max(100),
  description: z.string().trim().max(300),
  durationMinutes: z.number().int().min(10).max(240),
  sortOrder: z.number().int().min(0).max(1000),
  isActive: z.boolean()
});

export const serviceInputSchema = serviceFieldsSchema.extend({
  description: serviceFieldsSchema.shape.description.default(""),
  sortOrder: serviceFieldsSchema.shape.sortOrder.default(0),
  isActive: serviceFieldsSchema.shape.isActive.default(true)
});

export const serviceUpdateSchema = serviceFieldsSchema
  .partial()
  .refine((obj) => Object.keys(obj).length > 0, "Укажите хотя бы одно поле для обновления");

export const scheduleDaySchema = z
  .object({
    dayOfWeek: z.number().int().min(1).max(7),
    isWorking: z.boolean(),
    startMinutes: z.number().int().min(0).max(1439),
    endMinutes: z.number().int().min(1).max(1440),
    breakStartMinutes: z.number().int().min(0).max(1439).nullable(),
    breakEndMinutes: z.number().int().min(1).max(1440).nullable()
  })
  .superRefine((val, ctx) => {
    if (val.startMinutes >= val.endMinutes) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Конец смены должен быть позже начала" });
    }
    const hasStart = val.breakStartMinutes !== null;
    const hasEnd = val.breakEndMinutes !== null;
    if (hasStart !== hasEnd) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Укажите начало и конец перерыва" });
      return;
    }
    if (
      val.breakStartMinutes !== null &&
      val.breakEndMinutes !== null &&
      (val.breakStartMinutes < val.startMinutes ||
        val.breakStartMinutes >= val.breakEndMinutes ||
        val.breakEndMinutes > val.endMinutes)
    ) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Перерыв должен быть внутри рабочего дня" });
    }
  });

export const weeklyScheduleSchema = z
  .array(scheduleDaySchema)
  .length(7)
  .refine((days) => new Set(days.map((d) => d.dayOfWeek)).size === 7, "Нужны все 7 дней недели");

export const blockedSlotInputSchema = z.union([
  z.object({
    fullDay: z.literal(true),
    date: z.string().refine(isValidCalendarDate, "Укажите корректную дату YYYY-MM-DD"),
    reason: z.string().trim().max(160).optional()
  }),
  z
    .object({
      fullDay: z.literal(false),
      startAtIso: z.string().datetime({ offset: true }),
      endAtIso: z.string().datetime({ offset: true }),
      reason: z.string().trim().max(160).optional()
    })
    .refine((v) => new Date(v.endAtIso) > new Date(v.startAtIso), {
      message: "Конец блокировки должен быть позже начала"
    })
]);

export const masterSettingsSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(60),
  addressNote: z.string().trim().min(2).max(180),
  phone: phoneSchema,
  whatsappPhone: phoneSchema,
  telegramUsername: z
    .string()
    .trim()
    .regex(/^@?[A-Za-z0-9_]{3,32}$/, "Некорректный Telegram username")
    .nullable(),
  telegramChatId: z
    .string()
    .trim()
    .regex(/^-?\d{5,20}$/, "Chat ID должен содержать только цифры")
    .nullable(),
  timezone: z.string().trim().refine(isValidTimeZone, "Неизвестный часовой пояс IANA"),
  slotStepMinutes: z.number().int().min(5).max(120),
  prepAssistantEnabled: z.boolean(),
  prepTopics: z.array(prepTopicSchema).max(10),
  disclaimerText: z.string().trim().min(10).max(500)
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(["CONFIRMED", "CANCELLED_BY_MASTER"])
});

export const adminCreateBookingSchema = z.object({
  serviceId: z.string().trim().min(1, "Выберите процедуру"),
  startAtIso: z.string().datetime({ offset: true, message: "Некорректная дата и время" }),
  clientName: z.string().trim().min(2, "Укажите имя клиента (минимум 2 символа)").max(80),
  clientPhone: phoneSchema,
  contactChannel: z.enum(["WHATSAPP", "TELEGRAM", "PHONE"]).default("WHATSAPP"),
  comment: z.string().trim().max(400).optional()
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type AdminCreateBookingInput = z.infer<typeof adminCreateBookingSchema>;
export type MasterSettingsInput = z.infer<typeof masterSettingsSchema>;
export type ScheduleDayInput = z.infer<typeof scheduleDaySchema>;
export type ServiceInput = z.infer<typeof serviceInputSchema>;
export type BlockedSlotInput = z.infer<typeof blockedSlotInputSchema>;

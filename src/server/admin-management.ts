import "server-only";
import type { Prisma } from "@prisma/client";
import { DomainError } from "@/lib/errors";
import { normalizePhone } from "@/lib/phone";
import { getTimezoneDayBoundsUtc } from "@/lib/slot-engine";
import {
  blockedSlotInputSchema,
  masterSettingsSchema,
  serviceInputSchema,
  serviceUpdateSchema,
  weeklyScheduleSchema
} from "@/lib/validation";
import { prisma } from "./db";

export const MASTER_SETTINGS_SELECT = {
  id: true,
  slug: true,
  displayName: true,
  city: true,
  addressNote: true,
  phone: true,
  whatsappPhone: true,
  telegramUsername: true,
  telegramChatId: true,
  timezone: true,
  slotStepMinutes: true,
  prepAssistantEnabled: true,
  prepTopics: true,
  disclaimerText: true
} satisfies Prisma.MasterSelect;

const SERVICE_SELECT = {
  id: true,
  title: true,
  description: true,
  durationMinutes: true,
  sortOrder: true,
  isActive: true
} satisfies Prisma.ServiceSelect;

export async function getMasterSchedule(masterId: string) {
  return prisma.workingSchedule.findMany({
    where: { masterId },
    orderBy: { dayOfWeek: "asc" },
    select: {
      dayOfWeek: true,
      isWorking: true,
      startMinutes: true,
      endMinutes: true,
      breakStartMinutes: true,
      breakEndMinutes: true
    }
  });
}

export async function replaceMasterSchedule(masterId: string, rawInput: unknown) {
  const days = weeklyScheduleSchema.parse(rawInput);

  await prisma.$transaction(
    days.map((day) =>
      prisma.workingSchedule.upsert({
        where: { masterId_dayOfWeek: { masterId, dayOfWeek: day.dayOfWeek } },
        update: {
          isWorking: day.isWorking,
          startMinutes: day.startMinutes,
          endMinutes: day.endMinutes,
          breakStartMinutes: day.breakStartMinutes,
          breakEndMinutes: day.breakEndMinutes
        },
        create: {
          masterId,
          dayOfWeek: day.dayOfWeek,
          isWorking: day.isWorking,
          startMinutes: day.startMinutes,
          endMinutes: day.endMinutes,
          breakStartMinutes: day.breakStartMinutes,
          breakEndMinutes: day.breakEndMinutes
        }
      })
    )
  );

  return getMasterSchedule(masterId);
}

export async function listMasterBlocks(masterId: string) {
  const blocks = await prisma.blockedSlot.findMany({
    where: { masterId },
    orderBy: { startAt: "asc" },
    select: { id: true, startAt: true, endAt: true, reason: true }
  });
  return blocks.map((b) => ({
    id: b.id,
    startAtIso: b.startAt.toISOString(),
    endAtIso: b.endAt.toISOString(),
    reason: b.reason
  }));
}

export async function createMasterBlock(masterId: string, rawInput: unknown) {
  const input = blockedSlotInputSchema.parse(rawInput);
  let startAt: Date;
  let endAt: Date;

  if (input.fullDay) {
    const master = await prisma.master.findUnique({
      where: { id: masterId },
      select: { timezone: true }
    });
    if (!master) throw new DomainError("NOT_FOUND", 404, "Мастер не найден");
    const bounds = getTimezoneDayBoundsUtc(input.date, master.timezone, 1);
    startAt = bounds.startUtc;
    endAt = bounds.endUtc;
  } else {
    startAt = new Date(input.startAtIso);
    endAt = new Date(input.endAtIso);
  }

  const block = await prisma.blockedSlot.create({
    data: {
      masterId,
      startAt,
      endAt,
      reason: input.reason?.trim() || null
    },
    select: { id: true, startAt: true, endAt: true, reason: true }
  });

  return {
    id: block.id,
    startAtIso: block.startAt.toISOString(),
    endAtIso: block.endAt.toISOString(),
    reason: block.reason
  };
}

export async function deleteMasterBlock(masterId: string, blockId: string) {
  const deleted = await prisma.blockedSlot.deleteMany({
    where: { id: blockId, masterId }
  });
  if (deleted.count === 0) {
    throw new DomainError("NOT_FOUND", 404, "Блокировка не найдена");
  }
  return { ok: true };
}

export async function listMasterServices(masterId: string) {
  return prisma.service.findMany({
    where: { masterId },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    select: SERVICE_SELECT
  });
}

export async function createMasterService(masterId: string, rawInput: unknown) {
  const input = serviceInputSchema.parse(rawInput);
  return prisma.service.create({
    data: { masterId, ...input },
    select: SERVICE_SELECT
  });
}

export async function updateMasterService(masterId: string, serviceId: string, rawInput: unknown) {
  const input = serviceUpdateSchema.parse(rawInput);
  const updated = await prisma.service.updateMany({
    where: { id: serviceId, masterId },
    data: input
  });
  if (updated.count === 0) {
    throw new DomainError("NOT_FOUND", 404, "Процедура не найдена");
  }

  return prisma.service.findFirst({
    where: { id: serviceId, masterId },
    select: SERVICE_SELECT
  });
}

export async function getMasterSettings(masterId: string) {
  const master = await prisma.master.findUnique({
    where: { id: masterId },
    select: MASTER_SETTINGS_SELECT
  });
  if (!master) throw new DomainError("NOT_FOUND", 404, "Мастер не найден");
  return master;
}

export async function updateMasterSettings(masterId: string, rawInput: unknown) {
  const input = masterSettingsSchema.parse(rawInput);
  const phone = normalizePhone(input.phone);
  const waPhone = normalizePhone(input.whatsappPhone);
  if (!phone || !waPhone) {
    throw new DomainError("VALIDATION_ERROR", 400, "Укажите корректный номер телефона");
  }

  const tgUsername = input.telegramUsername
    ? input.telegramUsername.replace(/^@+/, "").trim() || null
    : null;

  return prisma.master.update({
    where: { id: masterId },
    data: {
      displayName: input.displayName,
      city: input.city,
      addressNote: input.addressNote,
      phone,
      whatsappPhone: waPhone.slice(1),
      telegramUsername: tgUsername,
      telegramChatId: input.telegramChatId?.trim() || null,
      timezone: input.timezone,
      slotStepMinutes: input.slotStepMinutes,
      prepAssistantEnabled: input.prepAssistantEnabled,
      prepTopics: input.prepTopics as Prisma.InputJsonValue,
      disclaimerText: input.disclaimerText
    },
    select: MASTER_SETTINGS_SELECT
  });
}

import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    master: { findUnique: vi.fn(), update: vi.fn() },
    workingSchedule: { findMany: vi.fn(), upsert: vi.fn() },
    blockedSlot: { findMany: vi.fn(), create: vi.fn(), deleteMany: vi.fn() },
    service: { findMany: vi.fn(), create: vi.fn(), updateMany: vi.fn(), findFirst: vi.fn() },
    $transaction: vi.fn(async (ops: Promise<unknown>[]) => Promise.all(ops))
  }
}));

vi.mock("@/server/db", () => ({ prisma: mockPrisma }));

import {
  createMasterBlock,
  deleteMasterBlock,
  getMasterSettings,
  MASTER_SETTINGS_SELECT,
  replaceMasterSchedule,
  updateMasterService,
  updateMasterSettings
} from "@/server/admin-management";

describe("admin-management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("createMasterBlock converts fullDay date to exact UTC day bounds in master.timezone", async () => {
    mockPrisma.master.findUnique.mockResolvedValue({ timezone: "Europe/Moscow" });
    mockPrisma.blockedSlot.create.mockImplementation(async ({ data }) => ({
      id: "blk_1",
      startAt: data.startAt,
      endAt: data.endAt,
      reason: data.reason
    }));

    const res = await createMasterBlock("m_1", {
      fullDay: true,
      date: "2026-12-08",
      reason: "Выезд"
    });

    expect(res.startAtIso).toBe("2026-12-07T21:00:00.000Z");
    expect(res.endAtIso).toBe("2026-12-08T21:00:00.000Z");
  });

  it("deleteMasterBlock & updateMasterService scope strictly by masterId and return 404 on IDOR", async () => {
    mockPrisma.blockedSlot.deleteMany.mockResolvedValueOnce({ count: 0 });
    await expect(deleteMasterBlock("m_other", "blk_1")).rejects.toMatchObject({
      code: "NOT_FOUND",
      statusCode: 404
    });
    expect(mockPrisma.blockedSlot.deleteMany).toHaveBeenCalledWith({
      where: { id: "blk_1", masterId: "m_other" }
    });

    // Partial patch should only pass { isActive: false } without overwriting description/sortOrder
    mockPrisma.service.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(
      updateMasterService("m_other", "srv_1", { isActive: false })
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
    expect(mockPrisma.service.updateMany).toHaveBeenCalledWith({
      where: { id: "srv_1", masterId: "m_other" },
      data: { isActive: false }
    });
  });

  it("getMasterSettings & updateMasterSettings exclude passwordHash and save telegramChatId", async () => {
    expect("passwordHash" in MASTER_SETTINGS_SELECT).toBe(false);
    expect("adminLogin" in MASTER_SETTINGS_SELECT).toBe(false);

    mockPrisma.master.findUnique.mockResolvedValue({ id: "m_1", telegramChatId: "998877" });
    await getMasterSettings("m_1");
    expect(mockPrisma.master.findUnique).toHaveBeenCalledWith({
      where: { id: "m_1" },
      select: MASTER_SETTINGS_SELECT
    });

    mockPrisma.master.update.mockResolvedValue({ id: "m_1", telegramChatId: "123456789" });
    await updateMasterSettings("m_1", {
      displayName: "Центр Хиджамы",
      city: "Раменское",
      addressNote: "ул. Советская",
      phone: "8 (916) 111-22-33",
      whatsappPhone: "+7 916 111-22-33",
      telegramUsername: "@hijama_master",
      telegramChatId: "123456789",
      timezone: "Europe/Moscow",
      slotStepMinutes: 30,
      prepAssistantEnabled: true,
      prepTopics: [{ id: "prep", question: "Подготовка", answer: "Не есть 2 часа." }],
      disclaimerText: "Оздоровительная процедура, не заменяет консультацию врача."
    });

    expect(mockPrisma.master.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "m_1" },
        select: MASTER_SETTINGS_SELECT,
        data: expect.objectContaining({
          telegramUsername: "hijama_master",
          telegramChatId: "123456789",
          phone: "+79161112233",
          whatsappPhone: "79161112233"
        })
      })
    );
  });

  it("replaceMasterSchedule validates all 7 days including 24:00 (1440)", async () => {
    const validWeek = [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => ({
      dayOfWeek,
      isWorking: dayOfWeek !== 7,
      startMinutes: 600,
      endMinutes: 1440,
      breakStartMinutes: null,
      breakEndMinutes: null
    }));
    mockPrisma.workingSchedule.upsert.mockResolvedValue({});
    mockPrisma.workingSchedule.findMany.mockResolvedValue(validWeek);

    const res = await replaceMasterSchedule("m_1", validWeek);
    expect(res).toHaveLength(7);
    expect(mockPrisma.workingSchedule.upsert).toHaveBeenCalledTimes(7);
  });

  it("handles interval block (fullDay: false), successful updateMasterService, and invalid schedule rejection", async () => {
    mockPrisma.blockedSlot.create.mockImplementationOnce(async ({ data }) => ({
      id: "blk_2",
      startAt: data.startAt,
      endAt: data.endAt,
      reason: data.reason
    }));

    const intervalBlock = await createMasterBlock("m_1", {
      fullDay: false,
      startAtIso: "2026-12-08T08:00:00.000Z",
      endAtIso: "2026-12-08T10:00:00.000Z",
      reason: "Обед"
    });
    expect(intervalBlock.id).toBe("blk_2");
    expect(intervalBlock.startAtIso).toBe("2026-12-08T08:00:00.000Z");

    mockPrisma.service.updateMany.mockResolvedValueOnce({ count: 1 });
    mockPrisma.service.findFirst.mockResolvedValueOnce({ id: "srv_1", durationMinutes: 60 });
    await expect(
      updateMasterService("m_1", "srv_1", { durationMinutes: 60 })
    ).resolves.toMatchObject({ id: "srv_1", durationMinutes: 60 });

    await expect(
      replaceMasterSchedule("m_1", [
        {
          dayOfWeek: 1,
          isWorking: true,
          startMinutes: 600,
          endMinutes: 1200,
          breakStartMinutes: 1100,
          breakEndMinutes: 1300 // перерыв за границей смены + неполная неделя
        }
      ])
    ).rejects.toThrow();
  });
});

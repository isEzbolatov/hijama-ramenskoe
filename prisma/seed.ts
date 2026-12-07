import { PrismaClient } from "@prisma/client";
import { randomBytes, scryptSync } from "node:crypto";

const prisma = new PrismaClient();

function hashSeedPassword(plain: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(plain, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

const DEFAULT_PREP_TOPICS = [
  {
    id: "prep",
    question: "Как подготовиться?",
    answer:
      "За 2–3 часа до сеанса не ешьте тяжёлую пищу, выпейте тёплой воды. Приходите в спокойном состоянии и свободной одежде."
  },
  {
    id: "contra",
    question: "Противопоказания",
    answer:
      "Сеанс не проводится при выраженной анемии, низкой свёртываемости крови, высокой температуре, острых инфекциях, истощении и низком давлении."
  },
  {
    id: "duration",
    question: "Сколько длится сеанс?",
    answer:
      "Обычно 40–50 минут: короткий опрос самочувствия, подготовка кожи, постановка и бережная обработка. Спешки нет."
  },
  {
    id: "sterile",
    question: "Стерильность и расходники",
    answer:
      "Используются только одноразовые стерильные банки, лезвия и перчатки — вскрываются при вас и сразу утилизируются."
  },
  {
    id: "after",
    question: "Что нельзя после?",
    answer:
      "В первые 24 часа исключите баню, сауну, бассейн и тяжёлые тренировки. Принимайте тёплый душ без жёсткой мочалки."
  },
  {
    id: "tests",
    question: "Нужны ли анализы?",
    answer:
      "При хорошем самочувствии для профилактики не обязательны. Если принимаете препараты для разжижения крови или есть хронические диагнозы — напишите в комментарии."
  }
];

const DEFAULT_SERVICES = [
  {
    title: "Хиджама",
    description: "Оздоровительная процедура со стерильными одноразовыми расходниками.",
    durationMinutes: 60,
    sortOrder: 1
  },
  {
    title: "Массаж",
    description: "Восстановительный массаж для снятия напряжения и усталости.",
    durationMinutes: 60,
    sortOrder: 2
  },
  {
    title: "Фитобочка",
    description: "Кедровая паровая кабина с натуральными травяными сборами.",
    durationMinutes: 60,
    sortOrder: 3
  }
];

async function main() {
  const adminLogin = process.env.SEED_ADMIN_LOGIN?.trim() || "master";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();

  if (!adminPassword || adminPassword.length < 8 || adminPassword === "change_me_local_only") {
    throw new Error(
      "SEED_ADMIN_PASSWORD must be set (min 8 chars and not placeholder) before running seed."
    );
  }

  const master = await prisma.master.upsert({
    where: { slug: "ramenskoe" },
    update: {},
    create: {
      slug: "ramenskoe",
      displayName: "Кабинет хиджамы",
      city: "Раменское",
      addressNote: "ул. Советская (точный адрес отправляется после записи)",
      phone: "+79000000000",
      whatsappPhone: "79000000000",
      telegramUsername: null,
      telegramChatId: null,
      timezone: "Europe/Moscow",
      slotStepMinutes: 60,
      prepAssistantEnabled: true,
      prepTopics: DEFAULT_PREP_TOPICS,
      disclaimerText:
        "Оздоровительная процедура. Не заменяет очную консультацию врача и назначенное лечение. При плохом самочувствии запись переносится без ограничений.",
      adminLogin,
      passwordHash: hashSeedPassword(adminPassword)
    }
  });

  const existingServices = await prisma.service.findMany({
    where: { masterId: master.id },
    select: { title: true }
  });
  const existingTitles = new Set(existingServices.map((s) => s.title.trim().toLowerCase()));
  const missingServices = DEFAULT_SERVICES.filter(
    (srv) => !existingTitles.has(srv.title.trim().toLowerCase())
  );
  if (missingServices.length > 0) {
    await prisma.service.createMany({
      data: missingServices.map((srv) => ({ ...srv, masterId: master.id, isActive: true }))
    });
  }

  for (let dayOfWeek = 1; dayOfWeek <= 7; dayOfWeek += 1) {
    await prisma.workingSchedule.upsert({
      where: { masterId_dayOfWeek: { masterId: master.id, dayOfWeek } },
      update: {},
      create: {
        masterId: master.id,
        dayOfWeek,
        isWorking: dayOfWeek !== 7,
        startMinutes: 10 * 60,
        endMinutes: 20 * 60,
        breakStartMinutes: dayOfWeek === 7 ? null : 13 * 60,
        breakEndMinutes: dayOfWeek === 7 ? null : 14 * 60
      }
    });
  }
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import type {
  AdminBlockItem,
  AdminBookingItem,
  AdminServiceItem
} from "@/components/admin/admin-types";
import type { PrepTopic } from "@/components/booking/types";
import { addCalendarDays, localDateTimeToUtc, utcToLocalInfo, type ScheduleDay } from "@/lib/slot-engine";

export interface DemoMasterSettings {
  slug: string;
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
  prepTopics: PrepTopic[];
  disclaimerText: string;
}

export interface DemoBookingRecord extends AdminBookingItem {
  cancelToken: string;
}

export interface DemoState {
  version: number;
  master: DemoMasterSettings;
  services: AdminServiceItem[];
  schedule: ScheduleDay[];
  blocks: AdminBlockItem[];
  bookings: DemoBookingRecord[];
}

export const DEMO_STORAGE_KEY = "hijama_ramenskoe_demo_v1";

const DEFAULT_PREP_TOPICS: PrepTopic[] = [
  {
    id: "prep",
    question: "Как подготовиться к сеансу?",
    answer:
      "За 2–3 часа до процедуры не ешьте тяжёлую пищу, выпейте тёплой воды. Приходите в спокойном состоянии и свободной одежде."
  },
  {
    id: "sterile",
    question: "Стерильность и расходники",
    answer:
      "Используются только одноразовые стерильные банки, лезвия и перчатки — вскрываются при вас и сразу утилизируются."
  },
  {
    id: "barrel",
    question: "Как проходит кедровая фитобочка?",
    answer:
      "Голова остаётся снаружи — легко дышать и нет нагрузки на сосуды. Пар с травами мягко прогревает тело, затем 10–15 минут спокойного отдыха."
  },
  {
    id: "after",
    question: "Что нельзя после процедуры?",
    answer:
      "В первые 24 часа исключите баню, сауну, бассейн и тяжёлые тренировки. Принимайте тёплый душ без жёсткой мочалки."
  }
];

function makeSlotIso(dateStr: string, hour: number, timezone: string): { start: string; end: string } {
  const start = localDateTimeToUtc(dateStr, hour * 60, timezone);
  const end = localDateTimeToUtc(dateStr, (hour + 1) * 60, timezone);
  return { start: start.toISOString(), end: end.toISOString() };
}

export function createInitialDemoState(): DemoState {
  const timezone = "Europe/Moscow";
  const today = utcToLocalInfo(new Date(), timezone).date;
  const tomorrow = addCalendarDays(today, 1);
  const past1 = addCalendarDays(today, -14);
  const past2 = addCalendarDays(today, -32);

  const services: AdminServiceItem[] = [
    {
      id: "srv-hijama",
      title: "Хиджама",
      description: "Оздоровительный сеанс со стерильными одноразовыми расходниками.",
      durationMinutes: 60,
      sortOrder: 1,
      isActive: true
    },
    {
      id: "srv-massage",
      title: "Массаж",
      description: "Восстановительный массаж спины и тела для снятия напряжения.",
      durationMinutes: 60,
      sortOrder: 2,
      isActive: true
    },
    {
      id: "srv-barrel",
      title: "Фитобочка",
      description: "Кедровая паровая кабина с натуральными травяными сборами.",
      durationMinutes: 60,
      sortOrder: 3,
      isActive: true
    }
  ];

  const schedule: ScheduleDay[] = [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => ({
    dayOfWeek,
    isWorking: dayOfWeek !== 7,
    startMinutes: 10 * 60,
    endMinutes: 20 * 60,
    breakStartMinutes: dayOfWeek === 7 ? null : 13 * 60,
    breakEndMinutes: dayOfWeek === 7 ? null : 14 * 60
  }));

  const sToday12 = makeSlotIso(today, 12, timezone);
  const sToday14 = makeSlotIso(today, 14, timezone);
  const sToday16 = makeSlotIso(today, 16, timezone);
  const sTom11 = makeSlotIso(tomorrow, 11, timezone);
  const sTom15 = makeSlotIso(tomorrow, 15, timezone);
  const sPast1 = makeSlotIso(past1, 15, timezone);
  const sPast2 = makeSlotIso(past2, 11, timezone);

  const bookings: DemoBookingRecord[] = [
    {
      id: "demo-bk-1",
      cancelToken: "demo-tok-timur-today",
      clientName: "Тимур Ахмедов",
      clientPhone: "+79264182209",
      contactChannel: "WHATSAPP",
      telegramUsername: null,
      comment: "Просил напомнить за час в WhatsApp, приеду сразу после смены.",
      status: "NEW",
      startAtIso: sToday12.start,
      endAtIso: sToday12.end,
      service: { id: services[2].id, title: services[2].title, durationMinutes: 60 }
    },
    {
      id: "demo-bk-2",
      cancelToken: "demo-tok-ismail-today",
      clientName: "Исмаил Эзболатов",
      clientPhone: "+79165043318",
      contactChannel: "WHATSAPP",
      telegramUsername: null,
      comment: null,
      status: "CONFIRMED",
      startAtIso: sToday14.start,
      endAtIso: sToday14.end,
      service: { id: services[0].id, title: services[0].title, durationMinutes: 60 }
    },
    {
      id: "demo-bk-3",
      cancelToken: "demo-tok-ruslan-today",
      clientName: "Руслан Магомедов",
      clientPhone: "+79037714520",
      contactChannel: "TELEGRAM",
      telegramUsername: "ruslan_m",
      comment: "Спина и шейно-воротниковая зона.",
      status: "CONFIRMED",
      startAtIso: sToday16.start,
      endAtIso: sToday16.end,
      service: { id: services[1].id, title: services[1].title, durationMinutes: 60 }
    },
    {
      id: "demo-bk-4",
      cancelToken: "demo-tok-abdullah-tom",
      clientName: "Абдуллах Каримов",
      clientPhone: "+79258841200",
      contactChannel: "PHONE",
      telegramUsername: null,
      comment: "Первый раз на хиджаму, уточнил подготовку.",
      status: "NEW",
      startAtIso: sTom11.start,
      endAtIso: sTom11.end,
      service: { id: services[0].id, title: services[0].title, durationMinutes: 60 }
    },
    {
      id: "demo-bk-5",
      cancelToken: "demo-tok-muhammad-tom",
      clientName: "Мухаммад Саидов",
      clientPhone: "+79153320987",
      contactChannel: "WHATSAPP",
      telegramUsername: null,
      comment: null,
      status: "CONFIRMED",
      startAtIso: sTom15.start,
      endAtIso: sTom15.end,
      service: { id: services[2].id, title: services[2].title, durationMinutes: 60 }
    },
    {
      id: "demo-bk-hist-1",
      cancelToken: "demo-tok-timur-past1",
      clientName: "Тимур Ахмедов",
      clientPhone: "+79264182209",
      contactChannel: "WHATSAPP",
      telegramUsername: null,
      comment: null,
      status: "CONFIRMED",
      startAtIso: sPast1.start,
      endAtIso: sPast1.end,
      service: { id: services[0].id, title: services[0].title, durationMinutes: 60 }
    },
    {
      id: "demo-bk-hist-2",
      cancelToken: "demo-tok-timur-past2",
      clientName: "Тимур Ахмедов",
      clientPhone: "+79264182209",
      contactChannel: "WHATSAPP",
      telegramUsername: null,
      comment: null,
      status: "CONFIRMED",
      startAtIso: sPast2.start,
      endAtIso: sPast2.end,
      service: { id: services[1].id, title: services[1].title, durationMinutes: 60 }
    }
  ];

  return {
    version: 1,
    master: {
      slug: "ramenskoe",
      displayName: "Кабинет оздоровления",
      city: "Раменское",
      addressNote: "ул. Советская (точный адрес отправляется после записи)",
      phone: "+79000000000",
      whatsappPhone: "79000000000",
      telegramUsername: null,
      telegramChatId: null,
      timezone,
      slotStepMinutes: 60,
      prepAssistantEnabled: true,
      prepTopics: DEFAULT_PREP_TOPICS,
      disclaimerText:
        "Оздоровительная процедура. Не заменяет очную консультацию врача. При плохом самочувствии запись переносится без ограничений."
    },
    services,
    schedule,
    blocks: [],
    bookings
  };
}

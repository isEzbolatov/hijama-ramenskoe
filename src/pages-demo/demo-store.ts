import type { PublicTicketDto } from "@/components/booking/BookingTicketClient";
import { buildWhatsappLink, normalizePhone } from "@/lib/phone";
import {
  computeAvailableDays,
  isValidTimeZone,
  localDateTimeToUtc,
  utcToLocalInfo
} from "@/lib/slot-engine";
import {
  adminCreateBookingSchema,
  blockedSlotInputSchema,
  createBookingSchema,
  masterSettingsSchema,
  serviceInputSchema,
  serviceUpdateSchema,
  updateBookingStatusSchema,
  weeklyScheduleSchema
} from "@/lib/validation";
import {
  createInitialDemoState,
  DEMO_STORAGE_KEY,
  type DemoBookingRecord,
  type DemoState
} from "./demo-seed";

let memoryState: DemoState | null = null;

function isValidDemoState(raw: unknown): raw is DemoState {
  if (!raw || typeof raw !== "object") return false;
  const s = raw as Partial<DemoState>;
  return (
    s.version === 1 &&
    Boolean(s.master) &&
    typeof s.master?.timezone === "string" &&
    isValidTimeZone(s.master.timezone) &&
    Array.isArray(s.services) &&
    Array.isArray(s.schedule) &&
    Array.isArray(s.blocks) &&
    Array.isArray(s.bookings)
  );
}

function safeDecode(val: string): string {
  try {
    return decodeURIComponent(val);
  } catch {
    return val;
  }
}

export function loadDemoState(): DemoState {
  if (memoryState) return memoryState;
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValidDemoState(parsed)) {
        memoryState = parsed;
        return memoryState;
      }
    }
  } catch {
    // Storage unavailable or corrupted: fall back to fresh seed
  }
  memoryState = createInitialDemoState();
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(memoryState));
  } catch {
    // In-memory cache keeps working even without localStorage
  }
  return memoryState;
}

export function saveDemoState(state: DemoState): void {
  memoryState = state;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in private browsing
  }
  window.dispatchEvent(new Event("demo-state-updated"));
}

export function resetDemoState(): DemoState {
  const fresh = createInitialDemoState();
  saveDemoState(fresh);
  return fresh;
}

export function getDemoTicketByToken(token: string): PublicTicketDto | null {
  const state = loadDemoState();
  const booking = state.bookings.find((b) => b.cancelToken === token);
  return booking ? buildTicketDto(booking, state) : null;
}

function buildTicketDto(b: DemoBookingRecord, state: DemoState): PublicTicketDto {
  const dt = new Intl.DateTimeFormat("ru-RU", {
    timeZone: state.master.timezone,
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(b.startAtIso));
  const waMsg = `Ассаляму алейкум! Я записался(лась) на ${b.service.title} (${dt}), имя: ${b.clientName}.`;
  return {
    cancelToken: b.cancelToken,
    clientName: b.clientName,
    contactChannel: b.contactChannel,
    status: b.status,
    startAtIso: b.startAtIso,
    endAtIso: b.endAtIso,
    canCancel: b.status === "NEW" || b.status === "CONFIRMED",
    service: { title: b.service.title, durationMinutes: b.service.durationMinutes },
    master: {
      slug: state.master.slug,
      displayName: state.master.displayName,
      city: state.master.city,
      addressNote: state.master.addressNote,
      timezone: state.master.timezone
    },
    whatsappUrl: buildWhatsappLink(state.master.whatsappPhone, waMsg)
  };
}

function jsonResp(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
}

function errResp(code: string, message: string, status: number): Response {
  return jsonResp({ error: { code, message } }, status);
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

async function parseReqBody(init?: RequestInit): Promise<unknown> {
  if (!init?.body || typeof init.body !== "string") return {};
  try {
    return JSON.parse(init.body);
  } catch {
    return {};
  }
}

function hasOverlap(state: DemoState, startMs: number, endMs: number): boolean {
  const bkConflict = state.bookings.some(
    (b) =>
      (b.status === "NEW" || b.status === "CONFIRMED") &&
      new Date(b.startAtIso).getTime() < endMs &&
      new Date(b.endAtIso).getTime() > startMs
  );
  if (bkConflict) return true;
  return state.blocks.some(
    (bl) => new Date(bl.startAtIso).getTime() < endMs && new Date(bl.endAtIso).getTime() > startMs
  );
}

export async function handleDemoApiRequest(urlStr: string, init?: RequestInit): Promise<Response> {
  const url = new URL(urlStr, window.location.origin);
  const path = url.pathname;
  const method = (init?.method ?? "GET").toUpperCase();
  const state = loadDemoState();

  if (method === "GET" && /^\/api\/public\/masters\/[^/]+\/slots$/.test(path)) {
    const serviceId = url.searchParams.get("serviceId") ?? "";
    const srv = state.services.find((s) => s.id === serviceId && s.isActive);
    if (!srv) return errResp("NOT_FOUND", "Процедура не найдена", 404);
    const nowUtc = new Date();
    const todayLocal = utcToLocalInfo(nowUtc, state.master.timezone).date;
    const busy = [
      ...state.blocks.map((bl) => ({ startAt: new Date(bl.startAtIso), endAt: new Date(bl.endAtIso) })),
      ...state.bookings
        .filter((b) => b.status === "NEW" || b.status === "CONFIRMED")
        .map((b) => ({ startAt: new Date(b.startAtIso), endAt: new Date(b.endAtIso) }))
    ];
    const days = computeAvailableDays({
      fromDate: todayLocal,
      daysCount: 14,
      timezone: state.master.timezone,
      nowUtc,
      slotStepMinutes: state.master.slotStepMinutes,
      serviceDurationMinutes: srv.durationMinutes,
      schedules: state.schedule,
      busyIntervals: busy
    });
    return jsonResp({ timezone: state.master.timezone, serviceDurationMinutes: srv.durationMinutes, days });
  }

  if (method === "POST" && /^\/api\/public\/masters\/[^/]+\/bookings$/.test(path)) {
    const parsed = createBookingSchema.safeParse(await parseReqBody(init));
    if (!parsed.success) return errResp("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Проверьте поля", 400);
    const srv = state.services.find((s) => s.id === parsed.data.serviceId && s.isActive);
    if (!srv) return errResp("NOT_FOUND", "Процедура не найдена", 404);
    const startAt = new Date(parsed.data.startAtIso);
    const endAt = new Date(startAt.getTime() + srv.durationMinutes * 60_000);
    if (hasOverlap(state, startAt.getTime(), endAt.getTime())) {
      return errResp("SLOT_TAKEN", "Это время уже занято. Выберите другой час.", 409);
    }
    const cancelToken = makeId("tok");
    const rec: DemoBookingRecord = {
      id: makeId("bk"),
      cancelToken,
      clientName: parsed.data.clientName,
      clientPhone: normalizePhone(parsed.data.clientPhone) ?? parsed.data.clientPhone,
      contactChannel: parsed.data.contactChannel,
      telegramUsername: null,
      comment: parsed.data.comment?.trim() || null,
      status: "NEW",
      startAtIso: startAt.toISOString(),
      endAtIso: endAt.toISOString(),
      service: { id: srv.id, title: srv.title, durationMinutes: srv.durationMinutes }
    };
    saveDemoState({ ...state, bookings: [...state.bookings, rec] });
    return jsonResp({ cancelToken, bookingUrl: `/b/${cancelToken}`, status: rec.status }, 201);
  }

  const cancelMatch = path.match(/^\/api\/public\/bookings\/([^/]+)\/cancel$/);
  if (method === "POST" && cancelMatch) {
    const token = safeDecode(cancelMatch[1]);
    const rec = state.bookings.find((b) => b.cancelToken === token);
    if (!rec) return errResp("NOT_FOUND", "Запись не найдена", 404);
    if (rec.status === "CANCELLED_BY_MASTER") {
      return errResp("INVALID_STATUS_TRANSITION", "Запись уже отменена мастером", 409);
    }
    if (rec.status === "NEW" || rec.status === "CONFIRMED") {
      rec.status = "CANCELLED_BY_CLIENT";
      saveDemoState({ ...state, bookings: [...state.bookings] });
    }
    return jsonResp(buildTicketDto(rec, state));
  }

  if (path === "/api/admin/bookings" && method === "GET") {
    const sorted = [...state.bookings].sort(
      (a, b) => new Date(a.startAtIso).getTime() - new Date(b.startAtIso).getTime()
    );
    return jsonResp({ timezone: state.master.timezone, bookings: sorted });
  }

  if (path === "/api/admin/bookings" && method === "POST") {
    const parsed = adminCreateBookingSchema.safeParse(await parseReqBody(init));
    if (!parsed.success) return errResp("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Проверьте поля", 400);
    const srv = state.services.find((s) => s.id === parsed.data.serviceId);
    if (!srv) return errResp("NOT_FOUND", "Процедура не найдена", 404);
    const startAt = new Date(parsed.data.startAtIso);
    const endAt = new Date(startAt.getTime() + srv.durationMinutes * 60_000);
    if (hasOverlap(state, startAt.getTime(), endAt.getTime())) {
      return errResp("SLOT_TAKEN", "Это время уже занято или закрыто.", 409);
    }
    const rec: DemoBookingRecord = {
      id: makeId("bk"),
      cancelToken: makeId("tok"),
      clientName: parsed.data.clientName,
      clientPhone: normalizePhone(parsed.data.clientPhone) ?? parsed.data.clientPhone,
      contactChannel: parsed.data.contactChannel,
      telegramUsername: null,
      comment: parsed.data.comment?.trim() || null,
      status: "CONFIRMED",
      startAtIso: startAt.toISOString(),
      endAtIso: endAt.toISOString(),
      service: { id: srv.id, title: srv.title, durationMinutes: srv.durationMinutes }
    };
    saveDemoState({ ...state, bookings: [...state.bookings, rec] });
    return jsonResp({ booking: rec }, 201);
  }

  const patchBk = path.match(/^\/api\/admin\/bookings\/([^/]+)$/);
  if (method === "PATCH" && patchBk) {
    const parsed = updateBookingStatusSchema.safeParse(await parseReqBody(init));
    if (!parsed.success) return errResp("VALIDATION_ERROR", "Некорректный статус", 400);
    const id = safeDecode(patchBk[1]);
    const rec = state.bookings.find((b) => b.id === id);
    if (!rec) return errResp("NOT_FOUND", "Запись не найдена", 404);
    const allowed = parsed.data.status === "CONFIRMED" ? ["NEW"] : ["NEW", "CONFIRMED"];
    if (!allowed.includes(rec.status)) {
      return errResp("INVALID_STATUS_TRANSITION", "Статус записи уже изменился", 409);
    }
    rec.status = parsed.data.status;
    saveDemoState({ ...state, bookings: [...state.bookings] });
    return jsonResp({ id: rec.id, status: rec.status });
  }

  if (path === "/api/admin/schedule" && method === "GET") return jsonResp({ schedule: state.schedule });
  if (path === "/api/admin/schedule" && method === "PUT") {
    const parsed = weeklyScheduleSchema.safeParse(await parseReqBody(init));
    if (!parsed.success) return errResp("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Ошибка графика", 400);
    saveDemoState({ ...state, schedule: parsed.data });
    return jsonResp({ schedule: parsed.data });
  }

  if (path === "/api/admin/blocks" && method === "GET") return jsonResp({ blocks: state.blocks });
  if (path === "/api/admin/blocks" && method === "POST") {
    const parsed = blockedSlotInputSchema.safeParse(await parseReqBody(init));
    if (!parsed.success) return errResp("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Проверьте интервал", 400);
    const startAtIso = parsed.data.fullDay
      ? localDateTimeToUtc(parsed.data.date, 0, state.master.timezone).toISOString()
      : parsed.data.startAtIso;
    const endAtIso = parsed.data.fullDay
      ? localDateTimeToUtc(parsed.data.date, 1440, state.master.timezone).toISOString()
      : parsed.data.endAtIso;
    const block = { id: makeId("blk"), startAtIso, endAtIso, reason: parsed.data.reason ?? null };
    saveDemoState({ ...state, blocks: [...state.blocks, block] });
    return jsonResp(block, 201);
  }
  const delBlk = path.match(/^\/api\/admin\/blocks\/([^/]+)$/);
  if (method === "DELETE" && delBlk) {
    const id = safeDecode(delBlk[1]);
    saveDemoState({ ...state, blocks: state.blocks.filter((bl) => bl.id !== id) });
    return jsonResp({ ok: true });
  }

  if (path === "/api/admin/services" && method === "GET") {
    return jsonResp({ services: [...state.services].sort((a, b) => a.sortOrder - b.sortOrder) });
  }
  if (path === "/api/admin/services" && method === "POST") {
    const parsed = serviceInputSchema.safeParse(await parseReqBody(init));
    if (!parsed.success) return errResp("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Ошибка", 400);
    const created = { id: makeId("srv"), ...parsed.data };
    saveDemoState({ ...state, services: [...state.services, created] });
    return jsonResp(created, 201);
  }
  const patchSrv = path.match(/^\/api\/admin\/services\/([^/]+)$/);
  if (method === "PATCH" && patchSrv) {
    const parsed = serviceUpdateSchema.safeParse(await parseReqBody(init));
    if (!parsed.success) return errResp("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Ошибка", 400);
    const id = safeDecode(patchSrv[1]);
    const srv = state.services.find((s) => s.id === id);
    if (!srv) return errResp("NOT_FOUND", "Услуга не найдена", 404);
    Object.assign(srv, parsed.data);
    saveDemoState({ ...state, services: [...state.services] });
    return jsonResp(srv);
  }

  if (path === "/api/admin/settings" && method === "GET") return jsonResp(state.master);
  if (path === "/api/admin/settings" && method === "PATCH") {
    const parsed = masterSettingsSchema.safeParse(await parseReqBody(init));
    if (!parsed.success) return errResp("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Ошибка", 400);
    const master = {
      ...state.master,
      ...parsed.data,
      whatsappPhone: (normalizePhone(parsed.data.whatsappPhone) ?? parsed.data.whatsappPhone).replace(/^\+/, "")
    };
    saveDemoState({ ...state, master });
    return jsonResp(master);
  }

  if (path === "/api/admin/auth/logout" && method === "POST") return jsonResp({ ok: true });
  return errResp("NOT_FOUND", "Демо-маршрут не найден", 404);
}

let installed = false;
export function installDemoFetchInterceptor(): void {
  if (installed) return;
  installed = true;
  const origFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const urlStr = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    if (urlStr.startsWith("/api/") || urlStr.includes("/api/public/") || urlStr.includes("/api/admin/")) {
      return handleDemoApiRequest(urlStr, init);
    }
    return origFetch(input, init);
  };
}

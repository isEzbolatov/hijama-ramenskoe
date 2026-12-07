export interface TelegramPrefill {
  isMiniApp: boolean;
  initData: string;
  firstName: string;
  username: string;
}

interface TelegramWebAppInstance {
  initData?: string;
  initDataUnsafe?: { user?: { first_name?: string; username?: string } };
  HapticFeedback?: { impactOccurred?: (style: "light" | "medium" | "heavy") => void };
  ready?: () => void;
  expand?: () => void;
}

const EMPTY_PREFILL: TelegramPrefill = { isMiniApp: false, initData: "", firstName: "", username: "" };
let initPromise: Promise<TelegramPrefill> | null = null;

type WindowWithTg = Window & {
  Telegram?: { WebApp?: TelegramWebAppInstance };
  TelegramWebviewProxy?: unknown;
};

function getWindowWithTg(): WindowWithTg | null {
  return typeof window === "undefined" ? null : (window as WindowWithTg);
}

export function isInsideTelegram(): boolean {
  const win = getWindowWithTg();
  if (!win) return false;
  const hash = win.location.hash || "";
  const search = win.location.search || "";
  return Boolean(win.Telegram?.WebApp || win.TelegramWebviewProxy || hash.includes("tgWebApp") || search.includes("tgWebApp"));
}

function readWebAppPrefill(wa: TelegramWebAppInstance | undefined): TelegramPrefill {
  if (!wa) return EMPTY_PREFILL;
  try {
    wa.ready?.();
    wa.expand?.();
  } catch {
    // Игнорируем вне клиента Telegram
  }
  const user = wa.initDataUnsafe?.user;
  return {
    isMiniApp: true,
    initData: wa.initData || "",
    firstName: user?.first_name?.trim() || "",
    username: user?.username?.trim() || ""
  };
}

export async function initTelegramWebApp(): Promise<TelegramPrefill> {
  const win = getWindowWithTg();
  if (!win) return EMPTY_PREFILL;
  if (win.Telegram?.WebApp) return readWebAppPrefill(win.Telegram.WebApp);
  if (!isInsideTelegram()) return EMPTY_PREFILL;
  if (initPromise) return initPromise;

  initPromise = new Promise<TelegramPrefill>((resolve) => {
    const finish = () => {
      const prefill = readWebAppPrefill(getWindowWithTg()?.Telegram?.WebApp);
      if (!prefill.isMiniApp) initPromise = null;
      resolve(prefill);
    };

    const existing = document.getElementById("tg-webapp-sdk") as HTMLScriptElement | null;
    const timer = window.setTimeout(finish, 2500);
    const done = () => {
      window.clearTimeout(timer);
      finish();
    };

    const script = existing ?? document.createElement("script");
    script.addEventListener("load", done, { once: true });
    script.addEventListener("error", done, { once: true });

    if (!existing) {
      script.id = "tg-webapp-sdk";
      script.src = "https://telegram.org/js/telegram-web-app.js";
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return initPromise;
}

export function triggerHaptic(style: "light" | "medium" | "heavy" = "light"): void {
  try {
    getWindowWithTg()?.Telegram?.WebApp?.HapticFeedback?.impactOccurred?.(style);
  } catch {
    // Нет вибрации вне Telegram
  }
}

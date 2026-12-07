export async function adminFetchJson<T>(
  url: string,
  init: RequestInit | undefined,
  onUnauthorized: () => void
): Promise<T> {
  const res = await fetch(url, { cache: "no-store", ...init });
  if (res.status === 401) {
    onUnauthorized();
    throw new Error("Требуется авторизация");
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(json?.error?.message ?? "Ошибка запроса");
  }
  return json as T;
}

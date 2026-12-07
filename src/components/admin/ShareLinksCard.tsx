"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function ShareLinksCard({ slug }: { slug: string }) {
  const [publicUrl, setPublicUrl] = useState(`/m/${encodeURIComponent(slug)}`);
  const [copiedKey, setCopiedKey] = useState<"link" | "template" | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const isHashApp = window.location.hash.startsWith("#/");
    setPublicUrl(
      isHashApp
        ? `${window.location.origin}${window.location.pathname}#/m/${encodeURIComponent(slug)}`
        : `${window.location.origin}/m/${encodeURIComponent(slug)}`
    );
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [slug]);

  const waTemplate = [
    "Ассаляму алейкум! Чтобы не ждать ответа в переписке, выберите удобный день и свободное время онлайн по ссылке:",
    publicUrl,
    "",
    "Запись занимает 15 секунд, регистрация не нужна. После записи сразу придёт подтверждение."
  ].join("\n");

  async function copyText(text: string, key: "link" | "template") {
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopiedKey(null), 2500);
    } catch {
      setCopyError("Не удалось скопировать автоматически — выделите текст вручную.");
    }
  }

  return (
    <section className="space-y-3.5 rounded-[26px] border border-[#26310E]/10 bg-white p-5 shadow-[0_14px_30px_-22px_rgba(31,38,18,0.18)]">
      <div>
        <h2 className="text-[15px] font-semibold text-[#1F2612]">Ссылка и автоответ для WhatsApp Business</h2>
        <p className="mt-2 break-all rounded-2xl border border-[#26310E]/10 bg-[#F4F5EE] px-3.5 py-2.5 text-xs font-semibold text-[#1F2612]">
          {publicUrl}
        </p>
      </div>

      <button
        type="button"
        onClick={() => copyText(publicUrl, "link")}
        className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#334014] px-5 text-xs font-semibold text-white transition hover:bg-[#26310E]"
      >
        {copiedKey === "link" ? (
          <>
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Ссылка скопирована
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Скопировать ссылку для WhatsApp Business
          </>
        )}
      </button>

      <div className="space-y-2.5 border-t border-[#26310E]/10 pt-3.5">
        <p className="text-xs font-semibold text-[#36401E]">Готовый текст приветствия / автоответа</p>
        <pre className="whitespace-pre-wrap rounded-2xl border border-[#26310E]/10 bg-[#F4F5EE] p-3.5 font-sans text-xs leading-relaxed text-[#36401E]">
          {waTemplate}
        </pre>
        <button
          type="button"
          onClick={() => copyText(waTemplate, "template")}
          className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#26310E]/14 bg-white px-5 text-xs font-semibold text-[#1F2612] transition hover:bg-[#EAECE0]"
        >
          {copiedKey === "template" ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Шаблон скопирован
            </>
          ) : (
            "Скопировать шаблон автоответа"
          )}
        </button>
      </div>

      {copyError && <p role="alert" className="text-xs font-semibold text-[#8E291C]">{copyError}</p>}
    </section>
  );
}

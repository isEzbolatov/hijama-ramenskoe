import { ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { AmbientOliveBackdrop } from "@/components/AmbientOliveBackdrop";
import { BrandLogo } from "@/components/BrandLogo";

export default function HomePage() {
  return (
    <div className="relative min-h-dvh overflow-x-clip bg-[#F4F5EE]">
      <AmbientOliveBackdrop />

      <main className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[440px] flex-col justify-center px-4 py-8">
        <div className="enter-drop mb-5 flex items-center gap-3">
          <BrandLogo alt="Кабинет оздоровления" sizeClass="h-11 w-11" ringClass="ring-2 ring-[#334014]/20 shadow-sm" />
          <div>
            <p className="text-sm font-semibold text-[#1F2612]">Кабинет оздоровления</p>
            <p className="text-xs text-[#4E553D]">Хиджама · Массаж · Кедровая фитобочка</p>
          </div>
        </div>

        <h1 className="enter-rise enter-d1 text-[30px] font-semibold leading-[1.12] tracking-[-0.03em] text-[#1F2612]">
          Запись на сеанс
          <span className="block font-normal text-[#4E553D]">за 15 секунд онлайн</span>
        </h1>

        <div className="enter-hero enter-d2 relative mt-5 h-56 overflow-hidden rounded-[26px] shadow-[0_20px_40px_-20px_rgba(31,38,18,0.34)]">
          <Image
            src="/visuals/studio-interior.jpg"
            alt="Кабинет хиджамы, массажа и фитобочки"
            fill
            priority
            sizes="(max-width: 480px) 100vw, 440px"
            className="enter-hero-media enter-d2 object-cover"
          />
          <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-b from-[#1F2612]/10 via-[#1F2612]/20 to-[#1C240E]/82 p-4">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#26310E]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#334014]" aria-hidden="true" />
              Веб и Telegram Mini App
            </span>
            <p className="text-sm font-medium leading-snug text-white">
              Живое почасовое расписание на 14 дней вперёд. Без регистрации и долгих переписок.
            </p>
          </div>
        </div>

        <div className="enter-rise enter-d3 mt-6 flex flex-col gap-2.5">
          <Link
            href="/m/ramenskoe"
            className="flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-[#334014] px-5 text-sm font-semibold text-white shadow-[0_14px_28px_-12px_rgba(38,49,14,0.45)] transition hover:bg-[#26310E]"
          >
            Открыть витрину записи
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          <Link
            href="/admin"
            className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border border-[#26310E]/12 bg-white px-5 text-sm font-semibold text-[#1F2612] transition hover:bg-[#EAECE0]"
          >
            Кабинет мастера
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </main>
    </div>
  );
}

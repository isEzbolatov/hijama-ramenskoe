"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Zap } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { AmbientOliveBackdrop } from "@/components/AmbientOliveBackdrop";
import { BrandLogo } from "@/components/BrandLogo";
import { adminLoginSchema } from "@/lib/validation";

type LoginValues = z.infer<typeof adminLoginSchema>;

export default function AdminLoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [devLoading, setDevLoading] = useState(false);
  const isDev = process.env.NODE_ENV === "development";
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<LoginValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { login: "", password: "" }
  });

  async function onSubmit(values: LoginValues) {
    setServerError(null);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values)
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setServerError(json?.error?.message ?? "Не удалось войти. Проверьте логин и пароль.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setServerError("Ошибка сети. Проверьте подключение и попробуйте снова.");
    }
  }

  async function handleDevQuickLogin() {
    setServerError(null);
    setDevLoading(true);
    try {
      const res = await fetch("/api/dev/quick-admin-login", { method: "POST" });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setServerError(json?.error?.message ?? "Не удалось выполнить быстрый вход");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setServerError("Ошибка сети. Проверьте dev-сервер.");
    } finally {
      setDevLoading(false);
    }
  }

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-[#F4F5EE]">
      <AmbientOliveBackdrop />

      <main className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[400px] flex-col justify-center px-4 py-10">
        <div className="enter-hero rounded-[28px] border border-[#26310E]/10 bg-white p-6 shadow-[0_20px_44px_-24px_rgba(31,38,18,0.22)]">
          <BrandLogo alt="Кабинет мастера" sizeClass="h-12 w-12" ringClass="ring-2 ring-[#334014]/20" />

          <h1 className="mt-4 text-[24px] font-semibold leading-tight tracking-[-0.025em] text-[#1F2612]">
            Кабинет мастера
          </h1>
          <p className="mt-1.5 text-sm leading-snug text-[#4E553D]">
            Управление записями, почасовым графиком и ручными перерывами.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
            <div>
              <label htmlFor="login" className="mb-1.5 block text-xs font-semibold text-[#36401E]">
                Логин
              </label>
              <input
                id="login"
                type="text"
                autoComplete="username"
                placeholder="master"
                {...register("login")}
                className="min-h-[46px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-4 text-sm text-[#1F2612] placeholder:text-[#555C44] transition focus:border-[#334014] focus:bg-white focus:outline-none"
              />
              {errors.login && (
                <p className="mt-1.5 text-xs font-semibold text-[#9E2A1E]">{errors.login.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-[#36401E]">
                Пароль
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                {...register("password")}
                className="min-h-[46px] w-full rounded-2xl border border-[#26310E]/14 bg-[#F4F5EE] px-4 text-sm text-[#1F2612] placeholder:text-[#555C44] transition focus:border-[#334014] focus:bg-white focus:outline-none"
              />
              {errors.password && (
                <p className="mt-1.5 text-xs font-semibold text-[#9E2A1E]">{errors.password.message}</p>
              )}
            </div>

            {serverError && (
              <p role="alert" className="rounded-2xl border border-[#F0C8C1] bg-[#FCEEEC] px-3.5 py-2.5 text-xs font-semibold text-[#8E291C]">
                {serverError}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#334014] px-5 text-sm font-semibold text-white shadow-[0_14px_28px_-12px_rgba(38,49,14,0.45)] transition hover:bg-[#26310E] disabled:opacity-60"
            >
              {isSubmitting ? "Входим..." : "Войти в кабинет"}
              {!isSubmitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>
          </form>

          {isDev && (
            <button
              type="button"
              disabled={devLoading || isSubmitting}
              onClick={handleDevQuickLogin}
              className="mt-3 flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#26310E]/14 bg-[#F4F5EE] px-4 text-xs font-semibold text-[#1F2612] transition hover:bg-[#EAECE0] disabled:opacity-60"
            >
              <Zap className="h-3.5 w-3.5 text-[#334014]" aria-hidden="true" />
              {devLoading ? "Входим в кабинет..." : "Быстрый вход (режим разработки)"}
            </button>
          )}

          <Link
            href="/"
            className="mt-5 flex items-center justify-center gap-1.5 text-xs font-semibold text-[#4E553D] transition hover:text-[#1F2612]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            На главную
          </Link>
        </div>
      </main>
    </div>
  );
}

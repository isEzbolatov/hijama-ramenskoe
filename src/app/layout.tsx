import type { Metadata } from "next";
import { Onest } from "next/font/google";
import type { ReactNode } from "react";
import { Providers } from "@/components/providers";
import "./globals.css";

const onest = Onest({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap"
});

export const metadata: Metadata = {
  title: "Онлайн-запись · Хиджама, массаж и фитобочка",
  description: "Выбор свободного времени по часам и запись онлайн без регистрации"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body className={`${onest.className} min-h-dvh bg-[#F4F5EE] text-[#1F2612] antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

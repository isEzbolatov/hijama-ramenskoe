import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { DevModeSwitcher } from "@/components/DevModeSwitcher";
import { getOptionalMasterSession } from "@/server/auth";
import { prisma } from "@/server/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Кабинет мастера · Онлайн-запись"
};

export default async function AdminPage() {
  const session = await getOptionalMasterSession();
  if (!session) redirect("/admin/login");

  const master = await prisma.master.findUnique({
    where: { id: session.masterId },
    select: {
      slug: true,
      displayName: true,
      city: true,
      timezone: true
    }
  });
  if (!master) redirect("/admin/login");
  const isDev = process.env.NODE_ENV === "development";

  return (
    <>
      <AdminDashboard master={master} />
      {isDev && <DevModeSwitcher mode="to-client" clientSlug={master.slug} />}
    </>
  );
}

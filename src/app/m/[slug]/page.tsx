import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { DevModeSwitcher } from "@/components/DevModeSwitcher";
import { prepTopicSchema } from "@/lib/validation";
import { prisma } from "@/server/db";

export const dynamic = "force-dynamic";

const loadPublicMaster = cache(async (slug: string) => {
  return prisma.master.findUnique({
    where: { slug },
    select: {
      slug: true,
      displayName: true,
      city: true,
      addressNote: true,
      prepAssistantEnabled: true,
      prepTopics: true,
      disclaimerText: true,
      services: {
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
        select: {
          id: true,
          title: true,
          description: true,
          durationMinutes: true
        }
      }
    }
  });
});

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const master = await loadPublicMaster(slug);
  if (!master) return { title: "Запись на хиджаму" };
  return {
    title: `${master.displayName} · ${master.city}`,
    description: "Онлайн-запись на хиджаму: актуальные свободные окна"
  };
}

export default async function MasterPublicPage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const master = await loadPublicMaster(slug);
  if (!master) notFound();

  const parsedTopics = z.array(prepTopicSchema).safeParse(master.prepTopics);
  const isDev = process.env.NODE_ENV === "development";

  return (
    <>
      <BookingFlow
        master={{
          slug: master.slug,
          displayName: master.displayName,
          city: master.city,
          addressNote: master.addressNote,
          prepAssistantEnabled: master.prepAssistantEnabled,
          prepTopics: parsedTopics.success ? parsedTopics.data : [],
          disclaimerText: master.disclaimerText,
          services: master.services
        }}
      />
      {isDev && <DevModeSwitcher mode="to-admin" clientSlug={master.slug} />}
    </>
  );
}

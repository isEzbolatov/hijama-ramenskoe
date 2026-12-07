import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingTicketClient } from "@/components/booking/BookingTicketClient";
import { DomainError } from "@/lib/errors";
import { getBookingByToken } from "@/server/booking-ticket";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ваша запись на хиджаму",
  description: "Статус записи и связь с мастером"
};

export default async function BookingTicketPage({
  params
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  try {
    const ticket = await getBookingByToken(token);
    return <BookingTicketClient initialTicket={ticket} />;
  } catch (err) {
    if (err instanceof DomainError && err.statusCode === 404) {
      notFound();
    }
    throw err;
  }
}

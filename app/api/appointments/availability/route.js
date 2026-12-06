import { NextResponse } from "next/server";
const { prisma } = require("@/lib/prisma");

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const providerId = searchParams.get("providerId");
    const date = searchParams.get("date");
    if (!providerId || !/^[0-9a-f-]{36}$/i.test(providerId) || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json({ error: "A valid provider and appointment date are required." }, { status: 400 });
    }

    const now = new Date();
    const appointments = await prisma.appointment.findMany({
      where: {
        providerId,
        date,
        OR: [
          { status: "PENDING_PAYMENT", paymentExpiresAt: { gt: now } },
          { status: { in: ["PAYMENT_UNDER_REVIEW", "PAYMENT_VERIFIED", "SCHEDULED", "CONFIRMED", "RESCHEDULED"] } },
        ],
      },
      select: { timeSlot: true },
    });

    return NextResponse.json({ unavailableSlots: appointments.map(({ timeSlot }) => timeSlot) });
  } catch (error) {
    console.error("Appointment availability error:", error);
    return NextResponse.json({ error: "Failed to load available time slots." }, { status: 500 });
  }
}
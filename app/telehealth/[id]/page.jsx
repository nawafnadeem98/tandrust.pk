import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";
import DailyTelehealthRoom from "@/components/telehealth/DailyTelehealthRoom";
const { prisma } = require("@/lib/prisma");
const { getSessionUser } = require("@/lib/auth");

export const revalidate = 0; // Dynamic

export default async function TelehealthRoomPage({ params }) {
  const user = await getSessionUser();
  if (!user) redirect(`/login?redirect=/telehealth/${params.id}`);

  const appointment = await prisma.appointment.findUnique({
    where: { id: params.id },
    include: {
      provider: true,
      patient: { select: { id: true, name: true, email: true } },
    },
  });

  if (!appointment) notFound();

  const isPatient = appointment.patientId === user.id;
  const isAdmin = ["ADMIN", "SUPER_ADMIN"].includes(user.role);
  const isAssignedProvider = user.role === "PROVIDER" && appointment.provider.userId === user.id;
  if (!isPatient && !isAssignedProvider && !isAdmin) redirect("/my-account");
  if (!appointment.isTelehealth || appointment.status !== "CONFIRMED") {
    redirect(`/appointments/confirmation/${appointment.id}`);
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-brand-muted">
        <Link href="/" className="hover:text-brand-teal transition-colors">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/telehealth" className="hover:text-brand-teal transition-colors">Telehealth</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-brand-navy font-semibold truncate">Consultation Room</span>
      </nav>

      <DailyTelehealthRoom appointment={appointment} />
    </div>
  );
}

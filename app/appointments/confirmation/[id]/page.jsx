import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { redirect } from "next/navigation";
import {
  CheckCircle2,
  Calendar,
  Clock,
  MapPin,
  Stethoscope,
  Video,
  ChevronRight,
  ShieldCheck,
  Phone,
  Mail,
  User,
} from "lucide-react";
import ConfirmationActions from "@/components/appointments/ConfirmationActions";
import AppointmentProgress from "@/components/appointments/AppointmentProgress";
import PaymentSubmission from "@/components/appointments/PaymentSubmission";
import DoctorAvatar from "@/components/providers/DoctorAvatar";
const { prisma } = require("@/lib/prisma");
const { getSessionUser } = require("@/lib/auth");
const { getPaymentMethods } = require("@/lib/appointmentPayments");

export const revalidate = 0; // Dynamic

export async function generateMetadata({ params }) {
  return {
    title: `Appointment Receipt #${params.id.slice(0, 8)} | tandrust.pk`,
  };
}

export default async function AppointmentConfirmationPage({ params }) {
  const user = await getSessionUser();
  if (!user) redirect(`/login?redirect=/appointments/confirmation/${params.id}`);

  const appointment = await prisma.appointment.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      patientId: true,
      patientName: true,
      patientPhone: true,
      patientEmail: true,
      notes: true,
      date: true,
      timeSlot: true,
      status: true,
      fee: true,
      isPaid: true,
      isTelehealth: true,
      telehealthLink: true,
      cancellationReason: true,
      paymentMethod: true,
      paymentTransactionId: true,
      paymentSubmittedAt: true,
      paymentVerifiedAt: true,
      paymentExpiresAt: true,
      provider: {
        select: {
          id: true,
          title: true,
          fullName: true,
          profileImageUrl: true,
          specialty: true,
          qualifications: true,
          pmcNumber: true,
          city: true,
          clinicAddress: true,
        },
      },
      facility: { select: { id: true, name: true } },
    },
  });

  if (!appointment) notFound();
  const isAdmin = ["ADMIN", "SUPER_ADMIN"].includes(user.role);
  const isProvider = user.role === "PROVIDER" && user.provider?.id === appointment.providerId && user.provider.isVerified && user.provider.verificationStatus === "APPROVED";
  if (appointment.patientId !== user.id && !isAdmin && !isProvider) redirect("/my-account");
  const paymentMethods = getPaymentMethods();
  const statusLabel = appointment.status.replaceAll("_", " ");
  const StatusIcon = appointment.status === "CONFIRMED" ? CheckCircle2 : Clock;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-brand-muted">
        <Link href="/" className="hover:text-brand-teal transition-colors">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/appointments" className="hover:text-brand-teal transition-colors">Appointments</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-brand-navy font-semibold">Confirmation</span>
      </nav>

      {/* Success Receipt Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-brand-border shadow-md space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-brand-border">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${appointment.status === "CONFIRMED" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>
              <StatusIcon className="w-7 h-7" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                Booking Status: {statusLabel}
              </span>
              <h1 className="text-2xl font-extrabold text-brand-navy mt-1">
                {appointment.status === "CONFIRMED" ? "Appointment Confirmed" : "Appointment Request"}
              </h1>
              <p className="text-xs text-brand-muted">
                Reference ID: <strong className="font-mono text-brand-navy">{appointment.id}</strong>
              </p>
            </div>
          </div>

          <div className="text-right sm:border-l sm:border-brand-border sm:pl-6">
            <p className="text-xs text-brand-muted">Consultation Fee</p>
            <p className="text-xl font-extrabold text-brand-navy">
              PKR {appointment.fee.toLocaleString()}
            </p>
            <span className="text-[10px] text-brand-teal font-medium">Payment status: {appointment.isPaid ? "Verified" : "Not verified"}</span>
          </div>
        </div>

        <AppointmentProgress status={appointment.status} />

        {appointment.status === "PENDING_PAYMENT" && appointment.patientId === user.id && (
          <section className="p-5 bg-brand-bg rounded-2xl border border-brand-border space-y-4">
            <div>
              <h2 className="text-base font-bold text-brand-navy">Payment Instructions</h2>
              <p className="text-xs text-brand-muted mt-1">
                Submit PKR {appointment.fee.toLocaleString()} within the payment window ending {appointment.paymentExpiresAt?.toLocaleString() || "soon"}. Your appointment remains unconfirmed until payment is reviewed and approved.
              </p>
            </div>
            <ol className="list-decimal pl-5 text-xs text-brand-text space-y-1">
              <li>Select one of the configured payment methods and transfer the consultation fee.</li>
              <li>Enter the transaction reference exactly as shown by your payment service.</li>
              <li>Upload the JPG or PNG payment screenshot and submit it for manual verification.</li>
              <li>Wait for payment verification and provider approval before attending.</li>
            </ol>
            <PaymentSubmission appointment={appointment} methods={paymentMethods} />
          </section>
        )}

        {appointment.status === "PAYMENT_UNDER_REVIEW" && (
          <div className="p-5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-950">
            <h2 className="font-bold text-sm">Payment Under Review</h2>
            <p className="mt-1">Your payment details were submitted. A provider or administrator must verify them; this appointment is not yet confirmed.</p>
            <p className="mt-2">Method: {appointment.paymentMethod || "—"} · Reference: {appointment.paymentTransactionId || "—"}</p>
          </div>
        )}

        {appointment.status === "PAYMENT_VERIFIED" && (
          <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-950">
            <h2 className="font-bold text-sm">Payment Verified</h2>
            <p className="mt-1">Your payment is verified. The appointment is awaiting provider approval and is not confirmed yet.</p>
          </div>
        )}

        {/* Doctor & Location Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          <div className="p-5 bg-brand-bg rounded-2xl border border-brand-border/70 space-y-3">
            <h2 className="font-bold text-brand-navy uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <Stethoscope className="w-4 h-4 text-brand-teal" />
              <span>Doctor Information</span>
            </h2>
            <div className="flex items-start gap-3">
              <DoctorAvatar src={appointment.provider.profileImageUrl} name={`${appointment.provider.title} ${appointment.provider.fullName}`} className="h-14 w-14" />
              <div className="space-y-1">
                <p className="text-base font-bold text-brand-navy">
                  {appointment.provider.title} {appointment.provider.fullName}
                </p>
              <p className="text-brand-teal font-semibold">{appointment.provider.specialty}</p>
              <p className="text-brand-muted font-mono">{appointment.provider.qualifications}</p>
              <p className="text-slate-500 pt-1">PMC: {appointment.provider.pmcNumber}</p>
              </div>
            </div>
          </div>

          <div className="p-5 bg-brand-bg rounded-2xl border border-brand-border/70 space-y-3">
            <h2 className="font-bold text-brand-navy uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-brand-blue" />
              <span>Date, Time & Location</span>
            </h2>
            <div className="space-y-1.5">
              <p className="font-bold text-brand-navy text-sm">
                📅 {appointment.date} at {appointment.timeSlot}
              </p>
              <p className="flex items-start gap-1 text-brand-muted">
                <MapPin className="w-3.5 h-3.5 text-brand-teal flex-shrink-0 mt-0.5" />
                <span>{appointment.provider.clinicAddress}, {appointment.provider.city}</span>
              </p>
              {appointment.facility && (
                <p className="text-brand-muted">Affiliated Facility: {appointment.facility.name}</p>
              )}
            </div>
          </div>
        </div>

        {/* Telehealth Call Link if applicable */}
        {appointment.isTelehealth && appointment.status === "CONFIRMED" && (
          <div className="p-5 bg-brand-pale-blue rounded-2xl border border-brand-blue/30 space-y-2 text-xs">
            <div className="flex items-center gap-2 text-brand-blue font-bold text-sm">
              <Video className="w-4 h-4" />
              <span>Virtual Telehealth Room Ready</span>
            </div>
            <p className="text-brand-text">
              Your appointment is scheduled as a private online video consultation. Join the room 5 minutes before your slot:
            </p>
            <div className="pt-1">
              <Link
                href={`/telehealth/${appointment.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-blue text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors"
              >
                <span>Enter Video Consultation Room</span>
              </Link>
            </div>
          </div>
        )}

        {/* Patient Record Information */}
        <div className="p-5 bg-white rounded-2xl border border-brand-border space-y-2 text-xs">
          <h2 className="font-bold text-brand-navy uppercase tracking-wider text-[11px]">
            Patient Booking Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-brand-text pt-1">
            <p><strong>Name:</strong> {appointment.patientName}</p>
            <p><strong>Phone:</strong> {appointment.patientPhone}</p>
            <p><strong>Email:</strong> {appointment.patientEmail}</p>
          </div>
          {appointment.notes && (
            <p className="text-brand-muted pt-2 border-t border-brand-border">
              <strong>Patient Notes:</strong> {appointment.notes}
            </p>
          )}
        </div>

        {/* Interactive Actions (Cancel, Print, Reschedule) */}
        <div className="pt-4 border-t border-brand-border flex flex-col sm:flex-row items-center justify-between gap-4">
          <ConfirmationActions appointment={appointment} />

          <Link
            href="/my-account"
            className="text-xs font-semibold text-brand-teal hover:underline"
          >
            Go to My Sehat Dashboard →
          </Link>
        </div>
      </div>
    </div>
  );
}

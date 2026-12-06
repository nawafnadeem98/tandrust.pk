import { NextResponse } from "next/server";
const { prisma } = require("@/lib/prisma");
const { requireAuth } = require("@/lib/auth");
const { appointmentBookingSchema } = require("@/lib/validations");
const { logAudit } = require("@/lib/audit");
const { getPaymentMethods, getPaymentWindowMinutes } = require("@/lib/appointmentPayments");
const { releaseExpiredPaymentHolds, withAppointmentSlotLock, isProviderSlotAvailable } = require("@/lib/appointmentSlots");

function withoutPaymentProof(appointment) {
  if (!appointment) return appointment;
  const { paymentProof, ...safeAppointment } = appointment;
  return safeAppointment;
}

export async function GET(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { user } = auth;
    let appointments = [];
    let notifications = [];
    await releaseExpiredPaymentHolds(prisma);

    if (user.role === "PATIENT") {
      appointments = await prisma.appointment.findMany({
        where: { patientId: user.id },
        include: {
          provider: {
            select: {
              id: true,
              fullName: true,
              title: true,
              specialty: true,
              city: true,
              clinicAddress: true,
              phone: true,
            },
          },
          facility: {
            select: {
              id: true,
              name: true,
              address: true,
              city: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });
      notifications = await prisma.notification.findMany({
        where: { userId: user.id, type: "APPOINTMENT" },
        orderBy: { createdAt: "desc" },
        take: 30,
      });
    } else if (user.role === "PROVIDER") {
      // Find provider record for this user
      const provider = await prisma.provider.findFirst({
        where: { userId: user.id },
      });

      if (!provider) {
        return NextResponse.json({ appointments: [] });
      }
      if (!provider.isVerified || provider.verificationStatus !== "APPROVED") {
        return NextResponse.json({ appointments: [] });
      }
      appointments = await prisma.appointment.findMany({
        where: { providerId: provider.id },
        include: {
          patient: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
            },
          },
        },
        orderBy: { date: "asc" },
      });
    } else if (["ADMIN", "SUPER_ADMIN"].includes(user.role)) {
      appointments = await prisma.appointment.findMany({
        include: {
          patient: { select: { id: true, name: true, email: true } },
          provider: { select: { id: true, fullName: true, specialty: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      });
    }

    return NextResponse.json({
      appointments: appointments.map(withoutPaymentProof),
      notifications,
    });
  } catch (error) {
    console.error("Fetch appointments error:", error);
    return NextResponse.json(
      { error: "Failed to load appointments" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { user } = auth;
    if (user.role !== "PATIENT") {
      return NextResponse.json({ error: "Only patient accounts can request appointments." }, { status: 403 });
    }
    const body = await request.json();
    const paymentMethods = getPaymentMethods();

    if (paymentMethods.length === 0) {
      return NextResponse.json(
        { error: "Online payment instructions are not configured. Please contact the clinic before booking." },
        { status: 503 }
      );
    }

    const result = appointmentBookingSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { error: result.error.errors[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const {
      providerId,
      facilityId,
      serviceName,
      date,
      timeSlot,
      patientName,
      patientPhone,
      patientEmail,
      notes,
      isTelehealth,
    } = result.data;

    // Verify provider exists
    const provider = await prisma.provider.findUnique({
      where: { id: providerId },
    });

    if (!provider) {
      return NextResponse.json(
        { error: "The requested healthcare provider was not found." },
        { status: 404 }
      );
    }
    if (!provider.isVerified || provider.verificationStatus !== "APPROVED") {
      return NextResponse.json(
        { error: "This doctor's profile is not currently accepting appointments." },
        { status: 403 }
      );
    }
    if ((result.data.isTelehealth && (!provider.telehealthEnabled || provider.consultationType === "IN_PERSON")) ||
      (!result.data.isTelehealth && provider.consultationType === "ONLINE")) {
      return NextResponse.json({ error: "The selected consultation type is not offered by this doctor." }, { status: 400 });
    }

    const requestedDate = new Date(`${date}T00:00:00.000Z`);
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    if (Number.isNaN(requestedDate.getTime()) || requestedDate.toISOString().slice(0, 10) !== date || requestedDate < today) {
      return NextResponse.json({ error: "Choose today or a future appointment date." }, { status: 400 });
    }
    const providerAvailabilities = await prisma.providerAvailability.findMany({
      where: { providerId },
      select: { dayOfWeek: true, startTime: true, endTime: true, slotDuration: true, isAvailable: true },
    });
    if (!isProviderSlotAvailable(providerAvailabilities, date, timeSlot)) {
      return NextResponse.json({ error: "The selected time is outside this doctor's available hours." }, { status: 400 });
    }

    const newAppointment = await withAppointmentSlotLock(prisma, { providerId, date, timeSlot }, async (tx, now) => {
      const appointment = await tx.appointment.create({
        data: {
          patientId: user.id,
          providerId,
          facilityId: facilityId || provider.facilityId || null,
          serviceName,
          date,
          timeSlot,
          patientName,
          patientPhone,
          patientEmail,
          notes: notes || null,
          fee: provider.consultationFee,
          isTelehealth,
          paymentExpiresAt: new Date(now.getTime() + getPaymentWindowMinutes() * 60 * 1000),
          telehealthLink: null,
          status: "PENDING_PAYMENT",
        },
        include: {
          provider: {
            select: {
              id: true,
              title: true,
              fullName: true,
              specialty: true,
              city: true,
              clinicAddress: true,
              phone: true,
            },
          },
          facility: true,
        },
      });

      await tx.notification.create({
        data: {
          userId: user.id,
          title: "Appointment requested",
          message: `Your appointment request with ${provider.title} ${provider.fullName} on ${date} at ${timeSlot} is held for ${getPaymentWindowMinutes()} minutes. Submit payment for review to continue.`,
          type: "APPOINTMENT",
          link: `/appointments/confirmation/${appointment.id}`,
        },
      });

      return appointment;
    });

    await logAudit({
      userId: user.id,
      action: "APPOINTMENT_REQUESTED",
      resource: "APPOINTMENT",
      details: {
        appointmentId: newAppointment.id,
        provider: provider.fullName,
        date,
        timeSlot,
      },
      ipAddress: request.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Appointment requested. Complete payment submission before the hold expires.",
        appointment: newAppointment,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Booking error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to book appointment" },
      { status: error.message?.includes("already booked") ? 409 : 500 }
    );
  }
}

// Reschedule or Cancel
export async function PATCH(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { user } = auth;
    const body = await request.json();
    const { appointmentId, action, date, timeSlot, cancellationReason } = body;

    if (!appointmentId) {
      return NextResponse.json(
        { error: "Appointment ID is required" },
        { status: 400 }
      );
    }

    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!appointment) {
      return NextResponse.json(
        { error: "Appointment not found" },
        { status: 404 }
      );
    }

    // Authorization check: patient, assigned provider, or administrator
    const isOwner = appointment.patientId === user.id;
    const assignedProvider = user.role === "PROVIDER"
      ? await prisma.provider.findFirst({ where: { userId: user.id }, select: { id: true, isVerified: true, verificationStatus: true } })
      : null;
    const isProvider = Boolean(assignedProvider && assignedProvider.id === appointment.providerId);
    const isAdmin = ["ADMIN", "SUPER_ADMIN"].includes(user.role);

    if (!isOwner && !isProvider && !isAdmin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }
    if (isProvider && (!assignedProvider.isVerified || assignedProvider.verificationStatus !== "APPROVED")) {
      return NextResponse.json({ error: "Doctor verification is required to manage appointments." }, { status: 403 });
    }

    const canReview = isAdmin || (isProvider && assignedProvider.isVerified && assignedProvider.verificationStatus === "APPROVED");

    if (["VERIFY_PAYMENT", "CONFIRM", "REJECT", "COMPLETE"].includes(action) && !canReview) {
      return NextResponse.json({ error: "Only the assigned verified provider or an administrator can review this appointment." }, { status: 403 });
    }

    if (action === "VERIFY_PAYMENT") {
      if (appointment.status !== "PAYMENT_UNDER_REVIEW") {
        return NextResponse.json({ error: "Only submitted payments can be verified." }, { status: 409 });
      }
      const updated = await prisma.$transaction(async (tx) => {
        const changed = await tx.appointment.updateMany({
          where: { id: appointmentId, status: "PAYMENT_UNDER_REVIEW" },
          data: {
            status: "CONFIRMED",
            isPaid: true,
            paymentVerifiedAt: new Date(),
            paymentVerifiedBy: user.id,
            paymentExpiresAt: null,
          },
        });
        if (!changed.count) throw new Error("Payment status changed. Refresh and try again.");
        await tx.notification.create({
          data: {
            userId: appointment.patientId,
            title: "Appointment confirmed",
            message: `Your payment has been verified and your appointment on ${appointment.date} at ${appointment.timeSlot} is confirmed.`,
            type: "APPOINTMENT",
            link: `/appointments/confirmation/${appointmentId}`,
          },
        });
        return tx.appointment.findUnique({ where: { id: appointmentId } });
      });
      await logAudit({ userId: user.id, action: "APPOINTMENT_PAYMENT_VERIFIED", resource: "APPOINTMENT", details: { appointmentId } });
      await logAudit({ userId: user.id, action: "APPOINTMENT_CONFIRMED", resource: "APPOINTMENT", details: { appointmentId } });
      return NextResponse.json({ success: true, message: "Payment verified and appointment confirmed.", appointment: withoutPaymentProof(updated) });
    }

    if (action === "CONFIRM") {
      if (appointment.status !== "PAYMENT_VERIFIED" || !appointment.isPaid) {
        return NextResponse.json({ error: "Verify the submitted payment before confirming the appointment." }, { status: 409 });
      }
      const updated = await prisma.$transaction(async (tx) => {
        const changed = await tx.appointment.updateMany({
          where: { id: appointmentId, status: "PAYMENT_VERIFIED", isPaid: true },
          data: { status: "CONFIRMED", paymentExpiresAt: null },
        });
        if (!changed.count) throw new Error("Appointment status changed. Refresh and try again.");
        await tx.notification.create({
          data: {
            userId: appointment.patientId,
            title: "Appointment confirmed",
            message: `Your appointment on ${appointment.date} at ${appointment.timeSlot} has been confirmed.`,
            type: "APPOINTMENT",
            link: `/appointments/confirmation/${appointmentId}`,
          },
        });
        return tx.appointment.findUnique({ where: { id: appointmentId } });
      });
      await logAudit({ userId: user.id, action: "APPOINTMENT_CONFIRMED", resource: "APPOINTMENT", details: { appointmentId } });
      return NextResponse.json({ success: true, message: "Appointment confirmed successfully", appointment: withoutPaymentProof(updated) });
    }

    if (action === "REJECT") {
      if (["CONFIRMED", "COMPLETED", "CANCELLED", "REJECTED"].includes(appointment.status)) {
        return NextResponse.json({ error: "This appointment can no longer be rejected." }, { status: 409 });
      }
      const updated = await prisma.$transaction(async (tx) => {
        const changed = await tx.appointment.updateMany({
          where: { id: appointmentId, status: appointment.status },
          data: { status: "REJECTED", cancellationReason: cancellationReason || "Appointment request rejected", paymentExpiresAt: null },
        });
        if (!changed.count) throw new Error("Appointment status changed. Refresh and try again.");
        await tx.notification.create({
          data: {
            userId: appointment.patientId,
            title: "Appointment request rejected",
            message: `Your appointment request for ${appointment.date} at ${appointment.timeSlot} was rejected. Contact the clinic if you need more information.`,
            type: "APPOINTMENT",
            link: `/appointments/confirmation/${appointmentId}`,
          },
        });
        return tx.appointment.findUnique({ where: { id: appointmentId } });
      });
      await logAudit({ userId: user.id, action: "APPOINTMENT_REJECTED", resource: "APPOINTMENT", details: { appointmentId } });
      return NextResponse.json({ success: true, appointment: withoutPaymentProof(updated) });
    }

    if (action === "COMPLETE") {
      if (!["CONFIRMED", "RESCHEDULED", "SCHEDULED"].includes(appointment.status)) {
        return NextResponse.json({ error: "Only confirmed appointments can be marked completed." }, { status: 409 });
      }
      const changed = await prisma.appointment.updateMany({
        where: { id: appointmentId, status: appointment.status },
        data: { status: "COMPLETED" },
      });
      if (!changed.count) return NextResponse.json({ error: "Appointment status changed. Refresh and try again." }, { status: 409 });
      const updated = await prisma.appointment.findUnique({ where: { id: appointmentId } });
      return NextResponse.json({
        success: true,
        message: "Consultation marked as completed",
        appointment: withoutPaymentProof(updated),
      });
    }

    if (action === "CANCEL") {
      if (["COMPLETED", "CANCELLED", "REJECTED"].includes(appointment.status)) {
        return NextResponse.json({ error: "This appointment can no longer be cancelled." }, { status: 409 });
      }
      const updated = await prisma.$transaction(async (tx) => {
        const changed = await tx.appointment.updateMany({
          where: { id: appointmentId, status: appointment.status },
          data: {
            status: "CANCELLED",
            cancellationReason: cancellationReason || "Cancelled by user",
            paymentExpiresAt: null,
          },
        });
        if (!changed.count) throw new Error("Appointment status changed. Refresh and try again.");
        await tx.notification.create({
          data: {
            userId: appointment.patientId,
            title: "Appointment cancelled",
            message: `Your appointment on ${appointment.date} at ${appointment.timeSlot} has been cancelled.`,
            type: "APPOINTMENT",
            link: `/appointments/confirmation/${appointmentId}`,
          },
        });
        return tx.appointment.findUnique({ where: { id: appointmentId } });
      });

      await logAudit({
        userId: user.id,
        action: "APPOINTMENT_CANCELLED",
        resource: "APPOINTMENT",
        details: { appointmentId, reason: cancellationReason },
      });

      return NextResponse.json({
        success: true,
        message: "Appointment cancelled successfully",
        appointment: withoutPaymentProof(updated),
      });
    }

    if (action === "RESCHEDULE") {
      if (!["CONFIRMED", "RESCHEDULED", "SCHEDULED"].includes(appointment.status)) {
        return NextResponse.json({ error: "Only confirmed appointments can be rescheduled." }, { status: 409 });
      }
      if (!date || !timeSlot) {
        return NextResponse.json(
          { error: "New date and timeSlot are required for rescheduling" },
          { status: 400 }
        );
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^(0?[1-9]|1[0-2]):[0-5]\d (AM|PM)$/.test(timeSlot)) {
        return NextResponse.json({ error: "Choose a valid date and time slot." }, { status: 400 });
      }
      const requestedDate = new Date(`${date}T00:00:00.000Z`);
      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);
      if (Number.isNaN(requestedDate.getTime()) || requestedDate < today) {
        return NextResponse.json({ error: "Choose today or a future appointment date." }, { status: 400 });
      }
      const providerAvailabilities = await prisma.providerAvailability.findMany({
        where: { providerId: appointment.providerId },
        select: { dayOfWeek: true, startTime: true, endTime: true, slotDuration: true, isAvailable: true },
      });
      if (!isProviderSlotAvailable(providerAvailabilities, date, timeSlot)) {
        return NextResponse.json({ error: "The selected time is outside this doctor's available hours." }, { status: 400 });
      }

      // Check slot conflict
      const updated = await prisma.$transaction(async (tx) => {
        const slotLockKey = `${appointment.providerId}:${date}:${timeSlot}`;
        await tx.$queryRaw`WITH slot_lock AS MATERIALIZED (
          SELECT pg_advisory_xact_lock(hashtextextended(${slotLockKey}, 0))
        ) SELECT 1 FROM slot_lock`;
        const now = new Date();
        const conflict = await tx.appointment.findFirst({
          where: {
            providerId: appointment.providerId,
            date,
            timeSlot,
            id: { not: appointmentId },
            OR: [
              { status: "PENDING_PAYMENT", paymentExpiresAt: { gt: now } },
              { status: { in: ["PAYMENT_UNDER_REVIEW", "PAYMENT_VERIFIED", "SCHEDULED", "CONFIRMED", "RESCHEDULED"] } },
            ],
          },
        });
        if (conflict) throw new Error(`Slot ${timeSlot} on ${date} is already taken.`);
        const changed = await tx.appointment.updateMany({
          where: { id: appointmentId, status: appointment.status },
          data: { date, timeSlot, status: "RESCHEDULED", paymentExpiresAt: null },
        });
        if (!changed.count) throw new Error("Appointment status changed. Refresh and try again.");
        return tx.appointment.findUnique({ where: { id: appointmentId } });
      });

      return NextResponse.json({
        success: true,
        message: "Appointment rescheduled successfully",
        appointment: withoutPaymentProof(updated),
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Appointment update error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update appointment" },
      { status: error.message?.includes("already booked") || error.message?.includes("status changed") ? 409 : 500 }
    );
  }
}

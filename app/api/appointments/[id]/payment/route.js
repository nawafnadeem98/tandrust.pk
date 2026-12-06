import { NextResponse } from "next/server";
const { prisma } = require("@/lib/prisma");
const { requireAuth } = require("@/lib/auth");
const { encryptDocument } = require("@/lib/doctorPrivacy");
const { getPaymentMethods } = require("@/lib/appointmentPayments");

export const runtime = "nodejs";
const MAX_PROOF_SIZE = 5 * 1024 * 1024;

function detectImageType(bytes) {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  return null;
}

export async function POST(request, { params }) {
  try {
    const auth = await requireAuth(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    if (auth.user.role !== "PATIENT") {
      return NextResponse.json({ error: "Only the patient can submit payment for this appointment." }, { status: 403 });
    }
    if (!process.env.CNIC_ENCRYPTION_KEY) {
      return NextResponse.json({ error: "Secure payment-proof storage is not configured. Please contact support." }, { status: 503 });
    }

    const methods = getPaymentMethods();
    const formData = await request.formData();
    const methodId = String(formData.get("paymentMethod") || "");
    const transactionId = String(formData.get("transactionId") || "").trim();
    const file = formData.get("proof");
    const method = methods.find((item) => item.id === methodId);
    if (!method) return NextResponse.json({ error: "Select a valid payment method." }, { status: 400 });
    if (transactionId.length < 3 || transactionId.length > 100 || !/^[a-zA-Z0-9 ._/-]+$/.test(transactionId)) {
      return NextResponse.json({ error: "Enter a valid transaction ID or payment reference." }, { status: 400 });
    }
    if (!file || typeof file.arrayBuffer !== "function" || file.size === 0) {
      return NextResponse.json({ error: "Upload a payment screenshot to submit for review." }, { status: 400 });
    }
    if (file.size > MAX_PROOF_SIZE) {
      return NextResponse.json({ error: "Payment screenshot must be 5 MB or smaller." }, { status: 400 });
    }

    const proof = Buffer.from(await file.arrayBuffer());
    const mimeType = detectImageType(proof);
    if (!mimeType) return NextResponse.json({ error: "Upload a valid JPG or PNG screenshot." }, { status: 400 });

    const appointment = await prisma.appointment.findUnique({
      where: { id: params.id },
      select: { id: true, patientId: true, status: true, paymentExpiresAt: true, date: true, timeSlot: true },
    });
    if (!appointment || appointment.patientId !== auth.user.id) {
      return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
    }
    if (appointment.status !== "PENDING_PAYMENT") {
      return NextResponse.json({ error: "This appointment is not awaiting payment." }, { status: 409 });
    }
    if (!appointment.paymentExpiresAt || appointment.paymentExpiresAt <= new Date()) {
      await prisma.$transaction(async (tx) => {
        const expired = await tx.appointment.updateMany({
          where: {
            id: appointment.id,
            patientId: auth.user.id,
            status: "PENDING_PAYMENT",
            paymentExpiresAt: { lte: new Date() },
          },
          data: { status: "CANCELLED", cancellationReason: "Payment window expired" },
        });
        if (expired.count) {
          await tx.notification.create({
            data: {
              userId: auth.user.id,
              title: "Appointment hold expired",
              message: `Your payment window for ${appointment.date} at ${appointment.timeSlot} expired and the slot was released. Please book again if you still need the appointment.`,
              type: "APPOINTMENT",
              link: `/appointments/confirmation/${appointment.id}`,
            },
          });
        }
      });
      return NextResponse.json({ error: "The payment window expired and the slot has been released. Please book again." }, { status: 410 });
    }

    const submittedAt = new Date();
    const result = await prisma.$transaction(async (tx) => {
      const changed = await tx.appointment.updateMany({
        where: {
          id: appointment.id,
          patientId: auth.user.id,
          status: "PENDING_PAYMENT",
          paymentExpiresAt: { gt: submittedAt },
        },
        data: {
          status: "PAYMENT_UNDER_REVIEW",
          paymentMethod: method.label,
          paymentTransactionId: transactionId,
          paymentProof: encryptDocument(proof),
          paymentProofMimeType: mimeType,
          paymentProofName: file.name.replace(/[\\/\u0000-\u001f]/g, "_").slice(0, 180) || "payment-proof",
          paymentSubmittedAt: submittedAt,
        },
      });
      if (!changed.count) throw new Error("Payment window expired or appointment status changed. Refresh and retry.");
      await tx.notification.create({
        data: {
          userId: auth.user.id,
          title: "Payment under review",
          message: `Your payment for the appointment on ${appointment.date} at ${appointment.timeSlot} was submitted for verification.`,
          type: "APPOINTMENT",
          link: `/appointments/confirmation/${appointment.id}`,
        },
      });
      return tx.appointment.findUnique({
        where: { id: appointment.id },
        select: { id: true, status: true, paymentMethod: true, paymentTransactionId: true, paymentSubmittedAt: true },
      });
    });

    return NextResponse.json({ success: true, appointment: result });
  } catch (error) {
    console.error("Appointment payment submission error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to submit payment for review." },
      { status: error.message?.includes("expired") || error.message?.includes("status changed") ? 409 : 500 }
    );
  }
}
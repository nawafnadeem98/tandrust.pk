import { NextResponse } from "next/server";
const { prisma } = require("@/lib/prisma");
const { requireAuth } = require("@/lib/auth");
const { decryptDocument } = require("@/lib/doctorPrivacy");

export const runtime = "nodejs";

export async function GET(request, { params }) {
  try {
    const auth = await requireAuth(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const appointment = await prisma.appointment.findUnique({
      where: { id: params.id },
      select: {
        patientId: true,
        providerId: true,
        paymentProof: true,
        paymentProofMimeType: true,
        paymentProofName: true,
      },
    });
    if (!appointment || !appointment.paymentProof) {
      return NextResponse.json({ error: "Payment proof not found." }, { status: 404 });
    }

    const isAdmin = ["ADMIN", "SUPER_ADMIN"].includes(auth.user.role);
    const isPatient = appointment.patientId === auth.user.id;
    const provider = auth.user.role === "PROVIDER"
      ? await prisma.provider.findFirst({ where: { userId: auth.user.id }, select: { id: true, isVerified: true, verificationStatus: true } })
      : null;
    const isAssignedProvider = provider?.id === appointment.providerId && provider.isVerified && provider.verificationStatus === "APPROVED";
    if (!isAdmin && !isPatient && !isAssignedProvider) {
      return NextResponse.json({ error: "You are not authorized to view this payment proof." }, { status: 403 });
    }

    const content = decryptDocument(appointment.paymentProof);
    return new NextResponse(new Uint8Array(content), {
      headers: {
        "Content-Type": appointment.paymentProofMimeType || "application/octet-stream",
        "Content-Disposition": `inline; filename="${(appointment.paymentProofName || "payment-proof").replace(/["\\\r\n]/g, "_")}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Payment proof retrieval error:", error);
    return NextResponse.json({ error: "Failed to load payment proof." }, { status: 500 });
  }
}
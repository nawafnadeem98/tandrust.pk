import { NextResponse } from "next/server";
const { requireAuth } = require("@/lib/auth");
const { getPaymentMethods, getPaymentWindowMinutes, PAYMENT_METHOD_PREVIEW } = require("@/lib/appointmentPayments");

export async function GET(request) {
  const methods = getPaymentMethods();
  if (!methods.length && process.env.NODE_ENV !== "production") {
    return NextResponse.json({ methods: PAYMENT_METHOD_PREVIEW, previewOnly: true });
  }

  const auth = await requireAuth(request);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (auth.user.role !== "PATIENT") {
    return NextResponse.json({ error: "Payment instructions are available to patients only." }, { status: 403 });
  }

  return NextResponse.json({
    methods,
    previewOnly: false,
    paymentWindowMinutes: getPaymentWindowMinutes(),
  });
}
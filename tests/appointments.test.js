const { test, describe, before, after } = require("node:test");
const assert = require("node:assert");
const { prisma } = require("../lib/prisma");
const { withAppointmentSlotLock } = require("../lib/appointmentSlots");

describe("Database & Appointment Conflict Prevention Tests", () => {
  let provider;
  let patient;
  const testDate = "2026-12-25";
  const testSlot = "11:00 AM";

  before(async () => {
    // Retrieve seeded provider and patient
    provider = await prisma.provider.findFirst({ where: { isVerified: true } });
    patient = await prisma.user.findFirst({ where: { role: "PATIENT" } });

    assert.ok(provider, "Provider should exist in database");
    assert.ok(patient, "Patient should exist in database");

    // Clean any previous test bookings
    await prisma.appointment.deleteMany({
      where: {
        providerId: provider.id,
        date: testDate,
        timeSlot: testSlot,
      },
    });
  });

  after(async () => {
    // Clean up test bookings
    if (provider) {
      await prisma.appointment.deleteMany({
        where: {
          providerId: provider.id,
          date: testDate,
          timeSlot: testSlot,
        },
      });
    }
    await prisma.$disconnect();
  });

  test("Creates a pending-payment request and holds an open slot", async () => {
    const booking = await withAppointmentSlotLock(prisma, { providerId: provider.id, date: testDate, timeSlot: testSlot }, (tx, now) =>
      tx.appointment.create({
        data: {
        patientId: patient.id,
        providerId: provider.id,
        serviceName: "Routine Consultation",
        date: testDate,
        timeSlot: testSlot,
        patientName: "Test Patient",
        patientPhone: "+92 300 0000000",
        patientEmail: "testpatient@tandrust.pk",
        status: "PENDING_PAYMENT",
        paymentExpiresAt: new Date(now.getTime() + 30 * 60 * 1000),
        fee: provider.consultationFee,
        },
      })
    );

    assert.ok(booking.id);
    assert.strictEqual(booking.date, testDate);
    assert.strictEqual(booking.timeSlot, testSlot);
    assert.strictEqual(booking.status, "PENDING_PAYMENT");
  });

  test("Prevents concurrent active requests from reserving the same slot", async () => {
    let conflictError = null;

    try {
      await withAppointmentSlotLock(prisma, { providerId: provider.id, date: testDate, timeSlot: testSlot }, (tx, now) =>
        tx.appointment.create({
          data: {
          patientId: patient.id,
          providerId: provider.id,
          serviceName: "Second Conflicting Booking",
          date: testDate,
          timeSlot: testSlot,
          patientName: "Another Patient",
          patientPhone: "+92 321 0000000",
          patientEmail: "another@tandrust.pk",
          status: "PENDING_PAYMENT",
          paymentExpiresAt: new Date(now.getTime() + 30 * 60 * 1000),
          fee: provider.consultationFee,
          },
        })
      );
    } catch (err) {
      conflictError = err;
    }

    assert.ok(conflictError, "Database constraint or check must reject duplicate slot booking");
    assert.match(conflictError.message, /already booked/i);
  });

  test("Releases an expired payment hold for a new request", async () => {
    await prisma.appointment.updateMany({
      where: { providerId: provider.id, date: testDate, timeSlot: testSlot, status: "PENDING_PAYMENT" },
      data: { paymentExpiresAt: new Date(Date.now() - 60 * 1000) },
    });

    const booking = await withAppointmentSlotLock(prisma, { providerId: provider.id, date: testDate, timeSlot: testSlot }, (tx, now) =>
      tx.appointment.create({
        data: {
          patientId: patient.id,
          providerId: provider.id,
          serviceName: "Replacement Request",
          date: testDate,
          timeSlot: testSlot,
          patientName: "Replacement Patient",
          patientPhone: "+92 321 0000000",
          patientEmail: "replacement@tandrust.pk",
          status: "PENDING_PAYMENT",
          paymentExpiresAt: new Date(now.getTime() + 30 * 60 * 1000),
          fee: provider.consultationFee,
        },
      })
    );

    assert.ok(booking.id);
    const released = await prisma.appointment.findMany({
      where: { providerId: provider.id, date: testDate, timeSlot: testSlot, cancellationReason: "Payment window expired" },
    });
    assert.ok(released.length > 0);
    assert.ok(released.every((appointment) => appointment.status === "CANCELLED"));
  });
});

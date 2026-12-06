const FALLBACK_APPOINTMENT_SLOTS = [
  "09:30 AM",
  "10:00 AM",
  "10:30 AM",
  "11:00 AM",
  "11:30 AM",
  "12:00 PM",
  "02:00 PM",
  "02:30 PM",
  "03:00 PM",
  "03:30 PM",
  "04:00 PM",
];

function parseTime(value) {
  const match = /^(\d{2}):(\d{2})$/.exec(value || "");
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
}

function formatTime(minutes) {
  const hour24 = Math.floor(minutes / 60);
  const hour12 = hour24 % 12 || 12;
  const minute = String(minutes % 60).padStart(2, "0");
  return `${String(hour12).padStart(2, "0")}:${minute} ${hour24 < 12 ? "AM" : "PM"}`;
}

function getProviderSlotsForDate(availabilities, date) {
  if (!availabilities?.length) return FALLBACK_APPOINTMENT_SLOTS;
  const dayOfWeek = new Date(`${date}T00:00:00.000Z`).getUTCDay();
  return [...new Set(availabilities
    .filter((availability) => availability.isAvailable && availability.dayOfWeek === dayOfWeek)
    .flatMap((availability) => {
      const start = parseTime(availability.startTime);
      const end = parseTime(availability.endTime);
      const duration = Number(availability.slotDuration);
      if (start === null || end === null || !Number.isInteger(duration) || duration <= 0 || end <= start) return [];
      const slots = [];
      for (let time = start; time + duration <= end; time += duration) slots.push(formatTime(time));
      return slots;
    }))];
}

function isProviderSlotAvailable(availabilities, date, timeSlot) {
  return getProviderSlotsForDate(availabilities, date).includes(timeSlot);
}

async function releaseExpiredPaymentHolds(prisma, now = new Date()) {
  const expired = await prisma.appointment.findMany({
    where: { status: "PENDING_PAYMENT", paymentExpiresAt: { lte: now } },
    select: { id: true, patientId: true, date: true, timeSlot: true },
  });

  for (const appointment of expired) {
    await prisma.$transaction(async (tx) => {
      const released = await tx.appointment.updateMany({
        where: {
          id: appointment.id,
          status: "PENDING_PAYMENT",
          paymentExpiresAt: { lte: now },
        },
        data: { status: "CANCELLED", cancellationReason: "Payment window expired" },
      });
      if (!released.count) return;

      await tx.notification.create({
        data: {
          userId: appointment.patientId,
          title: "Appointment hold expired",
          message: `Your payment window for ${appointment.date} at ${appointment.timeSlot} expired and the slot was released. Please book again if you still need the appointment.`,
          type: "APPOINTMENT",
          link: `/appointments/confirmation/${appointment.id}`,
        },
      });
    });
  }
}

async function withAppointmentSlotLock(prisma, { providerId, date, timeSlot }, operation) {
  return prisma.$transaction(async (tx) => {
    const slotLockKey = `${providerId}:${date}:${timeSlot}`;
    await tx.$queryRaw`WITH slot_lock AS MATERIALIZED (
      SELECT pg_advisory_xact_lock(hashtextextended(${slotLockKey}, 0))
    ) SELECT 1 FROM slot_lock`;

    const now = new Date();
    const expiredRequests = await tx.appointment.findMany({
      where: {
        providerId,
        date,
        timeSlot,
        status: "PENDING_PAYMENT",
        paymentExpiresAt: { lte: now },
      },
      select: { id: true, patientId: true },
    });
    for (const expired of expiredRequests) {
      const released = await tx.appointment.updateMany({
        where: { id: expired.id, status: "PENDING_PAYMENT", paymentExpiresAt: { lte: now } },
        data: { status: "CANCELLED", cancellationReason: "Payment window expired" },
      });
      if (released.count) {
        await tx.notification.create({
          data: {
            userId: expired.patientId,
            title: "Appointment hold expired",
            message: "Your appointment payment window expired and the time slot was released. Please book again if you still need the appointment.",
            type: "APPOINTMENT",
            link: `/appointments/confirmation/${expired.id}`,
          },
        });
      }
    }

    const conflict = await tx.appointment.findFirst({
      where: {
        providerId,
        date,
        timeSlot,
        OR: [
          { status: "PENDING_PAYMENT", paymentExpiresAt: { gt: now } },
          { status: { in: ["PAYMENT_UNDER_REVIEW", "PAYMENT_VERIFIED", "SCHEDULED", "CONFIRMED", "RESCHEDULED"] } },
        ],
      },
      select: { id: true },
    });
    if (conflict) {
      throw new Error(`This time slot (${timeSlot} on ${date}) is already booked. Please choose another time.`);
    }

    return operation(tx, now);
  });
}

module.exports = {
  FALLBACK_APPOINTMENT_SLOTS,
  getProviderSlotsForDate,
  isProviderSlotAvailable,
  releaseExpiredPaymentHolds,
  withAppointmentSlotLock,
};
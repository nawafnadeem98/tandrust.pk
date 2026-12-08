const { test, describe } = require("node:test");
const assert = require("node:assert");
const {
  registerSchema,
  loginSchema,
  appointmentBookingSchema,
  feedbackSchema,
} = require("../lib/validations");
const { getProviderSlotsForDate, isProviderSlotAvailable } = require("../lib/appointmentSlots");

describe("Validation Schemas Tests", () => {
  test("registerSchema succeeds with valid data", () => {
    const valid = {
      name: "Muhammad Ali",
      email: "ali@example.com",
      password: "Password123",
      confirmPassword: "Password123",
      consentAccepted: true,
      phone: "+92 300 1234567",
      city: "Lahore",
      province: "Punjab",
      language: "en",
      role: "PATIENT",
    };
    const res = registerSchema.safeParse(valid);
    assert.strictEqual(res.success, true);
  });

  test("registerSchema rejects mismatched passwords and missing consent", () => {
    const invalid = {
      name: "Muhammad Ali",
      email: "ali@example.com",
      password: "Password123",
      confirmPassword: "Different123",
      consentAccepted: false,
    };
    const res = registerSchema.safeParse(invalid);
    assert.strictEqual(res.success, false);
    assert.ok(res.error.errors.some((issue) => issue.path[0] === "confirmPassword"));
    assert.ok(res.error.errors.some((issue) => issue.path[0] === "consentAccepted"));
  });

  test("registerSchema fails with weak password (missing number)", () => {
    const invalid = {
      name: "Ali",
      email: "ali@example.com",
      password: "PasswordOnly",
      confirmPassword: "PasswordOnly",
      consentAccepted: true,
    };
    const res = registerSchema.safeParse(invalid);
    assert.strictEqual(res.success, false);
    assert.match(res.error.errors[0].message, /number/i);
  });

  test("registerSchema fails with invalid email format", () => {
    const invalid = {
      name: "Ali",
      email: "not-an-email",
      password: "Password123",
    };
    const res = registerSchema.safeParse(invalid);
    assert.strictEqual(res.success, false);
    assert.match(res.error.errors[0].message, /invalid email/i);
  });

  test("appointmentBookingSchema succeeds with valid parameters", () => {
    const valid = {
      providerId: "a0000000-0000-0000-0000-000000000001",
      date: "2026-11-20",
      timeSlot: "11:30 AM",
      patientName: "Ayesha Khan",
      patientPhone: "+92 321 9876543",
      patientEmail: "ayesha@example.com",
      isTelehealth: false,
    };
    const res = appointmentBookingSchema.safeParse(valid);
    assert.strictEqual(res.success, true);
  });

  test("appointmentBookingSchema rejects invalid date format", () => {
    const invalid = {
      providerId: "a0000000-0000-0000-0000-000000000001",
      date: "20-11-2026", // Wrong format
      timeSlot: "11:30 AM",
      patientName: "Ayesha Khan",
      patientPhone: "+92 321 9876543",
      patientEmail: "ayesha@example.com",
    };
    const res = appointmentBookingSchema.safeParse(invalid);
    assert.strictEqual(res.success, false);
    assert.match(res.error.errors[0].message, /YYYY-MM-DD/i);
  });

  test("appointmentBookingSchema rejects times outside the booking slot format", () => {
    const invalid = {
      providerId: "a0000000-0000-0000-0000-000000000001",
      date: "2026-11-20",
      timeSlot: "25:90 PM",
      patientName: "Ayesha Khan",
      patientPhone: "+92 321 9876543",
      patientEmail: "ayesha@example.com",
    };
    assert.strictEqual(appointmentBookingSchema.safeParse(invalid).success, false);
  });

  test("appointment slots follow a provider's active weekday hours", () => {
    const hours = [{ dayOfWeek: 1, startTime: "09:00", endTime: "10:00", slotDuration: 30, isAvailable: true }];
    assert.deepStrictEqual(getProviderSlotsForDate(hours, "2026-12-07"), ["09:00 AM", "09:30 AM"]);
    assert.deepStrictEqual(getProviderSlotsForDate(hours, "2026-12-08"), []);
    assert.strictEqual(isProviderSlotAvailable(hours, "2026-12-07", "09:30 AM"), true);
    assert.strictEqual(isProviderSlotAvailable(hours, "2026-12-07", "10:00 AM"), false);
  });

  test("providers without configured hours retain the existing appointment slots", () => {
    assert.strictEqual(isProviderSlotAvailable([], "2026-12-07", "10:00 AM"), true);
    assert.strictEqual(isProviderSlotAvailable([], "2026-12-07", "08:00 AM"), false);
  });

  test("feedbackSchema enforces minimum message length", () => {
    const invalid = {
      name: "Citizen",
      email: "citizen@example.pk",
      category: "BUG",
      message: "short", // Under 10 characters
      rating: 5,
    };
    const res = feedbackSchema.safeParse(invalid);
    assert.strictEqual(res.success, false);
  });
});

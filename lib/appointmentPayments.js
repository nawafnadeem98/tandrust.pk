const DEFAULT_PAYMENT_WINDOW_MINUTES = 30;
const PAYMENT_METHOD_PREVIEW = [
  {
    id: "jazzcash-preview",
    label: "JazzCash (Preview)",
    accountName: "DEMO ONLY",
    accountNumber: "Not configured",
    instructions: "Preview only. Do not send money.",
  },
  {
    id: "easypaisa-preview",
    label: "Easypaisa (Preview)",
    accountName: "DEMO ONLY",
    accountNumber: "Not configured",
    instructions: "Preview only. Do not send money.",
  },
  {
    id: "bank-preview",
    label: "Bank Transfer (Preview)",
    accountName: "DEMO ONLY",
    accountNumber: "Not configured",
    instructions: "Preview only. Do not send money.",
  },
];

function getPaymentWindowMinutes() {
  const configured = Number(process.env.APPOINTMENT_PAYMENT_WINDOW_MINUTES);
  return Number.isInteger(configured) && configured >= 5 && configured <= 1440
    ? configured
    : DEFAULT_PAYMENT_WINDOW_MINUTES;
}

function getPaymentMethods() {
  try {
    const methods = JSON.parse(process.env.PAYMENT_METHODS_JSON || "[]");
    if (!Array.isArray(methods)) return [];

    return methods.filter((method) =>
      method &&
      typeof method.id === "string" && /^[a-zA-Z0-9_-]{1,40}$/.test(method.id) &&
      typeof method.label === "string" && method.label.trim() &&
      typeof method.accountName === "string" && method.accountName.trim() &&
      typeof method.accountNumber === "string" && method.accountNumber.trim() &&
      typeof method.instructions === "string" && method.instructions.trim()
    ).map((method) => ({
      id: method.id,
      label: method.label.trim(),
      accountName: method.accountName.trim(),
      accountNumber: method.accountNumber.trim(),
      instructions: method.instructions.trim(),
    }));
  } catch (error) {
    console.error("Invalid PAYMENT_METHODS_JSON configuration");
    return [];
  }
}

module.exports = { getPaymentMethods, getPaymentWindowMinutes, PAYMENT_METHOD_PREVIEW };
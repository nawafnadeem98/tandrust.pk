const STEPS = [
  "Appointment Requested",
  "Payment Instructions",
  "Payment Submitted",
  "Payment Verified",
  "Appointment Confirmed",
];

const STATUS_STEP = {
  PENDING_PAYMENT: 1,
  PAYMENT_UNDER_REVIEW: 2,
  PAYMENT_VERIFIED: 3,
  CONFIRMED: 5,
  SCHEDULED: 5,
  RESCHEDULED: 5,
  COMPLETED: 5,
};

export default function AppointmentProgress({ status }) {
  const currentStep = STATUS_STEP[status] ?? -1;
  const terminal = ["REJECTED", "CANCELLED"].includes(status);

  return (
    <section aria-label="Appointment progress" className="space-y-3">
      <h2 className="font-bold text-brand-navy text-sm">Booking Progress</h2>
      <ol className="grid grid-cols-1 sm:grid-cols-5 gap-2">
        {STEPS.map((step, index) => {
          const complete = !terminal && index < currentStep;
          const current = !terminal && index === currentStep;
          return (
            <li key={step} className={`p-3 rounded-xl border text-[11px] font-semibold ${
              complete ? "bg-emerald-50 border-emerald-200 text-emerald-800" :
              current ? "bg-brand-mint border-brand-teal text-brand-teal-dark" :
              "bg-brand-bg border-brand-border text-brand-muted"
            }`}>
              <span className="block text-[10px] mb-1">{complete ? "Complete" : current ? "In progress" : `Step ${index + 1}`}</span>
              {step}
            </li>
          );
        })}
      </ol>
      {terminal && (
        <p className={`text-xs font-semibold ${status === "REJECTED" ? "text-red-700" : "text-brand-muted"}`}>
          This request is {status.toLowerCase()}. The appointment was not confirmed.
        </p>
      )}
    </section>
  );
}
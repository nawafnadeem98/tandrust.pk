"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Upload } from "lucide-react";

export default function PaymentSubmission({ appointment, methods }) {
  const router = useRouter();
  const [paymentMethod, setPaymentMethod] = useState(methods[0]?.id || "");
  const [transactionId, setTransactionId] = useState("");
  const [proof, setProof] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const selectedMethod = methods.find((method) => method.id === paymentMethod);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const body = new FormData();
      body.set("paymentMethod", paymentMethod);
      body.set("transactionId", transactionId);
      body.set("proof", proof);
      const response = await fetch(`/api/appointments/${appointment.id}/payment`, { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Payment submission failed.");
      router.refresh();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  };

  if (!methods.length) {
    return (
      <p className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
        Payment instructions are not configured. Please contact the clinic; do not send payment to unverified accounts.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-3">
        {methods.map((method) => (
          <label key={method.id} className={`block p-4 border rounded-xl cursor-pointer ${paymentMethod === method.id ? "border-brand-teal bg-brand-mint" : "border-brand-border bg-white"}`}>
            <span className="flex items-center gap-2 text-xs font-bold text-brand-navy">
              <input type="radio" name="paymentMethod" value={method.id} checked={paymentMethod === method.id} onChange={() => setPaymentMethod(method.id)} />
              {method.label}
            </span>
            <span className="block mt-3 text-xs text-brand-muted">Account title</span>
            <span className="block text-sm font-semibold text-brand-navy">{method.accountName}</span>
            <span className="block mt-2 text-xs text-brand-muted">Account / wallet number</span>
            <span className="block text-sm font-mono font-semibold text-brand-navy break-all">{method.accountNumber}</span>
            <span className="block mt-2 text-xs text-brand-text">{method.instructions}</span>
          </label>
        ))}
      </div>

      {selectedMethod && (
        <p className="text-xs text-brand-muted">
          Transfer exactly PKR {appointment.fee.toLocaleString()} to the selected account. Include your appointment reference if the payment service allows it, then enter the transaction reference below.
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 border-t border-brand-border pt-4">
        {error && <p role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{error}</p>}
        <div>
          <label htmlFor="payment-transaction-id" className="block text-xs font-semibold text-brand-navy mb-1">Transaction ID / reference</label>
          <input id="payment-transaction-id" required minLength={3} maxLength={100} value={transactionId} onChange={(event) => setTransactionId(event.target.value)} className="w-full px-3 py-2.5 bg-brand-bg rounded-xl border border-brand-border text-xs" placeholder="Reference shown by your payment service" />
        </div>
        <div>
          <label htmlFor="payment-proof" className="block text-xs font-semibold text-brand-navy mb-1">Payment screenshot (JPG or PNG, up to 5 MB)</label>
          <input id="payment-proof" required type="file" accept="image/jpeg,image/png" onChange={(event) => setProof(event.target.files?.[0] || null)} className="w-full text-xs text-brand-muted file:mr-3 file:px-3 file:py-2 file:rounded-lg file:border file:border-brand-border file:bg-white" />
          {proof && <p className="text-[11px] text-brand-muted mt-1">Selected: {proof.name}</p>}
        </div>
        <button type="submit" disabled={loading || !paymentMethod || !proof} className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-teal hover:bg-brand-teal-dark text-white rounded-xl text-xs font-bold disabled:opacity-60">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          Submit Payment for Verification
        </button>
      </form>
    </div>
  );
}
"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Stethoscope,
  Calendar,
  Clock,
  User,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Video,
  MapPin,
  Settings,
  Plus,
  Loader2,
  Phone,
  DollarSign,
  Camera,
  Trash2,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function ProviderDashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading, refresh } = useAuth();

  const [appointments, setAppointments] = useState([]);
  const [providerProfile, setProviderProfile] = useState(null);
  const [verificationApplication, setVerificationApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("appointments");

  const [feeInput, setFeeInput] = useState(2500);
  const [feeSaving, setFeeSaving] = useState(false);
  const [feeMessage, setFeeMessage] = useState(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [photoSaving, setPhotoSaving] = useState(false);
  const [photoMessage, setPhotoMessage] = useState("");

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login?redirect=/provider-dashboard");
      return;
    }

    if (user) {
      if (user.provider?.consultationFee) {
        setFeeInput(user.provider.consultationFee);
      }
      fetchProviderData();
    }
  }, [user, authLoading, router]);

  const handleUpdateStatus = async (appointmentId, action) => {
    let cancellationReason = "";
    if (action === "CANCEL") {
      cancellationReason = prompt("Reason for cancellation:", "Doctor unavailable / Rescheduled");
      if (!cancellationReason) return;
    }

    try {
      const res = await fetch("/api/appointments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointmentId,
          action,
          cancellationReason,
        }),
      });

      if (res.ok) {
        fetchProviderData();
      } else {
        const d = await res.json();
        alert(d.error || "Failed to update appointment");
      }
    } catch (e) {
      alert("Error updating appointment");
    }
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setPhotoMessage("Please select a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoMessage("Profile picture must be 5 MB or smaller.");
      return;
    }

    setSelectedPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
    setPhotoMessage("");
  };

  const handleSavePhoto = async () => {
    if (!selectedPhoto) return;
    setPhotoSaving(true);
    setPhotoMessage("");
    try {
      const formData = new FormData();
      formData.append("photo", selectedPhoto);
      const res = await fetch("/api/provider/profile-image", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to upload profile picture.");
      setProviderProfile((current) => ({ ...current, profileImageUrl: data.profileImageUrl }));
      setSelectedPhoto(null);
      setPhotoPreview("");
      await refresh();
      setPhotoMessage("Profile picture updated successfully.");
    } catch (error) {
      setPhotoMessage(error.message);
    } finally {
      setPhotoSaving(false);
    }
  };

  const handleRemovePhoto = async () => {
    setPhotoSaving(true);
    setPhotoMessage("");
    try {
      const res = await fetch("/api/provider/profile-image", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to remove profile picture.");
      setSelectedPhoto(null);
      setPhotoPreview("");
      setProviderProfile((current) => ({ ...current, profileImageUrl: null }));
      await refresh();
      setPhotoMessage("Profile picture removed.");
    } catch (error) {
      setPhotoMessage(error.message);
    } finally {
      setPhotoSaving(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setFeeSaving(true);
    setFeeMessage(null);
    try {
      const res = await fetch("/api/provider/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consultationFee: Number(feeInput),
        }),
      });

      if (res.ok) {
        setFeeMessage("Practice settings updated successfully.");
        setTimeout(() => setFeeMessage(null), 3000);
      } else {
        const d = await res.json();
        alert(d.error || "Failed to save settings");
      }
    } catch (e) {
      alert("Error updating practice settings");
    } finally {
      setFeeSaving(false);
    }
  };

  const fetchProviderData = async () => {
    setLoading(true);
    try {
      if (user?.provider?.isVerified && user.provider.verificationStatus === "APPROVED") {
        const res = await fetch("/api/appointments");
        if (res.ok) {
          const d = await res.json();
          setAppointments(d.appointments || []);
        }
      } else {
        const res = await fetch("/api/provider/application");
        const d = await res.json();
        if (res.ok) setVerificationApplication(d.application);
      }
      setProviderProfile(user.provider || null);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-teal animate-spin" />
      </div>
    );
  }

  if (!user) return null;
  if (user.role !== "PROVIDER") {
    router.replace("/");
    return null;
  }

  if (!providerProfile?.isVerified || providerProfile?.verificationStatus !== "APPROVED") {
    const application = verificationApplication;
    const statusLabels = {
      PENDING: "Pending verification",
      UNDER_REVIEW: "Under review",
      NEEDS_INFO: "Additional information requested",
      REJECTED: "Application rejected",
      SUSPENDED: "Account suspended",
    };
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-border shadow-xs flex items-center gap-4">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border border-brand-border bg-brand-mint flex items-center justify-center">
            {providerProfile?.profileImageUrl ? (
              <img src={providerProfile.profileImageUrl} alt={`${user.name} profile`} className="h-full w-full object-cover" />
            ) : (
              <UserRound className="h-9 w-9 text-brand-teal" />
            )}
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand-teal">Doctor verification</span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-navy mt-2">Your application is not yet approved</h1>
            <p className="text-sm text-brand-muted mt-2">
              Your doctor profile is private and appointments are disabled until an authorized administrator completes the manual verification.
            </p>
          </div>
        </div>
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-border shadow-xs space-y-5">
          <div className="flex flex-wrap justify-between gap-3 items-center border-b border-brand-border pb-4">
            <div>
              <p className="text-xs text-brand-muted">Verification status</p>
              <p className="mt-1 text-lg font-bold text-brand-navy">
                {statusLabels[application?.verificationStatus || providerProfile?.verificationStatus] || "Pending verification"}
              </p>
            </div>
            <a href="https://www.pmdc.pk/" target="_blank" rel="noreferrer" className="text-xs text-brand-teal underline font-semibold">
              Official PMDC register
            </a>
          </div>
          <dl className="grid sm:grid-cols-2 gap-4 text-xs">
            <div><dt className="text-brand-muted">PMDC registration number</dt><dd className="font-semibold text-brand-navy mt-1">{application?.pmcNumber || providerProfile?.pmcNumber || "—"}</dd></div>
            <div><dt className="text-brand-muted">Registration number recorded in PMDC check</dt><dd className="font-semibold text-brand-navy mt-1">{application?.pmdcRegisteredNumber || "Not yet checked"}</dd></div>
            <div><dt className="text-brand-muted">PMDC check</dt><dd className="font-semibold text-brand-navy mt-1">{application?.pmdcVerificationResult || "Not yet recorded — manual check required"}</dd></div>
            <div><dt className="text-brand-muted">Application submitted</dt><dd className="font-semibold text-brand-navy mt-1">{application?.createdAt ? new Date(application.createdAt).toLocaleString() : "—"}</dd></div>
            <div><dt className="text-brand-muted">License status recorded</dt><dd className="font-semibold text-brand-navy mt-1">{application?.pmdcLicenseStatus || "Not yet checked"}</dd></div>
            <div><dt className="text-brand-muted">License validity</dt><dd className="font-semibold text-brand-navy mt-1">{application?.pmdcLicenseValidUntil ? new Date(application.pmdcLicenseValidUntil).toLocaleDateString() : "Not yet checked"}</dd></div>
            <div><dt className="text-brand-muted">Name in PMDC register</dt><dd className="font-semibold text-brand-navy mt-1">{application?.pmdcRegisteredName || "Not yet checked"}</dd></div>
            <div><dt className="text-brand-muted">Qualification in PMDC register</dt><dd className="font-semibold text-brand-navy mt-1">{application?.pmdcQualification || "Not yet checked"}</dd></div>
          </dl>
          {application?.verificationNotes && (
            <div className={`p-4 rounded-xl text-sm ${application.verificationStatus === "REJECTED" ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-900"}`}>
              <p className="font-bold">Administrator feedback</p><p className="mt-1">{application.verificationNotes}</p>
            </div>
          )}
          <div>
            <h2 className="text-sm font-bold text-brand-navy mb-2">Submitted documents</h2>
            {application?.verificationDocuments?.length ? (
              <ul className="space-y-2 text-xs">
                {application.verificationDocuments.map((document) => (
                  <li key={document.id} className="flex justify-between gap-3 p-3 bg-brand-bg rounded-xl">
                    <span className="font-semibold text-brand-navy">{document.type.startsWith("ADDITIONAL_") ? "Additional requested document" : document.type.replaceAll("_", " ")}</span>
                    <span className="text-brand-muted text-right">{document.fileName} · {(document.fileSize / 1024 / 1024).toFixed(1)} MB</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-xs text-brand-muted">Document list is unavailable. Reload the page or contact support.</p>}
          </div>
          {application?.missingDocuments?.length > 0 && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
              <strong>Missing documents:</strong> {application.missingDocuments.map((item) => item.replaceAll("_", " ")).join(", ")}
            </div>
          )}
          {["REJECTED", "NEEDS_INFO", "PENDING"].includes(application?.verificationStatus) && (
            <Link href="/provider-verification" className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-teal text-white rounded-xl text-xs font-bold">
              Update and resubmit application
            </Link>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-border shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border border-brand-border bg-brand-mint flex items-center justify-center">
            {photoPreview || providerProfile?.profileImageUrl ? (
              <img src={photoPreview || providerProfile.profileImageUrl} alt={`${user.name} profile`} className="h-full w-full object-cover" />
            ) : (
              <UserRound className="h-9 w-9 text-brand-teal" />
            )}
          </div>
          <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-teal bg-brand-mint px-2.5 py-0.5 rounded-full">
              Doctor Clinical Portal
            </span>
            {providerProfile?.isVerified && <span className="text-xs text-brand-muted">• PMDC details manually verified</span>}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-navy">
            {user.provider?.title || "Dr."} {user.name}
          </h1>
          <p className="text-xs text-brand-muted">
            {user.provider?.specialty || "General Medicine"} • PMC License:{" "}
            <strong>{user.provider?.pmcNumber || "Verified"}</strong>
          </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input id="doctor-profile-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} className="sr-only" />
          <label htmlFor="doctor-profile-photo" className="cursor-pointer px-3 py-2 bg-brand-bg border border-brand-border rounded-xl text-xs font-bold text-brand-navy flex items-center gap-1.5 hover:bg-brand-mint">
            <Camera className="h-3.5 w-3.5" /> Change photo
          </label>
          {selectedPhoto && (
            <button type="button" onClick={handleSavePhoto} disabled={photoSaving} className="px-3 py-2 bg-brand-teal text-white rounded-xl text-xs font-bold disabled:opacity-60">
              {photoSaving ? "Saving..." : "Save photo"}
            </button>
          )}
          {(providerProfile?.profileImageUrl || selectedPhoto) && (
            <button type="button" onClick={handleRemovePhoto} disabled={photoSaving} className="px-3 py-2 border border-red-200 bg-white text-red-700 rounded-xl text-xs font-bold flex items-center gap-1.5 disabled:opacity-60">
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </button>
          )}
          <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold border border-emerald-200 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>            Verified Doctor</span>
          </span>
        </div>
        {photoMessage && <p className="w-full text-xs font-semibold text-brand-muted md:text-right">{photoMessage}</p>}
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-3 bg-white rounded-3xl p-4 border border-brand-border shadow-xs space-y-1">
          <button
            onClick={() => setActiveTab("appointments")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold text-left transition-all ${
              activeTab === "appointments" ? "bg-brand-teal text-white shadow-xs" : "text-brand-navy hover:bg-brand-mint"
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Patient Bookings ({appointments.length})</span>
          </button>
          <button
            onClick={() => setActiveTab("schedule")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold text-left transition-all ${
              activeTab === "schedule" ? "bg-brand-teal text-white shadow-xs" : "text-brand-navy hover:bg-brand-mint"
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Clinic Hours & Slots</span>
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold text-left transition-all ${
              activeTab === "settings" ? "bg-brand-teal text-white shadow-xs" : "text-brand-navy hover:bg-brand-mint"
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Consultation Fees & Telehealth</span>
          </button>
        </aside>

        {/* Content Canvas */}
        <div className="lg:col-span-9 space-y-6">
          {activeTab === "appointments" && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-border shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-brand-border pb-4 gap-3">
                <div>
                  <h2 className="text-lg font-bold text-brand-navy">Upcoming Patient Consultations</h2>
                  <p className="text-xs text-brand-muted">Real-time schedule of verified patients</p>
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
                  {["ALL", "PENDING_PAYMENT", "PAYMENT_UNDER_REVIEW", "PAYMENT_VERIFIED", "SCHEDULED", "CONFIRMED", "COMPLETED", "REJECTED", "CANCELLED", "RESCHEDULED"].map((st) => (
                    <button
                      key={st}
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1 rounded-xl font-bold uppercase text-[10px] transition-colors ${
                        statusFilter === st
                          ? "bg-brand-navy text-white"
                          : "bg-brand-bg text-brand-muted hover:bg-slate-200"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {appointments.filter((a) => statusFilter === "ALL" || a.status === statusFilter).length === 0 ? (
                <div className="py-12 text-center text-xs text-brand-muted space-y-2">
                  <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
                  <p>No appointments match the selected filter.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {appointments
                    .filter((a) => statusFilter === "ALL" || a.status === statusFilter)
                    .map((app) => (
                      <div
                        key={app.id}
                        className="p-5 rounded-2xl bg-brand-bg border border-brand-border flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                app.status === "COMPLETED"
                                  ? "bg-blue-100 text-blue-800"
                                  : app.status === "CANCELLED"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {app.status}
                            </span>
                            <span className="text-xs font-mono text-slate-500">#{app.id.slice(0, 8)}</span>
                          </div>
                          <p className="font-bold text-brand-navy text-sm">
                            {app.patientName} • {app.patientPhone}
                          </p>
                          <p className="text-xs text-brand-muted">
                            📅 {app.date} at {app.timeSlot} • Service: {app.serviceName}
                          </p>
                          {app.notes && (
                            <p className="text-xs text-slate-600 bg-white p-2 rounded-lg border border-brand-border mt-1">
                              &quot;{app.notes}&quot;
                            </p>
                          )}
                          {app.paymentMethod && (
                            <p className="text-xs text-brand-muted mt-2">
                              Payment: {app.paymentMethod} · Transaction: {app.paymentTransactionId || "Not provided"}
                              {app.paymentSubmittedAt && ` · Submitted ${new Date(app.paymentSubmittedAt).toLocaleString()}`}
                            </p>
                          )}
                          {app.paymentProofName && (
                            <a href={`/api/appointments/${app.id}/payment-proof`} target="_blank" rel="noreferrer" className="inline-block mt-2">
                              <img
                                src={`/api/appointments/${app.id}/payment-proof`}
                                alt={`Payment screenshot for ${app.patientName}`}
                                className="max-h-40 max-w-56 rounded-lg border border-brand-border object-contain bg-white"
                              />
                              <span className="block text-[10px] text-brand-teal underline">Open full payment screenshot</span>
                            </a>
                          )}
                          {app.cancellationReason && (
                            <p className="text-xs text-red-700 bg-red-50 p-2 rounded-lg border border-red-200 mt-1">
                              Cancellation note: {app.cancellationReason}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {app.isTelehealth && app.status !== "CANCELLED" && (
                            <Link
                              href={`/telehealth/${app.id}`}
                              className="px-3 py-1.5 bg-brand-blue text-white rounded-xl text-xs font-bold shadow-xs hover:bg-blue-700 transition-colors flex items-center gap-1.5"
                            >
                              <Video className="w-3.5 h-3.5" />
                              <span>Join Room</span>
                            </Link>
                          )}

                          {app.status === "PAYMENT_UNDER_REVIEW" && (
                            <>
                              <button onClick={() => handleUpdateStatus(app.id, "VERIFY_PAYMENT")} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold">Verify & Confirm</button>
                              <button onClick={() => handleUpdateStatus(app.id, "REJECT")} className="px-3 py-1.5 bg-white border border-red-200 text-red-600 hover:bg-red-50 rounded-xl text-xs font-semibold">Reject</button>
                            </>
                          )}
                          {app.status === "PAYMENT_VERIFIED" && (
                            <>
                              <button onClick={() => handleUpdateStatus(app.id, "CONFIRM")} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Confirm
                              </button>
                              <button onClick={() => handleUpdateStatus(app.id, "REJECT")} className="px-3 py-1.5 bg-white border border-red-200 text-red-600 hover:bg-red-50 rounded-xl text-xs font-semibold">Reject</button>
                            </>
                          )}
                          {app.status === "PENDING_PAYMENT" && (
                            <button onClick={() => handleUpdateStatus(app.id, "REJECT")} className="px-3 py-1.5 bg-white border border-red-200 text-red-600 hover:bg-red-50 rounded-xl text-xs font-semibold">Reject Request</button>
                          )}
                          {["CONFIRMED", "RESCHEDULED", "SCHEDULED"].includes(app.status) && (
                            <button onClick={() => handleUpdateStatus(app.id, "COMPLETE")} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /><span>Mark Completed</span>
                            </button>
                          )}
                          {["PENDING_PAYMENT", "PAYMENT_UNDER_REVIEW", "PAYMENT_VERIFIED", "CONFIRMED"].includes(app.status) && (
                            <button onClick={() => handleUpdateStatus(app.id, "CANCEL")} className="px-3 py-1.5 bg-white border border-red-200 text-red-600 hover:bg-red-50 rounded-xl text-xs font-semibold">Cancel</button>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "schedule" && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-border shadow-xs space-y-6">
              <h2 className="text-lg font-bold text-brand-navy border-b border-brand-border pb-4">
                Clinic Working Hours & Slot Intervals
              </h2>
              <div className="space-y-3 text-xs">
                {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((day, idx) => (
                  <div key={day} className="flex items-center justify-between p-3.5 bg-brand-bg rounded-xl border border-brand-border">
                    <span className="font-bold text-brand-navy">{day}</span>
                    <span className="text-brand-muted">09:00 AM – 01:00 PM (30 min slots)</span>
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                      Active
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "settings" && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-border shadow-xs space-y-6">
              <div className="border-b border-brand-border pb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-brand-navy">
                    Consultation Fees & Telehealth Settings
                  </h2>
                  <p className="text-xs text-brand-muted">
                    Configure your official fee for outpatient clinic appointments and telehealth video consults
                  </p>
                </div>
                {feeMessage && (
                  <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-xl flex items-center gap-1 border border-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{feeMessage}</span>
                  </span>
                )}
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-4 text-xs max-w-md">
                <div>
                  <label className="font-semibold text-brand-navy block mb-1">Standard Consultation Fee (PKR)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 font-bold text-slate-400">Rs.</span>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      value={feeInput}
                      onChange={(e) => setFeeInput(e.target.value)}
                      className="w-full pl-10 pr-3 py-2.5 bg-brand-bg rounded-xl border border-brand-border text-brand-navy font-semibold focus:outline-none focus:ring-2 focus:ring-brand-teal"
                    />
                  </div>
                  <p className="text-[11px] text-brand-muted mt-1">This fee appears in search results and appointment booking receipts.</p>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input type="checkbox" id="telehealth" defaultChecked={true} className="rounded text-brand-teal focus:ring-brand-teal" />
                  <label htmlFor="telehealth" className="font-semibold text-brand-navy cursor-pointer">
                    Enable Telehealth Consultations (Online Video Clinic)
                  </label>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={feeSaving}
                    className="px-5 py-2.5 bg-brand-teal hover:bg-brand-teal-dark text-white rounded-xl font-bold shadow-xs transition-colors flex items-center gap-2"
                  >
                    {feeSaving ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <span>Save Practice Settings</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

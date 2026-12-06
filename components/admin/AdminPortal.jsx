"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  FileText,
  ShieldAlert,
  Settings,
  Calendar,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  Edit3,
  Loader2,
  AlertCircle,
  Search,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function AdminPortal() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState("dashboard");
  const [metrics, setMetrics] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [providersList, setProvidersList] = useState([]);
  const [articlesList, setArticlesList] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [verificationForms, setVerificationForms] = useState({});
  const [loading, setLoading] = useState(true);

  // New Article Modal
  const [showArticleModal, setShowArticleModal] = useState(false);
  const [articleForm, setArticleForm] = useState({
    title: "",
    slug: "",
    summary: "",
    content: "",
    category: "LIVE_WELL",
    subCategory: "eat-well",
    status: "PUBLISHED",
    authorName: "Dr. Fatima Noor",
    reviewerName: "Prof. Dr. Tariq Mahmood",
    readTime: 5,
  });

  const isAuthorized = user && ["ADMIN", "SUPER_ADMIN", "CONTENT_EDITOR", "CLINICAL_REVIEWER"].includes(user.role);
  const canVerifyDoctors = user && ["ADMIN", "SUPER_ADMIN"].includes(user.role);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push("/login?redirect=/admin");
      } else if (!isAuthorized) {
        alert("Access denied. Admin role required.");
        router.push("/");
      } else {
        loadData();
      }
    }
  }, [user, authLoading, router, isAuthorized]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [metRes, usrRes, proRes, artRes] = await Promise.all([
        fetch("/api/admin/metrics"),
        fetch("/api/admin/users"),
        fetch("/api/admin/providers"),
        fetch("/api/admin/articles"),
      ]);
      const appointmentRes = canVerifyDoctors ? await fetch("/api/appointments") : null;

      if (metRes.ok) {
        const d = await metRes.json();
        setMetrics(d.metrics);
        setAuditLogs(d.recentAuditLogs || []);
      }
      if (usrRes.ok) {
        const d = await usrRes.json();
        setUsersList(d.users || []);
      }
      if (proRes.ok) {
        const d = await proRes.json();
        setProvidersList(d.providers || []);
      }
      if (artRes.ok) {
        const d = await artRes.json();
        setArticlesList(d.articles || []);
      }
      if (appointmentRes?.ok) {
        const d = await appointmentRes.json();
        setAppointments(d.appointments || []);
      }
    } catch (e) {
      console.error("Admin load error:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleAppointmentAction = async (appointmentId, action) => {
    try {
      const response = await fetch("/api/appointments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appointmentId, action }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update appointment.");
      await loadData();
    } catch (error) {
      alert(error.message);
    }
  };

  const handleProviderVerification = async (providerId, status) => {
    const form = verificationForms[providerId] || {};
    if (status === "APPROVED" && !window.confirm("Confirm that identity, professional qualifications, and current PMDC registration and license have all been checked against the official records?")) return;
    if (status === "SUSPENDED" && !form.notes?.trim()) {
      alert("Enter a suspension reason in the review notes field.");
      return;
    }
    if (status === "SUSPENDED" && !window.confirm("Suspend this doctor's verified account and disable appointments?")) return;
    if (status === "REJECTED" && !form.rejectionReason?.trim()) {
      alert("Enter a rejection reason in the review notes field before rejecting this application.");
      return;
    }
    if (status === "NEEDS_INFO" && !form.notes?.trim()) {
      alert("Specify the additional documents or information requested in the review notes field.");
      return;
    }
    if (status === "NEEDS_INFO" && !form.requestedDocuments?.trim()) {
      alert("List the additional documents requested from the doctor.");
      return;
    }
    try {
      const res = await fetch("/api/admin/providers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providerId,
          verificationStatus: status,
          verificationNotes: form.notes || "",
          requestedDocuments: form.requestedDocuments || "",
          rejectionReason: form.rejectionReason || form.notes || "",
          pmdcRegisteredName: form.pmdcRegisteredName || "",
          pmdcRegisteredNumber: form.pmdcRegisteredNumber || "",
          pmdcQualification: form.pmdcQualification || "",
          pmdcLicenseStatus: form.pmdcLicenseStatus || "",
          pmdcLicenseValidUntil: form.pmdcLicenseValidUntil || "",
          pmdcVerificationResult: form.pmdcVerificationResult || "",
          identityConfirmed: Boolean(form.identityConfirmed),
          qualificationsConfirmed: Boolean(form.qualificationsConfirmed),
          registrationConfirmed: Boolean(form.registrationConfirmed),
        }),
      });

      if (res.ok) {
        loadData();
      } else {
        const result = await res.json();
        alert(result.error || "Failed to update doctor verification.");
      }
    } catch (e) {
      alert(e.message || "Error updating provider status");
    }
  };

  const updateVerificationForm = (providerId, key, value) => {
    setVerificationForms((current) => ({
      ...current,
      [providerId]: { ...current[providerId], [key]: value },
    }));
  };

  const handleCreateArticle = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(articleForm),
      });

      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to create article");

      setShowArticleModal(false);
      setArticleForm({
        title: "",
        slug: "",
        summary: "",
        content: "",
        category: "LIVE_WELL",
        subCategory: "eat-well",
        status: "PUBLISHED",
        authorName: "Dr. Fatima Noor",
        reviewerName: "Prof. Dr. Tariq Mahmood",
        readTime: 5,
      });
      loadData();
    } catch (e) {
      alert(e.message);
    }
  };

  const handleDeleteArticle = async (id) => {
    if (!confirm("Are you sure you want to permanently delete this article?")) return;
    try {
      const res = await fetch(`/api/admin/articles?id=${id}`, { method: "DELETE" });
      if (res.ok) loadData();
    } catch (e) {
      alert("Error deleting article");
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-teal animate-spin" />
      </div>
    );
  }

  if (!isAuthorized) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Banner */}
      <div className="bg-brand-navy text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-brand-mint bg-white/10 px-2.5 py-0.5 rounded-full">
            Admin Console & Clinical CMS
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            tandrust.pk Operational Panel
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Operator: <strong>{user.name}</strong> ({user.role})
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold transition-colors"
          >
            Refresh Metrics
          </button>
        </div>
      </div>

      {/* Tabs Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Nav */}
        <aside className="lg:col-span-3 bg-white rounded-3xl p-4 border border-brand-border shadow-xs space-y-1">
          {[
            { id: "dashboard", label: "Dashboard Metrics", icon: LayoutDashboard },
            { id: "articles", label: `Clinical Articles (${articlesList.length})`, icon: FileText },
            ...(canVerifyDoctors ? [{ id: "providers", label: `Doctor Approvals (${providersList.length})`, icon: Stethoscope }] : []),
            ...(canVerifyDoctors ? [{ id: "appointments", label: `Appointment Review (${appointments.length})`, icon: Calendar }] : []),
            { id: "users", label: `Registered Users (${usersList.length})`, icon: Users },
            { id: "audit", label: "Security & Audit Logs", icon: ShieldAlert },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold text-left transition-all ${
                  activeTab === tab.id
                    ? "bg-brand-teal text-white shadow-xs"
                    : "text-brand-navy hover:bg-brand-mint"
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Content Canvas */}
        <div className="lg:col-span-9 space-y-6">
          {/* TAB 1: METRICS DASHBOARD */}
          {activeTab === "dashboard" && metrics && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="p-5 bg-white rounded-3xl border border-brand-border shadow-xs">
                  <p className="text-xs text-brand-muted">Total Users</p>
                  <p className="text-2xl font-black text-brand-navy mt-1">{metrics.totalUsers}</p>
                </div>
                <div className="p-5 bg-white rounded-3xl border border-brand-border shadow-xs">
                  <p className="text-xs text-brand-muted">Verified Doctors</p>
                  <p className="text-2xl font-black text-brand-navy mt-1">{metrics.totalProviders}</p>
                </div>
                <div className="p-5 bg-white rounded-3xl border border-brand-border shadow-xs">
                  <p className="text-xs text-brand-muted">Published Articles</p>
                  <p className="text-2xl font-black text-brand-navy mt-1">{metrics.totalArticles}</p>
                </div>
                <div className="p-5 bg-white rounded-3xl border border-brand-border shadow-xs">
                  <p className="text-xs text-brand-muted">Total Appointments</p>
                  <p className="text-2xl font-black text-brand-navy mt-1">{metrics.totalAppointments}</p>
                </div>
                <div className="p-5 bg-white rounded-3xl border border-brand-border shadow-xs">
                  <p className="text-xs text-brand-muted">Pending Applications</p>
                  <p className="text-2xl font-black text-amber-700 mt-1">{metrics.pendingProviders}</p>
                </div>
                <div className="p-5 bg-white rounded-3xl border border-brand-border shadow-xs">
                  <p className="text-xs text-brand-muted">Pending Feedback</p>
                  <p className="text-2xl font-black text-brand-teal mt-1">{metrics.pendingFeedback}</p>
                </div>
              </div>

              {/* Recent Audit Stream */}
              <div className="bg-white rounded-3xl p-6 border border-brand-border shadow-xs space-y-4">
                <h2 className="text-base font-bold text-brand-navy flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-brand-teal" />
                  <span>Real-time Audit Log Stream</span>
                </h2>
                <div className="space-y-2 text-xs">
                  {auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3 bg-brand-bg rounded-xl border border-brand-border/70 flex items-center justify-between gap-4 font-mono text-[11px]"
                    >
                      <div>
                        <span className="font-bold text-brand-navy">{log.action}</span>
                        <span className="text-brand-muted ml-2">on {log.resource}</span>
                      </div>
                      <span className="text-slate-400">
                        {new Date(log.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "appointments" && canVerifyDoctors && (
            <section className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-border shadow-xs space-y-5">
              <div className="border-b border-brand-border pb-4">
                <h2 className="text-lg font-bold text-brand-navy">Appointment & Payment Review</h2>
                <p className="text-xs text-brand-muted">Verify submitted payments before approving an appointment.</p>
              </div>
              {appointments.length === 0 ? (
                <p className="py-10 text-center text-xs text-brand-muted">No appointment requests are available.</p>
              ) : (
                <div className="space-y-3">
                  {appointments.map((appointment) => (
                    <article key={appointment.id} className="p-4 sm:p-5 bg-brand-bg border border-brand-border rounded-2xl flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="space-y-1 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-1 bg-white border border-brand-border rounded-lg font-bold text-brand-navy">{appointment.status.replaceAll("_", " ")}</span>
                          <span className="font-mono text-brand-muted">#{appointment.id.slice(0, 8)}</span>
                        </div>
                        <p className="font-bold text-brand-navy">{appointment.patientName} · {appointment.patientPhone}</p>
                        <p className="text-brand-muted">{appointment.patientEmail} · {appointment.provider?.fullName}</p>
                        <p className="text-brand-muted">{appointment.date} at {appointment.timeSlot} · PKR {appointment.fee.toLocaleString()}</p>
                        <p className="text-brand-muted">Payment: {appointment.paymentMethod || "Not submitted"} · Ref: {appointment.paymentTransactionId || "—"}</p>
                        {appointment.paymentProofName && (
                          <a href={`/api/appointments/${appointment.id}/payment-proof`} target="_blank" rel="noreferrer" className="inline-block pt-2">
                            <img src={`/api/appointments/${appointment.id}/payment-proof`} alt={`Payment proof for ${appointment.patientName}`} className="max-h-44 max-w-60 rounded-lg border border-brand-border object-contain bg-white" />
                            <span className="block text-[10px] text-brand-teal underline">Open full payment proof</span>
                          </a>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {appointment.status === "PAYMENT_UNDER_REVIEW" && <button onClick={() => handleAppointmentAction(appointment.id, "VERIFY_PAYMENT")} className="px-3 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold">Verify & Confirm</button>}
                        {appointment.status === "PAYMENT_VERIFIED" && <button onClick={() => handleAppointmentAction(appointment.id, "CONFIRM")} className="px-3 py-2 bg-brand-teal text-white rounded-lg text-xs font-bold">Approve & Confirm</button>}
                        {["PENDING_PAYMENT", "PAYMENT_UNDER_REVIEW", "PAYMENT_VERIFIED"].includes(appointment.status) && <button onClick={() => handleAppointmentAction(appointment.id, "REJECT")} className="px-3 py-2 bg-white border border-red-200 text-red-700 rounded-lg text-xs font-semibold">Reject</button>}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB 2: ARTICLES CMS */}
          {activeTab === "articles" && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-border shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-brand-border pb-4">
                <div>
                  <h2 className="text-lg font-bold text-brand-navy">Clinical Articles & Guides</h2>
                  <p className="text-xs text-brand-muted">Create, edit, and publish clinical health content</p>
                </div>
                <button
                  onClick={() => setShowArticleModal(true)}
                  className="px-4 py-2 bg-brand-teal text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Health Article</span>
                </button>
              </div>

              <div className="space-y-3">
                {articlesList.map((art) => (
                  <div
                    key={art.id}
                    className="p-4 rounded-2xl bg-brand-bg border border-brand-border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          {art.status}
                        </span>
                        <span className="text-xs text-brand-muted">{art.category}</span>
                      </div>
                      <p className="font-bold text-brand-navy text-sm mt-1">{art.title}</p>
                      <p className="text-xs text-brand-muted">Slug: /{art.slug} • Reviewer: {art.reviewerName}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/live-well/${art.slug}`}
                        target="_blank"
                        className="px-3 py-1.5 bg-white text-brand-navy border border-brand-border rounded-lg text-xs font-semibold hover:bg-brand-mint"
                      >
                        View Live
                      </Link>
                      <button
                        onClick={() => handleDeleteArticle(art.id)}
                        className="p-1.5 text-brand-error hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete article"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: PROVIDERS APPROVAL */}
          {activeTab === "providers" && canVerifyDoctors && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-border shadow-xs space-y-6">
              <div className="border-b border-brand-border pb-4">
                <h2 className="text-lg font-bold text-brand-navy">Doctor & Practitioner Verification</h2>
                <p className="text-xs text-brand-muted">Manually compare each application with the official PMDC register. This system does not query a PMDC API.</p>
                <a href="https://www.pmdc.pk/" target="_blank" rel="noreferrer" className="inline-block mt-2 text-xs font-semibold text-brand-teal underline">
                  Open official PMDC portal
                </a>
              </div>

              <div className="space-y-5">
                {providersList.length === 0 && <p className="text-sm text-brand-muted">No doctor applications found.</p>}
                {providersList.map((dr) => (
                  <div
                    key={dr.id}
                    className="p-5 rounded-2xl bg-brand-bg border border-brand-border space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            dr.verificationStatus === "APPROVED"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {dr.verificationStatus}
                        </span>
                        <span className="text-xs font-mono text-slate-500">PMDC: {dr.pmcNumber || "N/A"}</span>
                      </div>
                      <p className="font-bold text-brand-navy text-sm">
                        {dr.title} {dr.fullName} ({dr.specialty}){dr.doctorType ? ` · ${dr.doctorType.replaceAll("_", " ")}` : ""}
                      </p>
                      <p className="text-xs text-brand-muted">{dr.user?.email || dr.email} · Applied {dr.createdAt ? new Date(dr.createdAt).toLocaleString() : "date unavailable"}</p>
                      </div>
                      <div className="text-xs text-brand-muted sm:text-right">
                        <p>{dr.city}, {dr.province}</p>
                        <p>{dr.experienceYears} years' experience</p>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3 text-xs border-t border-brand-border pt-4">
                      <div><span className="text-brand-muted">CNIC · Father's name</span><p className="font-semibold text-brand-navy mt-1">{dr.cnic || "—"} · {dr.fatherName || "—"}</p></div>
                      <div><span className="text-brand-muted">Date of birth · Gender</span><p className="font-semibold text-brand-navy mt-1">{dr.dateOfBirth ? new Date(dr.dateOfBirth).toLocaleDateString() : "—"} · {dr.gender || "—"}</p></div>
                      <div><span className="text-brand-muted">Claimed qualification</span><p className="font-semibold text-brand-navy mt-1">{dr.qualifications}{dr.postgraduateQualification ? ` · ${dr.postgraduateQualification}` : ""}</p></div>
                      <div><span className="text-brand-muted">College · Graduation year</span><p className="font-semibold text-brand-navy mt-1">{dr.medicalCollege || "—"} · {dr.graduationYear || "—"}</p></div>
                      <div><span className="text-brand-muted">Residential address</span><p className="font-semibold text-brand-navy mt-1">{dr.residentialAddress || "—"}</p></div>
                      <div><span className="text-brand-muted">Hospital / clinic</span><p className="font-semibold text-brand-navy mt-1">{dr.clinicAddress || "—"}</p></div>
                    </div>

                    <div className="border-t border-brand-border pt-4 space-y-3">
                      <h3 className="text-sm font-bold text-brand-navy">Private application documents</h3>
                      <div className="flex flex-wrap gap-2">
                        {(dr.verificationDocuments || []).map((document) => (
                          <span key={document.id} className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-brand-border text-[10px]">
                            <span className="font-semibold">{document.type.startsWith("ADDITIONAL_") ? "Additional requested document" : document.type.replaceAll("_", " ")}</span>
                            <a className="text-brand-teal underline" href={`/api/admin/provider-documents/${document.id}`} target="_blank" rel="noreferrer">Preview</a>
                            <a className="text-brand-teal underline" href={`/api/admin/provider-documents/${document.id}?download=1`}>Download</a>
                          </span>
                        ))}
                        {!dr.verificationDocuments?.length && <span className="text-xs text-red-700">No documents uploaded</span>}
                      </div>
                    </div>

                    <div className="border-t border-brand-border pt-4 space-y-3">
                      <h3 className="text-sm font-bold text-brand-navy">PMDC manual register comparison</h3>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <label className="text-xs font-semibold text-brand-navy">Registered name
                          <input value={verificationForms[dr.id]?.pmdcRegisteredName ?? dr.pmdcRegisteredName ?? ""} onChange={(e) => updateVerificationForm(dr.id, "pmdcRegisteredName", e.target.value)} className="w-full mt-1 px-3 py-2 rounded-lg border border-brand-border" />
                        </label>
                        <label className="text-xs font-semibold text-brand-navy">Registration number shown in PMDC register
                          <input value={verificationForms[dr.id]?.pmdcRegisteredNumber ?? dr.pmdcRegisteredNumber ?? ""} onChange={(e) => updateVerificationForm(dr.id, "pmdcRegisteredNumber", e.target.value)} className="w-full mt-1 px-3 py-2 rounded-lg border border-brand-border" />
                        </label>
                        <label className="text-xs font-semibold text-brand-navy">Registered qualification
                          <input value={verificationForms[dr.id]?.pmdcQualification ?? dr.pmdcQualification ?? ""} onChange={(e) => updateVerificationForm(dr.id, "pmdcQualification", e.target.value)} className="w-full mt-1 px-3 py-2 rounded-lg border border-brand-border" />
                        </label>
                        <label className="text-xs font-semibold text-brand-navy">License status
                          <select value={verificationForms[dr.id]?.pmdcLicenseStatus ?? dr.pmdcLicenseStatus ?? ""} onChange={(e) => updateVerificationForm(dr.id, "pmdcLicenseStatus", e.target.value)} className="w-full mt-1 px-3 py-2 rounded-lg border border-brand-border">
                            <option value="">Not checked</option><option value="ACTIVE">Active</option><option value="VALID">Valid</option><option value="EXPIRED">Expired</option><option value="SUSPENDED">Suspended</option><option value="UNKNOWN">Unknown</option>
                          </select>
                        </label>
                        <label className="text-xs font-semibold text-brand-navy">License valid until
                          <input type="date" value={verificationForms[dr.id]?.pmdcLicenseValidUntil ?? (dr.pmdcLicenseValidUntil ? new Date(dr.pmdcLicenseValidUntil).toISOString().slice(0, 10) : "")} onChange={(e) => updateVerificationForm(dr.id, "pmdcLicenseValidUntil", e.target.value)} className="w-full mt-1 px-3 py-2 rounded-lg border border-brand-border" />
                        </label>
                        <label className="text-xs font-semibold text-brand-navy">PMDC comparison result
                          <select value={verificationForms[dr.id]?.pmdcVerificationResult ?? dr.pmdcVerificationResult ?? ""} onChange={(e) => updateVerificationForm(dr.id, "pmdcVerificationResult", e.target.value)} className="w-full mt-1 px-3 py-2 rounded-lg border border-brand-border">
                            <option value="">Not checked</option><option value="MATCHED">Matched against official register</option><option value="DISCREPANCY">Discrepancy found</option><option value="UNAVAILABLE">Register unavailable</option>
                          </select>
                        </label>
                        <label className="text-xs font-semibold text-brand-navy sm:col-span-2">Internal notes / feedback / rejection reason
                          <textarea rows={2} value={verificationForms[dr.id]?.notes ?? dr.verificationNotes ?? ""} onChange={(e) => updateVerificationForm(dr.id, "notes", e.target.value)} className="w-full mt-1 px-3 py-2 rounded-lg border border-brand-border" />
                        </label>
                        <label className="text-xs font-semibold text-brand-navy sm:col-span-2">Additional documents requested (one per line or comma-separated)
                          <textarea rows={2} value={verificationForms[dr.id]?.requestedDocuments ?? dr.requestedDocuments ?? ""} onChange={(e) => updateVerificationForm(dr.id, "requestedDocuments", e.target.value)} className="w-full mt-1 px-3 py-2 rounded-lg border border-brand-border" />
                        </label>
                      </div>
                      <div className="grid sm:grid-cols-3 gap-2 text-xs">
                        {[
                          ["identityConfirmed", "Identity and CNIC checked"],
                          ["qualificationsConfirmed", "Qualifications checked"],
                          ["registrationConfirmed", "PMDC registration and valid license checked"],
                        ].map(([key, label]) => (
                          <label key={key} className="flex gap-2 items-start text-brand-navy">
                            <input type="checkbox" checked={Boolean(verificationForms[dr.id]?.[key] ?? dr[key])} onChange={(e) => updateVerificationForm(dr.id, key, e.target.checked)} />
                            {label}
                          </label>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {dr.verificationStatus !== "UNDER_REVIEW" && <button onClick={() => handleProviderVerification(dr.id, "UNDER_REVIEW")} className="px-3 py-2 bg-slate-100 text-brand-navy rounded-lg text-xs font-bold">Mark under review</button>}
                        {dr.verificationStatus !== "APPROVED" && <button onClick={() => handleProviderVerification(dr.id, "APPROVED")} className="px-3 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold">Approve doctor</button>}
                        {dr.verificationStatus !== "REJECTED" && <button onClick={() => handleProviderVerification(dr.id, "REJECTED")} className="px-3 py-2 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs font-bold">Reject</button>}
                        <button onClick={() => handleProviderVerification(dr.id, "NEEDS_INFO")} className="px-3 py-2 bg-amber-100 text-amber-900 rounded-lg text-xs font-bold">Request additional documents</button>
                        {dr.verificationStatus === "APPROVED" && <button onClick={() => handleProviderVerification(dr.id, "SUSPENDED")} className="px-3 py-2 bg-slate-800 text-white rounded-lg text-xs font-bold">Suspend doctor</button>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: USER MANAGEMENT */}
          {activeTab === "users" && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-border shadow-xs space-y-6">
              <div className="border-b border-brand-border pb-4">
                <h2 className="text-lg font-bold text-brand-navy">Registered User Accounts</h2>
                <p className="text-xs text-brand-muted">Role permissions and account states</p>
              </div>

              <div className="space-y-2 text-xs">
                {usersList.map((u) => (
                  <div
                    key={u.id}
                    className="p-3.5 bg-brand-bg rounded-xl border border-brand-border flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-bold text-brand-navy">{u.name}</p>
                      <p className="text-brand-muted">{u.email} • {u.city || "Pakistan"}</p>
                    </div>
                    <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-800 font-mono">
                      {u.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: AUDIT LOGS */}
          {activeTab === "audit" && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-border shadow-xs space-y-6">
              <div className="border-b border-brand-border pb-4">
                <h2 className="text-lg font-bold text-brand-navy">Security Audit Records</h2>
                <p className="text-xs text-brand-muted">Immutable log of administrative access and role changes</p>
              </div>

              <div className="space-y-2 text-xs font-mono">
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-3 bg-brand-bg rounded-xl border border-brand-border">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-brand-teal">{log.action}</span>
                      <span className="text-slate-400">{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-slate-600 mt-1">Resource: {log.resource} • IP: {log.ipAddress || "127.0.0.1"}</p>
                    {log.details && <p className="text-slate-500 mt-0.5 italic">{log.details}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* New Article Modal */}
      {showArticleModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full border border-brand-border space-y-4 my-8 shadow-2xl">
            <h3 className="font-bold text-brand-navy text-lg">Author New Clinical Article</h3>

            <form onSubmit={handleCreateArticle} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-brand-navy block mb-1">Article Title</label>
                  <input
                    type="text"
                    required
                    value={articleForm.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
                      setArticleForm({ ...articleForm, title, slug });
                    }}
                    placeholder="e.g. Winter Pneumonia Prevention in Children"
                    className="w-full p-2.5 bg-brand-bg rounded-xl border border-brand-border focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-brand-navy block mb-1">URL Slug</label>
                  <input
                    type="text"
                    required
                    value={articleForm.slug}
                    onChange={(e) => setArticleForm({ ...articleForm, slug: e.target.value })}
                    className="w-full p-2.5 bg-brand-bg rounded-xl border border-brand-border focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-brand-navy block mb-1">Summary / Lead Paragraph</label>
                <textarea
                  rows="2"
                  required
                  value={articleForm.summary}
                  onChange={(e) => setArticleForm({ ...articleForm, summary: e.target.value })}
                  placeholder="Concise, evidence-based summary for patient awareness..."
                  className="w-full p-2.5 bg-brand-bg rounded-xl border border-brand-border focus:outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-brand-navy block mb-1">Detailed Content (Markdown Supported)</label>
                <textarea
                  rows="6"
                  required
                  value={articleForm.content}
                  onChange={(e) => setArticleForm({ ...articleForm, content: e.target.value })}
                  placeholder="### Clinical Background\nExplain pathology, self-care steps, and warning signs..."
                  className="w-full p-2.5 bg-brand-bg rounded-xl border border-brand-border focus:outline-none font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-brand-navy block mb-1">Category</label>
                  <select
                    value={articleForm.category}
                    onChange={(e) => setArticleForm({ ...articleForm, category: e.target.value })}
                    className="w-full p-2.5 bg-brand-bg rounded-xl border border-brand-border"
                  >
                    <option value="LIVE_WELL">Live Well</option>
                    <option value="FAMILY_HEALTH">Family Health</option>
                    <option value="CONDITIONS">Conditions</option>
                    <option value="NEWS">Public Health News</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-brand-navy block mb-1">Author Name</label>
                  <input
                    type="text"
                    value={articleForm.authorName}
                    onChange={(e) => setArticleForm({ ...articleForm, authorName: e.target.value })}
                    className="w-full p-2.5 bg-brand-bg rounded-xl border border-brand-border"
                  />
                </div>

                <div>
                  <label className="font-semibold text-brand-navy block mb-1">Reviewer Name</label>
                  <input
                    type="text"
                    value={articleForm.reviewerName}
                    onChange={(e) => setArticleForm({ ...articleForm, reviewerName: e.target.value })}
                    className="w-full p-2.5 bg-brand-bg rounded-xl border border-brand-border"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-brand-border">
                <button
                  type="button"
                  onClick={() => setShowArticleModal(false)}
                  className="px-4 py-2 font-semibold text-brand-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-brand-teal text-white rounded-xl font-bold shadow-xs hover:bg-brand-teal-dark"
                >
                  Publish Article
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

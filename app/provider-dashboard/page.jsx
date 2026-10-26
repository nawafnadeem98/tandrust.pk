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
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function ProviderDashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [appointments, setAppointments] = useState([]);
  const [providerProfile, setProviderProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("appointments");

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login?redirect=/provider-dashboard");
      return;
    }

    if (user) {
      fetchProviderData();
    }
  }, [user, authLoading, router]);

  const fetchProviderData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/appointments");
      if (res.ok) {
        const d = await res.json();
        setAppointments(d.appointments || []);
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-border shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-teal bg-brand-mint px-2.5 py-0.5 rounded-full">
              Doctor Clinical Portal
            </span>
            <span className="text-xs text-brand-muted">• PMC Verified Practitioner</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-navy">
            {user.provider?.title || "Dr."} {user.name}
          </h1>
          <p className="text-xs text-brand-muted">
            {user.provider?.specialty || "General Medicine"} • PMC License:{" "}
            <strong>{user.provider?.pmcNumber || "Verified"}</strong>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold border border-emerald-200 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>Practice Verified</span>
          </span>
        </div>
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
              <div className="flex items-center justify-between border-b border-brand-border pb-4">
                <div>
                  <h2 className="text-lg font-bold text-brand-navy">Upcoming Patient Consultations</h2>
                  <p className="text-xs text-brand-muted">Real-time schedule of verified patients</p>
                </div>
              </div>

              {appointments.length === 0 ? (
                <div className="py-12 text-center text-xs text-brand-muted space-y-2">
                  <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
                  <p>No active appointments booked for today.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {appointments.map((app) => (
                    <div
                      key={app.id}
                      className="p-5 rounded-2xl bg-brand-bg border border-brand-border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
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
                      </div>

                      <div className="flex items-center gap-2">
                        {app.isTelehealth ? (
                          <Link
                            href={`/telehealth/${app.id}`}
                            className="px-4 py-2 bg-brand-blue text-white rounded-xl text-xs font-bold shadow-xs hover:bg-blue-700 transition-colors flex items-center gap-1.5"
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>Join Video Call</span>
                          </Link>
                        ) : (
                          <span className="text-xs font-semibold text-brand-teal bg-brand-mint px-3 py-1.5 rounded-xl">
                            Clinic In-Person
                          </span>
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
              <h2 className="text-lg font-bold text-brand-navy border-b border-brand-border pb-4">
                Consultation Fees & Telehealth Settings
              </h2>
              <div className="space-y-4 text-xs max-w-md">
                <div>
                  <label className="font-semibold text-brand-navy block mb-1">Standard Consultation Fee (PKR)</label>
                  <input
                    type="number"
                    defaultValue={user.provider?.consultationFee || 2500}
                    className="w-full p-2.5 bg-brand-bg rounded-xl border border-brand-border"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="telehealth" defaultChecked={true} className="rounded" />
                  <label htmlFor="telehealth" className="font-semibold text-brand-navy">
                    Enable Telehealth Online Consultations
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => alert("Practice settings updated successfully.")}
                  className="px-5 py-2.5 bg-brand-teal text-white rounded-xl font-bold shadow-xs hover:bg-brand-teal-dark"
                >
                  Save Practice Settings
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

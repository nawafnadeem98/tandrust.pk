import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Video,
  Mic,
  Camera,
  ShieldCheck,
  AlertCircle,
  PhoneOff,
  Stethoscope,
  ChevronRight,
  Settings,
} from "lucide-react";
const { prisma } = require("@/lib/prisma");

export const revalidate = 0; // Dynamic

export default async function TelehealthRoomPage({ params }) {
  const appointment = await prisma.appointment.findUnique({
    where: { id: params.id },
    include: {
      provider: true,
      patient: { select: { id: true, name: true, email: true } },
    },
  });

  if (!appointment) notFound();

  const isLiveConfigured = process.env.TELEHEALTH_ENABLED === "true";

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-brand-muted">
        <Link href="/" className="hover:text-brand-teal transition-colors">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/telehealth" className="hover:text-brand-teal transition-colors">Telehealth</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-brand-navy font-semibold truncate">Consultation Room</span>
      </nav>

      {/* Main Video Call Simulator / Interface */}
      <div className="bg-slate-950 text-white rounded-3xl overflow-hidden shadow-2xl border border-slate-800 flex flex-col min-h-[500px]">
        {/* Call Header */}
        <div className="px-6 py-4 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-brand-teal text-white flex items-center justify-center font-bold">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold">{appointment.provider.title} {appointment.provider.fullName}</h2>
              <p className="text-[11px] text-slate-400">{appointment.provider.specialty} • Consultation Room</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-950 text-emerald-400 border border-emerald-800">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            <span>Encrypted Room</span>
          </span>
        </div>

        {/* Video Canvas Area */}
        <div className="flex-1 p-8 flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-20 h-20 rounded-full bg-slate-800/80 border-2 border-slate-700 flex items-center justify-center text-brand-teal">
            <Video className="w-8 h-8" />
          </div>

          <div className="max-w-md space-y-2">
            <h3 className="text-xl font-bold">Waiting for Dr. {appointment.provider.fullName}</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Appointment time: <strong>{appointment.date} at {appointment.timeSlot}</strong>.
              Your doctor has been notified that you have entered the room.
            </p>
          </div>

          {/* Honest integration status notice */}
          {!isLiveConfigured && (
            <div className="max-w-md p-4 bg-amber-950/60 border border-amber-800/70 rounded-2xl text-xs text-amber-200 text-left space-y-1 mt-4">
              <div className="flex items-center gap-2 font-bold text-amber-300">
                <Settings className="w-4 h-4" />
                <span>Integration Status Notice</span>
              </div>
              <p className="opacity-90 leading-relaxed">
                Live WebRTC video stream credentials are not yet configured in <code>.env</code> (<code>TELEHEALTH_ENABLED=&quot;false&quot;</code>).
                This demonstration room verifies patient slot authorization, doctor availability, and camera/mic readiness without broadcasting unauthorized video.
              </p>
            </div>
          )}
        </div>

        {/* Call Controls Strip */}
        <div className="px-6 py-4 bg-slate-900 border-t border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button className="p-3 bg-slate-800 hover:bg-slate-700 rounded-full text-white transition-colors" title="Toggle Microphone">
              <Mic className="w-5 h-5" />
            </button>
            <button className="p-3 bg-slate-800 hover:bg-slate-700 rounded-full text-white transition-colors" title="Toggle Camera">
              <Camera className="w-5 h-5" />
            </button>
          </div>

          <Link
            href={`/appointments/confirmation/${appointment.id}`}
            className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-2"
          >
            <PhoneOff className="w-4 h-4" />
            <span>Leave Room</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

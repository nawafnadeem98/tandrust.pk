"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PhoneOff, ShieldCheck, Stethoscope, Video } from "lucide-react";

export default function DailyTelehealthRoom({ appointment }) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [joinUrl, setJoinUrl] = useState("");

  useEffect(() => {
    let active = true;

    async function joinRoom() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/api/telehealth/${appointment.id}/room`, { method: "POST" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to join the telehealth room.");
        if (!active) return;
        const tokenUrl = `${data.roomUrl}?t=${encodeURIComponent(data.token)}`;
        setJoinUrl(tokenUrl);
        setLoading(false);
      } catch (joinError) {
        if (active) {
          setError(joinError.message);
          setLoading(false);
        }
      }
    }

    joinRoom();

    return () => {
      active = false;
    };
  }, [appointment.id]);

  const leaveCall = () => {
    router.push(`/appointments/confirmation/${appointment.id}`);
  };

  return (
    <div className="bg-slate-950 text-white rounded-3xl overflow-hidden shadow-2xl border border-slate-800">
      <div className="px-5 py-4 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-brand-teal text-white flex items-center justify-center">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold">{appointment.provider.title} {appointment.provider.fullName}</h1>
            <p className="text-xs text-slate-400">{appointment.provider.specialty} · {appointment.timeSlot}</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-950 text-emerald-300 border border-emerald-800">
          <ShieldCheck className="w-3.5 h-3.5" /> Secure Daily room
        </span>
      </div>

      <div className="relative min-h-[360px] bg-slate-900">
        {loading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-slate-900 text-slate-300">
            <Loader2 className="w-7 h-7 animate-spin text-brand-teal" />
            <p className="text-xs">Preparing the secure consultation room...</p>
          </div>
        )}
        {error && (
          <div className="absolute inset-0 z-20 flex items-center justify-center p-6 bg-slate-900">
            <div className="max-w-md p-5 rounded-2xl border border-red-800 bg-red-950/40 text-sm text-red-100 text-center">
              {error}
            </div>
          </div>
        )}
        {!loading && !error && joinUrl && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 p-6 text-center">
            <div className="w-20 h-20 rounded-full bg-brand-teal/15 border border-brand-teal/40 flex items-center justify-center">
              <Video className="w-9 h-9 text-brand-teal" />
            </div>
            <h2 className="text-lg font-bold">Ready to join the consultation</h2>
            <p className="max-w-md text-xs text-slate-400">
              The call opens in a secure browser page. Allow camera and microphone access when prompted.
            </p>
            <a
              href={joinUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 bg-brand-teal hover:bg-brand-teal-dark rounded-xl text-sm font-bold"
            >
              <Video className="w-4 h-4" /> Join Secure Call
            </a>
          </div>
        )}
      </div>

      <div className="px-5 py-4 bg-slate-900 border-t border-slate-800 flex items-center justify-end">
        <button
          type="button"
          onClick={leaveCall}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-60 rounded-xl text-xs font-bold"
        >
          <PhoneOff className="w-4 h-4" /> End Consultation
        </button>
      </div>
    </div>
  );
}

import { UserRound } from "lucide-react";

export default function DoctorAvatar({ src, name, className = "h-20 w-20" }) {
  return (
    <div className={`${className} shrink-0 overflow-hidden rounded-full border border-brand-border bg-brand-mint flex items-center justify-center`}>
      {src ? (
        <img src={src} alt={`${name || "Doctor"} profile`} className="h-full w-full object-cover" />
      ) : (
        <UserRound className="h-[45%] w-[45%] text-brand-teal" />
      )}
    </div>
  );
}

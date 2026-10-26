"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

export default function Logo({ size = "normal", isDark = false }) {
  const { isUrdu } = useLanguage();

  return (
    <Link
      href="/"
      className="flex items-center gap-2.5 group focus:outline-none focus:ring-2 focus:ring-brand-teal focus:ring-offset-2 rounded-lg p-1 transition-transform"
      aria-label="Sehat Pakistan - Home"
    >
      {/* Brand Icon */}
      <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-brand-teal to-brand-teal-dark flex items-center justify-center shadow-md shadow-brand-teal/20 group-hover:scale-105 transition-transform duration-200">
        {/* Healthcare Cross & Crescent motif */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-6 h-6 text-white"
        >
          {/* Medical Cross */}
          <path d="M12 4v16m-8-8h16" />
          {/* Subtle Crescent Accent */}
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" strokeDasharray="6 4" opacity="0.4" />
        </svg>
        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-white animate-pulse" />
      </div>

      {/* Brand Text */}
      <div className="flex flex-col">
        <span
          className={`font-bold tracking-tight text-brand-navy leading-tight ${
            size === "large" ? "text-2xl" : "text-xl"
          } ${isUrdu ? "font-urdu text-xl" : ""}`}
        >
          {isUrdu ? "صحت پاکستان" : "Sehat Pakistan"}
        </span>
        <span className="text-[10px] tracking-wider uppercase font-semibold text-brand-teal flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-teal inline-block"></span>
          {isUrdu ? "قومی پورٹل صحت" : "National Health Portal"}
        </span>
      </div>
    </Link>
  );
}

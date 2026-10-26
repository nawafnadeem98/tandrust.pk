import React from "react";
import Link from "next/link";
import { Eye, ChevronRight, Stethoscope } from "lucide-react";
const { prisma } = require("@/lib/prisma");

export const revalidate = 60;

export const metadata = {
  title: "Eye Care & Ophthalmology Hospitals in Pakistan | Sehat Pakistan",
  description: "Find ophthalmologists, cataract surgeons, and eye care hospitals across Pakistan.",
};

export default async function EyeCarePage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-brand-muted">
        <Link href="/" className="hover:text-brand-teal transition-colors">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/services" className="hover:text-brand-teal transition-colors">Healthcare Services</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-brand-navy font-semibold">Eye Care</span>
      </nav>

      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-brand-border shadow-xs space-y-4">
        <span className="text-xs font-bold uppercase tracking-wider text-blue-700">Ophthalmology & Vision Health</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-navy">Eye Care & Ophthalmology in Pakistan</h1>
        <p className="text-sm sm:text-base text-brand-muted max-w-2xl leading-relaxed">
          Certified eye surgeons, diabetic retinopathy clinics, glaucoma evaluation, cataract microsurgery, and LASIK centers in Pakistan.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-brand-border shadow-xs space-y-3">
          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-50 text-blue-800">Hospital Department</span>
          <h2 className="font-bold text-brand-navy text-lg">Hashmanis Eye Hospital</h2>
          <p className="text-xs text-brand-muted">Premier tertiary ophthalmology center specializing in cornea, retina, and refractive surgery.</p>
          <p className="text-xs text-brand-navy font-medium">Clifton & Numaish, Karachi</p>
        </div>
        <div className="bg-white rounded-3xl p-6 border border-brand-border shadow-xs space-y-3">
          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-50 text-blue-800">Public Teaching Hospital</span>
          <h2 className="font-bold text-brand-navy text-lg">College of Ophthalmology & Allied Vision Sciences</h2>
          <p className="text-xs text-brand-muted">Subsidized and charitable ophthalmic care at Mayo Hospital / KEMU Lahore.</p>
          <p className="text-xs text-brand-navy font-medium">Hospital Road, Lahore</p>
        </div>
      </div>
    </div>
  );
}

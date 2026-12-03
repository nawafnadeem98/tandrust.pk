"use client";

import React from "react";
import DoctorRegistrationForm from "@/components/providers/DoctorRegistrationForm";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";

export default function ProviderVerificationPage() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-[50vh]" />;
  if (!user || user.role !== "PROVIDER") {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-3">
        <h1 className="text-2xl font-bold text-brand-navy">Doctor application</h1>
        <p className="text-sm text-brand-muted">Create a doctor account first to submit a verification application.</p>
        <Link href="/register" className="inline-block px-5 py-2.5 rounded-xl bg-brand-teal text-white text-sm font-bold">Register as a doctor</Link>
      </div>
    );
  }
  return <DoctorRegistrationForm isResubmission />;
}

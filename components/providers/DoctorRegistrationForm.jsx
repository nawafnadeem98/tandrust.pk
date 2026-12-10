"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, ArrowRight, Camera, CheckCircle2, Eye, EyeOff, FileText, Loader2, Lock, Mail, MapPin, Phone, ShieldCheck, Trash2, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
const { PAKISTAN_CITIES, PAKISTAN_PROVINCES, HEALTHCARE_SPECIALTIES } = require("@/lib/constants");

const STEPS = ["Personal Information", "Professional Information", "Document Upload", "Review & Submit"];
const FILES = [
  { key: "degree", label: "MBBS / BDS degree certificate", required: true },
  { key: "pmdcCertificate", label: "PMDC registration certificate", required: true },
  { key: "pmdcLicense", label: "Valid PMDC license", required: true },
  { key: "cnicDocument", label: "CNIC (private identity verification)", required: true },
  { key: "postgraduateDocument", label: "Postgraduate degree / diploma", specialistOnly: true },
  { key: "photograph", label: "Recent professional photograph (JPG / PNG)", required: true, imageOnly: true },
];

const INITIAL_FORM = {
  name: "", fatherName: "", cnic: "", dateOfBirth: "", gender: "",
  phone: "", email: "", password: "", residentialAddress: "", city: "Lahore", province: "Punjab",
  pmdcNumber: "", medicalQualification: "MBBS", medicalCollege: "",
  graduationYear: String(new Date().getFullYear() - 5), doctorType: "GENERAL_PHYSICIAN",
  specialty: "General Medicine", postgraduateQualification: "", experienceYears: "0",
  hospitalName: "", consultationType: "BOTH", consultationFee: "", language: "en",
};

function Field({ label, children, required = false }) {
  return (
    <label className="block text-xs font-semibold text-brand-navy">
      {label}{required && <span className="text-red-600"> *</span>}
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

const inputClass = "w-full px-3 py-2.5 bg-brand-bg rounded-xl border border-brand-border text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal";

function DoctorSignupForm({ onBack, locations }) {
  const router = useRouter();
  const { refresh } = useAuth();
  const [form, setForm] = useState({
    name: "", email: "", phone: "", city: "", province: "Punjab", pmdcNumber: "",
    professionalQualification: "", specialty: "", hospitalName: "",
    password: "", confirmPassword: "",
  });
  const [otherCity, setOtherCity] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [consentAccurate, setConsentAccurate] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const updateField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const handleProfilePhoto = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setPhotoError("Please select a JPG or PNG image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError("Profile picture must be 5 MB or smaller.");
      return;
    }
    setProfilePhoto(file);
    setProfilePhotoPreview(URL.createObjectURL(file));
    setPhotoError("");
  };

  const handleRemoveProfilePhoto = () => {
    setProfilePhoto(null);
    setProfilePhotoPreview("");
    setPhotoError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const body = new FormData();
      Object.entries({ ...form, city: form.city === "__OTHER__" ? otherCity.trim() : form.city })
        .forEach(([key, value]) => body.append(key, value));
      body.append("consentAccurate", String(consentAccurate));
      if (profilePhoto) body.append("photograph", profilePhoto);
      const response = await fetch("/api/auth/doctor-register", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to submit your application.");
      await refresh();
      router.push("/provider-dashboard");
    } catch (submitError) {
      setError(submitError.message || "Unable to submit your application.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-border shadow-xs">
        {onBack && <button type="button" onClick={onBack} className="mb-5 text-sm font-semibold text-brand-teal inline-flex items-center gap-2"><ArrowLeft className="w-4 h-4" /> Back to account type</button>}
        <div className="flex items-start gap-3 mb-6">
          <div className="p-3 bg-brand-mint rounded-2xl"><ShieldCheck className="w-6 h-6 text-brand-teal" /></div>
          <div>
            <p className="text-xs uppercase tracking-wide text-brand-teal font-bold">Doctor registration</p>
            <h1 className="text-2xl font-extrabold text-brand-navy mt-1">Create your doctor account</h1>
            <p className="text-sm text-brand-muted mt-2">Applications are reviewed by our administrators. Entering a PM&amp;DC number does not verify or approve your profile.</p>
          </div>
        </div>

        {error && <div role="alert" className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-start gap-2"><AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /><span>{error}</span></div>}

        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="space-y-4">
            <h2 className="text-base font-bold text-brand-navy">Personal information</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Full name" required><div className="relative"><User className="w-4 h-4 text-brand-muted absolute left-3 top-3" /><input name="name" value={form.name} onChange={updateField} required minLength={2} autoComplete="name" placeholder="Your full name" className={`${inputClass} pl-10`} /></div></Field>
              <Field label="Email address" required><div className="relative"><Mail className="w-4 h-4 text-brand-muted absolute left-3 top-3" /><input name="email" type="email" value={form.email} onChange={updateField} required autoComplete="email" placeholder="name@example.com" className={`${inputClass} pl-10`} /></div></Field>
              <Field label="Mobile number" required><div className="relative"><Phone className="w-4 h-4 text-brand-muted absolute left-3 top-3" /><input name="phone" type="tel" value={form.phone} onChange={updateField} required minLength={8} autoComplete="tel" placeholder="+92 300 1234567" className={`${inputClass} pl-10`} /></div></Field>
            </div>
          </section>

          <section className="space-y-4 border-t border-brand-border pt-5">
            <h2 className="text-base font-bold text-brand-navy">Professional information</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="PM&DC registration number" required><input name="pmdcNumber" value={form.pmdcNumber} onChange={updateField} required minLength={4} autoComplete="off" placeholder="As shown on your registration" className={inputClass} /></Field>
              <Field label="Professional qualification" required><input name="professionalQualification" value={form.professionalQualification} onChange={updateField} required minLength={2} placeholder="e.g. MBBS, BDS, FCPS" className={inputClass} /></Field>
              <Field label="Specialization"><select name="specialty" value={form.specialty} onChange={updateField} className={inputClass}><option value="">Select specialization (optional)</option>{HEALTHCARE_SPECIALTIES.map((specialty) => <option key={specialty} value={specialty}>{specialty}</option>)}</select></Field>
              <Field label="Province / territory" required><select name="province" value={form.province} onChange={(event) => { setForm((current) => ({ ...current, province: event.target.value, city: "" })); setOtherCity(""); }} required className={inputClass}><option value="">Select province / territory</option>{Object.keys(locations).map((province) => <option key={province} value={province}>{province}</option>)}</select></Field>
              <Field label="City" required><div className="relative"><MapPin className="w-4 h-4 text-brand-muted absolute left-3 top-3" /><select name="city" value={form.city} onChange={(event) => { updateField(event); if (event.target.value !== "__OTHER__") setOtherCity(""); }} required className={`${inputClass} pl-10`}><option value="">Select city</option>{((locations?.[form.province] || PAKISTAN_CITIES) || []).map((city) => <option key={city} value={city}>{city}</option>)}{form.province && <option value="__OTHER__">Other city</option>}</select></div></Field>
              {form.city === "__OTHER__" && <Field label="Enter your city" required><input value={otherCity} onChange={(event) => setOtherCity(event.target.value)} required placeholder="City or town" className={inputClass} /></Field>}
              <Field label="Hospital / clinic name"><input name="hospitalName" value={form.hospitalName} onChange={updateField} placeholder="Optional" className={inputClass} /></Field>
            </div>
            <p className="text-xs text-brand-muted">PM&amp;DC credentials are checked manually against the official register during review. No automatic PM&amp;DC or OTP verification is available.</p>
          </section>

          <section className="space-y-4 border-t border-brand-border pt-5">
            <h2 className="text-base font-bold text-brand-navy">Profile picture</h2>
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border border-brand-border bg-brand-mint flex items-center justify-center">
                {profilePhotoPreview ? (
                  <img src={profilePhotoPreview} alt="Doctor profile preview" className="h-full w-full object-cover" />
                ) : (
                  <User className="h-9 w-9 text-brand-teal" />
                )}
              </div>
              <div className="space-y-2">
                <input id="doctor-signup-photo" type="file" accept="image/jpeg,image/png" onChange={handleProfilePhoto} className="sr-only" />
                <div className="flex flex-wrap gap-2">
                  <label htmlFor="doctor-signup-photo" className="cursor-pointer px-3 py-2 bg-brand-bg border border-brand-border rounded-xl text-xs font-bold text-brand-navy flex items-center gap-1.5 hover:bg-brand-mint">
                    <Camera className="h-3.5 w-3.5" /> Choose photo
                  </label>
                  {profilePhoto && (
                    <button type="button" onClick={handleRemoveProfilePhoto} className="px-3 py-2 border border-red-200 bg-white text-red-700 rounded-xl text-xs font-bold flex items-center gap-1.5">
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  )}
                </div>
                <p className="text-xs text-brand-muted">JPG or PNG, maximum 5 MB.</p>
                {photoError && <p className="text-xs font-semibold text-red-700">{photoError}</p>}
              </div>
            </div>
          </section>

          <section className="space-y-4 border-t border-brand-border pt-5">
            <h2 className="text-base font-bold text-brand-navy">Account security</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Password (8+ characters, one uppercase letter and one number)" required><div className="relative"><Lock className="w-4 h-4 text-brand-muted absolute left-3 top-3" /><input name="password" type={showPassword ? "text" : "password"} value={form.password} onChange={updateField} required minLength={8} pattern="(?=.*[A-Z])(?=.*\d).{8,}" autoComplete="new-password" className={`${inputClass} pl-10 pr-11`} /><button type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-2.5 text-brand-muted">{showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button></div></Field>
              <Field label="Confirm password" required><div className="relative"><Lock className="w-4 h-4 text-brand-muted absolute left-3 top-3" /><input name="confirmPassword" type={showConfirmPassword ? "text" : "password"} value={form.confirmPassword} onChange={updateField} required minLength={8} autoComplete="new-password" className={`${inputClass} pl-10 pr-11`} /><button type="button" onClick={() => setShowConfirmPassword((shown) => !shown)} aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"} className="absolute right-3 top-2.5 text-brand-muted">{showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button></div></Field>
            </div>
          </section>

          <label className="flex gap-2 items-start text-sm leading-relaxed text-brand-muted">
            <input type="checkbox" required checked={consentAccurate} onChange={(event) => setConsentAccurate(event.target.checked)} className="mt-1 accent-teal-700" />
            <span>I confirm that the information submitted is accurate and authentic.</span>
          </label>
          <div className="p-3 rounded-xl bg-brand-bg border border-brand-border text-xs text-brand-muted">Your application will remain pending until an administrator completes the manual review. A verified badge is shown only after approval.</div>
          <button type="submit" disabled={loading} className="w-full py-3 bg-brand-teal hover:bg-brand-teal-dark text-white rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-70">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}{loading ? "Submitting application" : "Submit for review"}
          </button>
        </form>
        <p className="text-center text-xs text-brand-muted mt-5">Already registered? <Link href="/login" className="text-brand-teal font-semibold underline">Sign in</Link></p>
      </div>
    </div>
  );
}

export default function DoctorRegistrationForm({ isResubmission = false, onBack, locations }) {
  if (!isResubmission) return <DoctorSignupForm onBack={onBack} locations={locations} />;
  return <DoctorVerificationForm />;
}

function DoctorVerificationForm() {
  const isResubmission = true;
  const router = useRouter();
  const { user, loading: authLoading, refresh } = useAuth();
  const formRef = useRef(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [files, setFiles] = useState({});
  const [otherFiles, setOtherFiles] = useState([]);
  const [applicationStatus, setApplicationStatus] = useState("");
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingApplication, setLoadingApplication] = useState(isResubmission);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isResubmission) return;
    if (!authLoading && (!user || user.role !== "PROVIDER")) {
      router.replace("/login?redirect=/provider-verification");
      return;
    }
    if (!user || user.role !== "PROVIDER") return;
    fetch("/api/provider/application")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Unable to load your application.");
        const application = data.application;
        setApplicationStatus(application.verificationStatus);
        const dob = application.dateOfBirth ? new Date(application.dateOfBirth).toISOString().slice(0, 10) : "";
        const quals = (application.qualifications || "").split(",").map((part) => part.trim());
        setForm({
          ...INITIAL_FORM,
          name: application.name || application.fullName || "",
          fatherName: application.fatherName || "",
          cnic: application.cnic || "",
          dateOfBirth: dob,
          gender: application.gender || "",
          phone: application.phone || "",
          email: application.email || "",
          residentialAddress: application.residentialAddress || "",
          city: application.city || "Lahore",
          province: application.province || "Punjab",
          pmdcNumber: application.pmcNumber || "",
          medicalQualification: quals.includes("BDS") ? "BDS" : "MBBS",
          medicalCollege: application.medicalCollege || "",
          graduationYear: String(application.graduationYear || ""),
          doctorType: application.doctorType || "GENERAL_PHYSICIAN",
          specialty: application.specialty || "General Medicine",
          postgraduateQualification: application.postgraduateQualification || "",
          experienceYears: String(application.experienceYears ?? 0),
          hospitalName: application.clinicAddress || "",
          consultationType: application.consultationType || "BOTH",
          consultationFee: String(application.consultationFee ?? ""),
          requestedDocuments: application.requestedDocuments || "",
          language: application.language || "en",
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingApplication(false));
  }, [authLoading, isResubmission, router, user]);

  const updateField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const activeFiles = FILES.filter((file) =>
    !file.specialistOnly || form.doctorType === "SPECIALIST" || Boolean(form.postgraduateQualification)
  );
  const hasReplacementDocument = Object.values(files).some(Boolean) || otherFiles.length > 0;
  const field = (name, value = form[name]) => ({ name, value, onChange: updateField });

  const nextStep = () => {
    if (formRef.current && !formRef.current.reportValidity()) return;
    setError("");
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (step < STEPS.length - 1) return nextStep();
    if (formRef.current && !formRef.current.reportValidity()) return;
    setLoading(true);
    setError("");
    try {
      const body = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        if (key !== "password" || !isResubmission) body.append(key, value);
      });
      activeFiles.forEach(({ key }) => {
        if (files[key]) body.append(key, files[key]);
      });
      otherFiles.forEach((file) => body.append("otherDocuments", file));
      const res = await fetch(isResubmission ? "/api/provider/application" : "/api/auth/doctor-register", {
        method: isResubmission ? "PUT" : "POST",
        body,
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Unable to submit your application.");
      if (isResubmission) {
        await refresh();
        router.push("/provider-dashboard");
      } else {
        await refresh();
        router.push("/provider-dashboard");
      }
    } catch (err) {
      setError(err.message || "Unable to submit your application.");
    } finally {
      setLoading(false);
    }
  };

  if (loadingApplication || (isResubmission && authLoading)) {
    return <div className="min-h-[60vh] flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-brand-teal" /></div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-border shadow-xs">
        <div className="flex items-start gap-3">
          <div className="p-3 bg-brand-mint rounded-2xl"><ShieldCheck className="w-6 h-6 text-brand-teal" /></div>
          <div>
            <p className="text-xs uppercase tracking-wide text-brand-teal font-bold">Doctor accreditation</p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-navy mt-1">
              {isResubmission ? "Update your doctor application" : "Doctor registration & verification"}
            </h1>
            <p className="text-sm text-brand-muted mt-2 max-w-2xl">
              Your details and documents are private and reviewed by an administrator. PMDC credentials are checked manually against the official register; no automatic PMDC verification is available here.
            </p>
            <a href="https://www.pmdc.pk/" target="_blank" rel="noreferrer" className="inline-block mt-2 text-sm font-semibold text-brand-teal underline">
              Open the official PMDC portal
            </a>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-5 sm:p-8 border border-brand-border shadow-xs space-y-6">
        <ol aria-label="Registration progress" className="grid grid-cols-4 gap-2">
          {STEPS.map((title, index) => (
            <li key={title} className="min-w-0">
              <div className={`h-1.5 rounded-full ${index <= step ? "bg-brand-teal" : "bg-slate-200"}`} />
              <p className={`mt-2 text-[10px] sm:text-xs font-semibold ${index === step ? "text-brand-teal" : "text-brand-muted"}`}>
                <span className="hidden sm:inline">{index + 1}. </span>{title}
              </p>
            </li>
          ))}
        </ol>

        {error && (
          <div role="alert" className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /><span>{error}</span>
          </div>
        )}

        <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
          {step === 0 && (
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-brand-navy">Step 1: Personal information</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Full legal name" required><input {...field("name")} required minLength={2} className={inputClass} autoComplete="name" /></Field>
                <Field label="Father's name" required><input {...field("fatherName")} required className={inputClass} /></Field>
                <Field label="CNIC number" required><input {...field("cnic")} required pattern="(\d{13}|\d{5}-\d{7}-\d)" placeholder="35202-1234567-1" className={inputClass} /></Field>
                <Field label="Date of birth" required><input {...field("dateOfBirth")} type="date" required max={new Date().toISOString().slice(0, 10)} className={inputClass} /></Field>
                <Field label="Gender" required>
                  <select {...field("gender")} required className={inputClass}><option value="">Select</option><option>Male</option><option>Female</option><option>Other</option></select>
                </Field>
                <Field label="Mobile number" required><input {...field("phone")} type="tel" required minLength={8} autoComplete="tel" className={inputClass} /></Field>
                <Field label="Email address" required><input {...field("email")} type="email" required readOnly={isResubmission} autoComplete="email" className={inputClass} /></Field>
                {!isResubmission && <Field label="Password (8+ characters, uppercase letter and number)" required><input {...field("password")} type="password" required minLength={8} pattern="(?=.*[A-Z])(?=.*\d).{8,}" autoComplete="new-password" className={inputClass} /></Field>}
                <Field label="Residential address" required><textarea {...field("residentialAddress")} required minLength={5} rows={2} className={inputClass} /></Field>
                <Field label="City" required><select {...field("city")} required className={inputClass}>{PAKISTAN_CITIES.map((city) => <option key={city}>{city}</option>)}</select></Field>
                <Field label="Province / territory" required><select {...field("province")} required className={inputClass}>{PAKISTAN_PROVINCES.map((province) => <option key={province}>{province}</option>)}</select></Field>
              </div>
              <p className="text-xs text-brand-muted">CNIC data is encrypted at rest and shown only to authorized verification administrators.</p>
            </section>
          )}

          {step === 1 && (
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-brand-navy">Step 2: Professional information</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="PMDC registration number" required><input {...field("pmdcNumber")} required minLength={4} className={inputClass} /></Field>
                <Field label="Doctor type" required>
                  <select
                    {...field("doctorType")}
                    onChange={(event) => setForm((current) => ({
                      ...current,
                      doctorType: event.target.value,
                      specialty: event.target.value === "DENTIST" ? "General Dentistry" : current.specialty,
                    }))}
                    className={inputClass}
                  >
                    <option value="GENERAL_PHYSICIAN">General physician</option><option value="SPECIALIST">Specialist</option><option value="DENTIST">Dentist</option>
                  </select>
                </Field>
                <Field label="Medical qualification" required>
                  <select {...field("medicalQualification")} className={inputClass}><option value="MBBS">MBBS</option><option value="BDS">BDS</option></select>
                </Field>
                <Field label="Medical college / university" required><input {...field("medicalCollege")} required className={inputClass} /></Field>
                <Field label="Graduation year" required><input {...field("graduationYear")} type="number" min="1950" max={new Date().getFullYear()} required className={inputClass} /></Field>
                <Field label="Years of experience" required><input {...field("experienceYears")} type="number" min="0" max="60" required className={inputClass} /></Field>
                {form.doctorType === "SPECIALIST" && <>
                  <Field label="Specialization" required>
                    <select {...field("specialty")} required className={inputClass}>{HEALTHCARE_SPECIALTIES.map((specialty) => <option key={specialty}>{specialty}</option>)}</select>
                  </Field>
                  <Field label="Postgraduate qualification" required><input {...field("postgraduateQualification")} required className={inputClass} placeholder="e.g. FCPS, MCPS" /></Field>
                </>}
                {form.doctorType !== "SPECIALIST" && (
                  <Field label="Postgraduate qualification (if applicable)"><input {...field("postgraduateQualification")} className={inputClass} placeholder="e.g. FCPS, MCPS" /></Field>
                )}
                <Field label="Current hospital / clinic (if applicable)"><input {...field("hospitalName")} className={inputClass} /></Field>
                <Field label="Consultation type" required>
                  <select {...field("consultationType")} className={inputClass}><option value="ONLINE">Online</option><option value="IN_PERSON">In-person</option><option value="BOTH">Both</option></select>
                </Field>
                <Field label="Consultation fee (PKR)" required><input {...field("consultationFee")} type="number" min="0" max="100000" step="100" required className={inputClass} /></Field>
              </div>
              {form.doctorType === "DENTIST" && form.medicalQualification !== "BDS" && <p className="text-xs text-amber-700">Dentists must select BDS as their qualification.</p>}
              {form.doctorType !== "DENTIST" && form.medicalQualification !== "MBBS" && <p className="text-xs text-amber-700">Physicians must select MBBS as their qualification.</p>}
            </section>
          )}

          {step === 2 && (
            <section className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-brand-navy">Step 3: Required documents</h2>
                <p className="text-xs text-brand-muted mt-1">JPG, JPEG, PNG or PDF. Maximum 5 MB per file and 20 MB combined. Files are private and available only to authorized administrators.</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {activeFiles.map((document) => {
                  const required = document.required || (document.specialistOnly && (form.doctorType === "SPECIALIST" || Boolean(form.postgraduateQualification)));
                  return (
                    <label key={document.key} className="p-4 border border-brand-border rounded-2xl bg-brand-bg text-xs font-semibold text-brand-navy">
                      <span>{document.label}{required && <span className="text-red-600"> *</span>}</span>
                      <input
                        type="file"
                        required={required && !isResubmission}
                        accept={document.imageOnly ? "image/jpeg,image/png" : ".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"}
                        onChange={(event) => setFiles((current) => ({ ...current, [document.key]: event.target.files?.[0] || null }))}
                        className="block w-full mt-2 text-xs"
                      />
                      {files[document.key] && <span className="mt-1 block text-emerald-700">{files[document.key].name}</span>}
                    </label>
                  );
                })}
              </div>
              {isResubmission && <p className="text-xs text-brand-muted">Existing approved document slots remain on file unless replaced with a new upload.</p>}
              {isResubmission && applicationStatus === "NEEDS_INFO" && (
                <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50 space-y-2">
                  <p className="text-xs font-bold text-amber-900">Additional documents requested: {form.requestedDocuments || "See administrator feedback."}</p>
                  <label className="block text-xs font-semibold text-brand-navy">
                    Upload requested documents (you may select multiple files)
                    <input
                      type="file"
                      multiple
                      required={!hasReplacementDocument}
                      accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                      onChange={(event) => setOtherFiles(Array.from(event.target.files || []))}
                      className="block w-full mt-2 text-xs"
                    />
                  </label>
                  {otherFiles.length > 0 && <p className="text-xs text-emerald-800">{otherFiles.map((file) => file.name).join(", ")}</p>}
                </div>
              )}
            </section>
          )}

          {step === 3 && (
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-brand-navy">Step 4: Review & submit</h2>
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                {[
                  ["Applicant", form.name], ["PMDC registration number", form.pmdcNumber],
                  ["Qualification", `${form.medicalQualification}${form.postgraduateQualification ? `, ${form.postgraduateQualification}` : ""}`],
                  ["Type / specialization", `${form.doctorType.replaceAll("_", " ")}${form.doctorType === "SPECIALIST" ? ` · ${form.specialty}` : ""}`],
                  ["Email", form.email], ["City / province", `${form.city}, ${form.province}`],
                ].map(([label, value]) => <div key={label} className="p-3 rounded-xl bg-brand-bg"><span className="text-brand-muted">{label}</span><p className="font-semibold text-brand-navy mt-1">{value || "—"}</p></div>)}
              </div>
              <div className="p-4 rounded-2xl border border-brand-border space-y-2">
                <h3 className="font-bold text-brand-navy flex items-center gap-2"><FileText className="w-4 h-4" /> Documents selected</h3>
                {activeFiles.map((document) => (
                  <p key={document.key} className="text-xs text-brand-muted flex justify-between gap-3">
                    <span>{document.label}{document.specialistOnly && form.doctorType !== "SPECIALIST" ? " (if applicable)" : ""}</span>
                    <span className="font-semibold text-brand-navy text-right">{files[document.key]?.name || (isResubmission ? "Previously submitted / not replaced" : "Not selected")}</span>
                  </p>
                ))}
              </div>
              <label className="flex gap-2 items-start text-xs leading-relaxed text-brand-muted">
                <input type="checkbox" required className="mt-0.5 accent-teal-700" />
                <span>I confirm that the information and documents submitted are accurate. I understand the PMDC registration and license will be manually checked using the official register before any profile is approved.</span>
              </label>
              <p className="text-xs p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                Submission does not publish your profile, enable bookings, or mean that PMDC has verified your details. Your application remains pending until an administrator completes the manual review.
              </p>
            </section>
          )}

          <div className="flex justify-between border-t border-brand-border pt-4">
            <button type="button" disabled={step === 0 || loading} onClick={() => setStep((current) => current - 1)} className="px-4 py-2.5 rounded-xl border border-brand-border text-brand-navy text-sm font-semibold disabled:opacity-40 flex items-center gap-2">
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            {step < STEPS.length - 1 ? (
              <button type="button" onClick={nextStep} className="px-5 py-2.5 rounded-xl bg-brand-teal text-white text-sm font-bold flex items-center gap-2">
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button type="submit" disabled={loading} className="px-5 py-2.5 rounded-xl bg-brand-teal text-white text-sm font-bold flex items-center gap-2 disabled:opacity-60">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                {isResubmission ? "Resubmit application" : "Submit for verification"}
              </button>
            )}
          </div>
        </form>
        {!isResubmission && <p className="text-center text-xs text-brand-muted">Already registered? <Link href="/login" className="text-brand-teal font-semibold underline">Sign in</Link></p>}
      </div>
    </div>
  );
}

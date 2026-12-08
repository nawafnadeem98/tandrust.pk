const { z } = require("zod");

const registerSchema = z.object({
  name: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  confirmPassword: z.string().min(1, "Please confirm your password"),
  consentAccepted: z.boolean().refine(Boolean, "Please accept the Terms of Use and Privacy Policy"),
  phone: z.string().optional(),
  city: z.string().optional(),
  province: z.string().optional(),
  language: z.enum(["en", "ur"]).default("en"),
  role: z.enum(["PATIENT", "PROVIDER"]).default("PATIENT"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

const doctorRegistrationSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  email: z.string().trim().email("Invalid email address").max(254),
  password: z.string().min(8, "Password must be at least 8 characters long").max(128)
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  confirmPassword: z.string().min(1, "Please confirm your password"),
  phone: z.string().trim().min(8, "Enter a valid mobile number").max(30),
  city: z.string().trim().min(2, "Select your city").max(80),
  province: z.string().trim().refine((value) => [
    "Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan", "Islamabad Capital Territory",
    "Gilgit-Baltistan", "Azad Jammu and Kashmir",
  ].includes(value), "Select a valid province or territory"),
  pmdcNumber: z.string().trim().min(4, "PM&DC registration number is required").max(50)
    .transform((value) => value.toUpperCase().replace(/\s+/g, "")),
  professionalQualification: z.string().trim().min(2, "Professional qualification is required").max(200),
  specialty: z.string().trim().max(120).optional().default(""),
  hospitalName: z.string().trim().max(200).optional().default(""),
  consentAccurate: z.boolean().refine(Boolean, "Please confirm your information is accurate"),
  language: z.enum(["en", "ur"]).default("en"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

const doctorApplicationSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128).regex(/[A-Z]/).regex(/[0-9]/),
  phone: z.string().trim().min(8).max(30),
  city: z.string().trim().min(2).max(80),
  province: z.string().trim().min(2).max(80),
  fatherName: z.string().trim().min(2).max(120),
  cnic: z.string().trim().regex(/^(?:\d{13}|\d{5}-\d{7}-\d)$/),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date < new Date();
  }, "Date of birth must be a valid past date"),
  gender: z.enum(["Male", "Female", "Other"]),
  residentialAddress: z.string().trim().min(5).max(500),
  pmdcNumber: z.string().trim().min(4).max(50).transform((value) => value.toUpperCase().replace(/\s+/g, "")),
  medicalQualification: z.enum(["MBBS", "BDS"]),
  medicalCollege: z.string().trim().min(2).max(200),
  graduationYear: z.coerce.number().int().min(1950).max(new Date().getFullYear()),
  doctorType: z.enum(["GENERAL_PHYSICIAN", "SPECIALIST", "DENTIST"]),
  specialty: z.string().trim().min(2).max(120),
  postgraduateQualification: z.string().trim().max(200).optional().default(""),
  experienceYears: z.coerce.number().int().min(0).max(60),
  hospitalName: z.string().trim().max(200).optional().default(""),
  consultationType: z.enum(["ONLINE", "IN_PERSON", "BOTH"]),
  consultationFee: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(0).max(100000)),
  language: z.enum(["en", "ur"]).default("en"),
});

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

const appointmentBookingSchema = z.object({
  providerId: z.string().uuid("Invalid provider ID"),
  facilityId: z.string().uuid("Invalid facility ID").optional().nullable(),
  serviceName: z.string().min(2, "Service name required").default("Consultation"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  timeSlot: z.string().regex(/^(0?[1-9]|1[0-2]):[0-5]\d (AM|PM)$/, "Choose a valid appointment time slot"),
  patientName: z.string().min(2, "Patient name required"),
  patientPhone: z.string().min(8, "Valid phone number required"),
  patientEmail: z.string().email("Valid email required"),
  notes: z.string().max(500).optional(),
  isTelehealth: z.boolean().default(false),
});

const appointmentUpdateSchema = z.object({
  status: z.enum(["PENDING_PAYMENT", "PAYMENT_UNDER_REVIEW", "PAYMENT_VERIFIED", "SCHEDULED", "CONFIRMED", "COMPLETED", "REJECTED", "CANCELLED", "RESCHEDULED"]),
  cancellationReason: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  timeSlot: z.string().optional(),
});

const feedbackSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Valid email required"),
  category: z.enum(["CONTENT_ACCURACY", "BUG", "SUGGESTION", "PROVIDER_REPORT"]).default("SUGGESTION"),
  message: z.string().min(10, "Message must be at least 10 characters long"),
  rating: z.number().int().min(1).max(5).default(5),
});

const contactSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Valid email required"),
  phone: z.string().optional(),
  subject: z.string().min(3, "Subject is required"),
  message: z.string().min(10, "Message must be at least 10 characters long"),
});

const articleSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters"),
  slug: z.string().min(3, "Valid slug is required"),
  urduTitle: z.string().optional(),
  summary: z.string().min(10, "Summary is required"),
  urduSummary: z.string().optional(),
  content: z.string().min(20, "Content must be detailed"),
  category: z.enum(["LIVE_WELL", "FAMILY_HEALTH", "CONDITIONS", "NEWS"]).default("LIVE_WELL"),
  subCategory: z.string().optional(),
  tags: z.string().optional(),
  coverImage: z.string().url("Must be a valid image URL").optional().or(z.literal("")),
  status: z.enum(["DRAFT", "IN_REVIEW", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  authorName: z.string().min(2).default("tandrust.pk Editorial"),
  reviewerName: z.string().min(2).default("Clinical Review Board"),
  isFeatured: z.boolean().default(false),
});

const providerApplicationSchema = z.object({
  title: z.string().default("Dr."),
  fullName: z.string().min(3, "Full name is required"),
  pmcNumber: z.string().min(4, "PMC / PMDC registration number is required"),
  specialty: z.string().min(2, "Specialty is required"),
  subSpecialties: z.string().optional(),
  experienceYears: z.number().int().min(0).max(60).default(1),
  qualifications: z.string().min(2, "Qualifications required (e.g. MBBS, FCPS)"),
  bio: z.string().min(20, "Please provide a professional bio of at least 20 characters"),
  consultationFee: z.number().int().min(0).max(100000).default(1500),
  clinicAddress: z.string().min(5, "Clinic or hospital address required"),
  area: z.string().min(2, "Area is required"),
  city: z.string().min(2, "City is required"),
  province: z.string().min(2, "Province is required"),
  phone: z.string().min(8, "Contact phone is required"),
  email: z.string().email("Professional email is required"),
  telehealthEnabled: z.boolean().default(true),
});

const patientDocumentSchema = z.object({
  title: z.string().min(2, "Document title is required"),
  category: z.enum(["LAB_REPORT", "PRESCRIPTION", "DISCHARGE_SUMMARY", "IMAGING"]).default("LAB_REPORT"),
  fileType: z.string().default("application/pdf"),
  fileSize: z.number().int().max(15000000, "File size must be below 15MB").default(100000),
  fileName: z.string().min(1, "File name required"),
  notes: z.string().optional(),
});

module.exports = {
  registerSchema,
  doctorRegistrationSchema,
  doctorApplicationSchema,
  loginSchema,
  appointmentBookingSchema,
  appointmentUpdateSchema,
  feedbackSchema,
  contactSchema,
  articleSchema,
  providerApplicationSchema,
  patientDocumentSchema,
};

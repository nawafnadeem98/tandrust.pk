import crypto from "crypto";
import { NextResponse } from "next/server";
const { prisma } = require("@/lib/prisma");
const { hashPassword, signToken, COOKIE_NAME } = require("@/lib/auth");
const { doctorApplicationSchema } = require("@/lib/validations");
const { encryptCnic, encryptDocument } = require("@/lib/doctorPrivacy");
const { logAudit } = require("@/lib/audit");

export const runtime = "nodejs";

const DOCUMENT_FIELDS = {
  degree: "MBBS_BDS_DEGREE",
  pmdcCertificate: "PMDC_REGISTRATION_CERTIFICATE",
  pmdcLicense: "PMDC_LICENSE",
  cnicDocument: "CNIC",
  postgraduateDocument: "POSTGRADUATE_DEGREE",
  photograph: "PROFILE_PHOTOGRAPH",
};
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_TOTAL_SIZE = 20 * 1024 * 1024;

function detectMimeType(bytes) {
  if (bytes.subarray(0, 5).toString() === "%PDF-") return "application/pdf";
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  return null;
}

async function readDocument(formData, key, required, imageOnly = false) {
  const file = formData.get(key);
  if (!file || typeof file.arrayBuffer !== "function" || file.size === 0) {
    if (required) throw new Error(`${key} document is required`);
    return null;
  }
  if (file.size > MAX_FILE_SIZE) throw new Error("Each document must be 5 MB or smaller");

  const content = Buffer.from(await file.arrayBuffer());
  const mimeType = detectMimeType(content);
  if (!mimeType || (imageOnly && !mimeType.startsWith("image/"))) {
    throw new Error("Upload a valid JPG, PNG, or PDF document (photograph must be JPG or PNG)");
  }

  return {
    type: DOCUMENT_FIELDS[key],
    fileName: file.name.replace(/[\\/\u0000-\u001f]/g, "_").slice(0, 180) || "document",
    mimeType,
    fileSize: content.length,
    content,
  };
}

export async function POST(request) {
  try {
    const formData = await request.formData();
    const input = Object.fromEntries(
      ["name", "email", "password", "phone", "city", "province", "fatherName", "cnic",
        "dateOfBirth", "gender", "residentialAddress", "pmdcNumber", "medicalQualification",
        "medicalCollege", "graduationYear", "doctorType", "specialty",
        "postgraduateQualification", "experienceYears", "hospitalName", "consultationType", "consultationFee", "language"]
        .map((key) => [key, formData.get(key) || ""])
    );
    const validation = doctorApplicationSchema.safeParse(input);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.errors[0]?.message || "Please check your application details." },
        { status: 400 }
      );
    }
    const data = validation.data;
    if (data.doctorType === "SPECIALIST" && !data.postgraduateQualification) {
      return NextResponse.json({ error: "Postgraduate qualification is required for specialists." }, { status: 400 });
    }
    if (data.doctorType === "DENTIST" && data.medicalQualification !== "BDS") {
      return NextResponse.json({ error: "Dentists must select BDS as their primary qualification." }, { status: 400 });
    }
    if (data.doctorType !== "DENTIST" && data.medicalQualification !== "MBBS") {
      return NextResponse.json({ error: "Physicians must select MBBS as their primary qualification." }, { status: 400 });
    }
    const documents = [];
    for (const [key, required, imageOnly] of [
      ["degree", true, false],
      ["pmdcCertificate", true, false],
      ["pmdcLicense", true, false],
      ["cnicDocument", true, false],
      ["postgraduateDocument", data.doctorType === "SPECIALIST" || Boolean(data.postgraduateQualification), false],
      ["photograph", true, true],
    ]) {
      const document = await readDocument(formData, key, required, imageOnly);
      if (document) documents.push(document);
    }
    if (documents.reduce((total, document) => total + document.fileSize, 0) > MAX_TOTAL_SIZE) {
      return NextResponse.json({ error: "Combined document size must be 20 MB or less." }, { status: 400 });
    }

    const email = data.email.toLowerCase();
    if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
      return NextResponse.json({ error: "An account with this email address already exists" }, { status: 409 });
    }
    if (await prisma.provider.findUnique({ where: { pmcNumber: data.pmdcNumber }, select: { id: true } })) {
      return NextResponse.json({ error: "This PMDC registration number is already associated with an application." }, { status: 409 });
    }

    const passwordHash = await hashPassword(data.password);
    const fullName = data.name.trim();
    const specialty = data.doctorType === "GENERAL_PHYSICIAN" ? "General Physician" : data.specialty;
    const slug = `${fullName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "doctor"}-${crypto.randomUUID().slice(0, 8)}`;
    const user = await prisma.user.create({
      data: {
        name: fullName,
        email,
        passwordHash,
        phone: data.phone,
        city: data.city,
        province: data.province,
        language: data.language,
        role: "PROVIDER",
        profile: {
          create: {
            dateOfBirth: new Date(data.dateOfBirth),
            gender: data.gender,
            address: data.residentialAddress,
          },
        },
        provider: {
          create: {
            fullName,
            slug,
            pmcNumber: data.pmdcNumber,
            specialty,
            subSpecialties: data.doctorType === "SPECIALIST" ? specialty : null,
            experienceYears: data.experienceYears,
            qualifications: [data.medicalQualification, data.postgraduateQualification].filter(Boolean).join(", "),
            bio: "",
            consultationFee: data.consultationFee,
            rating: 0,
            reviewCount: 0,
            clinicAddress: data.hospitalName || null,
            area: data.city,
            city: data.city,
            province: data.province,
            phone: data.phone,
            email,
            telehealthEnabled: ["ONLINE", "BOTH"].includes(data.consultationType),
            verificationStatus: "PENDING",
            isVerified: false,
            fatherName: data.fatherName,
            cnicEncrypted: encryptCnic(data.cnic.replace(/-/g, "")),
            dateOfBirth: new Date(data.dateOfBirth),
            gender: data.gender,
            residentialAddress: data.residentialAddress,
            doctorType: data.doctorType,
            medicalCollege: data.medicalCollege,
            graduationYear: data.graduationYear,
            postgraduateQualification: data.postgraduateQualification || null,
            consultationType: data.consultationType,
            verificationDocuments: {
              create: documents.map((document) => ({
                ...document,
                content: encryptDocument(document.content),
              })),
            },
          },
        },
        consents: {
          create: [{
            consentType: "TERMS_AND_PRIVACY",
            granted: true,
            ipAddress: request.headers.get("x-forwarded-for") || "127.0.0.1",
            userAgent: request.headers.get("user-agent"),
          }],
        },
      },
      include: { provider: true },
    });

    const token = await signToken({ id: user.id, email: user.email, role: user.role });
    await logAudit({
      userId: user.id,
      action: "DOCTOR_APPLICATION_SUBMITTED",
      resource: "PROVIDER",
      details: { providerId: user.provider.id, status: "PENDING", documentCount: documents.length },
      ipAddress: request.headers.get("x-forwarded-for") || "127.0.0.1",
    });
    const { passwordHash: _, provider, ...safeUser } = user;
    const response = NextResponse.json({
      success: true,
      message: "Application submitted for manual verification.",
      user: { ...safeUser, provider: require("@/lib/doctorPrivacy").sanitizeProvider(provider) },
    }, { status: 201 });
    response.cookies.set({
      name: COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (error) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "An account with this email or PMDC number already exists." }, { status: 409 });
    }
    if (error instanceof Error && /document|upload|photograph/i.test(error.message)) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Doctor registration error:", error);
    return NextResponse.json({ error: "Unable to submit your doctor application. Please try again." }, { status: 500 });
  }
}

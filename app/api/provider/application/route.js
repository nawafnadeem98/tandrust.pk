import { NextResponse } from "next/server";
const { prisma } = require("@/lib/prisma");
const { requireRole } = require("@/lib/auth");
const { decryptCnic, encryptCnic, encryptDocument } = require("@/lib/doctorPrivacy");
const { doctorApplicationSchema } = require("@/lib/validations");
const crypto = require("crypto");

export async function GET(request) {
  try {
    const auth = await requireRole(request, ["PROVIDER"]);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const provider = await prisma.provider.findUnique({
      where: { userId: auth.user.id },
      select: {
        id: true, fullName: true, pmcNumber: true, specialty: true, qualifications: true,
        doctorType: true, postgraduateQualification: true, verificationStatus: true,
        verificationNotes: true, requestedDocuments: true, pmdcRegisteredName: true, pmdcRegisteredNumber: true, pmdcQualification: true,
        pmdcLicenseStatus: true, pmdcLicenseValidUntil: true, pmdcVerificationResult: true,
        createdAt: true, fatherName: true, cnicEncrypted: true, dateOfBirth: true, gender: true,
        residentialAddress: true, medicalCollege: true, graduationYear: true,
        experienceYears: true, consultationType: true, consultationFee: true, clinicAddress: true, city: true, province: true,
        user: { select: { name: true, email: true, phone: true, language: true } },
        verificationDocuments: {
          select: { id: true, type: true, fileName: true, fileSize: true, createdAt: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    if (!provider) return NextResponse.json({ error: "Doctor application not found." }, { status: 404 });

    const requiredDocuments = [
      "MBBS_BDS_DEGREE", "PMDC_REGISTRATION_CERTIFICATE", "PMDC_LICENSE", "CNIC", "PROFILE_PHOTOGRAPH",
    ];
    if (provider.doctorType === "SPECIALIST") requiredDocuments.push("POSTGRADUATE_DEGREE");
    const present = new Set(provider.verificationDocuments.map((document) => document.type));
    const missingDocuments = requiredDocuments.filter((type) => !present.has(type));
    if (provider.requestedDocuments) {
      missingDocuments.push(...provider.requestedDocuments.split(/[\n,]/).map((item) => item.trim()).filter(Boolean));
    }
    return NextResponse.json({
      application: {
        ...provider,
        cnic: decryptCnic(provider.cnicEncrypted),
        cnicEncrypted: undefined,
        name: provider.user.name,
        email: provider.user.email,
        phone: provider.user.phone || "",
        language: provider.user.language,
        missingDocuments,
        pmdcPortalUrl: "https://www.pmdc.pk/",
      },
    });
  } catch (error) {
    console.error("Doctor application status error:", error);
    return NextResponse.json({ error: "Unable to load your verification application." }, { status: 500 });
  }
}

const DOCUMENT_FIELDS = {
  degree: "MBBS_BDS_DEGREE",
  pmdcCertificate: "PMDC_REGISTRATION_CERTIFICATE",
  pmdcLicense: "PMDC_LICENSE",
  cnicDocument: "CNIC",
  postgraduateDocument: "POSTGRADUATE_DEGREE",
  photograph: "PROFILE_PHOTOGRAPH",
};

function getMimeType(buffer) {
  if (buffer.subarray(0, 5).toString() === "%PDF-") return "application/pdf";
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  return null;
}

export async function PUT(request) {
  try {
    const auth = await requireRole(request, ["PROVIDER"]);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const provider = await prisma.provider.findUnique({
      where: { userId: auth.user.id },
      include: { verificationDocuments: { select: { type: true } } },
    });
    if (!provider) return NextResponse.json({ error: "Doctor application not found." }, { status: 404 });
    if (!["REJECTED", "NEEDS_INFO", "PENDING"].includes(provider.verificationStatus) || provider.isVerified) {
      return NextResponse.json({ error: "This application cannot be resubmitted in its current state." }, { status: 409 });
    }

    const formData = await request.formData();
    const previousCnic = decryptCnic(provider.cnicEncrypted);
    const input = Object.fromEntries(
      ["name", "email", "phone", "city", "province", "fatherName", "cnic", "dateOfBirth", "gender",
        "residentialAddress", "pmdcNumber", "medicalQualification", "medicalCollege", "graduationYear",
        "doctorType", "specialty", "postgraduateQualification", "experienceYears", "hospitalName",
        "consultationType", "consultationFee", "language"].map((key) => [key, formData.get(key) || ""])
    );
    input.email = auth.user.email;
    input.password = "ExistingAccount123";
    input.cnic = input.cnic || previousCnic;
    const validation = doctorApplicationSchema.safeParse(input);
    if (!validation.success) {
      return NextResponse.json({ error: validation.error.errors[0]?.message || "Please check your application details." }, { status: 400 });
    }
    const data = validation.data;
    if (data.doctorType === "SPECIALIST" && !data.postgraduateQualification) {
      return NextResponse.json({ error: "Postgraduate qualification is required for specialists." }, { status: 400 });
    }
    if ((data.doctorType === "DENTIST") !== (data.medicalQualification === "BDS")) {
      return NextResponse.json({ error: "Select BDS for dentists and MBBS for physicians." }, { status: 400 });
    }
    if (data.pmdcNumber !== provider.pmcNumber &&
      await prisma.provider.findUnique({ where: { pmcNumber: data.pmdcNumber }, select: { id: true } })) {
      return NextResponse.json({ error: "This PMDC registration number is already associated with another application." }, { status: 409 });
    }

    const documents = [];
    let totalSize = 0;
    for (const [key, type, required, imageOnly] of [
      ["degree", DOCUMENT_FIELDS.degree, true, false],
      ["pmdcCertificate", DOCUMENT_FIELDS.pmdcCertificate, true, false],
      ["pmdcLicense", DOCUMENT_FIELDS.pmdcLicense, true, false],
      ["cnicDocument", DOCUMENT_FIELDS.cnicDocument, true, false],
      ["postgraduateDocument", DOCUMENT_FIELDS.postgraduateDocument, data.doctorType === "SPECIALIST" || Boolean(data.postgraduateQualification), false],
      ["photograph", DOCUMENT_FIELDS.photograph, true, true],
    ]) {
      const file = formData.get(key);
      if (!file || typeof file.arrayBuffer !== "function" || !file.size) {
        if (required && !provider.verificationDocuments.some((document) => document.type === type)) {
          return NextResponse.json({ error: `${key} document is required.` }, { status: 400 });
        }
        continue;
      }
      if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Each document must be 5 MB or smaller." }, { status: 400 });
      const content = Buffer.from(await file.arrayBuffer());
      const mimeType = getMimeType(content);
      if (!mimeType || (imageOnly && !mimeType.startsWith("image/"))) {
        return NextResponse.json({ error: "Upload a valid JPG, PNG, or PDF document (photograph must be JPG or PNG)." }, { status: 400 });
      }
      totalSize += content.length;
      documents.push({
        type,
        fileName: file.name.replace(/[\\/\u0000-\u001f]/g, "_").slice(0, 180) || "document",
        mimeType,
        fileSize: content.length,
        content,
      });
    }
    for (const file of formData.getAll("otherDocuments")) {
      if (!file || typeof file.arrayBuffer !== "function" || !file.size) continue;
      if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Each document must be 5 MB or smaller." }, { status: 400 });
      const content = Buffer.from(await file.arrayBuffer());
      const mimeType = getMimeType(content);
      if (!mimeType) return NextResponse.json({ error: "Upload a valid JPG, PNG, or PDF document." }, { status: 400 });
      totalSize += content.length;
      documents.push({
        type: `ADDITIONAL_${crypto.randomUUID()}`,
        fileName: file.name.replace(/[\\/\u0000-\u001f]/g, "_").slice(0, 180) || "requested-document",
        mimeType,
        fileSize: content.length,
        content,
      });
    }
    if (totalSize > 20 * 1024 * 1024) return NextResponse.json({ error: "Combined document size must be 20 MB or less." }, { status: 400 });
    if (provider.verificationStatus === "NEEDS_INFO" && documents.length === 0) {
      return NextResponse.json({ error: "Upload the requested or corrected document before resubmitting." }, { status: 400 });
    }

    const specialty = data.doctorType === "GENERAL_PHYSICIAN"
      ? "General Physician" : data.specialty;
    const updated = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: auth.user.id },
        data: {
          name: data.name,
          phone: data.phone,
          city: data.city,
          province: data.province,
          language: data.language,
          profile: { upsert: {
            create: { dateOfBirth: new Date(data.dateOfBirth), gender: data.gender, address: data.residentialAddress },
            update: { dateOfBirth: new Date(data.dateOfBirth), gender: data.gender, address: data.residentialAddress },
          } },
        },
      });
      const result = await tx.provider.update({
        where: { id: provider.id },
        data: {
          fullName: data.name,
          pmcNumber: data.pmdcNumber,
          specialty,
          subSpecialties: data.doctorType === "SPECIALIST" ? specialty : null,
          experienceYears: data.experienceYears,
          qualifications: [data.medicalQualification, data.postgraduateQualification].filter(Boolean).join(", "),
          clinicAddress: data.hospitalName || null,
          consultationFee: data.consultationFee,
          area: data.city,
          city: data.city,
          province: data.province,
          phone: data.phone,
          email: auth.user.email,
          telehealthEnabled: ["ONLINE", "BOTH"].includes(data.consultationType),
          verificationStatus: "PENDING",
          isVerified: false,
          verificationNotes: null,
          requestedDocuments: null,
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
          identityConfirmed: false,
          qualificationsConfirmed: false,
          registrationConfirmed: false,
            pmdcRegisteredName: null,
            pmdcRegisteredNumber: null,
          pmdcQualification: null,
          pmdcLicenseStatus: null,
          pmdcLicenseValidUntil: null,
          pmdcVerificationResult: null,
        },
      });
      for (const document of documents) {
        const storedDocument = { ...document, content: encryptDocument(document.content) };
        if (document.type.startsWith("ADDITIONAL_")) {
          await tx.doctorVerificationDocument.create({
            data: { ...storedDocument, providerId: provider.id },
          });
          continue;
        }
        await tx.doctorVerificationDocument.upsert({
          where: { providerId_type: { providerId: provider.id, type: document.type } },
          create: { ...storedDocument, providerId: provider.id },
          update: storedDocument,
        });
      }
      await tx.auditLog.create({
        data: {
          userId: auth.user.id,
          action: "DOCTOR_APPLICATION_RESUBMITTED",
          resource: "PROVIDER",
          details: JSON.stringify({ providerId: provider.id, status: "PENDING", replacedDocumentCount: documents.length }),
          ipAddress: request.headers.get("x-forwarded-for") || "127.0.0.1",
        },
      });
      return result;
    });
    return NextResponse.json({ success: true, status: updated.verificationStatus });
  } catch (error) {
    if (error?.code === "P2002") return NextResponse.json({ error: "This email or PMDC number is already in use." }, { status: 409 });
    console.error("Doctor application resubmission error:", error);
    return NextResponse.json({ error: "Unable to resubmit your application." }, { status: 500 });
  }
}

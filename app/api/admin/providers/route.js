import { NextResponse } from "next/server";
const { prisma } = require("@/lib/prisma");
const { requireRole } = require("@/lib/auth");
const { decryptCnic, sanitizeProvider } = require("@/lib/doctorPrivacy");

const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN"];
const ALLOWED_STATUSES = ["UNDER_REVIEW", "APPROVED", "REJECTED", "NEEDS_INFO", "SUSPENDED"];
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function parseDateOnly(value) {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return null;
  const date = new Date(`${value}T23:59:59.999Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
}

export async function GET(request) {
  try {
    const auth = await requireRole(request, ADMIN_ROLES);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const providers = await prisma.provider.findMany({
      include: {
        facility: { select: { name: true, city: true } },
        user: { select: { id: true, email: true, createdAt: true } },
        verificationDocuments: {
          select: { id: true, type: true, fileName: true, mimeType: true, fileSize: true, createdAt: true },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    await prisma.auditLog.create({
      data: {
        userId: auth.user.id,
        action: "DOCTOR_APPLICATIONS_VIEWED",
        resource: "PROVIDER",
        details: JSON.stringify({ count: providers.length }),
        ipAddress: request.headers.get("x-forwarded-for") || "127.0.0.1",
      },
    });

    return NextResponse.json({
      providers: providers.map(({ cnicEncrypted, ...provider }) => ({
        ...provider,
        cnic: cnicEncrypted ? decryptCnic(cnicEncrypted) : null,
      })),
    });
  } catch (error) {
    console.error("Admin provider load error:", error);
    return NextResponse.json({ error: "Failed to load provider applications" }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const auth = await requireRole(request, ADMIN_ROLES);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const body = await request.json();
    const {
      providerId,
      verificationStatus,
      verificationNotes,
      requestedDocuments,
      rejectionReason,
      pmdcRegisteredName,
      pmdcRegisteredNumber,
      pmdcQualification,
      pmdcLicenseStatus,
      pmdcLicenseValidUntil,
      pmdcVerificationResult,
      identityConfirmed,
      qualificationsConfirmed,
      registrationConfirmed,
    } = body;

    if (typeof providerId !== "string" || !ALLOWED_STATUSES.includes(verificationStatus)) {
      return NextResponse.json({ error: "A valid provider and verification status are required." }, { status: 400 });
    }
    const current = await prisma.provider.findUnique({
      where: { id: providerId },
      select: { id: true, verificationStatus: true, fullName: true, qualifications: true, pmcNumber: true },
    });
    if (!current) return NextResponse.json({ error: "Doctor application not found." }, { status: 404 });
    if (verificationStatus === "APPROVED") {
      const expiry = parseDateOnly(pmdcLicenseValidUntil);
      const normalize = (value) => value.toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
      const registeredName = typeof pmdcRegisteredName === "string" ? pmdcRegisteredName.trim() : "";
      const registeredNumber = typeof pmdcRegisteredNumber === "string" ? pmdcRegisteredNumber.trim() : "";
      const registeredQualification = typeof pmdcQualification === "string" ? pmdcQualification.trim() : "";
      const registeredQualifications = normalize(registeredQualification);
      const normalizeRegistrationNumber = (value) => value.toLocaleLowerCase().replace(/[^a-z0-9]/g, "");
      const qualificationsMatch = current.qualifications
        .split(",")
        .map(normalize)
        .filter(Boolean)
        .every((qualification) => registeredQualifications.includes(qualification));
      if (identityConfirmed !== true || qualificationsConfirmed !== true || registrationConfirmed !== true ||
        !registeredName || !registeredQualification ||
        normalize(registeredName) !== normalize(current.fullName) || !qualificationsMatch ||
        !registeredNumber || normalizeRegistrationNumber(registeredNumber) !== normalizeRegistrationNumber(current.pmcNumber || "") ||
        !["ACTIVE", "VALID"].includes(pmdcLicenseStatus) ||
        !expiry || expiry <= new Date() || pmdcVerificationResult !== "MATCHED") {
        return NextResponse.json({
          error: "Approval requires confirmed identity, qualifications, current registration, a valid license, and a matched PMDC record.",
        }, { status: 400 });
      }
    }
    if (verificationStatus === "REJECTED" && (typeof rejectionReason !== "string" || !rejectionReason.trim())) {
      return NextResponse.json({ error: "A rejection reason is required." }, { status: 400 });
    }
    if (verificationStatus === "NEEDS_INFO" && (typeof verificationNotes !== "string" || !verificationNotes.trim())) {
      return NextResponse.json({ error: "Specify which additional information or documents are required." }, { status: 400 });
    }
    if (verificationStatus === "NEEDS_INFO" &&
      (typeof requestedDocuments !== "string" || !requestedDocuments.trim())) {
      return NextResponse.json({ error: "List the additional documents requested from the doctor." }, { status: 400 });
    }
    if (verificationStatus === "SUSPENDED" && (typeof verificationNotes !== "string" || !verificationNotes.trim())) {
      return NextResponse.json({ error: "A suspension reason is required." }, { status: 400 });
    }

    if (verificationStatus === "SUSPENDED" && current.verificationStatus !== "APPROVED" && current.verificationStatus !== "SUSPENDED") {
      return NextResponse.json({ error: "Only an approved doctor can be suspended." }, { status: 400 });
    }

    const notes = verificationStatus === "REJECTED"
      ? rejectionReason.trim()
      : (typeof verificationNotes === "string" ? verificationNotes.trim() || null : null);
    const updated = await prisma.$transaction(async (tx) => {
      const provider = await tx.provider.update({
        where: { id: providerId },
        data: {
          verificationStatus,
          isVerified: verificationStatus === "APPROVED",
          verificationNotes: notes,
          requestedDocuments: verificationStatus === "NEEDS_INFO" ? requestedDocuments.trim() : null,
          pmdcRegisteredName: typeof pmdcRegisteredName === "string" ? pmdcRegisteredName.trim() || null : undefined,
          pmdcRegisteredNumber: typeof pmdcRegisteredNumber === "string" ? pmdcRegisteredNumber.trim() || null : undefined,
          pmdcQualification: typeof pmdcQualification === "string" ? pmdcQualification.trim() || null : undefined,
          pmdcLicenseStatus: typeof pmdcLicenseStatus === "string" ? pmdcLicenseStatus : undefined,
          pmdcLicenseValidUntil: parseDateOnly(pmdcLicenseValidUntil)
            ? new Date(`${pmdcLicenseValidUntil}T12:00:00.000Z`)
            : null,
          pmdcVerificationResult: typeof pmdcVerificationResult === "string" ? pmdcVerificationResult : undefined,
          identityConfirmed: identityConfirmed === true,
          qualificationsConfirmed: qualificationsConfirmed === true,
          registrationConfirmed: registrationConfirmed === true,
        },
      });
      await tx.auditLog.create({
        data: {
          userId: auth.user.id,
          action: `DOCTOR_VERIFICATION_${verificationStatus}`,
          resource: "PROVIDER",
          details: JSON.stringify({
            providerId,
            previousStatus: current.verificationStatus,
            status: verificationStatus,
            notes,
            requestedDocuments: verificationStatus === "NEEDS_INFO" ? requestedDocuments.trim() : null,
            pmdcVerificationResult,
            identityConfirmed: identityConfirmed === true,
            qualificationsConfirmed: qualificationsConfirmed === true,
            registrationConfirmed: registrationConfirmed === true,
          }),
          ipAddress: request.headers.get("x-forwarded-for") || "127.0.0.1",
        },
      });
      return provider;
    });
    return NextResponse.json({ success: true, provider: sanitizeProvider(updated) });
  } catch (error) {
    console.error("Admin provider verification error:", error);
    return NextResponse.json({ error: "Failed to update doctor verification status." }, { status: 500 });
  }
}

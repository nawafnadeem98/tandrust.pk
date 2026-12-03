import { NextResponse } from "next/server";
const { prisma } = require("@/lib/prisma");
const { requireRole } = require("@/lib/auth");
const { decryptDocument } = require("@/lib/doctorPrivacy");

export async function GET(request, { params }) {
  try {
    const auth = await requireRole(request, ["ADMIN", "SUPER_ADMIN"]);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const document = await prisma.doctorVerificationDocument.findUnique({
      where: { id: params.id },
      select: { fileName: true, mimeType: true, content: true },
    });
    if (!document) return NextResponse.json({ error: "Document not found." }, { status: 404 });

    const download = new URL(request.url).searchParams.get("download") === "1";
    await prisma.auditLog.create({
      data: {
        userId: auth.user.id,
        action: "DOCTOR_VERIFICATION_DOCUMENT_ACCESSED",
        resource: "DOCTOR_VERIFICATION_DOCUMENT",
        details: JSON.stringify({ documentId: params.id, action: download ? "DOWNLOAD" : "PREVIEW" }),
        ipAddress: request.headers.get("x-forwarded-for") || "127.0.0.1",
      },
    });
    const safeName = document.fileName.replace(/[^A-Za-z0-9._ -]/g, "_");
    return new Response(decryptDocument(document.content), {
      headers: {
        "Content-Type": document.mimeType,
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${safeName}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Admin document access error:", error);
    return NextResponse.json({ error: "Unable to access the requested document." }, { status: 500 });
  }
}

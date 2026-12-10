import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
const { prisma } = require("@/lib/prisma");
const { requireAuth } = require("@/lib/auth");

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

export async function POST(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    if (auth.user.role !== "PROVIDER") {
      return NextResponse.json({ error: "Only doctors can update a profile picture." }, { status: 403 });
    }

    const provider = await prisma.provider.findFirst({ where: { userId: auth.user.id } });
    if (!provider) return NextResponse.json({ error: "Provider profile not found." }, { status: 404 });

    const formData = await request.formData();
    const file = formData.get("photo");
    if (!file || typeof file.arrayBuffer !== "function") {
      return NextResponse.json({ error: "Please select a profile picture." }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json({ error: "Please upload a JPG, PNG, or WebP image." }, { status: 400 });
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "Profile picture must be 5 MB or smaller." }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const jpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const png = bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"));
    const webp = bytes.length >= 12 && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
    if (!jpeg && !png && !webp) {
      return NextResponse.json({ error: "Invalid image file." }, { status: 400 });
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", "doctor-profiles");
    await mkdir(uploadDir, { recursive: true });
    const fileName = `${provider.id}-${randomUUID()}${ALLOWED_TYPES.get(file.type)}`;
    await writeFile(path.join(uploadDir, fileName), bytes);

    const profileImageUrl = `/uploads/doctor-profiles/${fileName}`;
    await prisma.provider.update({
      where: { id: provider.id },
      data: { profileImageUrl },
    });

    if (provider.profileImageUrl?.startsWith("/uploads/doctor-profiles/")) {
      try {
        await unlink(path.join(process.cwd(), "public", provider.profileImageUrl.replace(/^\//, "")));
      } catch (_) {}
    }

    return NextResponse.json({ success: true, profileImageUrl });
  } catch (error) {
    console.error("Doctor profile image upload error:", error);
    return NextResponse.json({ error: "Failed to upload profile picture." }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const auth = await requireAuth(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    if (auth.user.role !== "PROVIDER") {
      return NextResponse.json({ error: "Only doctors can remove a profile picture." }, { status: 403 });
    }

    const provider = await prisma.provider.findFirst({ where: { userId: auth.user.id } });
    if (!provider) return NextResponse.json({ error: "Provider profile not found." }, { status: 404 });

    await prisma.provider.update({ where: { id: provider.id }, data: { profileImageUrl: null } });
    if (provider.profileImageUrl?.startsWith("/uploads/doctor-profiles/")) {
      try {
        await unlink(path.join(process.cwd(), "public", provider.profileImageUrl.replace(/^\//, "")));
      } catch (_) {}
    }

    return NextResponse.json({ success: true, profileImageUrl: null });
  } catch (error) {
    console.error("Doctor profile image removal error:", error);
    return NextResponse.json({ error: "Failed to remove profile picture." }, { status: 500 });
  }
}

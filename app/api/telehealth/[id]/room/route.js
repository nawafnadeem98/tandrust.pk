import { NextResponse } from "next/server";
const { prisma } = require("@/lib/prisma");
const { requireAuth } = require("@/lib/auth");

export const runtime = "nodejs";

export async function POST(request, { params }) {
  try {
    const auth = await requireAuth(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const appointment = await prisma.appointment.findUnique({
      where: { id: params.id },
      include: {
        patient: { select: { id: true, name: true } },
        provider: { select: { id: true, userId: true, fullName: true, title: true } },
      },
    });

    if (!appointment) return NextResponse.json({ error: "Appointment not found." }, { status: 404 });

    const isAdmin = ["ADMIN", "SUPER_ADMIN"].includes(auth.user.role);
    const isPatient = appointment.patientId === auth.user.id;
    const isAssignedProvider = appointment.provider.userId === auth.user.id;
    if (!isPatient && !isAssignedProvider && !isAdmin) {
      return NextResponse.json({ error: "You are not authorized to join this consultation." }, { status: 403 });
    }
    if (!appointment.isTelehealth || appointment.status !== "CONFIRMED") {
      return NextResponse.json({ error: "A confirmed telehealth appointment is required." }, { status: 409 });
    }

    const apiKey = process.env.DAILY_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Telehealth is not configured yet." }, { status: 503 });
    }

    let roomUrl = appointment.telehealthLink;
    if (!roomUrl || !roomUrl.startsWith("https://")) {
      const exp = Math.floor(Date.now() / 1000) + (6 * 60 * 60);
      const roomName = `tandrust-${appointment.id}`;
      const roomResponse = await fetch("https://api.daily.co/v1/rooms", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: roomName,
          privacy: "private",
          properties: {
            exp,
            max_participants: 2,
            enable_chat: true,
            enable_screenshare: true,
            enable_knocking: false,
          },
        }),
      });
      const room = await roomResponse.json();
      if (!roomResponse.ok) {
        console.error("Daily room creation failed:", room);
        return NextResponse.json({ error: "Unable to create the telehealth room." }, { status: 502 });
      }
      roomUrl = room.url;
      await prisma.appointment.update({
        where: { id: appointment.id },
        data: { telehealthLink: roomUrl },
      });
    }

    const roomName = new URL(roomUrl).pathname.replace(/^\//, "");
    const tokenResponse = await fetch("https://api.daily.co/v1/meeting-tokens", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        properties: {
          room_name: roomName,
          exp: Math.floor(Date.now() / 1000) + (2 * 60 * 60),
          is_owner: isAssignedProvider || isAdmin,
          user_name: auth.user.name,
        },
      }),
    });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || !tokenData.token) {
      console.error("Daily meeting token failed:", tokenData);
      return NextResponse.json({ error: "Unable to authorize room access." }, { status: 502 });
    }

    return NextResponse.json({
      roomUrl,
      token: tokenData.token,
      participantName: auth.user.name,
    });
  } catch (error) {
    console.error("Telehealth room error:", error);
    return NextResponse.json({ error: "Failed to prepare the telehealth room." }, { status: 500 });
  }
}

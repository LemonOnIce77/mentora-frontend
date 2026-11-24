import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export interface ServerChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderRole?: "user" | "bot";
  mode?: "bot" | "direct";
  content: string;
  createdAt: string;
}

const roomMessages = new Map<string, ServerChatMessage[]>();

function isParticipant(roomId: string, userId: string): boolean {
  // Format roomId: room-<idA>-<idB>
  const parts = roomId.replace(/^room-/, "").split("-");
  return parts.includes(String(userId));
}

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: "Autentikasi diperlukan." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const roomId = searchParams.get("roomId") || "";

  if (!roomId) {
    return NextResponse.json({ message: "roomId wajib disertakan." }, { status: 400 });
  }

  const isAdmin = (user.role || "").toUpperCase() === "ADMIN";
  if (!isAdmin && !isParticipant(roomId, String(user.id))) {
    return NextResponse.json(
      { message: "Akses ditolak. Hanya peserta percakapan yang dapat membuka pesan ini." },
      { status: 403 },
    );
  }

  const messages = roomMessages.get(roomId) || [];
  return NextResponse.json({ success: true, roomId, messages });
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: "Autentikasi diperlukan." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const roomId = String(body.roomId || "");
    const content = String(body.content || "").trim();
    const senderRole = body.senderRole === "bot" ? "bot" : "user";
    const mode = body.mode === "bot" ? "bot" : "direct";

    if (!roomId || !content) {
      return NextResponse.json({ message: "roomId dan isi pesan wajib diisi." }, { status: 400 });
    }

    if (!isParticipant(roomId, String(user.id))) {
      return NextResponse.json(
        { message: "Akses ditolak. Kamu bukan peserta dalam ruang percakapan ini." },
        { status: 403 },
      );
    }

    const msg: ServerChatMessage = {
      id: body.id || `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      roomId,
      senderId: senderRole === "bot" ? "mentora-bot" : String(user.id),
      senderName:
        senderRole === "bot"
          ? "Asisten Bot Mentora"
          : user.namaLengkap || user.namaPanggilan || "Pengguna",
      senderRole,
      mode,
      content,
      createdAt: body.createdAt || new Date().toISOString(),
    };

    const existing = roomMessages.get(roomId) || [];
    if (!existing.some((m) => m.id === msg.id)) {
      roomMessages.set(roomId, [...existing, msg]);
    }

    return NextResponse.json({ success: true, message: msg }, { status: 201 });
  } catch {
    return NextResponse.json({ message: "Gagal mengirim pesan." }, { status: 500 });
  }
}

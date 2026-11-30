import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import {
  getRuntimeStore,
  type ServerChatMessage,
  type ServerChatRoom,
} from "@/lib/runtime-store";

export const dynamic = "force-dynamic";

function extractParticipantIds(roomId: string): string[] {
  return roomId
    .replace(/^room-/, "")
    .split("-")
    .map((p) => p.trim())
    .filter(Boolean);
}

function isParticipant(roomId: string, userId: string): boolean {
  return extractParticipantIds(roomId).includes(String(userId));
}

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: "Autentikasi diperlukan." }, { status: 401 });
  }

  const store = getRuntimeStore();
  const { searchParams } = new URL(req.url);
  const mine = searchParams.get("mine");
  const roomId = searchParams.get("roomId") || "";
  const currentId = String(user.id);

  // Daftar seluruh ruang chat milik akun yang sedang login (terisolasi ketat per akun)
  if (mine === "1") {
    const myRooms: ServerChatRoom[] = [];
    for (const room of store.chatRooms.values()) {
      if (room.participantIds.includes(currentId)) {
        myRooms.push(room);
      }
    }
    myRooms.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return NextResponse.json(
      { success: true, rooms: myRooms },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!roomId) {
    return NextResponse.json({ message: "roomId wajib disertakan." }, { status: 400 });
  }

  const isAdmin = (user.role || "").toUpperCase() === "ADMIN";
  if (!isAdmin && !isParticipant(roomId, currentId)) {
    return NextResponse.json(
      { message: "Akses ditolak. Hanya peserta percakapan yang dapat membuka pesan ini." },
      { status: 403 },
    );
  }

  const room = store.chatRooms.get(roomId);
  return NextResponse.json(
    {
      success: true,
      roomId,
      participants: room?.participants || {},
      messages: room?.messages || [],
    },
    { headers: { "Cache-Control": "no-store" } },
  );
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
    const partnerId = body.partnerId ? String(body.partnerId) : "";
    const partnerName = body.partnerName ? String(body.partnerName).trim() : "";
    const partnerPhoto = body.partnerPhoto ? String(body.partnerPhoto).trim() : "";

    if (!roomId || !content) {
      return NextResponse.json({ message: "roomId dan isi pesan wajib diisi." }, { status: 400 });
    }

    const currentId = String(user.id);
    if (!isParticipant(roomId, currentId)) {
      return NextResponse.json(
        { message: "Akses ditolak. Kamu bukan peserta dalam ruang percakapan ini." },
        { status: 403 },
      );
    }

    const currentName = user.namaLengkap || user.namaPanggilan || "Pengguna";
    const msg: ServerChatMessage = {
      id: body.id || `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      roomId,
      senderId: senderRole === "bot" ? "mentora-bot" : currentId,
      senderName: senderRole === "bot" ? "Asisten Bot Mentora" : currentName,
      senderRole,
      mode,
      content,
      createdAt: body.createdAt || new Date().toISOString(),
    };

    const store = getRuntimeStore();
    const existingRoom = store.chatRooms.get(roomId);
    const participantIds = existingRoom?.participantIds || extractParticipantIds(roomId);
    const participants = { ...(existingRoom?.participants || {}) };

    participants[currentId] = {
      id: currentId,
      name: currentName,
      photo: user.fotoProfil || participants[currentId]?.photo || "",
    };

    if (partnerId && partnerId !== currentId) {
      participants[partnerId] = {
        id: partnerId,
        name: partnerName || participants[partnerId]?.name || `Pengguna #${partnerId}`,
        photo: partnerPhoto || participants[partnerId]?.photo || "",
      };
    }

    const prevMessages = existingRoom?.messages || [];
    const nextMessages = prevMessages.some((m) => m.id === msg.id)
      ? prevMessages
      : [...prevMessages, msg];

    store.chatRooms.set(roomId, {
      roomId,
      participantIds,
      participants,
      messages: nextMessages,
      updatedAt: msg.createdAt,
    });

    return NextResponse.json({ success: true, message: msg }, { status: 201 });
  } catch {
    return NextResponse.json({ message: "Gagal mengirim pesan." }, { status: 500 });
  }
}

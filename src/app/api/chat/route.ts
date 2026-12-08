import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getRuntimeStore,
  type ServerChatMessage,
  type ServerChatParticipant,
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

function parseMeta(raw: string | null): Record<string, ServerChatParticipant> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

async function markRoomMessagesRead(roomId: string, readerId: string): Promise<string> {
  const now = new Date();
  const nowIso = now.toISOString();

  try {
    await prisma.chat_messages.updateMany({
      where: {
        room_id: roomId,
        is_read: false,
        sender_role: { not: "bot" },
        mode: { not: "bot" },
        sender_id: { not: readerId },
      },
      data: {
        is_read: true,
        read_at: now,
      },
    });
  } catch (dbErr) {
    console.warn("markRoomMessagesRead DB fallback:", dbErr);
  }

  const store = getRuntimeStore();
  const room = store.chatRooms.get(roomId);
  if (room) {
    room.messages = room.messages.map((m) =>
      m.senderId !== readerId && m.senderRole !== "bot" && m.mode !== "bot" && !m.isRead
        ? { ...m, isRead: true, readAt: nowIso }
        : m,
    );
  }

  return nowIso;
}

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: "Autentikasi diperlukan." }, { status: 401 });
  }
  if ((user.role || "").toUpperCase() === "ADMIN") {
    return NextResponse.json(
      { message: "Akun administrator tidak menggunakan fitur obrolan belajar." },
      { status: 403 },
    );
  }

  const { searchParams } = new URL(req.url);
  const mine = searchParams.get("mine");
  const roomId = searchParams.get("roomId") || "";
  const currentId = String(user.id);
  const isAdmin = (user.role || "").toUpperCase() === "ADMIN";

  try {
    if (mine === "1") {
      const rows = await prisma.chat_messages.findMany({
        where: {
          OR: [{ participant_a: currentId }, { participant_b: currentId }],
        },
        orderBy: { created_at: "asc" },
      });

      const roomsMap = new Map<string, ServerChatRoom>();
      for (const row of rows) {
        const msg: ServerChatMessage = {
          id: row.id,
          roomId: row.room_id,
          senderId: row.sender_id,
          senderName: row.sender_name,
          senderRole: row.sender_role === "bot" ? "bot" : "user",
          mode: row.mode === "bot" ? "bot" : "direct",
          content: row.content,
          isRead: Boolean(row.is_read),
          readAt: row.read_at ? row.read_at.toISOString() : null,
          createdAt: row.created_at.toISOString(),
        };
        const meta = parseMeta(row.participant_meta);
        const existing = roomsMap.get(row.room_id);
        if (!existing) {
          roomsMap.set(row.room_id, {
            roomId: row.room_id,
            participantIds: [row.participant_a, row.participant_b].filter(Boolean),
            participants: meta,
            messages: [msg],
            updatedAt: msg.createdAt,
          });
        } else {
          existing.participants = { ...existing.participants, ...meta };
          existing.messages.push(msg);
          existing.updatedAt = msg.createdAt;
        }
      }

      const myRooms = Array.from(roomsMap.values()).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt),
      );
      return NextResponse.json(
        { success: true, rooms: myRooms },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    if (!roomId) {
      return NextResponse.json({ message: "roomId wajib disertakan." }, { status: 400 });
    }

    if (!isAdmin && !isParticipant(roomId, currentId)) {
      return NextResponse.json(
        { message: "Akses ditolak. Hanya peserta percakapan yang dapat membuka pesan ini." },
        { status: 403 },
      );
    }

    if (searchParams.get("markRead") !== "0") {
      await markRoomMessagesRead(roomId, currentId);
    }

    const rows = await prisma.chat_messages.findMany({
      where: { room_id: roomId },
      orderBy: { created_at: "asc" },
    });

    let participants: Record<string, ServerChatParticipant> = {};
    const messages: ServerChatMessage[] = rows.map((row) => {
      participants = { ...participants, ...parseMeta(row.participant_meta) };
      return {
        id: row.id,
        roomId: row.room_id,
        senderId: row.sender_id,
        senderName: row.sender_name,
        senderRole: row.sender_role === "bot" ? "bot" : "user",
        mode: row.mode === "bot" ? "bot" : "direct",
        content: row.content,
        isRead: Boolean(row.is_read),
        readAt: row.read_at ? row.read_at.toISOString() : null,
        createdAt: row.created_at.toISOString(),
      };
    });

    return NextResponse.json(
      { success: true, roomId, participants, messages },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (dbErr) {
    console.warn("GET /api/chat DB fallback:", dbErr);
  }

  const store = getRuntimeStore();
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
  if ((user.role || "").toUpperCase() === "ADMIN") {
    return NextResponse.json(
      { message: "Akun administrator tidak dapat mengirim pesan obrolan belajar." },
      { status: 403 },
    );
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
    const participantIds = extractParticipantIds(roomId);
    const participantA = participantIds[0] || currentId;
    const participantB = participantIds[1] || partnerId || currentId;

    const participants: Record<string, ServerChatParticipant> = {
      [currentId]: {
        id: currentId,
        name: currentName,
        photo: user.fotoProfil || "",
      },
    };
    if (partnerId && partnerId !== currentId) {
      participants[partnerId] = {
        id: partnerId,
        name: partnerName || `Pengguna #${partnerId}`,
        photo: partnerPhoto || "",
      };
    }

    const msgId = body.id || `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = body.createdAt || new Date().toISOString();

    const msg: ServerChatMessage = {
      id: msgId,
      roomId,
      senderId: senderRole === "bot" ? "mentora-bot" : currentId,
      senderName: senderRole === "bot" ? "Asisten Bot Mentora" : currentName,
      senderRole,
      mode,
      content,
      isRead: false,
      readAt: null,
      createdAt: nowIso,
    };

    try {
      await prisma.chat_messages.upsert({
        where: { id: msgId },
        update: {},
        create: {
          id: msgId,
          room_id: roomId,
          participant_a: participantA,
          participant_b: participantB,
          participant_meta: JSON.stringify(participants),
          sender_id: msg.senderId,
          sender_name: msg.senderName,
          sender_role: senderRole,
          mode,
          content,
          is_read: false,
          read_at: null,
        },
      });
    } catch (dbErr) {
      console.warn("POST /api/chat DB fallback:", dbErr);
    }

    const store = getRuntimeStore();
    const existingRoom = store.chatRooms.get(roomId);
    const mergedParticipants = { ...(existingRoom?.participants || {}), ...participants };
    const prevMessages = existingRoom?.messages || [];
    const nextMessages = prevMessages.some((m) => m.id === msg.id)
      ? prevMessages
      : [...prevMessages, msg];

    store.chatRooms.set(roomId, {
      roomId,
      participantIds,
      participants: mergedParticipants,
      messages: nextMessages,
      updatedAt: msg.createdAt,
    });

    return NextResponse.json({ success: true, message: msg }, { status: 201 });
  } catch {
    return NextResponse.json({ message: "Gagal mengirim pesan." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: "Autentikasi diperlukan." }, { status: 401 });
  }
  if ((user.role || "").toUpperCase() === "ADMIN") {
    return NextResponse.json(
      { message: "Akun administrator tidak menggunakan fitur obrolan belajar." },
      { status: 403 },
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const roomId = String(body.roomId || "");
    if (!roomId) {
      return NextResponse.json({ message: "roomId wajib disertakan." }, { status: 400 });
    }

    const currentId = String(user.id);
    if (!isParticipant(roomId, currentId)) {
      return NextResponse.json(
        { message: "Akses ditolak. Kamu bukan peserta dalam ruang percakapan ini." },
        { status: 403 },
      );
    }

    const readAt = await markRoomMessagesRead(roomId, currentId);
    return NextResponse.json(
      { success: true, roomId, readAt },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ message: "Gagal memperbarui status baca." }, { status: 500 });
  }
}

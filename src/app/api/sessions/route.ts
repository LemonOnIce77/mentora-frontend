import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { getRuntimeStore } from "@/lib/runtime-store";
import {
  type BookedSessionRecord,
  hasTimeOverlap,
  isActiveBooking,
} from "@/lib/mentor-schedules";

export const dynamic = "force-dynamic";

function belongsToUser(
  session: BookedSessionRecord,
  user: { id: number | string; email?: string; namaLengkap?: string },
): boolean {
  const uid = String(user.id);
  const uEmail = (user.email || "").toLowerCase().trim();

  const isMentee =
    (session.menteeId !== undefined &&
      session.menteeId !== null &&
      String(session.menteeId) === uid) ||
    Boolean(uEmail && session.menteeEmail && session.menteeEmail.toLowerCase().trim() === uEmail);

  const isMentor =
    (session.mentorId !== undefined &&
      session.mentorId !== null &&
      String(session.mentorId) === uid) ||
    Boolean(uEmail && session.mentorEmail && session.mentorEmail.toLowerCase().trim() === uEmail);

  return isMentee || isMentor;
}

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: "Tidak terautentikasi." }, { status: 401 });
  }

  const store = getRuntimeStore();
  const { searchParams } = new URL(req.url);
  const scope = searchParams.get("scope");
  const mentorIdParam = searchParams.get("mentorId");

  // Scope 'busy' hanya mengembalikan rentang jam sibuk (tanpa detail pribadi) untuk cek bentrok di BookingModal
  if (scope === "busy") {
    const busy = store.sessions
      .filter((s) => isActiveBooking(s.status))
      .filter((s) =>
        mentorIdParam ? String(s.mentorId) === String(mentorIdParam) || String(s.menteeId) === String(user.id) : true,
      )
      .map((s) => ({
        id: s.id,
        mentorId: s.mentorId,
        mentorName: s.mentorName,
        menteeId: String(s.menteeId) === String(user.id) ? s.menteeId : undefined,
        tanggalSesi: s.tanggalSesi,
        jamMulai: s.jamMulai,
        jamSelesai: s.jamSelesai,
        status: s.status,
      }));
    return NextResponse.json({ success: true, sessions: busy }, { headers: { "Cache-Control": "no-store" } });
  }

  const isAdmin = (user.role || "").toUpperCase() === "ADMIN";
  const sessions = isAdmin
    ? store.sessions
    : store.sessions.filter((s) => belongsToUser(s, user));

  return NextResponse.json(
    { success: true, sessions },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: "Tidak terautentikasi." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const mentorId = body.mentorId;
    const mentorName = String(body.mentorName || "").trim();
    const tanggalSesi = String(body.tanggalSesi || "").trim();
    const jamMulai = String(body.jamMulai || "").trim();
    const jamSelesai = String(body.jamSelesai || "").trim();

    if (!mentorId || !mentorName || !tanggalSesi || !jamMulai || !jamSelesai) {
      return NextResponse.json(
        { message: "Data reservasi sesi tidak lengkap." },
        { status: 400 },
      );
    }

    if (String(mentorId) === String(user.id)) {
      return NextResponse.json(
        { message: "Kamu tidak dapat memesan sesi dengan dirimu sendiri." },
        { status: 400 },
      );
    }

    const store = getRuntimeStore();
    const active = store.sessions.filter((s) => isActiveBooking(s.status));

    const mentorClash = active.find(
      (b) =>
        String(b.mentorId) === String(mentorId) &&
        hasTimeOverlap(b.tanggalSesi, b.jamMulai, b.jamSelesai, tanggalSesi, jamMulai, jamSelesai),
    );
    if (mentorClash) {
      return NextResponse.json(
        {
          message: `Jadwal mentor pada ${tanggalSesi} (${jamMulai}–${jamSelesai} WIB) sudah dipesan.`,
        },
        { status: 409 },
      );
    }

    const menteeClash = active.find(
      (b) =>
        String(b.menteeId) === String(user.id) &&
        hasTimeOverlap(b.tanggalSesi, b.jamMulai, b.jamSelesai, tanggalSesi, jamMulai, jamSelesai),
    );
    if (menteeClash) {
      return NextResponse.json(
        {
          message: `Waktu ini bentrok dengan jadwal sesimu bersama ${menteeClash.mentorName}.`,
        },
        { status: 409 },
      );
    }

    const record: BookedSessionRecord = {
      id: body.id || `sesi-${Date.now()}`,
      mentorId,
      mentorName,
      mentorEmail: body.mentorEmail || undefined,
      mentorPhoto: body.mentorPhoto || "",
      menteeId: Number(user.id),
      menteeName: user.namaLengkap || user.namaPanggilan || "Mentee",
      menteeEmail: user.email || undefined,
      skill: String(body.skill || "Mentoring Akademik Umum"),
      tanggalSesi,
      jamMulai,
      jamSelesai,
      metode: String(body.metode || "Online"),
      lokasi: String(body.lokasi || "Google Meet"),
      topik: String(body.topik || "Diskusi materi & konsultasi belajar"),
      status: "PENDING",
      createdAt: body.createdAt || new Date().toISOString(),
    };

    store.sessions = [
      record,
      ...store.sessions.filter((s) => s.id !== record.id),
    ];

    return NextResponse.json({ success: true, session: record }, { status: 201 });
  } catch (error) {
    console.error("POST /api/sessions error:", error);
    return NextResponse.json({ message: "Gagal menyimpan reservasi sesi." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: "Tidak terautentikasi." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || "");
    const status = String(body.status || "").toUpperCase();

    if (!id || !["PENDING", "CONFIRMED", "REJECTED", "BOOKED", "COMPLETED"].includes(status)) {
      return NextResponse.json({ message: "ID sesi atau status tidak valid." }, { status: 400 });
    }

    const store = getRuntimeStore();
    const idx = store.sessions.findIndex((s) => s.id === id);
    if (idx === -1) {
      return NextResponse.json({ success: true, updated: false });
    }

    const session = store.sessions[idx];
    const isAdmin = (user.role || "").toUpperCase() === "ADMIN";
    if (!isAdmin && !belongsToUser(session, user)) {
      return NextResponse.json({ message: "Akses ditolak." }, { status: 403 });
    }

    const updated = { ...session, status };
    store.sessions[idx] = updated;

    return NextResponse.json({ success: true, session: updated });
  } catch (error) {
    console.error("PATCH /api/sessions error:", error);
    return NextResponse.json({ message: "Gagal memperbarui status sesi." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: "Tidak terautentikasi." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ message: "ID sesi wajib disertakan." }, { status: 400 });
  }

  const store = getRuntimeStore();
  const target = store.sessions.find((s) => s.id === id);
  if (!target) {
    return NextResponse.json({ success: true, deleted: false });
  }

  const isAdmin = (user.role || "").toUpperCase() === "ADMIN";
  if (!isAdmin && !belongsToUser(target, user)) {
    return NextResponse.json({ message: "Akses ditolak." }, { status: 403 });
  }

  store.sessions = store.sessions.filter((s) => s.id !== id);
  return NextResponse.json({ success: true, deleted: true });
}

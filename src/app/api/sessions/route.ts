import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getRuntimeStore } from "@/lib/runtime-store";
import {
  type BookedSessionRecord,
  hasTimeOverlap,
  isActiveBooking,
} from "@/lib/mentor-schedules";

export const dynamic = "force-dynamic";

function mapDbSession(row: {
  id: string;
  mentor_id: bigint;
  mentor_name: string;
  mentor_email: string | null;
  mentor_photo: string | null;
  mentee_id: bigint;
  mentee_name: string;
  mentee_email: string | null;
  skill: string;
  tanggal_sesi: string;
  jam_mulai: string;
  jam_selesai: string;
  metode: string;
  lokasi: string;
  topik: string | null;
  status: string;
  created_at: Date;
}): BookedSessionRecord {
  return {
    id: row.id,
    mentorId: Number(row.mentor_id),
    mentorName: row.mentor_name,
    mentorEmail: row.mentor_email || undefined,
    mentorPhoto: row.mentor_photo || "",
    menteeId: Number(row.mentee_id),
    menteeName: row.mentee_name,
    menteeEmail: row.mentee_email || undefined,
    skill: row.skill,
    tanggalSesi: row.tanggal_sesi,
    jamMulai: row.jam_mulai,
    jamSelesai: row.jam_selesai,
    metode: row.metode,
    lokasi: row.lokasi,
    topik: row.topik || "Diskusi materi & konsultasi belajar",
    status: row.status,
    createdAt: row.created_at.toISOString(),
  };
}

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
    Boolean(
      uEmail &&
        session.menteeEmail &&
        session.menteeEmail.toLowerCase().trim() === uEmail,
    );

  const isMentor =
    (session.mentorId !== undefined &&
      session.mentorId !== null &&
      String(session.mentorId) === uid) ||
    Boolean(
      uEmail &&
        session.mentorEmail &&
        session.mentorEmail.toLowerCase().trim() === uEmail,
    );

  return isMentee || isMentor;
}

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: "Tidak terautentikasi." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const scope = searchParams.get("scope");
  const mentorIdParam = searchParams.get("mentorId");
  const isAdmin = (user.role || "").toUpperCase() === "ADMIN";
  const userIdBig = BigInt(user.id);
  const userEmail = (user.email || "").toLowerCase().trim();

  try {
    if (scope === "busy") {
      const whereClause: any = {
        status: { in: ["PENDING", "CONFIRMED", "BOOKED"] },
      };
      if (mentorIdParam && /^\d+$/.test(mentorIdParam)) {
        whereClause.OR = [
          { mentor_id: BigInt(mentorIdParam) },
          { mentee_id: userIdBig },
        ];
      }
      const rows = await prisma.mentoring_sessions.findMany({
        where: whereClause,
        orderBy: { created_at: "desc" },
      });
      const busy = rows.map((s) => ({
        id: s.id,
        mentorId: Number(s.mentor_id),
        mentorName: s.mentor_name,
        menteeId: Number(s.mentee_id) === Number(user.id) ? Number(s.mentee_id) : undefined,
        tanggalSesi: s.tanggal_sesi,
        jamMulai: s.jam_mulai,
        jamSelesai: s.jam_selesai,
        status: s.status,
      }));
      return NextResponse.json(
        { success: true, sessions: busy },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    const rows = await prisma.mentoring_sessions.findMany({
      where: isAdmin
        ? undefined
        : {
            OR: [
              { mentor_id: userIdBig },
              { mentee_id: userIdBig },
              ...(userEmail
                ? [{ mentor_email: userEmail }, { mentee_email: userEmail }]
                : []),
            ],
          },
      orderBy: { created_at: "desc" },
    });

    const sessionIds = rows.map((r) => r.id);
    const reviewMap = new Map<string, { rating: number; comment: string; createdAt: string }>();
    if (sessionIds.length > 0) {
      try {
        const reviews = await prisma.mentor_reviews.findMany({
          where: { session_id: { in: sessionIds } },
        });
        for (const rev of reviews) {
          reviewMap.set(rev.session_id, {
            rating: rev.rating,
            comment: rev.comment || "",
            createdAt: rev.created_at.toISOString(),
          });
        }
      } catch {
        // ignore if reviews lookup fails
      }
    }

    const sessions = rows.map((row) => ({
      ...mapDbSession(row),
      review: reviewMap.get(row.id) || null,
    }));
    return NextResponse.json(
      { success: true, sessions },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (dbErr) {
    console.warn("GET /api/sessions DB fallback:", dbErr);
  }

  const store = getRuntimeStore();
  if (scope === "busy") {
    const busy = store.sessions
      .filter((s) => isActiveBooking(s.status))
      .filter((s) =>
        mentorIdParam
          ? String(s.mentorId) === String(mentorIdParam) ||
            String(s.menteeId) === String(user.id)
          : true,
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
    return NextResponse.json(
      { success: true, sessions: busy },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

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
  if ((user.role || "").toUpperCase() === "ADMIN") {
    return NextResponse.json(
      { message: "Akun administrator tidak dapat memesan sesi belajar." },
      { status: 403 },
    );
  }

  try {
    const body = await req.json();
    const rawMentorId = Number(body.mentorId);
    let mentorName = String(body.mentorName || "").trim();
    let mentorEmail = body.mentorEmail ? String(body.mentorEmail).toLowerCase().trim() : null;
    let mentorPhoto = String(body.mentorPhoto || "");
    const tanggalSesi = String(body.tanggalSesi || "").trim();
    const jamMulai = String(body.jamMulai || "").trim();
    const jamSelesai = String(body.jamSelesai || "").trim();

    if (!Number.isFinite(rawMentorId) || !mentorName || !tanggalSesi || !jamMulai || !jamSelesai) {
      return NextResponse.json(
        { message: "Data reservasi sesi tidak lengkap." },
        { status: 400 },
      );
    }

    if (String(rawMentorId) === String(user.id)) {
      return NextResponse.json(
        { message: "Kamu tidak dapat memesan sesi dengan dirimu sendiri." },
        { status: 400 },
      );
    }

    const sessionId = String(body.id || `sesi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
    const menteeEmail = (user.email || "").toLowerCase().trim() || null;
    const menteeName = user.namaLengkap || user.namaPanggilan || "Mentee";
    const skill = String(body.skill || "Mentoring Akademik Umum").trim();
    const metode = String(body.metode || "Online").trim();
    const lokasi = String(body.lokasi || "Google Meet").trim();
    const topik = String(body.topik || "Diskusi materi & konsultasi belajar").trim();

    try {
      // Lengkapi email & nama mentor asli dari tabel users agar selalu sinkron di POV mentor
      const mentorRow = await prisma.users.findUnique({
        where: { id: BigInt(rawMentorId) },
        select: { id: true, nama_lengkap: true, email: true, foto_profil: true },
      });
      if (mentorRow) {
        mentorName = mentorRow.nama_lengkap || mentorName;
        mentorEmail = mentorRow.email.toLowerCase().trim();
        if (!mentorPhoto && mentorRow.foto_profil) {
          mentorPhoto = mentorRow.foto_profil;
        }
      }

      if (mentorEmail && menteeEmail && mentorEmail === menteeEmail) {
        return NextResponse.json(
          { message: "Kamu tidak dapat memesan sesi dengan dirimu sendiri." },
          { status: 400 },
        );
      }

      const activeRows = await prisma.mentoring_sessions.findMany({
        where: {
          tanggal_sesi: tanggalSesi,
          status: { in: ["PENDING", "CONFIRMED", "BOOKED"] },
          OR: [
            { mentor_id: BigInt(rawMentorId) },
            { mentee_id: BigInt(user.id) },
            ...(mentorEmail ? [{ mentor_email: mentorEmail }] : []),
            ...(menteeEmail ? [{ mentee_email: menteeEmail }] : []),
          ],
        },
      });

      const mentorClash = activeRows.find(
        (b) =>
          (Number(b.mentor_id) === rawMentorId ||
            (mentorEmail && b.mentor_email?.toLowerCase() === mentorEmail)) &&
          hasTimeOverlap(b.tanggal_sesi, b.jam_mulai, b.jam_selesai, tanggalSesi, jamMulai, jamSelesai),
      );
      if (mentorClash) {
        return NextResponse.json(
          {
            message: `Jadwal mentor pada ${tanggalSesi} (${jamMulai}–${jamSelesai} WIB) sudah dipesan.`,
          },
          { status: 409 },
        );
      }

      const menteeClash = activeRows.find(
        (b) =>
          (Number(b.mentee_id) === Number(user.id) ||
            (menteeEmail && b.mentee_email?.toLowerCase() === menteeEmail)) &&
          hasTimeOverlap(b.tanggal_sesi, b.jam_mulai, b.jam_selesai, tanggalSesi, jamMulai, jamSelesai),
      );
      if (menteeClash) {
        return NextResponse.json(
          {
            message: `Waktu ini bentrok dengan jadwal sesimu bersama ${menteeClash.mentor_name}.`,
          },
          { status: 409 },
        );
      }

      const created = await prisma.mentoring_sessions.create({
        data: {
          id: sessionId,
          mentor_id: BigInt(rawMentorId),
          mentor_name: mentorName,
          mentor_email: mentorEmail,
          mentor_photo: mentorPhoto || null,
          mentee_id: BigInt(user.id),
          mentee_name: menteeName,
          mentee_email: menteeEmail,
          skill,
          tanggal_sesi: tanggalSesi,
          jam_mulai: jamMulai,
          jam_selesai: jamSelesai,
          metode,
          lokasi,
          topik,
          status: "PENDING",
        },
      });

      const mapped = mapDbSession(created);
      const store = getRuntimeStore();
      store.sessions = [mapped, ...store.sessions.filter((s) => s.id !== mapped.id)];

      return NextResponse.json({ success: true, session: mapped }, { status: 201 });
    } catch (dbErr) {
      console.warn("POST /api/sessions DB fallback:", dbErr);
    }

    const store = getRuntimeStore();
    const active = store.sessions.filter((s) => isActiveBooking(s.status));
    const mentorClash = active.find(
      (b) =>
        String(b.mentorId) === String(rawMentorId) &&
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

    const record: BookedSessionRecord = {
      id: sessionId,
      mentorId: rawMentorId,
      mentorName,
      mentorEmail: mentorEmail || undefined,
      mentorPhoto,
      menteeId: Number(user.id),
      menteeName,
      menteeEmail: menteeEmail || undefined,
      skill,
      tanggalSesi,
      jamMulai,
      jamSelesai,
      metode,
      lokasi,
      topik,
      status: "PENDING",
      createdAt: new Date().toISOString(),
    };

    store.sessions = [record, ...store.sessions.filter((s) => s.id !== record.id)];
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
    const id = String(body.id || "").trim();
    const status = String(body.status || "").toUpperCase();

    if (!id || !["PENDING", "CONFIRMED", "REJECTED", "BOOKED", "COMPLETED"].includes(status)) {
      return NextResponse.json({ message: "ID sesi atau status tidak valid." }, { status: 400 });
    }

    const isAdmin = (user.role || "").toUpperCase() === "ADMIN";

    try {
      const existing = await prisma.mentoring_sessions.findUnique({ where: { id } });
      if (!existing) {
        return NextResponse.json(
          { message: "Sesi belajar tidak ditemukan di server." },
          { status: 404 },
        );
      }

      const mappedExisting = mapDbSession(existing);
      if (!isAdmin && !belongsToUser(mappedExisting, user)) {
        return NextResponse.json({ message: "Akses ditolak." }, { status: 403 });
      }

      let pointsAwarded = 0;
      let updatedRow = existing;

      if (status === "COMPLETED") {
        const txResult = await prisma.$transaction(async (tx) => {
          const changed = await tx.mentoring_sessions.updateMany({
            where: { id, status: { not: "COMPLETED" } },
            data: { status: "COMPLETED" },
          });
          let awarded = 0;
          if (changed.count > 0) {
            await tx.users.update({
              where: { id: existing.mentor_id },
              data: { total_poin: { increment: 5 } },
            }).catch(() => {});
            awarded = 5;
          }
          const latest = await tx.mentoring_sessions.findUnique({ where: { id } });
          return { latest: latest || existing, awarded };
        });
        updatedRow = txResult.latest;
        pointsAwarded = txResult.awarded;
      } else {
        updatedRow = await prisma.mentoring_sessions.update({
          where: { id },
          data: { status },
        });
      }

      const updated = mapDbSession(updatedRow);
      const store = getRuntimeStore();
      store.sessions = [updated, ...store.sessions.filter((s) => s.id !== updated.id)];

      return NextResponse.json({
        success: true,
        updated: true,
        session: updated,
        pointsAwarded,
      });
    } catch (dbErr) {
      console.warn("PATCH /api/sessions DB fallback:", dbErr);
    }

    const store = getRuntimeStore();
    const idx = store.sessions.findIndex((s) => s.id === id);
    if (idx === -1) {
      return NextResponse.json({ message: "Sesi tidak ditemukan." }, { status: 404 });
    }

    const session = store.sessions[idx];
    if (!isAdmin && !belongsToUser(session, user)) {
      return NextResponse.json({ message: "Akses ditolak." }, { status: 403 });
    }

    const updated = { ...session, status };
    store.sessions[idx] = updated;
    return NextResponse.json({ success: true, updated: true, session: updated });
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
  const id = String(searchParams.get("id") || "").trim();
  if (!id) {
    return NextResponse.json({ message: "ID sesi wajib disertakan." }, { status: 400 });
  }

  const isAdmin = (user.role || "").toUpperCase() === "ADMIN";

  try {
    const existing = await prisma.mentoring_sessions.findUnique({ where: { id } });
    if (existing) {
      const mapped = mapDbSession(existing);
      if (!isAdmin && !belongsToUser(mapped, user)) {
        return NextResponse.json({ message: "Akses ditolak." }, { status: 403 });
      }
      await prisma.mentoring_sessions.delete({ where: { id } });
      const store = getRuntimeStore();
      store.sessions = store.sessions.filter((s) => s.id !== id);
      return NextResponse.json({ success: true, deleted: true });
    }
    return NextResponse.json({ success: true, deleted: false });
  } catch (dbErr) {
    console.warn("DELETE /api/sessions DB fallback:", dbErr);
  }

  const store = getRuntimeStore();
  const target = store.sessions.find((s) => s.id === id);
  if (!target) {
    return NextResponse.json({ success: true, deleted: false });
  }

  if (!isAdmin && !belongsToUser(target, user)) {
    return NextResponse.json({ message: "Akses ditolak." }, { status: 403 });
  }

  store.sessions = store.sessions.filter((s) => s.id !== id);
  return NextResponse.json({ success: true, deleted: true });
}

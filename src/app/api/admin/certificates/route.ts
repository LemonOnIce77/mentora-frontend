import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export interface CertificateRequestRecord {
  id: string;
  userId: number;
  userName: string;
  userEmail: string;
  university: string;
  role: string;
  certificateTitle: string;
  skillFocus: string;
  pointsRedeemed: number;
  totalSessionsCompleted: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  certificateNumber?: string;
  adminNote?: string;
  requestedAt: string;
  reviewedAt?: string;
}

function mapDbCert(row: {
  id: string;
  user_id: bigint;
  user_name: string;
  user_email: string;
  role: string;
  university: string | null;
  skill_focus: string;
  certificate_title: string;
  points_redeemed: number;
  total_sessions_completed: number;
  status: string;
  certificate_number: string | null;
  admin_note: string | null;
  requested_at: Date;
  reviewed_at: Date | null;
}): CertificateRequestRecord {
  return {
    id: row.id,
    userId: Number(row.user_id),
    userName: row.user_name,
    userEmail: row.user_email,
    university: row.university || "Universitas Mitra Mentora",
    role: row.role,
    certificateTitle: row.certificate_title,
    skillFocus: row.skill_focus,
    pointsRedeemed: row.points_redeemed,
    totalSessionsCompleted: row.total_sessions_completed,
    status: (row.status === "APPROVED" || row.status === "REJECTED" ? row.status : "PENDING"),
    certificateNumber: row.certificate_number || undefined,
    adminNote: row.admin_note || undefined,
    requestedAt: row.requested_at.toISOString(),
    reviewedAt: row.reviewed_at ? row.reviewed_at.toISOString() : undefined,
  };
}

let certificateStore: CertificateRequestRecord[] = [];

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: "Autentikasi diperlukan." }, { status: 401 });
  }

  const isAdmin = (user.role || "").toUpperCase() === "ADMIN";

  try {
    const rows = await prisma.certificate_requests.findMany({
      where: isAdmin ? undefined : { user_id: BigInt(user.id) },
      orderBy: { requested_at: "desc" },
    });

    let skillProgress: Record<string, { completedSessions: number; averageRating: number; reviewCount: number }> = {};
    if (!isAdmin) {
      const [completedSessions, revRows] = await Promise.all([
        prisma.mentoring_sessions.findMany({
          where: { mentor_id: BigInt(user.id), status: "COMPLETED" },
          select: { skill: true },
        }),
        prisma.mentor_reviews.findMany({
          where: { mentor_id: BigInt(user.id) },
          select: { skill: true, rating: true },
        }),
      ]);

      const agg = new Map<string, { sessions: number; ratingSum: number; ratingCount: number }>();
      for (const s of completedSessions) {
        const key = String(s.skill || "").trim().toLowerCase();
        if (!key) continue;
        const cur = agg.get(key) || { sessions: 0, ratingSum: 0, ratingCount: 0 };
        cur.sessions += 1;
        agg.set(key, cur);
      }
      for (const r of revRows) {
        const key = String(r.skill || "").trim().toLowerCase();
        if (!key) continue;
        const cur = agg.get(key) || { sessions: 0, ratingSum: 0, ratingCount: 0 };
        cur.ratingSum += r.rating;
        cur.ratingCount += 1;
        agg.set(key, cur);
      }
      for (const [k, v] of agg.entries()) {
        skillProgress[k] = {
          completedSessions: v.sessions,
          reviewCount: v.ratingCount,
          averageRating:
            v.ratingCount > 0 ? Number((v.ratingSum / v.ratingCount).toFixed(1)) : 0,
        };
      }
    }

    return NextResponse.json(
      { certificates: rows.map(mapDbCert), skillProgress },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (dbErr) {
    console.warn("GET /api/admin/certificates DB fallback:", dbErr);
  }

  const list = isAdmin
    ? certificateStore
    : certificateStore.filter((c) => Number(c.userId) === Number(user.id));

  return NextResponse.json(
    { certificates: list },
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
      { message: "Akun administrator tidak dapat mengajukan penukaran sertifikat." },
      { status: 403 },
    );
  }
  const isVerifiedMentor =
    (user.role || "").toLowerCase() === "mentor" || user.statusMentor === "APPROVED";
  if (!isVerifiedMentor) {
    return NextResponse.json(
      { message: "Sertifikat keahlian hanya dapat diajukan oleh akun Mentor terverifikasi." },
      { status: 403 },
    );
  }

  try {
    const body = await req.json();
    const skillFocus = String(body.skillFocus || "Pengembangan Keahlian").trim();
    const certificateTitle = String(
      body.certificateTitle || `Sertifikat Keahlian Mentoring — ${skillFocus}`,
    ).trim();
    const certId = `CERT-REQ-${Date.now().toString().slice(-6)}`;

    try {
      const [userRow, completedSessions, existingCerts] = await Promise.all([
        prisma.users.findUnique({
          where: { id: BigInt(user.id) },
          select: { total_poin: true, universitas: true, nama_lengkap: true },
        }),
        prisma.mentoring_sessions.findMany({
          where: { mentor_id: BigInt(user.id), status: "COMPLETED" },
          select: { skill: true },
        }),
        prisma.certificate_requests.findMany({
          where: {
            user_id: BigInt(user.id),
            status: { in: ["PENDING", "APPROVED"] },
          },
          select: { skill_focus: true, status: true },
        }),
      ]);

      const skillLower = skillFocus.toLowerCase();
      const duplicate = existingCerts.find(
        (c) => String(c.skill_focus || "").trim().toLowerCase() === skillLower,
      );
      if (duplicate) {
        return NextResponse.json(
          {
            message:
              duplicate.status === "APPROVED"
                ? `Sertifikat keahlian untuk bidang "${skillFocus}" sudah diterbitkan di portofoliomu.`
                : `Pengajuan sertifikat untuk bidang "${skillFocus}" sedang ditinjau Admin.`,
          },
          { status: 409 },
        );
      }

      const completedForSkill = completedSessions.filter(
        (s) => String(s.skill || "").trim().toLowerCase() === skillLower,
      ).length;

      if (completedForSkill < 1) {
        return NextResponse.json(
          {
            message: `Selesaikan minimal 1 sesi mentoring di bidang "${skillFocus}" terlebih dahulu untuk membuka klaim sertifikat keahlian ini.`,
          },
          { status: 400 },
        );
      }

      const currentPoints = userRow?.total_poin ?? Number(user.totalPoin || 0);
      const pointsRedeemed = Math.min(Math.max(Number(body.pointsRedeemed || 5), 5), Math.max(currentPoints, 5));

      const created = await prisma.certificate_requests.create({
        data: {
          id: certId,
          user_id: BigInt(user.id),
          user_name: userRow?.nama_lengkap || user.namaLengkap || user.namaPanggilan || "Mentor Mentora",
          user_email: user.email || "",
          university: userRow?.universitas || user.universitas || "Universitas Mitra Mentora",
          role: "Mentor",
          certificate_title: certificateTitle,
          skill_focus: skillFocus,
          points_redeemed: pointsRedeemed,
          total_sessions_completed: completedForSkill,
          status: "PENDING",
        },
      });
      return NextResponse.json(
        { success: true, certificate: mapDbCert(created) },
        { status: 201 },
      );
    } catch (dbErr) {
      console.warn("POST /api/admin/certificates DB fallback:", dbErr);
    }

    const newReq: CertificateRequestRecord = {
      id: certId,
      userId: Number(user.id),
      userName: user.namaLengkap || user.namaPanggilan || "Mentor Mentora",
      userEmail: user.email || "",
      university: user.universitas || "Universitas Mitra Mentora",
      role: "Mentor",
      certificateTitle,
      skillFocus,
      pointsRedeemed: 5,
      totalSessionsCompleted: Number(body.totalSessionsCompleted || 1),
      status: "PENDING",
      requestedAt: new Date().toISOString(),
    };

    certificateStore = [newReq, ...certificateStore];
    return NextResponse.json({ success: true, certificate: newReq }, { status: 201 });
  } catch {
    return NextResponse.json({ message: "Gagal mengirim pengajuan sertifikat." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await getAuthUser(req);
  if (!admin || (admin.role || "").toUpperCase() !== "ADMIN") {
    return NextResponse.json(
      { message: "Hanya admin yang dapat meninjau sertifikat." },
      { status: 403 },
    );
  }

  try {
    const body = await req.json();
    const id = String(body.id || "");
    const action = String(body.action || "").toUpperCase();
    const adminNote = String(body.adminNote || "").trim();

    if (!id || (action !== "APPROVE" && action !== "REJECT")) {
      return NextResponse.json(
        { message: "Parameter tinjauan sertifikat tidak valid." },
        { status: 400 },
      );
    }

    const nextStatus = action === "APPROVE" ? "APPROVED" : "REJECTED";
    const resolvedNote =
      adminNote ||
      (action === "APPROVE"
        ? "Sertifikat resmi Mentora telah diverifikasi dan diterbitkan."
        : "Pengajuan belum memenuhi kriteria penerbitan sertifikat.");

    try {
      const existing = await prisma.certificate_requests.findUnique({ where: { id } });
      if (!existing) {
        return NextResponse.json(
          { message: "Pengajuan sertifikat tidak ditemukan." },
          { status: 404 },
        );
      }

      const certNumber =
        action === "APPROVE"
          ? existing.certificate_number ||
            `MTR-CERT-${new Date().getFullYear()}-${String(1000 + Math.floor(Math.random() * 8999))}`
          : null;

      const updated = await prisma.certificate_requests.update({
        where: { id },
        data: {
          status: nextStatus,
          admin_note: resolvedNote,
          certificate_number: certNumber,
          reviewed_at: new Date(),
        },
      });

      return NextResponse.json({ success: true, certificate: mapDbCert(updated) });
    } catch (dbErr) {
      console.warn("PATCH /api/admin/certificates DB fallback:", dbErr);
    }

    const idx = certificateStore.findIndex((c) => c.id === id);
    if (idx === -1) {
      return NextResponse.json(
        { message: "Pengajuan sertifikat tidak ditemukan." },
        { status: 404 },
      );
    }

    const updated: CertificateRequestRecord = {
      ...certificateStore[idx],
      status: nextStatus,
      adminNote: resolvedNote,
      certificateNumber:
        action === "APPROVE"
          ? certificateStore[idx].certificateNumber ||
            `MTR-CERT-${new Date().getFullYear()}-${String(1000 + Math.floor(Math.random() * 8999))}`
          : undefined,
      reviewedAt: new Date().toISOString(),
    };

    certificateStore[idx] = updated;
    return NextResponse.json({ success: true, certificate: updated });
  } catch {
    return NextResponse.json({ message: "Gagal memproses pengajuan sertifikat." }, { status: 500 });
  }
}

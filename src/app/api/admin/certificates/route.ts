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
    return NextResponse.json(
      { certificates: rows.map(mapDbCert) },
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

  try {
    const body = await req.json();
    const certificateTitle = String(
      body.certificateTitle || "E-Certificate Peer Learning Mentora",
    ).trim();
    const skillFocus = String(body.skillFocus || "Pengembangan Keahlian").trim();
    const pointsRedeemed = Number(body.pointsRedeemed || 30);
    const totalSessionsCompleted = Number(body.totalSessionsCompleted || 4);
    const certId = `CERT-REQ-${Date.now().toString().slice(-6)}`;

    try {
      const created = await prisma.certificate_requests.create({
        data: {
          id: certId,
          user_id: BigInt(user.id),
          user_name: user.namaLengkap || user.namaPanggilan || "Pengguna Mentora",
          user_email: user.email || "",
          university: user.universitas || "Universitas Mitra Mentora",
          role: user.role || "Mentee",
          certificate_title: certificateTitle,
          skill_focus: skillFocus,
          points_redeemed: pointsRedeemed,
          total_sessions_completed: totalSessionsCompleted,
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
      userName: user.namaLengkap || user.namaPanggilan || "Pengguna Mentora",
      userEmail: user.email || "",
      university: user.universitas || "Universitas Mitra Mentora",
      role: user.role || "Mentee",
      certificateTitle,
      skillFocus,
      pointsRedeemed,
      totalSessionsCompleted,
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

import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";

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

const initialCertificates: CertificateRequestRecord[] = [
  {
    id: "CERT-REQ-301",
    userId: 4,
    userName: "Sulthoni Prima Rafasya",
    userEmail: "sulthoni@telkomuniversity.ac.id",
    university: "Universitas Telkom",
    role: "Mentor",
    certificateTitle: "E-Certificate Peer Mentor Aktif — Pemrograman Web",
    skillFocus: "Programming & Web Development",
    pointsRedeemed: 40,
    totalSessionsCompleted: 8,
    status: "PENDING",
    requestedAt: "2026-11-22T09:15:00.000Z",
  },
  {
    id: "CERT-REQ-302",
    userId: 5,
    userName: "Aulia Rahisa Putri",
    userEmail: "aulia@mentora.com",
    university: "Universitas Telkom",
    role: "Mentor",
    certificateTitle: "E-Certificate Kontributor Desain UI/UX",
    skillFocus: "UI/UX Design & Figma",
    pointsRedeemed: 30,
    totalSessionsCompleted: 6,
    status: "PENDING",
    requestedAt: "2026-11-23T14:20:00.000Z",
  },
  {
    id: "CERT-REQ-303",
    userId: 904,
    userName: "Dinda Maharani",
    userEmail: "dinda.maharani@ui.ac.id",
    university: "Universitas Indonesia",
    role: "Mentor",
    certificateTitle: "E-Certificate Mentor Teladan — Data Analysis",
    skillFocus: "Data Analysis & Python",
    pointsRedeemed: 50,
    totalSessionsCompleted: 11,
    status: "APPROVED",
    certificateNumber: "MTR-CERT-2026-0094",
    adminNote: "Memenuhi syarat minimal sesi dan penilaian mentee sangat baik.",
    requestedAt: "2026-11-18T10:00:00.000Z",
    reviewedAt: "2026-11-19T11:30:00.000Z",
  },
  {
    id: "CERT-REQ-304",
    userId: 1,
    userName: "Budi Pratama",
    userEmail: "mentee@mentora.my.id",
    university: "Universitas Telkom",
    role: "Mentee",
    certificateTitle: "E-Certificate Partisipasi Aktif Belajar Sebaya",
    skillFocus: "Programming",
    pointsRedeemed: 25,
    totalSessionsCompleted: 2,
    status: "REJECTED",
    adminNote: "Minimal 4 sesi belajar selesai diperlukan untuk penerbitan sertifikat.",
    requestedAt: "2026-11-17T08:45:00.000Z",
    reviewedAt: "2026-11-18T16:10:00.000Z",
  },
];

let certificateStore: CertificateRequestRecord[] = [...initialCertificates];

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: "Autentikasi diperlukan." }, { status: 401 });
  }

  const isAdmin = (user.role || "").toUpperCase() === "ADMIN";
  const list = isAdmin
    ? certificateStore
    : certificateStore.filter((c) => Number(c.userId) === Number(user.id));

  return NextResponse.json({ certificates: list });
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: "Autentikasi diperlukan." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const certificateTitle = String(body.certificateTitle || "E-Certificate Peer Learning Mentora").trim();
    const skillFocus = String(body.skillFocus || "Pengembangan Keahlian").trim();
    const pointsRedeemed = Number(body.pointsRedeemed || 30);

    const newReq: CertificateRequestRecord = {
      id: `CERT-REQ-${Date.now().toString().slice(-4)}`,
      userId: Number(user.id),
      userName: user.namaLengkap || user.namaPanggilan || "Pengguna Mentora",
      userEmail: user.email || "",
      university: user.universitas || "Universitas Mitra Mentora",
      role: user.role || "Mentee",
      certificateTitle,
      skillFocus,
      pointsRedeemed,
      totalSessionsCompleted: Number(body.totalSessionsCompleted || 4),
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
    return NextResponse.json({ message: "Hanya admin yang dapat meninjau sertifikat." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || "");
    const action = String(body.action || "").toUpperCase();
    const adminNote = String(body.adminNote || "").trim();

    if (!id || (action !== "APPROVE" && action !== "REJECT")) {
      return NextResponse.json({ message: "Parameter tinjauan sertifikat tidak valid." }, { status: 400 });
    }

    const idx = certificateStore.findIndex((c) => c.id === id);
    if (idx === -1) {
      return NextResponse.json({ message: "Pengajuan sertifikat tidak ditemukan." }, { status: 404 });
    }

    const now = new Date().toISOString();
    const updated: CertificateRequestRecord = {
      ...certificateStore[idx],
      status: action === "APPROVE" ? "APPROVED" : "REJECTED",
      adminNote:
        adminNote ||
        (action === "APPROVE"
          ? "Sertifikat resmi Mentora telah diverifikasi dan diterbitkan."
          : "Pengajuan belum memenuhi kriteria penerbitan sertifikat."),
      certificateNumber:
        action === "APPROVE"
          ? certificateStore[idx].certificateNumber ||
            `MTR-CERT-${new Date().getFullYear()}-${String(1000 + Math.floor(Math.random() * 8999))}`
          : undefined,
      reviewedAt: now,
    };

    certificateStore[idx] = updated;
    return NextResponse.json({ success: true, certificate: updated });
  } catch {
    return NextResponse.json({ message: "Gagal memproses pengajuan sertifikat." }, { status: 500 });
  }
}

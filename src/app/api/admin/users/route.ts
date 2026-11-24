import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { approvalCount, mentorIdentity } from "@/lib/mentor-eligibility";

export const dynamic = "force-dynamic";

export interface AdminUserAccount {
  id: number;
  namaLengkap: string;
  email: string;
  role: "Admin" | "Mentor" | "Mentee" | string;
  statusMentor: string;
  universitas: string;
  prodi: string;
  domisili: string;
  totalPoin: number;
  isLoggedIn: boolean;
  lastActive: string;
  onboardingCompleted: boolean;
}

const DEFAULT_ACCOUNTS: AdminUserAccount[] = [
  {
    id: 3,
    namaLengkap: "Admin Mentora",
    email: "admin@mentora.my.id",
    role: "Admin",
    statusMentor: "NONE",
    universitas: "Universitas Mentora",
    prodi: "Administrasi Sistem",
    domisili: "Jakarta",
    totalPoin: 100,
    isLoggedIn: true,
    lastActive: "Sedang aktif",
    onboardingCompleted: true,
  },
  {
    id: 4,
    namaLengkap: "Sulthoni Prima Rafasya",
    email: "sulthoni@telkomuniversity.ac.id",
    role: "Mentor",
    statusMentor: "APPROVED",
    universitas: "Universitas Telkom",
    prodi: "Informatika",
    domisili: "Bandung, Jawa Barat",
    totalPoin: 45,
    isLoggedIn: true,
    lastActive: "Aktif 5 menit lalu",
    onboardingCompleted: true,
  },
  {
    id: 5,
    namaLengkap: "Aulia Rahisa Putri",
    email: "aulia@mentora.com",
    role: "Mentor",
    statusMentor: "APPROVED",
    universitas: "Universitas Telkom",
    prodi: "Desain Komunikasi Visual",
    domisili: "Depok, Jawa Barat",
    totalPoin: 30,
    isLoggedIn: true,
    lastActive: "Aktif 12 menit lalu",
    onboardingCompleted: true,
  },
  {
    id: 1,
    namaLengkap: "Budi Pratama",
    email: "mentee@mentora.my.id",
    role: "Mentee",
    statusMentor: "NONE",
    universitas: "Universitas Telkom",
    prodi: "Teknik Informatika",
    domisili: "Bandung, Jawa Barat",
    totalPoin: 30,
    isLoggedIn: true,
    lastActive: "Aktif 20 menit lalu",
    onboardingCompleted: true,
  },
  {
    id: 7,
    namaLengkap: "Nara Pratama",
    email: "nara@its.ac.id",
    role: "Mentor",
    statusMentor: "APPROVED",
    universitas: "Institut Teknologi Sepuluh Nopember",
    prodi: "Sistem Informasi",
    domisili: "Surabaya, Jawa Timur",
    totalPoin: 20,
    isLoggedIn: false,
    lastActive: "2 jam lalu",
    onboardingCompleted: true,
  },
  {
    id: 901,
    namaLengkap: "Rangga Pratama",
    email: "rangga.pratama@student.telkomuniversity.ac.id",
    role: "Mentor",
    statusMentor: "APPROVED",
    universitas: "Universitas Telkom",
    prodi: "Teknik Informatika",
    domisili: "Bandung, Jawa Barat",
    totalPoin: 41,
    isLoggedIn: false,
    lastActive: "3 jam lalu",
    onboardingCompleted: true,
  },
  {
    id: 902,
    namaLengkap: "Alya Syahrani",
    email: "alya.syahrani@student.telkomuniversity.ac.id",
    role: "Mentor",
    statusMentor: "APPROVED",
    universitas: "Universitas Telkom",
    prodi: "Desain Komunikasi Visual",
    domisili: "Bandung, Jawa Barat",
    totalPoin: 33,
    isLoggedIn: true,
    lastActive: "Aktif 8 menit lalu",
    onboardingCompleted: true,
  },
  {
    id: 904,
    namaLengkap: "Dinda Maharani",
    email: "dinda.maharani@ui.ac.id",
    role: "Mentor",
    statusMentor: "APPROVED",
    universitas: "Universitas Indonesia",
    prodi: "Statistika",
    domisili: "Jakarta Selatan",
    totalPoin: 52,
    isLoggedIn: false,
    lastActive: "1 hari lalu",
    onboardingCompleted: true,
  },
  {
    id: 905,
    namaLengkap: "Nadia Pramesti",
    email: "nadia.pramesti@student.untar.ac.id",
    role: "Mentee",
    statusMentor: "PENDING",
    universitas: "Universitas Tarumanagara",
    prodi: "Desain Komunikasi Visual",
    domisili: "Jakarta Barat",
    totalPoin: 15,
    isLoggedIn: true,
    lastActive: "Aktif 18 menit lalu",
    onboardingCompleted: true,
  },
  {
    id: 906,
    namaLengkap: "Rafi Alfarizi",
    email: "rafi.alfarizi@students.itb.ac.id",
    role: "Mentee",
    statusMentor: "PENDING",
    universitas: "Institut Teknologi Bandung",
    prodi: "Teknik Informatika",
    domisili: "Bandung",
    totalPoin: 25,
    isLoggedIn: false,
    lastActive: "5 jam lalu",
    onboardingCompleted: true,
  },
];

// In-memory adjustments for serverless fallback when DB is unreachable
const coinOverrides = new Map<number, number>();

export async function GET(req: NextRequest) {
  try {
    const admin = await getAuthUser(req);
    const roleUpper = (admin?.role || "").toUpperCase();
    if (!admin || roleUpper !== "ADMIN") {
      return NextResponse.json(
        { message: "Hanya admin yang dapat mengakses daftar akun." },
        { status: 403 },
      );
    }

    try {
      const [dbUsers, activeSessions] = await Promise.all([
        prisma.users.findMany({
          orderBy: { id: "asc" },
          include: { _count: approvalCount },
        }),
        prisma.sessions.findMany({
          where: { user_id: { not: null } },
          select: { user_id: true, last_activity: true },
        }),
      ]);

      if (dbUsers && dbUsers.length > 0) {
        const nowEpoch = Math.floor(Date.now() / 1000);
        const sessionMap = new Map<number, number>();
        activeSessions.forEach((s) => {
          if (s.user_id) {
            const uid = Number(s.user_id);
            const prev = sessionMap.get(uid) || 0;
            if (s.last_activity > prev) sessionMap.set(uid, s.last_activity);
          }
        });

        const users: AdminUserAccount[] = dbUsers.map((u) => {
          const id = Number(u.id);
          const identity = mentorIdentity(u);
          const lastAct = sessionMap.get(id);
          const isCurrentAdmin = id === Number(admin.id);
          const isOnline =
            isCurrentAdmin || (lastAct !== undefined && nowEpoch - lastAct < 3600);

          let lastActiveText = "Belum pernah login";
          if (isCurrentAdmin) {
            lastActiveText = "Sedang aktif (Anda)";
          } else if (lastAct) {
            const mins = Math.max(1, Math.floor((nowEpoch - lastAct) / 60));
            lastActiveText =
              mins < 60
                ? `Aktif ${mins} menit lalu`
                : `${Math.floor(mins / 60)} jam lalu`;
          } else if (u.updated_at) {
            lastActiveText = new Date(u.updated_at).toLocaleDateString("id-ID");
          }

          return {
            id,
            namaLengkap: u.nama_lengkap || "Pengguna",
            email: u.email,
            role: identity.role,
            statusMentor: identity.statusMentor,
            universitas: u.universitas || "Belum diisi",
            prodi: u.prodi || "-",
            domisili: u.domisili || "-",
            totalPoin: coinOverrides.has(id)
              ? (coinOverrides.get(id) as number)
              : u.total_poin || 0,
            isLoggedIn: isOnline,
            lastActive: lastActiveText,
            onboardingCompleted: u.onboarding_completed,
          };
        });

        return NextResponse.json({ users });
      }
    } catch (dbErr) {
      console.warn("DB offline saat memuat daftar akun admin, memakai data fallback:", dbErr);
    }

    const fallbackUsers = DEFAULT_ACCOUNTS.map((u) => ({
      ...u,
      totalPoin: coinOverrides.has(u.id) ? (coinOverrides.get(u.id) as number) : u.totalPoin,
      isLoggedIn: u.id === Number(admin.id) ? true : u.isLoggedIn,
      lastActive: u.id === Number(admin.id) ? "Sedang aktif (Anda)" : u.lastActive,
    }));

    return NextResponse.json({ users: fallbackUsers });
  } catch (error) {
    console.error("Admin users GET error:", error);
    return NextResponse.json({ users: DEFAULT_ACCOUNTS });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await getAuthUser(req);
    const roleUpper = (admin?.role || "").toUpperCase();
    if (!admin || roleUpper !== "ADMIN") {
      return NextResponse.json({ message: "Akses ditolak." }, { status: 403 });
    }

    const body = await req.json();
    const userId = Number(body.userId);
    const totalPoin = Number(body.totalPoin);

    if (!Number.isFinite(userId) || !Number.isFinite(totalPoin) || totalPoin < 0) {
      return NextResponse.json(
        { message: "Data pengguna atau jumlah EduPoints tidak valid." },
        { status: 400 },
      );
    }

    coinOverrides.set(userId, totalPoin);

    try {
      await prisma.users.update({
        where: { id: BigInt(userId) },
        data: { total_poin: totalPoin },
      });
    } catch (dbErr) {
      console.warn("DB offline saat update poin admin, tersimpan di memori:", dbErr);
    }

    return NextResponse.json({
      success: true,
      userId,
      totalPoin,
      message: "Jumlah EduPoints berhasil diperbarui.",
    });
  } catch (error) {
    console.error("Admin users PATCH error:", error);
    return NextResponse.json({ message: "Gagal memperbarui koin akun." }, { status: 500 });
  }
}

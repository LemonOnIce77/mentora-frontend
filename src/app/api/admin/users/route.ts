import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { approvalCount, mentorIdentity } from "@/lib/mentor-eligibility";
import {
  readProfileVault,
  saveVaultProfileToResponse,
} from "@/lib/profile-vault";
import {
  formatRelativeActive,
  getRuntimeStore,
  resolveRuntimeUserById,
  upsertRuntimeUser,
} from "@/lib/runtime-store";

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

    const store = getRuntimeStore();

    // 1. Jika database MySQL terhubung, gunakan DB sebagai satu-satunya sumber otoritatif (tanpa dummy fallback)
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

      const nowEpoch = Math.floor(Date.now() / 1000);
      const sessionMap = new Map<number, number>();
      activeSessions.forEach((s) => {
        if (s.user_id) {
          const uid = Number(s.user_id);
          const prev = sessionMap.get(uid) || 0;
          if (s.last_activity > prev) sessionMap.set(uid, s.last_activity);
        }
      });

      const dbList: AdminUserAccount[] = dbUsers.map((u) => {
        const id = Number(u.id);
        const identity = mentorIdentity(u);
        const lastAct = sessionMap.get(id);
        const isCurrentAdmin = id === Number(admin.id);
        const runtimeInfo = store.users.get(u.email.toLowerCase());
        const isOnline =
          isCurrentAdmin ||
          Boolean(runtimeInfo?.isLoggedIn) ||
          (lastAct !== undefined && nowEpoch - lastAct < 3600);

        let lastActiveText = runtimeInfo
          ? formatRelativeActive(runtimeInfo.lastActiveAt || Date.now(), Boolean(runtimeInfo.isLoggedIn), isCurrentAdmin)
          : "Terdaftar";
        if (isCurrentAdmin) {
          lastActiveText = "Sedang aktif (Anda)";
        } else if (lastAct) {
          const mins = Math.max(1, Math.floor((nowEpoch - lastAct) / 60));
          lastActiveText =
            mins < 60
              ? `Aktif ${mins} menit lalu`
              : `${Math.floor(mins / 60)} jam lalu`;
        } else if (u.updated_at && !runtimeInfo) {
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
          totalPoin: u.total_poin || 0,
          isLoggedIn: isOnline,
          lastActive: lastActiveText,
          onboardingCompleted: u.onboarding_completed,
        };
      });

      dbList.sort((a, b) => {
        if (a.isLoggedIn !== b.isLoggedIn) return a.isLoggedIn ? -1 : 1;
        return b.id - a.id;
      });

      return NextResponse.json(
        { users: dbList },
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch (dbErr) {
      console.warn("DB offline saat memuat daftar akun admin, memakai runtime & vault:", dbErr);
    }

    const mergedByEmail = new Map<string, AdminUserAccount>();
    for (const u of store.users.values()) {
      const id = Number(u.id);
      const isSelf = id === Number(admin.id);
      mergedByEmail.set(u.email.toLowerCase(), {
        id,
        namaLengkap: u.namaLengkap || "Pengguna",
        email: u.email,
        role: u.role || "Mentee",
        statusMentor: u.statusMentor || "NONE",
        universitas: u.universitas || "Belum diisi",
        prodi: u.prodi || "-",
        domisili: u.domisili || "-",
        totalPoin: Number(u.totalPoin || 0),
        isLoggedIn: isSelf ? true : Boolean(u.isLoggedIn),
        lastActive: formatRelativeActive(u.lastActiveAt || Date.now(), Boolean(u.isLoggedIn), isSelf),
        onboardingCompleted: Boolean(u.onboardingCompleted),
      });
    }

    const users = Array.from(mergedByEmail.values()).sort((a, b) => b.id - a.id);
    return NextResponse.json(
      { users },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Admin users GET error:", error);
    return NextResponse.json({ users: [] });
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

    const store = getRuntimeStore();
    store.coinOverrides.set(userId, totalPoin);

    const runtimeTarget = resolveRuntimeUserById(userId);
    if (runtimeTarget) {
      upsertRuntimeUser({
        ...runtimeTarget,
        totalPoin,
        lastActiveAt: Date.now(),
      });
    }

    try {
      await prisma.users.update({
        where: { id: BigInt(userId) },
        data: { total_poin: totalPoin },
      });
    } catch (dbErr) {
      console.warn("DB offline saat update poin admin, tersimpan di runtime store:", dbErr);
    }

    const response = NextResponse.json({
      success: true,
      userId,
      totalPoin,
      message: "Jumlah EduPoints berhasil diperbarui.",
    });

    // Jika target ada di profile vault browser, perbarui poinnya juga di vault!
    const vault = readProfileVault(req);
    const vaultMatch = Object.values(vault).find((v) => Number(v.id) === userId);
    if (vaultMatch) {
      saveVaultProfileToResponse(req, response, {
        ...vaultMatch,
        totalPoin,
      });
    }

    return response;
  } catch (error) {
    console.error("Admin users PATCH error:", error);
    return NextResponse.json({ message: "Gagal memperbarui koin akun." }, { status: 500 });
  }
}

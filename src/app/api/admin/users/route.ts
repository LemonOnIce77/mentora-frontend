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
    const mergedByEmail = new Map<string, AdminUserAccount>();

    // 1. Muat dari Runtime Store terlebih dahulu (termasuk akun demo & akun baru di memori)
    for (const u of store.users.values()) {
      const id = Number(u.id);
      const isSelf = id === Number(admin.id);
      const poin = store.coinOverrides.has(id)
        ? (store.coinOverrides.get(id) as number)
        : Number(u.totalPoin || 0);
      mergedByEmail.set(u.email.toLowerCase(), {
        id,
        namaLengkap: u.namaLengkap || "Pengguna",
        email: u.email,
        role: u.role || "Mentee",
        statusMentor: u.statusMentor || "NONE",
        universitas: u.universitas || "Belum diisi",
        prodi: u.prodi || "-",
        domisili: u.domisili || "-",
        totalPoin: poin,
        isLoggedIn: isSelf ? true : Boolean(u.isLoggedIn),
        lastActive: formatRelativeActive(u.lastActiveAt || Date.now(), Boolean(u.isLoggedIn), isSelf),
        onboardingCompleted: Boolean(u.onboardingCompleted),
      });
    }

    // 2. Gabungkan dengan akun yang ada di Profile Vault browser (menjamin akun baru hasil registrasi/Google tetap muncul di Admin walau serverless cold-start)
    const vault = readProfileVault(req);
    for (const v of Object.values(vault)) {
      const key = v.email.toLowerCase();
      const id = Number(v.id);
      const isSelf = id === Number(admin.id);
      const existing = mergedByEmail.get(key);
      const poin = store.coinOverrides.has(id)
        ? (store.coinOverrides.get(id) as number)
        : Number(v.totalPoin ?? existing?.totalPoin ?? 0);

      mergedByEmail.set(key, {
        id,
        namaLengkap: v.namaLengkap || existing?.namaLengkap || "Pengguna",
        email: v.email,
        role: existing?.role === "Mentor" && existing?.statusMentor === "APPROVED" ? "Mentor" : (v.role || existing?.role || "Mentee"),
        statusMentor: existing?.statusMentor === "APPROVED" ? "APPROVED" : (v.statusMentor || existing?.statusMentor || "NONE"),
        universitas: v.universitas || existing?.universitas || "Belum diisi",
        prodi: v.prodi || existing?.prodi || "-",
        domisili: v.domisili || existing?.domisili || "-",
        totalPoin: poin,
        isLoggedIn: isSelf ? true : Boolean(existing?.isLoggedIn ?? false),
        lastActive: isSelf
          ? "Sedang aktif (Anda)"
          : formatRelativeActive(v.updatedAt || Date.now(), Boolean(existing?.isLoggedIn), false),
        onboardingCompleted: Boolean(v.onboardingCompleted || existing?.onboardingCompleted),
      });
    }

    // 3. Jika database MySQL terhubung, gabungkan data DB sebagai sumber otoritatif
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

        for (const u of dbUsers) {
          const id = Number(u.id);
          const identity = mentorIdentity(u);
          const lastAct = sessionMap.get(id);
          const isCurrentAdmin = id === Number(admin.id);
          const runtimeInfo = mergedByEmail.get(u.email.toLowerCase());
          const isOnline =
            isCurrentAdmin ||
            Boolean(runtimeInfo?.isLoggedIn) ||
            (lastAct !== undefined && nowEpoch - lastAct < 3600);

          let lastActiveText = runtimeInfo?.lastActive || "Belum pernah login";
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

          mergedByEmail.set(u.email.toLowerCase(), {
            id,
            namaLengkap: u.nama_lengkap || "Pengguna",
            email: u.email,
            role: identity.role,
            statusMentor: identity.statusMentor,
            universitas: u.universitas || "Belum diisi",
            prodi: u.prodi || "-",
            domisili: u.domisili || "-",
            totalPoin: store.coinOverrides.has(id)
              ? (store.coinOverrides.get(id) as number)
              : u.total_poin || 0,
            isLoggedIn: isOnline,
            lastActive: lastActiveText,
            onboardingCompleted: u.onboarding_completed,
          });
        }
      }
    } catch (dbErr) {
      console.warn("DB offline saat memuat daftar akun admin, memakai runtime & vault:", dbErr);
    }

    const users = Array.from(mergedByEmail.values()).sort((a, b) => {
      // Urutkan: akun baru / non-demo atau yang sedang aktif di atas
      if (a.isLoggedIn !== b.isLoggedIn) return a.isLoggedIn ? -1 : 1;
      return b.id - a.id;
    });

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

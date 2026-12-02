import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { NextRequest } from 'next/server';
import { prisma } from './prisma';
import { approvalCount, mentorIdentity } from './mentor-eligibility';
import {
  getVaultProfile,
  vaultRecordToSessionUser,
} from './profile-vault';
import {
  resolveRuntimeUserByEmail,
  resolveRuntimeUserById,
  toPublicAuthUser,
  upsertRuntimeUser,
} from './runtime-store';

const JWT_SECRET =
  process.env.JWT_SECRET || 'mentora_super_secret_jwt_key_sprint_1_2026';

export interface TokenPayload {
  userId: number;
  email: string;
  role: string;
}

// HASH PASSWORD
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

// CHECK PASSWORD
export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// GENERATE JWT
export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: '7d',
  });
}

// VERIFY JWT
export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch {
    return null;
  }
}

// AMBIL SKILL USER DARI TABEL TERPISAH
export async function getUserSkills(userId: bigint) {
  const userSkills = await prisma.user_skills.findMany({
    where: {
      user_id: userId,
    },
  });

  const results = await Promise.all(
    userSkills.map(async (item) => {
      const skill = await prisma.skills.findUnique({
        where: {
          id: item.skill_id,
        },
      });

      if (!skill) return null;

      return {
        id: Number(item.id),
        tipe: String(item.type).toUpperCase(),
        level: item.level,
        skill: {
          id: Number(skill.id),
          namaSkill: skill.nama_skill,
          kategori: skill.kategori,
        },
      };
    })
  );

  return results.filter((item) => item !== null);
}

// AMBIL USER BERDASARKAN TOKEN
export async function getAuthUser(req: NextRequest) {
  const token =
    req.cookies.get('mentora_token')?.value ||
    (req.headers.get('authorization')?.startsWith('Bearer ')
      ? req.headers.get('authorization')!.substring(7)
      : null);

  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  const readFallbackUser = () => {
    let sessionObj: any = null;
    const sessionCookie = req.cookies.get('mentora_session')?.value;
    if (sessionCookie) {
      try {
        sessionObj = JSON.parse(decodeURIComponent(sessionCookie));
      } catch {
        try {
          sessionObj = JSON.parse(sessionCookie);
        } catch {
          sessionObj = null;
        }
      }
    }

    const vaultRec = getVaultProfile(req, payload.email);
    const runtimeRec =
      resolveRuntimeUserByEmail(payload.email) ||
      resolveRuntimeUserById(payload.userId);

    const vaultUser = vaultRec ? vaultRecordToSessionUser(vaultRec) : null;
    const runtimeUser = runtimeRec ? toPublicAuthUser(runtimeRec) : null;

    if (!sessionObj && !vaultUser && !runtimeUser) {
      return null;
    }

    // Gabungkan data terbaru: session -> vault -> runtime (jika runtime punya pembaruan admin seperti poin/role)
    const base = {
      ...(runtimeUser || {}),
      ...(vaultUser || {}),
      ...(sessionObj || {}),
    };

    // Jika runtime memiliki pembaruan lebih baru dari vault (misal admin approve mentor atau ubah koin)
    if (runtimeRec) {
      if (runtimeRec.role === 'Mentor' && runtimeRec.statusMentor === 'APPROVED') {
        base.role = 'Mentor';
        base.statusMentor = 'APPROVED';
      }
      if (
        typeof runtimeRec.totalPoin === 'number' &&
        runtimeRec.totalPoin !== (vaultRec?.totalPoin ?? sessionObj?.totalPoin) &&
        runtimeRec.lastActiveAt >= (vaultRec?.updatedAt ?? 0)
      ) {
        base.totalPoin = runtimeRec.totalPoin;
      }
      if ((!base.skills || base.skills.length === 0) && runtimeRec.skills?.length) {
        base.skills = runtimeRec.skills;
      }
    }

    if (vaultUser && (!base.skills || base.skills.length === 0) && vaultUser.skills?.length) {
      base.skills = vaultUser.skills;
    }

    return {
      ...base,
      id: Number(base.id || payload.userId),
      email: base.email || payload.email,
      role: base.role || payload.role || 'Mentee',
      skills: Array.isArray(base.skills) ? base.skills : [],
    };
  };

  try {
    let user = await prisma.users.findUnique({
      where: {
        id: BigInt(payload.userId),
      },
      include: { _count: approvalCount },
    });

    if (!user && payload.email) {
      user = await prisma.users.findUnique({
        where: {
          email: payload.email.toLowerCase().trim(),
        },
        include: { _count: approvalCount },
      });
    }

    if (!user) {
      const fb = readFallbackUser();
      if (!fb || !fb.email) return fb;
      const cleanEmail = fb.email.toLowerCase().trim();
      try {
        const randomPwd = await hashPassword(`migrated_${cleanEmail}_${Date.now()}`);
        user = await prisma.users.upsert({
          where: { email: cleanEmail },
          update: {},
          create: {
            nama_lengkap: fb.namaLengkap || cleanEmail.split('@')[0] || 'Pengguna Mentora',
            nama_panggilan: fb.namaPanggilan || (fb.namaLengkap || '').split(' ')[0] || 'Pengguna',
            email: cleanEmail,
            password: randomPwd,
            universitas: fb.universitas || null,
            prodi: fb.prodi || null,
            semester: fb.semester || null,
            domisili: fb.domisili || null,
            tgl_lahir: fb.tglLahir || null,
            bio: fb.bio || null,
            foto_profil: fb.fotoProfil || null,
            role: fb.role || 'Mentee',
            status_mentor: fb.statusMentor || 'NONE',
            onboarding_completed: Boolean(fb.onboardingCompleted),
            total_poin: Number(fb.totalPoin || 0),
            mode_sesi: fb.modeSesi || 'Fleksibel',
            latitude: typeof fb.latitude === 'number' ? fb.latitude : null,
            longitude: typeof fb.longitude === 'number' ? fb.longitude : null,
            created_at: new Date(),
            updated_at: new Date(),
          },
          include: { _count: approvalCount },
        });
      } catch {
        return fb;
      }
    }

    const skills = await getUserSkills(user.id);

    const authResult = {
      id: Number(user.id),
      namaLengkap: user.nama_lengkap || '',
      namaPanggilan: user.nama_panggilan || '',
      email: user.email,
      universitas: user.universitas || '',
      prodi: user.prodi || '',
      semester: user.semester || '',
      domisili: user.domisili || '',
      tglLahir: user.tgl_lahir || '',
      bio: user.bio || '',
      fotoProfil: user.foto_profil || '',
      ...mentorIdentity(user),
      onboardingCompleted: user.onboarding_completed || false,
      dokumenKredensial: user.dokumen_kredensial || '',
      totalPoin: user.total_poin || 0,
      modeSesi: user.mode_sesi || 'Fleksibel',
      latitude: user.latitude ?? null,
      longitude: user.longitude ?? null,
      skills,
    };

    upsertRuntimeUser({
      ...authResult,
      skills: authResult.skills as any,
      isLoggedIn: true,
      lastActiveAt: Date.now(),
    });

    return authResult;
  } catch (error) {
    console.warn('Database offline / unreachable in getAuthUser, using fallback store/vault:', error);
    return readFallbackUser();
  }
}

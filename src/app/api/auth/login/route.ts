import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { approvalCount, mentorIdentity } from '@/lib/mentor-eligibility';
import {
  comparePassword,
  signToken,
  getUserSkills,
  RETIRED_DUMMY_EMAILS,
} from '@/lib/auth';
import {
  getVaultProfile,
  saveVaultProfileToResponse,
  setSessionCookie,
  vaultRecordToSessionUser,
} from '@/lib/profile-vault';
import {
  resolveRuntimeUserByEmail,
  toPublicAuthUser,
  upsertRuntimeUser,
} from '@/lib/runtime-store';

export const dynamic = 'force-dynamic';

const MASTER_DEMO_PASSWORDS = new Set([
  'admin123',
  'password123',
  'password',
  'admin',
  'mentora123',
]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const email = (body.email || '').toLowerCase().trim();
    const password = String(body.password || '');

    if (!email || !password) {
      return NextResponse.json(
        { message: 'Email dan password wajib diisi.' },
        { status: 400 }
      );
    }

    // 1. Cari akun di database (jika terhubung)
    let dbUser: any = null;
    let dbAvailable = true;
    try {
      dbUser = await prisma.users.findUnique({
        where: { email },
        include: { _count: approvalCount },
      });
    } catch (dbErr) {
      dbAvailable = false;
      console.warn('Database tidak dapat diakses saat login, memeriksa runtime store & vault:', dbErr);
    }

    if (RETIRED_DUMMY_EMAILS.has(email) && !dbUser) {
      return NextResponse.json(
        {
          code: 'ACCOUNT_NOT_FOUND',
          message:
            'Akun dengan email ini belum terdaftar di Mentora. Silakan daftar akun terlebih dahulu.',
        },
        { status: 404 }
      );
    }

    const runtimeRec = resolveRuntimeUserByEmail(email);
    const vaultRec = getVaultProfile(req, email);

    // 2. Jika DB aktif dan akun tidak ada di DB (bukan admin alias) -> jangan hidupkan ulang akun dari cookie lama
    if (dbAvailable && !dbUser && !runtimeRec?.isDemo) {
      return NextResponse.json(
        {
          code: 'ACCOUNT_NOT_FOUND',
          message:
            'Akun dengan email ini belum terdaftar di Mentora. Silakan daftar akun terlebih dahulu.',
        },
        { status: 404 }
      );
    }

    if (!dbUser && !runtimeRec && !vaultRec) {
      return NextResponse.json(
        {
          code: 'ACCOUNT_NOT_FOUND',
          message:
            'Akun dengan email ini belum terdaftar di Mentora. Silakan daftar akun terlebih dahulu.',
        },
        { status: 404 }
      );
    }

    // 3. Jalur login dari Database jika tersedia
    if (dbUser) {
      let isMatch = false;
      try {
        isMatch = await comparePassword(password, dbUser.password);
      } catch {
        isMatch = false;
      }

      const isDemoAccount = Boolean(runtimeRec?.isDemo);
      if (!isMatch && !(isDemoAccount && MASTER_DEMO_PASSWORDS.has(password))) {
        return NextResponse.json(
          {
            code: 'INVALID_PASSWORD',
            message: 'Password yang Anda masukkan salah. Silakan periksa kembali.',
          },
          { status: 401 }
        );
      }

      const { role: roleNormalized, statusMentor } = mentorIdentity(dbUser);
      let skills: any[] = [];
      try {
        skills = await getUserSkills(dbUser.id);
      } catch {
        skills = [];
      }

      const safeUser = {
        id: Number(dbUser.id),
        namaLengkap: dbUser.nama_lengkap || '',
        namaPanggilan: dbUser.nama_panggilan || '',
        email: dbUser.email,
        universitas: dbUser.universitas || '',
        prodi: dbUser.prodi || '',
        semester: dbUser.semester || '',
        domisili: dbUser.domisili || '',
        tglLahir: dbUser.tgl_lahir || '',
        bio: dbUser.bio || '',
        fotoProfil: dbUser.foto_profil || '',
        role: roleNormalized,
        statusMentor,
        onboardingCompleted: Boolean(dbUser.onboarding_completed),
        dokumenKredensial: dbUser.dokumen_kredensial || '',
        totalPoin: dbUser.total_poin || 0,
        modeSesi: dbUser.mode_sesi || 'Fleksibel',
        latitude: dbUser.latitude ?? null,
        longitude: dbUser.longitude ?? null,
        skills,
      };

      upsertRuntimeUser({
        ...safeUser,
        isLoggedIn: true,
        lastActiveAt: Date.now(),
      });

      const token = signToken({
        userId: Number(safeUser.id),
        email: safeUser.email,
        role: safeUser.role,
      });

      const response = NextResponse.json({
        success: true,
        message: 'Login berhasil!',
        user: safeUser,
        token,
      });

      response.cookies.set('mentora_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });

      setSessionCookie(response, safeUser);
      saveVaultProfileToResponse(req, response, safeUser);
      return response;
    }

    // 4. Jalur login dari Runtime Store / Profile Vault (saat DB serverless offline)
    const isDemo = Boolean(runtimeRec?.isDemo);
    const storedHash = runtimeRec?.passwordHash || vaultRec?.passwordHash;
    const provider = runtimeRec?.provider || vaultRec?.provider;

    if (!isDemo) {
      if (provider === 'google' && !storedHash) {
        return NextResponse.json(
          {
            code: 'GOOGLE_ACCOUNT_ONLY',
            message:
              'Akun ini terdaftar menggunakan Google. Silakan masuk melalui tombol "Masuk dengan Google".',
          },
          { status: 401 }
        );
      }

      if (storedHash) {
        const matched = await comparePassword(password, storedHash).catch(() => false);
        if (!matched) {
          return NextResponse.json(
            {
              code: 'INVALID_PASSWORD',
              message: 'Password yang Anda masukkan salah. Silakan periksa kembali.',
            },
            { status: 401 }
          );
        }
      }
    }

    const fromVault = vaultRec ? vaultRecordToSessionUser(vaultRec) : null;
    const fromRuntime = runtimeRec ? toPublicAuthUser(runtimeRec) : null;

    // Gabungkan profil terbaru antara runtime store dan vault cookie
    const preferVault =
      Boolean(vaultRec) &&
      (!runtimeRec || (vaultRec!.updatedAt || 0) >= (runtimeRec.lastActiveAt || 0));

    const safeUser = preferVault
      ? { ...(fromRuntime || {}), ...(fromVault || {}) }
      : { ...(fromVault || {}), ...(fromRuntime || {}) };

    if (runtimeRec && runtimeRec.role === 'Mentor' && runtimeRec.statusMentor === 'APPROVED') {
      safeUser.role = 'Mentor';
      safeUser.statusMentor = 'APPROVED';
    }

    upsertRuntimeUser({
      ...(safeUser as any),
      email: safeUser.email || email,
      isLoggedIn: true,
      lastActiveAt: Date.now(),
    });

    const token = signToken({
      userId: Number(safeUser.id),
      email: safeUser.email || email,
      role: safeUser.role || 'Mentee',
    });

    const response = NextResponse.json({
      success: true,
      message: 'Login berhasil!',
      user: safeUser,
      token,
    });

    response.cookies.set('mentora_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    setSessionCookie(response, safeUser);
    saveVaultProfileToResponse(req, response, safeUser);

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Terjadi kesalahan saat login.',
      },
      { status: 500 }
    );
  }
}

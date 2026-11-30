import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, signToken } from '@/lib/auth';
import {
  getVaultProfile,
  saveVaultProfileToResponse,
  setSessionCookie,
} from '@/lib/profile-vault';
import {
  deterministicUserId,
  resolveRuntimeUserByEmail,
  upsertRuntimeUser,
} from '@/lib/runtime-store';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { namaLengkap, email, password } = body;

    if (!namaLengkap || !email || !password) {
      return NextResponse.json(
        { message: 'Nama lengkap, email, dan password wajib diisi.' },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { message: 'Format email tidak valid.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { message: 'Password minimal 6 karakter.' },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanName = namaLengkap.trim();
    const panggilan = cleanName.split(/\s+/)[0] || cleanName;

    // 1. Cek duplikasi di DB, Runtime Store, dan Profile Vault
    let dbExisting = null;
    let dbAvailable = true;
    try {
      dbExisting = await prisma.users.findUnique({
        where: { email: cleanEmail },
      });
    } catch (dbErr) {
      dbAvailable = false;
      console.warn('DB unreachable saat cek email register, memakai runtime & vault:', dbErr);
    }

    const runtimeExisting = resolveRuntimeUserByEmail(cleanEmail);
    const vaultExisting = getVaultProfile(req, cleanEmail);

    if (dbExisting || runtimeExisting || vaultExisting) {
      return NextResponse.json(
        {
          code: 'EMAIL_EXISTS',
          message: 'Email sudah terdaftar. Silakan gunakan email lain atau masuk ke akun Anda.',
        },
        { status: 409 }
      );
    }

    const hashedPassword = await hashPassword(password);

    let safeUser: any = null;

    if (dbAvailable) {
      try {
        const newUser = await prisma.users.create({
          data: {
            nama_lengkap: cleanName,
            nama_panggilan: panggilan,
            email: cleanEmail,
            password: hashedPassword,
            role: 'Mentee',
            status_mentor: 'NONE',
            onboarding_completed: false,
            total_poin: 0,
            mode_sesi: 'Fleksibel',
          },
        });

        safeUser = {
          id: Number(newUser.id),
          namaLengkap: newUser.nama_lengkap,
          namaPanggilan: newUser.nama_panggilan || panggilan,
          email: newUser.email,
          universitas: '',
          prodi: '',
          semester: '',
          domisili: '',
          tglLahir: '',
          bio: '',
          fotoProfil: '',
          role: newUser.role,
          statusMentor: newUser.status_mentor,
          onboardingCompleted: Boolean(newUser.onboarding_completed),
          dokumenKredensial: '',
          totalPoin: newUser.total_poin || 0,
          modeSesi: newUser.mode_sesi || 'Fleksibel',
          skills: [],
        };
      } catch (createErr) {
        console.warn('DB create gagal saat registrasi, beralih ke runtime store:', createErr);
      }
    }

    if (!safeUser) {
      safeUser = {
        id: deterministicUserId(cleanEmail),
        namaLengkap: cleanName,
        namaPanggilan: panggilan,
        email: cleanEmail,
        universitas: '',
        prodi: '',
        semester: '',
        domisili: '',
        tglLahir: '',
        bio: '',
        fotoProfil: '',
        role: 'Mentee',
        statusMentor: 'NONE',
        onboardingCompleted: false,
        dokumenKredensial: '',
        totalPoin: 0,
        modeSesi: 'Fleksibel',
        skills: [],
      };
    }

    upsertRuntimeUser({
      ...safeUser,
      passwordHash: hashedPassword,
      provider: 'email',
      isLoggedIn: true,
      lastActiveAt: Date.now(),
    });

    const token = signToken({
      userId: Number(safeUser.id),
      email: safeUser.email,
      role: safeUser.role,
    });

    const response = NextResponse.json(
      {
        success: true,
        message: 'Pendaftaran akun berhasil!',
        user: safeUser,
        token,
      },
      { status: 201 }
    );

    response.cookies.set('mentora_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    setSessionCookie(response, safeUser);
    saveVaultProfileToResponse(req, response, safeUser, {
      passwordHash: hashedPassword,
      provider: 'email',
    });

    return response;
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { message: 'Registrasi gagal. Silakan coba lagi beberapa saat.' },
      { status: 500 }
    );
  }
}

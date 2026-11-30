import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import {
  saveVaultProfileToResponse,
  setSessionCookie,
} from '@/lib/profile-vault';
import { upsertRuntimeUser } from '@/lib/runtime-store';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);

    if (!authUser || !authUser.id) {
      return NextResponse.json(
        { message: 'Tidak terautentikasi.' },
        { status: 401 }
      );
    }

    const body = await req.json();

    const {
      namaLengkap,
      namaPanggilan,
      universitas,
      prodi,
      semester,
      domisili,
      tglLahir,
      bio,
      fotoProfil,
      latitude,
      longitude,
    } = body;

    if (!namaLengkap || !namaLengkap.trim()) {
      return NextResponse.json(
        { message: 'Nama lengkap wajib diisi.' },
        { status: 400 }
      );
    }

    const nullableString = (value: unknown) => {
      if (value === undefined) return undefined;
      if (value === null || value === '') return null;
      return String(value).trim();
    };

    const parsedLat =
      latitude !== undefined && latitude !== null && latitude !== '' && Number.isFinite(Number(latitude))
        ? Number(latitude)
        : (authUser as any).latitude ?? null;
    const parsedLng =
      longitude !== undefined && longitude !== null && longitude !== '' && Number.isFinite(Number(longitude))
        ? Number(longitude)
        : (authUser as any).longitude ?? null;

    let userResult = {
      id: authUser.id.toString(),
      namaLengkap: namaLengkap.trim(),
      namaPanggilan: nullableString(namaPanggilan) ?? authUser.namaPanggilan ?? '',
    };

    try {
      const updatedUser = await prisma.users.update({
        where: {
          id: BigInt(authUser.id),
        },
        data: {
          nama_lengkap: namaLengkap.trim(),
          nama_panggilan: nullableString(namaPanggilan),
          universitas: nullableString(universitas),
          prodi: nullableString(prodi),
          semester: nullableString(semester),
          domisili: nullableString(domisili),
          tgl_lahir: nullableString(tglLahir),
          bio: nullableString(bio),
          foto_profil: nullableString(fotoProfil),
          latitude: parsedLat,
          longitude: parsedLng,
        },
        select: {
          id: true,
          nama_lengkap: true,
          nama_panggilan: true,
        },
      });

      userResult = {
        id: updatedUser.id.toString(),
        namaLengkap: updatedUser.nama_lengkap,
        namaPanggilan: updatedUser.nama_panggilan ?? '',
      };
    } catch (dbErr) {
      console.warn('Database offline during onboarding step 1, using runtime & vault fallback:', dbErr);
    }

    const currentSession = {
      ...authUser,
      id: Number(authUser.id),
      namaLengkap: namaLengkap.trim(),
      namaPanggilan: nullableString(namaPanggilan) ?? authUser.namaPanggilan ?? '',
      universitas: nullableString(universitas) ?? authUser.universitas ?? '',
      prodi: nullableString(prodi) ?? authUser.prodi ?? '',
      semester: nullableString(semester) ?? authUser.semester ?? '',
      domisili: nullableString(domisili) ?? authUser.domisili ?? '',
      tglLahir: nullableString(tglLahir) ?? (authUser as any).tglLahir ?? '',
      bio: nullableString(bio) ?? authUser.bio ?? '',
      fotoProfil:
        fotoProfil && String(fotoProfil).startsWith('data:')
          ? (authUser.fotoProfil || '')
          : (nullableString(fotoProfil) ?? authUser.fotoProfil ?? ''),
      latitude: parsedLat,
      longitude: parsedLng,
      skills: Array.isArray(authUser.skills) ? authUser.skills : [],
    };

    if (currentSession.email) {
      upsertRuntimeUser({
        ...currentSession,
        isLoggedIn: true,
        lastActiveAt: Date.now(),
      });
    }

    const response = NextResponse.json({
      success: true,
      message: 'Data diri berhasil disimpan!',
      user: userResult,
    });

    setSessionCookie(response, currentSession);
    if (currentSession.email) {
      saveVaultProfileToResponse(req, response, currentSession);
    }

    return response;
  } catch (error) {
    console.error('Error saving step 1 data:', error);

    return NextResponse.json(
      { message: 'Gagal menyimpan data diri.' },
      { status: 500 }
    );
  }
}

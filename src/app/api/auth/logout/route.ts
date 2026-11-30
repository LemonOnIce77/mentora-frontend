import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { resolveRuntimeUserByEmail, upsertRuntimeUser } from '@/lib/runtime-store';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (authUser?.email) {
      const existing = resolveRuntimeUserByEmail(authUser.email);
      if (existing) {
        upsertRuntimeUser({
          ...existing,
          isLoggedIn: false,
          lastActiveAt: Date.now(),
        });
      }
    }
  } catch {
    // Tetap lanjutkan penghapusan cookie sesi
  }

  const response = NextResponse.json({
    success: true,
    message: 'Logout berhasil.',
  });

  response.cookies.set('mentora_token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    expires: new Date(0),
  });

  response.cookies.set('mentora_session', '', {
    httpOnly: false,
    path: '/',
    maxAge: 0,
    expires: new Date(0),
  });

  // PENTING: mentora_profile_vault dan mentora_app_vault TIDAK dihapus saat logout
  // agar profil, skill, status onboarding, dan pengajuan mentor tetap tersimpan saat login kembali.
  return response;
}

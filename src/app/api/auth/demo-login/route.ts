import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  // Akun demo non-admin dinonaktifkan agar seluruh pengguna berasal dari registrasi/login asli
  return NextResponse.redirect(new URL('/auth?tab=masuk', req.url));
}

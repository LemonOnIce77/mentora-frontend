import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { requestBackend } from '@/lib/backend-api';

export const dynamic = 'force-dynamic';

function mapSession(session: any, currentUserId: number) {
  const isMentee = Number(session.mentee_id) === currentUserId;
  const partner = isMentee ? session.mentor : session.mentee;
  return {
    id: String(session.id),
    mentorId: Number(session.mentor_id),
    mentorName: session.mentor?.nama_lengkap ?? '',
    mentorPhoto: session.mentor?.foto_profil ?? '',
    partnerId: Number(partner?.id),
    partnerName: partner?.nama_lengkap ?? '',
    skill: session.skill?.nama_skill ?? '',
    tanggalSesi: String(session.tanggal_sesi ?? '').slice(0, 10),
    jamMulai: String(session.jam_mulai ?? '').slice(0, 5),
    jamSelesai: String(session.jam_selesai ?? '').slice(0, 5),
    metode: session.metode ?? 'Online',
    lokasi: session.lokasi ?? '',
    status: session.status ?? 'BOOKED',
    createdAt: session.created_at,
    topik: '',
  };
}

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ message: 'Autentikasi diperlukan.' }, { status: 401 });

    const upstream = await requestBackend(req, '/sessions');
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return NextResponse.json(data, { status: upstream.status });
    return NextResponse.json({ sessions: (data.data ?? []).map((item: any) => mapSession(item, user.id)) });
  } catch (error) {
    console.error('Sessions backend request failed:', error);
    return NextResponse.json({ message: 'Backend tidak dapat dijangkau.' }, { status: 502 });
  }
}

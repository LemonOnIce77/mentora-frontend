import { NextRequest, NextResponse } from 'next/server';
import { requestBackend } from '@/lib/backend-api';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const upstream = await requestBackend(req, '/sessions/book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mentor_id: body.mentorId,
        skill_id: body.skillId,
        tanggal_sesi: body.tanggalSesi,
        jam_mulai: body.jamMulai,
        jam_selesai: body.jamSelesai,
        metode: body.metode,
        lokasi: body.lokasi,
      }),
    });
    const data = await upstream.json().catch(() => ({}));
    return NextResponse.json(data, { status: upstream.status });
  } catch (error) {
    console.error('Book session backend request failed:', error);
    return NextResponse.json({ message: 'Backend tidak dapat dijangkau.' }, { status: 502 });
  }
}

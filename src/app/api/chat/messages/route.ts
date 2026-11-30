import { NextRequest, NextResponse } from 'next/server';
import { requestBackend } from '@/lib/backend-api';

export const dynamic = 'force-dynamic';

function mapMessage(message: any) {
  return {
    id: String(message.id),
    senderId: String(message.pengirim_id),
    content: message.pesan,
    createdAt: message.waktu_kirim,
  };
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const partnerId = searchParams.get('partnerId');
    if (!partnerId) return NextResponse.json({ message: 'partnerId wajib diisi.' }, { status: 400 });
    const upstream = await requestBackend(req, `/chat/messages?partner_id=${encodeURIComponent(partnerId)}`);
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return NextResponse.json(data, { status: upstream.status });
    return NextResponse.json({
      partner: {
        id: Number(data.partner?.id),
        namaLengkap: data.partner?.nama_lengkap ?? '',
        fotoProfil: data.partner?.foto_profil ?? '',
      },
      messages: (data.messages ?? []).map(mapMessage),
    });
  } catch (error) {
    console.error('Chat messages backend request failed:', error);
    return NextResponse.json({ message: 'Backend tidak dapat dijangkau.' }, { status: 502 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const upstream = await requestBackend(req, '/chat/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        penerima_id: body.partnerId,
        pesan: body.content,
        sesi_id: body.sessionId,
      }),
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return NextResponse.json(data, { status: upstream.status });
    return NextResponse.json({ ...data, chatMessage: data.data ? mapMessage(data.data) : undefined }, { status: upstream.status });
  } catch (error) {
    console.error('Send chat message backend request failed:', error);
    return NextResponse.json({ message: 'Backend tidak dapat dijangkau.' }, { status: 502 });
  }
}

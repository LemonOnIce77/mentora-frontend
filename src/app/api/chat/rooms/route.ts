import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { requestBackend } from '@/lib/backend-api';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ message: 'Autentikasi diperlukan.' }, { status: 401 });
    const upstream = await requestBackend(req, '/chat/rooms');
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return NextResponse.json(data, { status: upstream.status });
    const rooms = (data.rooms ?? []).map((room: any) => ({
      partner: {
        id: Number(room.partner?.id),
        namaLengkap: room.partner?.nama_lengkap ?? '',
        fotoProfil: room.partner?.foto_profil ?? '',
      },
      lastMessage: room.last_message ? {
        id: String(room.last_message.id),
        senderId: String(room.last_message.pengirim_id),
        content: room.last_message.pesan,
        createdAt: room.last_message.waktu_kirim,
      } : null,
      unreadCount: Number(room.unread_count ?? 0),
    }));
    return NextResponse.json({ rooms });
  } catch (error) {
    console.error('Chat rooms backend request failed:', error);
    return NextResponse.json({ message: 'Backend tidak dapat dijangkau.' }, { status: 502 });
  }
}

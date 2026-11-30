import { NextRequest, NextResponse } from 'next/server';
import { requestBackend } from '@/lib/backend-api';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const upstream = await requestBackend(req, `/sessions/${encodeURIComponent(params.id)}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const data = await upstream.json().catch(() => ({}));
    return NextResponse.json(data, { status: upstream.status });
  } catch (error) {
    console.error('Cancel session backend request failed:', error);
    return NextResponse.json({ message: 'Backend tidak dapat dijangkau.' }, { status: 502 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import {
  SEED_TESTIMONIALS,
  type TestimonialItem,
} from '@/lib/testimonials-seed';

export const dynamic = 'force-dynamic';

function mapRow(row: {
  id: bigint;
  nama: string;
  peran: string;
  kampus: string | null;
  prodi: string | null;
  nama_mentor: string;
  keahlian: string;
  rating: number;
  ulasan: string;
  hasil: string | null;
  sesi_terverifikasi: boolean;
  created_at: Date;
}): TestimonialItem {
  return {
    id: String(row.id),
    nama: row.nama,
    peran: row.peran === 'Mentor' ? 'Mentor' : 'Mentee',
    kampus: row.kampus || '',
    prodi: row.prodi || '',
    namaMentor: row.nama_mentor || '',
    keahlian: row.keahlian,
    rating: row.rating,
    ulasan: row.ulasan,
    hasil: row.hasil || '',
    tanggal: row.created_at.toISOString(),
    sesiTerverifikasi: Boolean(row.sesi_terverifikasi),
  };
}

export async function GET() {
  try {
    const rows = await prisma.testimonials.findMany({
      orderBy: { created_at: 'desc' },
      take: 100,
    });
    const testimonials = [...rows.map(mapRow), ...SEED_TESTIMONIALS];
    return NextResponse.json(
      { success: true, testimonials },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    console.warn('GET /api/testimonials DB fallback:', error);
    return NextResponse.json(
      { success: true, testimonials: SEED_TESTIMONIALS },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }
}

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req).catch(() => null);

  try {
    const body = await req.json();

    const nama = String(
      body.nama || authUser?.namaLengkap || authUser?.namaPanggilan || '',
    )
      .trim()
      .slice(0, 120);

    const peranRaw = String(body.peran || '').trim();
    const peran: 'Mentee' | 'Mentor' =
      peranRaw === 'Mentor'
        ? 'Mentor'
        : peranRaw === 'Mentee'
          ? 'Mentee'
          : authUser &&
              (authUser.role === 'Mentor' || authUser.statusMentor === 'APPROVED')
            ? 'Mentor'
            : 'Mentee';

    const kampus = String(body.kampus ?? authUser?.universitas ?? '')
      .trim()
      .slice(0, 150);
    const prodi = String(body.prodi ?? authUser?.prodi ?? '')
      .trim()
      .slice(0, 150);
    const namaMentor = String(body.namaMentor || '')
      .trim()
      .slice(0, 120);
    const topik = String(body.topik || '')
      .trim()
      .slice(0, 150);
    const rating = Number(body.rating);
    const ulasan = String(body.ulasan || '')
      .trim()
      .slice(0, 2000);
    const manfaat = String(body.manfaat || '')
      .trim()
      .slice(0, 250);

    if (nama.length < 2) {
      return NextResponse.json(
        { message: 'Nama lengkap minimal 2 karakter.' },
        { status: 400 },
      );
    }
    if (namaMentor.length < 2) {
      return NextResponse.json(
        { message: 'Nama mentor minimal 2 karakter.' },
        { status: 400 },
      );
    }
    if (topik.length < 2) {
      return NextResponse.json(
        { message: 'Topik sesi mentoring minimal 2 karakter.' },
        { status: 400 },
      );
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { message: 'Pilih rating bintang antara 1 sampai 5.' },
        { status: 400 },
      );
    }
    if (ulasan.length < 10) {
      return NextResponse.json(
        { message: 'Ulasan pengalaman minimal 10 karakter.' },
        { status: 400 },
      );
    }

    let sesiTerverifikasi = false;
    if (authUser?.id) {
      try {
        const completed = await prisma.mentoring_sessions.findFirst({
          where: {
            status: 'COMPLETED',
            OR: [
              { mentor_id: BigInt(authUser.id) },
              { mentee_id: BigInt(authUser.id) },
            ],
          },
          select: { id: true },
        });
        sesiTerverifikasi = Boolean(completed);
      } catch {
        sesiTerverifikasi = false;
      }
    }

    const created = await prisma.testimonials.create({
      data: {
        user_id: authUser?.id ? BigInt(authUser.id) : null,
        nama,
        peran,
        kampus: kampus || null,
        prodi: prodi || null,
        nama_mentor: namaMentor,
        keahlian: topik,
        rating,
        ulasan,
        hasil: manfaat || null,
        sesi_terverifikasi: sesiTerverifikasi,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Terima kasih! Ulasanmu berhasil dipublikasikan.',
        testimonial: mapRow(created),
      },
      { status: 201 },
    );
  } catch (error) {
    console.error('POST /api/testimonials error:', error);
    return NextResponse.json(
      { message: 'Gagal menyimpan ulasan. Silakan coba lagi.' },
      { status: 500 },
    );
  }
}

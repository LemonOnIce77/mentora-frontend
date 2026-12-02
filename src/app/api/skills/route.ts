import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const DEFAULT_SKILLS = [
  { id: 1, namaSkill: 'UI/UX Design', kategori: 'Design', deskripsi: 'Mendesain antarmuka dan pengalaman pengguna untuk aplikasi dan web.' },
  { id: 2, namaSkill: 'Figma', kategori: 'Design', deskripsi: 'Prototyping, wireframing, dan visual design menggunakan Figma.' },
  { id: 3, namaSkill: 'Web Development', kategori: 'Tech', deskripsi: 'Pengembangan web modern dengan React, Next.js, dan Node.js.' },
  { id: 4, namaSkill: 'Programming', kategori: 'Tech', deskripsi: 'Dasar algoritma, Python, JavaScript, TypeScript, dan PHP.' },
  { id: 5, namaSkill: 'Data Analysis', kategori: 'Tech', deskripsi: 'Analisis statistik data, SQL, Pandas, dan visualisasi data.' },
  { id: 6, namaSkill: 'Public Speaking', kategori: 'Communication', deskripsi: 'Teknik presentasi dan komunikasi percaya diri di depan publik.' },
  { id: 7, namaSkill: 'English', kategori: 'Language', deskripsi: 'Academic conversation and TOEFL preparation.' },
  { id: 8, namaSkill: 'Design Thinking', kategori: 'Design', deskripsi: 'Metode inovasi berpusat pada empati pengguna.' },
];

export async function GET() {
  try {
    const rows = await prisma.skills.findMany({
      orderBy: { nama_skill: 'asc' },
    });
    if (rows && rows.length > 0) {
      const skills = rows.map((s) => ({
        id: Number(s.id),
        namaSkill: s.nama_skill,
        nama_skill: s.nama_skill,
        kategori: s.kategori || 'General',
        deskripsi: s.deskripsi || '',
      }));
      return NextResponse.json(
        { skills },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }
    return NextResponse.json(
      { skills: DEFAULT_SKILLS },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.warn('GET /api/skills DB fallback:', error);
    return NextResponse.json(
      { skills: DEFAULT_SKILLS },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser || (authUser.role || '').toUpperCase() !== 'ADMIN') {
      return NextResponse.json(
        { message: 'Hanya admin yang dapat menambahkan skill langsung ke katalog resmi. Gunakan fitur Usulkan Skill Baru.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const namaSkill = String(body.namaSkill || '').trim();
    const kategori = String(body.kategori || 'General').trim();
    const deskripsi = String(body.deskripsi || `Keahlian ${namaSkill}`).trim();

    if (!namaSkill) {
      return NextResponse.json({ message: 'Nama skill wajib diisi' }, { status: 400 });
    }

    const created = await prisma.skills.upsert({
      where: { nama_skill: namaSkill },
      update: { kategori, deskripsi },
      create: {
        nama_skill: namaSkill,
        kategori,
        deskripsi,
      },
    });

    return NextResponse.json(
      {
        skill: {
          id: Number(created.id),
          namaSkill: created.nama_skill,
          kategori: created.kategori,
          deskripsi: created.deskripsi || '',
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/skills error:', error);
    return NextResponse.json({ message: 'Gagal menambahkan skill' }, { status: 500 });
  }
}

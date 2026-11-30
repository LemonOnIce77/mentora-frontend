import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SKILL_CATALOG } from '@/lib/skill-catalog';

export const dynamic = 'force-dynamic';

const mergeWithPresets = (databaseSkills: any[] = []) => {
  const byName = new Map<string, { id?: number | string; namaSkill: string; kategori: string; deskripsi?: string }>();

  for (const skill of databaseSkills) {
    const namaSkill = String(skill.namaSkill ?? skill.nama_skill ?? '').trim();
    if (!namaSkill) continue;
    byName.set(namaSkill.toLocaleLowerCase(), {
      id: skill.id?.toString?.() ?? skill.id,
      namaSkill,
      kategori: skill.kategori ?? 'Lainnya',
      deskripsi: skill.deskripsi ?? undefined,
    });
  }

  for (const preset of SKILL_CATALOG) {
    const key = preset.namaSkill.toLocaleLowerCase();
    if (!byName.has(key)) byName.set(key, preset);
  }

  return Array.from(byName.values()).sort((a, b) => a.namaSkill.localeCompare(b.namaSkill, 'id'));
};

export async function GET() {
  try {
    const skills = await prisma.skills.findMany({
      orderBy: { nama_skill: 'asc' },
    });
    return NextResponse.json({ skills: mergeWithPresets(skills) });
  } catch (error) {
    return NextResponse.json({ skills: mergeWithPresets() });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { namaSkill, kategori, deskripsi } = body;

    if (typeof namaSkill !== 'string' || !namaSkill.trim()) {
      return NextResponse.json({ message: 'Nama skill wajib diisi' }, { status: 400 });
    }

    const normalizedName = namaSkill.trim();

    try {
      const skill = await prisma.skills.upsert({
        where: { nama_skill: normalizedName },
        update: {},
        create: {
          nama_skill: normalizedName,
          kategori: kategori || 'General',
          deskripsi: deskripsi || `Keahlian ${normalizedName}`,
        },
      });

      return NextResponse.json({ skill }, { status: 201 });
    } catch (dbError) {
      return NextResponse.json({
        skill: {
          id: Math.floor(Date.now() / 1000),
          namaSkill: normalizedName,
          kategori: kategori || 'General',
        },
      }, { status: 201 });
    }
  } catch (error) {
    return NextResponse.json({ message: 'Gagal menambahkan skill' }, { status: 500 });
  }
}

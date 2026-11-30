import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { extractSkillNames } from '@/lib/profile-vault';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);

    if (!authUser?.id) {
      return NextResponse.json(
        { message: 'Tidak terautentikasi.' },
        { status: 401 }
      );
    }

    try {
      const userSkills = await prisma.user_skills.findMany({
        where: {
          user_id: BigInt(authUser.id),
        },
        include: {
          skills: true,
        },
      });

      const skillsToLearn = userSkills
        .filter((item) => item.type === 'learn')
        .map((item) => ({
          id: item.id.toString(),
          namaSkill: item.skills.nama_skill,
          type: item.type,
          level: item.level,
        }));

      const skillsPossessed = userSkills
        .filter((item) => item.type === 'teach')
        .map((item) => ({
          id: item.id.toString(),
          namaSkill: item.skills.nama_skill,
          type: item.type,
          level: item.level,
        }));

      return NextResponse.json(
        {
          success: true,
          skillsToLearn,
          skillsPossessed,
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    } catch (dbErr) {
      console.warn('DB unreachable saat GET /api/profile/skills, memakai skill sesi/vault:', dbErr);
      const { learn, teach } = extractSkillNames(authUser.skills);
      return NextResponse.json(
        {
          success: true,
          skillsToLearn: learn.map((namaSkill, idx) => ({
            id: String(100 + idx),
            namaSkill,
            type: 'learn',
            level: 'pemula',
          })),
          skillsPossessed: teach.map((namaSkill, idx) => ({
            id: String(200 + idx),
            namaSkill,
            type: 'teach',
            level: 'menengah',
          })),
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }
  } catch (error) {
    console.error('GET USER SKILLS ERROR:', error);

    return NextResponse.json(
      { message: 'Gagal mengambil data keahlian.' },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getAuthUser, getUserSkills } from '@/lib/auth';
import {
  buildFormattedSkills,
  saveVaultProfileToResponse,
  setSessionCookie,
} from '@/lib/profile-vault';
import { upsertRuntimeUser } from '@/lib/runtime-store';

export const dynamic = 'force-dynamic';

type SkillType = NonNullable<Prisma.user_skillsCreateInput['type']>;
type SkillLevel = NonNullable<Prisma.user_skillsCreateInput['level']>;

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);

    if (!authUser || !authUser.id) {
      return NextResponse.json(
        { message: 'Tidak terautentikasi.' },
        { status: 401 }
      );
    }

    const body = await req.json();

    const {
      skillsToLearn = [],
      skillsPossessed = [],
      modeSesi = 'Fleksibel',
    } = body;

    if (!Array.isArray(skillsToLearn) || !Array.isArray(skillsPossessed)) {
      return NextResponse.json(
        { message: 'Format data keahlian tidak valid.' },
        { status: 400 }
      );
    }

    const validModes = ['Online', 'Offline', 'Fleksibel'];
    if (!validModes.includes(modeSesi)) {
      return NextResponse.json(
        { message: 'Mode sesi tidak valid.' },
        { status: 400 }
      );
    }

    const userId = BigInt(authUser.id);

    const normalizeSkills = (skills: unknown[]): string[] => {
      return Array.from(
        new Set(
          skills
            .filter((skill): skill is string => typeof skill === 'string')
            .map((skill) => skill.trim())
            .filter((skill) => skill.length > 0)
        )
      );
    };

    const learnSkills = normalizeSkills(skillsToLearn);
    const possessedSkills = normalizeSkills(skillsPossessed);
    const isVerifiedMentor =
      (authUser.role || '').toLowerCase() === 'mentor' ||
      authUser.statusMentor === 'APPROVED';

    if (!learnSkills.length && !(isVerifiedMentor && possessedSkills.length > 0) && !(authUser.onboardingCompleted && possessedSkills.length > 0)) {
      return NextResponse.json(
        { message: 'Pilih minimal satu skill yang ingin dipelajari.' },
        { status: 422 }
      );
    }

    const now = new Date();
    await prisma.$transaction(async (tx: any) => {
      await tx.user_skills.deleteMany({
        where: { user_id: userId },
      });

      const officialSkills = await tx.skills.findMany();
      const skillByLower = new Map<string, any>();
      for (const s of officialSkills) {
        skillByLower.set(String(s.nama_skill).trim().toLowerCase(), s);
      }

      const saveSkills = async (
        skillNames: string[],
        skillType: SkillType,
        level: SkillLevel
      ) => {
        const insertedIds = new Set<string>();
        for (const name of skillNames) {
          let skill = skillByLower.get(name.trim().toLowerCase());
          if (!skill) {
            skill = await tx.skills.upsert({
              where: { nama_skill: name.trim() },
              update: {},
              create: {
                nama_skill: name.trim(),
                kategori: 'Umum',
                deskripsi: `Keahlian ${name.trim()}`,
                created_at: now,
                updated_at: now,
              },
            });
            skillByLower.set(name.trim().toLowerCase(), skill);
          }
          const sid = String(skill.id);
          if (insertedIds.has(sid)) continue;
          insertedIds.add(sid);
          await tx.user_skills.create({
            data: {
              user_id: userId,
              skill_id: skill.id,
              type: skillType,
              level: level,
              created_at: now,
              updated_at: now,
            },
          });
        }
      };

      await saveSkills(learnSkills, 'learn', 'pemula');
      await saveSkills(possessedSkills, 'teach', 'menengah');

      await tx.users.update({
        where: { id: userId },
        data: {
          mode_sesi: modeSesi,
          onboarding_completed: true,
          updated_at: now,
        },
      });
    });

    const dbSkills = await getUserSkills(userId).catch(() =>
      buildFormattedSkills(learnSkills, possessedSkills),
    );
    const formattedSkills =
      dbSkills.length > 0 ? dbSkills : buildFormattedSkills(learnSkills, possessedSkills);

    const currentSession = {
      ...authUser,
      id: Number(authUser.id),
      modeSesi,
      onboardingCompleted: true,
      skills: formattedSkills,
    };

    if (currentSession.email) {
      upsertRuntimeUser({
        ...currentSession,
        isLoggedIn: true,
        lastActiveAt: Date.now(),
      });
    }

    const response = NextResponse.json({
      success: true,
      message: 'Minat dan keahlian berhasil disimpan!',
      skills: formattedSkills,
    });

    setSessionCookie(response, currentSession);
    if (currentSession.email) {
      saveVaultProfileToResponse(req, response, currentSession);
    }

    return response;
  } catch (error) {
    console.error('Error in step 2 onboarding:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Gagal menyimpan minat dan keahlian.',
      },
      { status: 500 }
    );
  }
}

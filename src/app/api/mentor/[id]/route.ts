import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { DEFAULT_COMMUNITY_MENTORS } from '@/lib/community-mentors';
import { resolveRuntimeUserById } from '@/lib/runtime-store';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id, 10);
  if (isNaN(id)) {
    return NextResponse.json({ message: 'ID mentor tidak valid.' }, { status: 400 });
  }

  const requester = await getAuthUser(req).catch(() => null);
  const isSelf = Boolean(requester && Number(requester.id) === id);
  const isAdmin = Boolean(requester && (requester.role || '').toUpperCase() === 'ADMIN');

  try {
    const user = await prisma.users.findUnique({
      where: { id: BigInt(id) },
      include: {
        user_skills: {
          include: { skills: true },
        },
        mentor_applications_mentor_applications_user_idTousers: {
          orderBy: { created_at: 'desc' },
          take: 5,
        },
      },
    });

    if (user) {
      const isVerified =
        user.status_mentor === 'APPROVED' ||
        (user.role || '').toLowerCase() === 'mentor';

      if (isVerified || isSelf || isAdmin) {
        const teachSkills = (user.user_skills || []).filter(
          (us) => String(us.type).toLowerCase() === 'teach'
        );
        const skillsSource = teachSkills.length > 0 ? teachSkills : user.user_skills || [];

        const skills = skillsSource.map((us) => ({
          id: Number(us.id),
          tipe: String(us.type).toUpperCase(),
          level: us.level,
          skill: {
            id: Number(us.skills.id),
            namaSkill: us.skills.nama_skill,
            kategori: us.skills.kategori || 'Umum',
          },
        }));

        const apps = user.mentor_applications_mentor_applications_user_idTousers || [];
        const latestApp = apps.find((a) => a.status === 'APPROVED') || apps[0] || null;

        let reviews: Array<{
          id: number;
          sessionId: string;
          menteeName: string;
          skill: string;
          rating: number;
          comment: string;
          createdAt: string;
        }> = [];
        let completedSessionsCount = 0;
        let certificates: Array<{
          id: string;
          skillFocus: string;
          certificateTitle: string;
          certificateNumber: string;
          totalSessionsCompleted: number;
          reviewedAt: string | null;
        }> = [];

        try {
          const [revRows, completedCount, certRows] = await Promise.all([
            prisma.mentor_reviews.findMany({
              where: { mentor_id: user.id },
              orderBy: { created_at: 'desc' },
            }),
            prisma.mentoring_sessions.count({
              where: { mentor_id: user.id, status: 'COMPLETED' },
            }),
            prisma.certificate_requests.findMany({
              where: { user_id: user.id, status: 'APPROVED' },
              orderBy: { reviewed_at: 'desc' },
            }),
          ]);
          reviews = revRows.map((r) => ({
            id: Number(r.id),
            sessionId: r.session_id,
            menteeName: r.mentee_name,
            skill: r.skill,
            rating: r.rating,
            comment: r.comment || '',
            createdAt: r.created_at.toISOString(),
          }));
          completedSessionsCount = completedCount;
          certificates = certRows.map((c) => ({
            id: c.id,
            skillFocus: c.skill_focus,
            certificateTitle: c.certificate_title,
            certificateNumber: c.certificate_number || c.id,
            totalSessionsCompleted: c.total_sessions_completed,
            reviewedAt: c.reviewed_at ? c.reviewed_at.toISOString() : c.requested_at.toISOString(),
          }));
        } catch {
          // ignore secondary stats error
        }

        const reviewCount = reviews.length;
        const averageRating =
          reviewCount > 0
            ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1))
            : 0;

        const mentor = {
          id: Number(user.id),
          namaLengkap: user.nama_lengkap,
          namaPanggilan: user.nama_panggilan || '',
          email: user.email,
          universitas: user.universitas || '',
          prodi: user.prodi || '',
          semester: user.semester || '',
          domisili: user.domisili || '',
          bio: user.bio || '',
          pengalamanMengajar:
            (typeof user.pengalaman_mengajar === 'string' && user.pengalaman_mengajar.trim()) ||
            latestApp?.alasan_mengajar ||
            '',
          tahunPengalaman: latestApp?.tahun_pengalaman || 1,
          tautanPortofolio: latestApp?.tautan_portofolio || '',
          fotoProfil: user.foto_profil || '',
          totalPoin: user.total_poin,
          modeSesi: user.mode_sesi,
          role: isVerified ? 'Mentor' : user.role,
          statusMentor: isVerified ? 'APPROVED' : user.status_mentor,
          completedSessionsCount,
          averageRating,
          reviewCount,
          reviews,
          certificates,
          skills,
        };

        return NextResponse.json(
          { success: true, mentor },
          { headers: { 'Cache-Control': 'no-store' } }
        );
      }
    }
  } catch (error) {
    console.warn('Profil mentor DB lookup fallback:', error);
  }

  // Fallback 1: Jika pengguna sedang melihat profil mentor miliknya sendiri
  if (
    isSelf &&
    requester &&
    (requester.statusMentor === 'APPROVED' ||
      (requester.role || '').toLowerCase() === 'mentor')
  ) {
    return NextResponse.json(
      {
        success: true,
        mentor: {
          id: Number(requester.id),
          namaLengkap: requester.namaLengkap || '',
          namaPanggilan: requester.namaPanggilan || '',
          email: requester.email || '',
          universitas: requester.universitas || '',
          prodi: requester.prodi || '',
          semester: requester.semester || '',
          domisili: requester.domisili || '',
          bio: requester.bio || '',
          pengalamanMengajar: (requester as any).pengalamanMengajar || '',
          fotoProfil: requester.fotoProfil || '',
          totalPoin: Number(requester.totalPoin || 0),
          modeSesi: requester.modeSesi || 'Fleksibel',
          role: 'Mentor',
          statusMentor: 'APPROVED',
          skills: Array.isArray(requester.skills) ? requester.skills : [],
        },
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  // Fallback 2: Runtime store atau direktori mentor komunitas bawaan
  const runtimeUser = resolveRuntimeUserById(id);
  if (
    runtimeUser &&
    (runtimeUser.statusMentor === 'APPROVED' ||
      runtimeUser.role === 'Mentor' ||
      isSelf ||
      isAdmin)
  ) {
    return NextResponse.json(
      {
        success: true,
        mentor: {
          id: Number(runtimeUser.id),
          namaLengkap: runtimeUser.namaLengkap,
          namaPanggilan: runtimeUser.namaPanggilan || '',
          email: runtimeUser.email,
          universitas: runtimeUser.universitas || '',
          prodi: runtimeUser.prodi || '',
          semester: runtimeUser.semester || '',
          domisili: runtimeUser.domisili || '',
          bio: runtimeUser.bio || '',
          fotoProfil: runtimeUser.fotoProfil || '',
          totalPoin: runtimeUser.totalPoin || 0,
          modeSesi: runtimeUser.modeSesi || 'Fleksibel',
          role: 'Mentor',
          statusMentor: 'APPROVED',
          skills: (runtimeUser.skills || []).map((s) => ({
            id: s.id,
            tipe: s.tipe,
            level: s.level,
            skill: s.skill,
          })),
        },
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const community = DEFAULT_COMMUNITY_MENTORS.find((m) => Number(m.id) === id);
  if (community) {
    return NextResponse.json(
      { success: true, mentor: community },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json({ message: 'Mentor tidak ditemukan.' }, { status: 404 });
}

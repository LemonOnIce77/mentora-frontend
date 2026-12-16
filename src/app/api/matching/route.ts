import { NextRequest, NextResponse } from 'next/server';
import { approvalCount, mentorIdentity } from '@/lib/mentor-eligibility';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = (n: number) => (n * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) {
      return NextResponse.json({ message: 'Autentikasi diperlukan.' }, { status: 401 });
    }
    if ((authUser.role || '').toUpperCase() === 'ADMIN') {
      return NextResponse.json(
        { message: 'Fitur Cari Partner tidak digunakan oleh akun administrator.' },
        { status: 403 }
      );
    }
    const isVerifiedMentorAccount =
      (authUser.role || '').toLowerCase() === 'mentor' ||
      authUser.statusMentor === 'APPROVED';
    if (!isVerifiedMentorAccount) {
      return NextResponse.json(
        { message: 'Fitur Cari Partner khusus untuk akun Mentor terverifikasi.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const radiusParam = searchParams.get('radius');
    const radius = radiusParam ? parseFloat(radiusParam) : null;
    const sort = searchParams.get('sort') || 'score';

    const p = prisma as any;
    const currentUserId = BigInt(authUser.id);

    // Ambil skills milik pengguna yang sedang login
    let userSkills: any[] = [];
    try {
      userSkills = await (p.user_skills || p.userSkill)?.findMany({
        where: { user_id: currentUserId },
        include: { skills: true },
      }) || [];
    } catch {
      userSkills = [];
    }

    let taughtSkills = userSkills
      .filter((s: any) => s.type?.toLowerCase() === 'teach' || s.tipe?.toLowerCase() === 'teach')
      .map((s: any) => s.skills?.nama_skill || s.skill?.namaSkill || s.skill?.nama_skill || '')
      .filter(Boolean);

    let learnSkills = userSkills
      .filter((s: any) => s.type?.toLowerCase() === 'learn' || s.tipe?.toLowerCase() === 'learn')
      .map((s: any) => s.skills?.nama_skill || s.skill?.namaSkill || s.skill?.nama_skill || '')
      .filter(Boolean);

    // Fallback ke authUser.skills jika data database kosong (cloud serverless / session fallback)
    if (taughtSkills.length === 0 && learnSkills.length === 0 && Array.isArray((authUser as any).skills)) {
      const authSkills = (authUser as any).skills;
      taughtSkills = authSkills
        .filter((s: any) => String(s.tipe || s.type).toLowerCase() === 'teach')
        .map((s: any) => s.skill?.namaSkill || s.skills?.nama_skill || s.namaSkill || '')
        .filter(Boolean);
      learnSkills = authSkills
        .filter((s: any) => String(s.tipe || s.type).toLowerCase() === 'learn')
        .map((s: any) => s.skill?.namaSkill || s.skills?.nama_skill || s.namaSkill || '')
        .filter(Boolean);
    }

    const missingSkills = taughtSkills.length === 0 && learnSkills.length === 0;

    // Ambil daftar kandidat pengguna nyata yang profil & skill-nya sudah lengkap (tanpa Admin, tanpa akun dummy, tanpa akun yang belum onboarding)
    let candidates: any[] = [];
    try {
      const rawCandidates = await (p.users || p.user)?.findMany({
        where: {
          id: { not: currentUserId },
          role: { notIn: ['Admin', 'ADMIN'] },
          onboarding_completed: true,
          user_skills: { some: {} },
        },
        include: {
          _count: approvalCount,
          user_skills: {
            include: { skills: true },
          },
        },
      }) || [];

      candidates = rawCandidates.filter((cand: any) => {
        const hasName = Boolean(String(cand.nama_lengkap || '').trim());
        const hasUni = Boolean(String(cand.universitas || '').trim());
        const hasProdi = Boolean(String(cand.prodi || '').trim());
        const hasDomisili = Boolean(String(cand.domisili || '').trim());
        const hasSkills = Array.isArray(cand.user_skills) && cand.user_skills.length > 0;
        return Boolean(cand.onboarding_completed) && hasName && hasUni && hasProdi && hasDomisili && hasSkills;
      });
    } catch {
      candidates = [];
    }

    const userLat = Number((authUser as any).latitude ?? -6.9740);
    const userLng = Number((authUser as any).longitude ?? 107.6303);

    const matches = candidates.map((cand: any, idx: number) => {
      const cSkills = cand.user_skills || [];
      const cTeach = cSkills
        .filter((s: any) => s.type?.toLowerCase() === 'teach' || s.tipe?.toLowerCase() === 'teach')
        .map((s: any) => s.skills?.nama_skill || s.skill?.namaSkill || s.skill?.nama_skill || '')
        .filter(Boolean);

      const cLearn = cSkills
        .filter((s: any) => s.type?.toLowerCase() === 'learn' || s.tipe?.toLowerCase() === 'learn')
        .map((s: any) => s.skills?.nama_skill || s.skill?.namaSkill || s.skill?.nama_skill || '')
        .filter(Boolean);

      // Two-way matching calculation
      const theyTeachMe = cTeach.filter((ts: string) =>
        learnSkills.some((ls: string) => ls.toLowerCase() === ts.toLowerCase())
      );
      const iTeachThem = taughtSkills.filter((myTs: string) =>
        cLearn.some((cls: string) => cls.toLowerCase() === myTs.toLowerCase())
      );

      const isTwoWay = theyTeachMe.length > 0 && iTeachThem.length > 0;
      let score = missingSkills
        ? 50
        : isTwoWay
          ? 75 + Math.min(20, (theyTeachMe.length + iTeachThem.length) * 5)
          : 50 + Math.min(25, Math.max(theyTeachMe.length, iTeachThem.length) * 8);

      const identity = mentorIdentity(cand);
      const isVerified = identity.statusMentor === 'APPROVED';
      if (isVerified) score = Math.min(99, score + 5);

      const candLat = Number(cand.latitude ?? userLat + (idx + 1) * 0.003);
      const candLng = Number(cand.longitude ?? userLng + (idx + 1) * 0.002);
      const dist = haversine(userLat, userLng, candLat, candLng);

      const prioritizeMatches = (all: string[], matched: string[]) => {
        const matchedLower = new Set(matched.map((item) => item.toLowerCase()));
        return [
          ...matched,
          ...all.filter((item) => !matchedLower.has(item.toLowerCase())),
        ];
      };

      return {
        id: String(cand.id),
        namaLengkap: cand.nama_lengkap || cand.namaLengkap || 'Mahasiswa',
        namaPanggilan: cand.nama_panggilan || cand.namaPanggilan,
        universitas: cand.universitas || 'Universitas belum diatur',
        prodi: cand.prodi || 'Program studi belum diatur',
        domisili: cand.domisili || 'Lokasi belum diatur',
        fotoProfil: cand.foto_profil || cand.fotoProfil,
        role: isVerified ? 'Mentor' : 'Mentee',
        isVerifiedMentor: isVerified,
        matchScore: score,
        isTwoWay,
        latitude: candLat,
        longitude: candLng,
        distanceKm: dist,
        modeSesi: cand.mode_sesi || cand.modeSesi || 'Fleksibel',
        skillsDitawarkan: prioritizeMatches(cTeach, theyTeachMe),
        skillsDibutuhkan: prioritizeMatches(cLearn, iTeachThem),
      };
    });

    let filteredMatches = matches;
    if (radius !== null && !isNaN(radius)) {
      filteredMatches = filteredMatches.filter((m: any) => m.distanceKm <= radius);
    }

    if (sort === 'distance') {
      filteredMatches.sort((a: any, b: any) => a.distanceKm - b.distanceKm);
    } else {
      filteredMatches.sort((a: any, b: any) => b.matchScore - a.matchScore);
    }

    return NextResponse.json({
      success: true,
      missing_skills: missingSkills,
      total: filteredMatches.length,
      matches: filteredMatches,
    });
  } catch (error) {
    console.error('Gagal memuat rekomendasi:', error);
    return NextResponse.json({ message: 'Gagal memuat rekomendasi.' }, { status: 500 });
  }
}

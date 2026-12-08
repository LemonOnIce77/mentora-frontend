import { NextRequest, NextResponse } from 'next/server';
import { verifiedMentor } from '@/lib/mentor-eligibility';
import { prisma } from '@/lib/prisma';
import {
  DEFAULT_COMMUNITY_MENTORS,
  extractCityName,
  haversineKm,
  resolveCoordinates,
} from '@/lib/community-mentors';
import { getRuntimeStore } from '@/lib/runtime-store';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const skillQuery = searchParams.get('skill');
  const searchQuery = searchParams.get('q');
  const cityQuery = searchParams.get('city');
  const latParam = searchParams.get('lat');
  const lngParam = searchParams.get('lng');
  const radiusParam = searchParams.get('radius');
  const sortParam = searchParams.get('sort') || 'poin';

  const userLat = latParam !== null && latParam !== '' ? Number(latParam) : null;
  const userLng = lngParam !== null && lngParam !== '' ? Number(lngParam) : null;
  const radius = radiusParam !== null && radiusParam !== '' ? Number(radiusParam) : null;
  const hasGeo =
    userLat !== null &&
    userLng !== null &&
    Number.isFinite(userLat) &&
    Number.isFinite(userLng);

  const getRuntimeVerifiedMentors = () => {
    const store = getRuntimeStore();
    return Array.from(store.users.values())
      .filter(
        (u) =>
          (u.role === 'Mentor' || u.statusMentor === 'APPROVED') &&
          !DEFAULT_COMMUNITY_MENTORS.some((cm) => cm.id === u.id)
      )
      .map((u) => ({
        id: Number(u.id),
        namaLengkap: u.namaLengkap,
        namaPanggilan: u.namaPanggilan || u.namaLengkap.split(' ')[0] || 'Mentor',
        email: u.email,
        universitas: u.universitas || 'Universitas Mentora',
        prodi: u.prodi || '-',
        semester: u.semester || '-',
        domisili: u.domisili || 'Bandung, Jawa Barat',
        latitude: u.latitude ?? null,
        longitude: u.longitude ?? null,
        bio: u.bio || 'Mentor terverifikasi komunitas Mentora.',
        fotoProfil: u.fotoProfil || '',
        role: 'Mentor',
        statusMentor: 'APPROVED',
        totalPoin: u.totalPoin || 0,
        modeSesi: u.modeSesi || 'Fleksibel',
        skills: (u.skills || [])
          .filter((s) => s.tipe === 'TEACH')
          .map((s) => ({ id: s.id, skill: s.skill })),
      }));
  };

  const enrichAndFilter = (list: any[]) => {
    let items = list.map((m, idx) => {
      const coords = resolveCoordinates(m.domisili, m.latitude, m.longitude, Number(m.id) || idx);
      const city = m.city || extractCityName(m.domisili);
      const distanceKm = hasGeo
        ? haversineKm(userLat as number, userLng as number, coords.latitude, coords.longitude)
        : undefined;
      return {
        ...m,
        city,
        latitude: coords.latitude,
        longitude: coords.longitude,
        distanceKm,
      };
    });

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      items = items.filter((m) =>
        [m.namaLengkap, m.namaPanggilan, m.universitas, m.prodi, m.domisili, m.city].some((v) =>
          String(v || '').toLowerCase().includes(q)
        )
      );
    }

    if (skillQuery) {
      const sq = skillQuery.toLowerCase();
      items = items.filter((m) =>
        (m.skills || []).some((s: any) =>
          String(s.skill?.namaSkill || s.namaSkill || '').toLowerCase().includes(sq)
        )
      );
    }

    if (cityQuery && cityQuery.toLowerCase() !== 'semua') {
      const cq = cityQuery.toLowerCase();
      items = items.filter(
        (m) =>
          String(m.city || '').toLowerCase() === cq ||
          String(m.domisili || '').toLowerCase().includes(cq)
      );
    }

    if (hasGeo && radius !== null && Number.isFinite(radius) && radius > 0) {
      items = items.filter((m) => typeof m.distanceKm === 'number' && m.distanceKm <= radius);
    }

    if (sortParam === 'distance' && hasGeo) {
      items.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
    } else if (sortParam === 'poin') {
      items.sort((a, b) => (b.totalPoin ?? 0) - (a.totalPoin ?? 0));
    }

    return items;
  };

  try {
    const mentors = await prisma.users.findMany({
      where: {
        ...verifiedMentor,
      },
      select: {
        id: true,
        nama_lengkap: true,
        nama_panggilan: true,
        email: true,
        universitas: true,
        prodi: true,
        semester: true,
        domisili: true,
        latitude: true,
        longitude: true,
        bio: true,
        pengalaman_mengajar: true,
        foto_profil: true,
        role: true,
        status_mentor: true,
        total_poin: true,
        mode_sesi: true,
        user_skills: {
          where: { type: 'teach' },
          include: { skills: true },
        },
        mentor_applications_mentor_applications_user_idTousers: {
          orderBy: { created_at: 'desc' },
          take: 3,
          select: {
            status: true,
            alasan_mengajar: true,
            tahun_pengalaman: true,
            tautan_portofolio: true,
          },
        },
      },
      orderBy: { total_poin: 'desc' },
    });

    const mentorIds = mentors.map((m) => m.id);
    const reviewStats = new Map<string, { sum: number; count: number }>();
    const completedStats = new Map<string, number>();

    if (mentorIds.length > 0) {
      try {
        const [revRows, compRows] = await Promise.all([
          prisma.mentor_reviews.findMany({
            where: { mentor_id: { in: mentorIds } },
            select: { mentor_id: true, rating: true },
          }),
          prisma.mentoring_sessions.findMany({
            where: { mentor_id: { in: mentorIds }, status: 'COMPLETED' },
            select: { mentor_id: true },
          }),
        ]);
        for (const r of revRows) {
          const k = String(r.mentor_id);
          const cur = reviewStats.get(k) || { sum: 0, count: 0 };
          cur.sum += r.rating;
          cur.count += 1;
          reviewStats.set(k, cur);
        }
        for (const c of compRows) {
          const k = String(c.mentor_id);
          completedStats.set(k, (completedStats.get(k) || 0) + 1);
        }
      } catch {
        // ignore secondary stats failure
      }
    }

    let mappedMentors: any[] = mentors.map((m) => {
      const apps = m.mentor_applications_mentor_applications_user_idTousers || [];
      const latestApp = apps.find((a) => a.status === 'APPROVED') || apps[0] || null;
      const rev = reviewStats.get(String(m.id));
      const reviewCount = rev ? rev.count : 0;
      const averageRating =
        reviewCount > 0 ? Number((rev!.sum / reviewCount).toFixed(1)) : 0;

      return {
        id: Number(m.id),
        namaLengkap: m.nama_lengkap,
        namaPanggilan: m.nama_panggilan ?? '',
        email: m.email,
        universitas: m.universitas ?? '',
        prodi: m.prodi ?? '',
        semester: m.semester ?? '',
        domisili: m.domisili ?? '',
        latitude: m.latitude,
        longitude: m.longitude,
        bio: m.bio ?? '',
        pengalamanMengajar:
          (typeof m.pengalaman_mengajar === 'string' && m.pengalaman_mengajar.trim()) ||
          latestApp?.alasan_mengajar ||
          '',
        tahunPengalaman: latestApp?.tahun_pengalaman ?? 1,
        tautanPortofolio: latestApp?.tautan_portofolio ?? '',
        completedSessionsCount: completedStats.get(String(m.id)) || 0,
        averageRating,
        reviewCount,
        fotoProfil: m.foto_profil ?? '',
        role: m.role,
        statusMentor: m.status_mentor,
        totalPoin: m.total_poin,
        modeSesi: m.mode_sesi,
        skills: m.user_skills.map((us) => ({
          id: Number(us.id),
          skill: {
            id: Number(us.skills.id),
            namaSkill: us.skills.nama_skill,
            kategori: us.skills.kategori,
          },
        })),
      };
    });

    return NextResponse.json(
      { mentors: enrichAndFilter(mappedMentors) },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.warn('DB offline saat memuat mentor:', error);
    const fallbackList = getRuntimeVerifiedMentors();
    return NextResponse.json(
      { mentors: enrichAndFilter(fallbackList) },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

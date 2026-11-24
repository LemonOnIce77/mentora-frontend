import { NextRequest, NextResponse } from 'next/server';
import { verifiedMentor } from '@/lib/mentor-eligibility';
import { prisma } from '@/lib/prisma';
import {
  DEFAULT_COMMUNITY_MENTORS,
  extractCityName,
  haversineKm,
  resolveCoordinates,
} from '@/lib/community-mentors';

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
        universitas: true,
        prodi: true,
        semester: true,
        domisili: true,
        latitude: true,
        longitude: true,
        bio: true,
        foto_profil: true,
        role: true,
        status_mentor: true,
        total_poin: true,
        mode_sesi: true,
        user_skills: {
          where: { type: 'teach' },
          include: { skills: true },
        },
      },
      orderBy: { total_poin: 'desc' },
    });

    let mappedMentors: any[] = mentors.map((m) => ({
      id: Number(m.id),
      namaLengkap: m.nama_lengkap,
      namaPanggilan: m.nama_panggilan ?? '',
      universitas: m.universitas ?? '',
      prodi: m.prodi ?? '',
      semester: m.semester ?? '',
      domisili: m.domisili ?? '',
      latitude: m.latitude,
      longitude: m.longitude,
      bio: m.bio ?? '',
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
    }));

    if (mappedMentors.length < 3) {
      mappedMentors = [
        ...mappedMentors,
        ...DEFAULT_COMMUNITY_MENTORS.filter(
          (cm) => !mappedMentors.some((m) => m.id === cm.id)
        ),
      ];
    }

    return NextResponse.json({ mentors: enrichAndFilter(mappedMentors) });
  } catch (error) {
    console.warn('DB offline saat memuat mentor, memakai data cadangan komunitas:', error);
    return NextResponse.json({ mentors: enrichAndFilter(DEFAULT_COMMUNITY_MENTORS) });
  }
}

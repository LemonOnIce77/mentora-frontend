import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function mapRequest(row: {
  id: bigint;
  nama_skill: string;
  kategori: string;
  target_type: string;
  alasan: string | null;
  requested_by_id: bigint;
  requested_by_name: string;
  status: string;
  admin_note: string | null;
  created_at: Date;
  reviewed_at: Date | null;
}) {
  return {
    id: Number(row.id),
    namaSkill: row.nama_skill,
    kategori: row.kategori,
    targetType: row.target_type === 'teach' ? 'teach' : 'learn',
    alasan: row.alasan || '',
    requestedById: Number(row.requested_by_id),
    requestedByName: row.requested_by_name,
    status: row.status,
    adminNote: row.admin_note || '',
    createdAt: row.created_at.toISOString(),
    reviewedAt: row.reviewed_at ? row.reviewed_at.toISOString() : null,
  };
}

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Autentikasi diperlukan.' }, { status: 401 });
  }
  const isAdmin = (user.role || '').toUpperCase() === 'ADMIN';

  try {
    const rows = await prisma.skill_requests.findMany({
      where: isAdmin ? undefined : { requested_by_id: BigInt(user.id) },
      orderBy: { created_at: 'desc' },
    });
    return NextResponse.json(
      { requests: rows.map(mapRequest) },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('GET /api/skills/request error:', error);
    return NextResponse.json({ requests: [] }, { headers: { 'Cache-Control': 'no-store' } });
  }
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Autentikasi diperlukan.' }, { status: 401 });
  }
  if ((user.role || '').toUpperCase() === 'ADMIN') {
    return NextResponse.json(
      { message: 'Admin dapat menambahkan skill langsung melalui katalog master skill.' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const namaSkill = String(body.namaSkill || '').trim();
    const kategori = String(body.kategori || 'General').trim() || 'General';
    const targetType = String(body.targetType || 'learn').toLowerCase() === 'teach' ? 'teach' : 'learn';
    const alasan = String(body.alasan || '').trim();

    if (!namaSkill || namaSkill.length < 2 || namaSkill.length > 60) {
      return NextResponse.json(
        { message: 'Nama skill harus antara 2 sampai 60 karakter.' },
        { status: 400 }
      );
    }

    const existingSkills = await prisma.skills.findMany({
      select: { nama_skill: true },
    });
    const alreadyExists = existingSkills.some(
      (s) => s.nama_skill.trim().toLowerCase() === namaSkill.toLowerCase()
    );
    if (alreadyExists) {
      return NextResponse.json(
        { message: `Skill "${namaSkill}" sudah tersedia di katalog resmi Mentora. Silakan langsung pilih dari katalog.` },
        { status: 409 }
      );
    }

    const pendingRequests = await prisma.skill_requests.findMany({
      where: { status: 'PENDING' },
      select: { nama_skill: true },
    });
    const alreadyPending = pendingRequests.some(
      (r) => r.nama_skill.trim().toLowerCase() === namaSkill.toLowerCase()
    );
    if (alreadyPending) {
      return NextResponse.json(
        { message: `Usulan skill "${namaSkill}" sudah masuk antrean tinjauan Admin.` },
        { status: 409 }
      );
    }

    const created = await prisma.skill_requests.create({
      data: {
        nama_skill: namaSkill,
        kategori,
        target_type: targetType,
        alasan: alasan || null,
        requested_by_id: BigInt(user.id),
        requested_by_name: user.namaLengkap || user.namaPanggilan || user.email || 'Mahasiswa',
        status: 'PENDING',
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: `Usulan "${namaSkill}" terkirim ke Admin. Jika disetujui, skill ini otomatis terpasang ke profilmu.`,
        request: mapRequest(created),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/skills/request error:', error);
    return NextResponse.json({ message: 'Gagal mengirim usulan skill.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await getAuthUser(req);
  if (!admin || (admin.role || '').toUpperCase() !== 'ADMIN') {
    return NextResponse.json(
      { message: 'Hanya admin yang dapat meninjau usulan skill.' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const id = Number(body.id);
    const action = String(body.action || '').toUpperCase();
    const adminNote = String(body.adminNote || '').trim();

    if (!Number.isFinite(id) || (action !== 'APPROVE' && action !== 'REJECT')) {
      return NextResponse.json({ message: 'Parameter tinjauan tidak valid.' }, { status: 400 });
    }

    const existing = await prisma.skill_requests.findUnique({ where: { id: BigInt(id) } });
    if (!existing) {
      return NextResponse.json({ message: 'Usulan skill tidak ditemukan.' }, { status: 404 });
    }

    let createdSkill: { id: number; namaSkill: string; kategori: string; deskripsi: string; usageCount: number } | null = null;
    let attachedToRequester = false;

    const updated = await prisma.$transaction(async (tx) => {
      if (action === 'APPROVE') {
        const sk = await tx.skills.upsert({
          where: { nama_skill: existing.nama_skill },
          update: {
            kategori: existing.kategori || 'General',
            deskripsi: existing.alasan || `Keahlian ${existing.nama_skill}`,
          },
          create: {
            nama_skill: existing.nama_skill,
            kategori: existing.kategori || 'General',
            deskripsi: existing.alasan || `Keahlian ${existing.nama_skill}`,
          },
        });

        // Auto-attach skill ke profil pengguna pengusul sesuai target_type (learn/teach)
        const resolvedType = existing.target_type === 'teach' ? 'teach' : 'learn';
        const requesterExists = await tx.users.findUnique({
          where: { id: existing.requested_by_id },
          select: { id: true },
        });
        if (requesterExists) {
          await tx.user_skills.upsert({
            where: {
              user_id_skill_id_type: {
                user_id: existing.requested_by_id,
                skill_id: sk.id,
                type: resolvedType,
              },
            },
            update: {},
            create: {
              user_id: existing.requested_by_id,
              skill_id: sk.id,
              type: resolvedType,
              level: resolvedType === 'teach' ? 'menengah' : 'pemula',
            },
          });
          attachedToRequester = true;
        }

        const usageCount = await tx.user_skills.count({
          where: { skill_id: sk.id },
        });

        createdSkill = {
          id: Number(sk.id),
          namaSkill: sk.nama_skill,
          kategori: sk.kategori,
          deskripsi: sk.deskripsi || '',
          usageCount,
        };
      }

      return tx.skill_requests.update({
        where: { id: BigInt(id) },
        data: {
          status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED',
          admin_note:
            adminNote ||
            (action === 'APPROVE'
              ? 'Disetujui, masuk katalog resmi, dan otomatis terpasang ke profil pengusul.'
              : 'Belum sesuai dengan standar katalog keahlian Mentora.'),
          reviewed_at: new Date(),
        },
      });
    });

    return NextResponse.json({
      success: true,
      attachedToRequester,
      request: mapRequest(updated),
      skill: createdSkill,
    });
  } catch (error) {
    console.error('PATCH /api/skills/request error:', error);
    return NextResponse.json({ message: 'Gagal memproses usulan skill.' }, { status: 500 });
  }
}

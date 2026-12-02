import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { credentialUrl } from '@/lib/mentor-credentials';
import { readAppVault, type VaultMentorApplication } from '@/lib/profile-vault';
import { getRuntimeStore } from '@/lib/runtime-store';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const admin = await getAuthUser(req);
    const roleUpper = (admin?.role || '').toUpperCase();
    if (!admin || roleUpper !== 'ADMIN') {
      return NextResponse.json(
        { message: 'Hanya admin yang dapat meninjau pengajuan.' },
        { status: 403 }
      );
    }

    // 1. Utamakan Database MySQL sebagai sumber otoritatif ketika online
    try {
      const rows = await prisma.mentor_applications.findMany({
        orderBy: { id: 'desc' },
        include: {
          users_mentor_applications_user_idTousers: {
            select: {
              nama_lengkap: true,
              email: true,
              universitas: true,
              prodi: true,
              domisili: true,
              semester: true,
              status_mentor: true,
            },
          },
          mentor_credentials: {
            select: { id: true, file_name: true },
            orderBy: { id: 'desc' },
          },
        },
      });

      const dbApps: VaultMentorApplication[] = rows.map((row) => {
        const person = row.users_mentor_applications_user_idTousers;
        const doc = row.mentor_credentials[0];
        return {
          id: Number(row.id),
          userId: Number(row.user_id),
          skillsOffered: row.bidang_keahlian,
          pengalamanMengajar: row.alasan_mengajar,
          dokumenNama: doc?.file_name ?? '',
          dokumenUrl: doc ? credentialUrl(doc.id) : '',
          status: row.status as any,
          catatanAdmin: row.catatan_admin,
          createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
          reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : null,
          reviewedBy: row.reviewed_by?.toString() ?? null,
          user: {
            id: Number(row.user_id),
            namaLengkap: person.nama_lengkap,
            email: person.email,
            universitas: person.universitas || '-',
            prodi: person.prodi || '-',
            semester: person.semester || '-',
            domisili: person.domisili || '-',
            statusMentor: person.status_mentor,
          },
        };
      });

      return NextResponse.json(
        { applications: dbApps },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    } catch (dbErr) {
      console.warn('Prisma applications query fallback (using runtime & app vault):', dbErr);
    }

    const store = getRuntimeStore();
    const byId = new Map<number, VaultMentorApplication>();
    for (const app of store.applications) {
      byId.set(Number(app.id), app);
    }
    const vaultApps = readAppVault(req);
    for (const vApp of vaultApps) {
      const existing = byId.get(Number(vApp.id));
      if (!existing || (existing.status === 'PENDING' && vApp.status !== 'PENDING')) {
        byId.set(Number(vApp.id), vApp);
      }
    }

    const applications = Array.from(byId.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return NextResponse.json(
      { applications },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Daftar pengajuan gagal dimuat:', error);
    return NextResponse.json({ applications: [] });
  }
}

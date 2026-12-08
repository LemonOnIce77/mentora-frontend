import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { hasMentorProfile, mentorProfileFields } from '@/lib/mentor-eligibility';
import {
  readAppVault,
  readProfileVault,
  saveAppVaultToResponse,
  saveVaultProfileToResponse,
} from '@/lib/profile-vault';
import {
  getRuntimeStore,
  resolveRuntimeUserByEmail,
  resolveRuntimeUserById,
  upsertRuntimeUser,
} from '@/lib/runtime-store';

export const dynamic = 'force-dynamic';

class ReviewError extends Error {}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await getAuthUser(req);
    const roleUpper = (admin?.role || '').toUpperCase();
    if (!admin || roleUpper !== 'ADMIN') {
      return NextResponse.json(
        { message: 'Hanya admin yang dapat memverifikasi pengajuan.' },
        { status: 403 }
      );
    }
    if (!/^\d{1,20}$/.test(params.id)) {
      return NextResponse.json({ message: 'ID pengajuan tidak valid.' }, { status: 400 });
    }
    const { action, catatanAdmin } = await req.json();
    if (action !== 'APPROVE' && action !== 'REJECT') {
      return NextResponse.json({ message: 'Keputusan tidak valid.' }, { status: 400 });
    }

    const approved = action === 'APPROVE';
    const status: 'APPROVED' | 'REJECTED' = approved ? 'APPROVED' : 'REJECTED';
    const appIdNum = Number(params.id);
    const nowIso = new Date().toISOString();
    const cleanNote = typeof catatanAdmin === 'string' ? catatanAdmin.trim() || null : null;

    let result: any = null;
    try {
      result = await prisma.$transaction(async (tx) => {
        const app = await tx.mentor_applications.findUnique({
          where: { id: BigInt(params.id) },
          include: {
            users_mentor_applications_user_idTousers: {
              select: mentorProfileFields,
            },
          },
        });
        if (!app) return null;
        const now = new Date();
        const changed = await tx.mentor_applications.updateMany({
          where: { id: app.id, status: 'PENDING' },
          data: {
            status,
            reviewed_by: BigInt(admin.id),
            reviewed_at: now,
            updated_at: now,
            catatan_admin: cleanNote,
          },
        });
        if (!changed.count) throw new ReviewError('Pengajuan ini sudah ditinjau.');
        await tx.mentor_credentials.updateMany({
          where: { mentor_application_id: app.id, user_id: app.user_id },
          data: { status_verifikasi: approved ? 'VALID' : 'INVALID', updated_at: now },
        });
        await tx.users.update({
          where: { id: app.user_id },
          data: {
            status_mentor: status,
            role: approved ? 'Mentor' : 'Mentee',
            onboarding_completed: true,
            ...(approved && app.alasan_mengajar?.trim()
              ? { pengalaman_mengajar: app.alasan_mengajar.trim() }
              : {}),
            updated_at: now,
          },
        });

        if (approved && app.bidang_keahlian) {
          const skillNames = app.bidang_keahlian
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          for (const skillName of skillNames) {
            const skillRow = await tx.skills.upsert({
              where: { nama_skill: skillName },
              update: {},
              create: {
                nama_skill: skillName,
                kategori: 'Umum',
                deskripsi: `Keahlian ${skillName}`,
                created_at: now,
                updated_at: now,
              },
            });
            await tx.user_skills.upsert({
              where: {
                user_id_skill_id_type: {
                  user_id: app.user_id,
                  skill_id: skillRow.id,
                  type: 'teach',
                },
              },
              update: { level: 'mahir', updated_at: now },
              create: {
                user_id: app.user_id,
                skill_id: skillRow.id,
                type: 'teach',
                level: 'mahir',
                created_at: now,
                updated_at: now,
              },
            });
          }
        }

        return {
          id: Number(app.id),
          status,
          reviewedAt: now,
          reviewedBy: admin.id,
        };
      });
    } catch (txError) {
      if (txError instanceof ReviewError) throw txError;
      console.warn('Prisma review fallback (updating runtime & vaults):', txError);
      result = {
        id: appIdNum,
        status,
        reviewedAt: nowIso,
        reviewedBy: admin.id,
      };
    }

    if (!result) {
      result = {
        id: appIdNum,
        status,
        reviewedAt: nowIso,
        reviewedBy: admin.id,
      };
    }

    // Sinkronkan keputusan ke Runtime Store & App Vault & Profile Vault!
    const store = getRuntimeStore();
    const vaultApps = readAppVault(req);
    const targetApp =
      store.applications.find((a) => Number(a.id) === appIdNum) ||
      vaultApps.find((a) => Number(a.id) === appIdNum);

    const response = NextResponse.json({
      message: approved ? 'Pengajuan disetujui.' : 'Pengajuan ditolak.',
      application: result,
    });

    if (targetApp) {
      const updatedApp = {
        ...targetApp,
        status,
        catatanAdmin: cleanNote,
        reviewedAt: nowIso,
        reviewedBy: String(admin.id),
        user: {
          ...targetApp.user,
          statusMentor: status,
        },
      };

      store.applications = [
        updatedApp,
        ...store.applications.filter((a) => Number(a.id) !== appIdNum),
      ];
      saveAppVaultToResponse(req, response, updatedApp);

      // Update status & role pemohon di runtime store dan profile vault
      const targetEmail = targetApp.user?.email;
      const runtimeApplicant =
        (targetEmail ? resolveRuntimeUserByEmail(targetEmail) : null) ||
        resolveRuntimeUserById(Number(targetApp.userId));

      if (runtimeApplicant) {
        upsertRuntimeUser({
          ...runtimeApplicant,
          role: approved ? 'Mentor' : runtimeApplicant.role,
          statusMentor: status,
          lastActiveAt: Date.now(),
        });
      }

      const profileVault = readProfileVault(req);
      const vaultApplicant =
        (targetEmail ? profileVault[targetEmail.toLowerCase()] : null) ||
        Object.values(profileVault).find((v) => Number(v.id) === Number(targetApp.userId));

      if (vaultApplicant) {
        saveVaultProfileToResponse(req, response, {
          ...vaultApplicant,
          role: approved ? 'Mentor' : vaultApplicant.role,
          statusMentor: status,
        });
      }
    }

    return response;
  } catch (error) {
    if (error instanceof ReviewError) {
      return NextResponse.json({ message: error.message }, { status: 409 });
    }
    console.error('Verifikasi pengajuan gagal:', error);
    return NextResponse.json(
      { message: 'Keputusan belum tersimpan. Coba kembali.' },
      { status: 500 }
    );
  }
}

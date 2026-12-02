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

    const body = await req.json();
    const action = body?.action;
    const rawNote = body?.catatanAdmin ?? body?.catatan_admin;
    if (action !== 'APPROVE' && action !== 'REJECT') {
      return NextResponse.json({ message: 'Keputusan tidak valid.' }, { status: 400 });
    }

    const approved = action === 'APPROVE';
    const status: 'APPROVED' | 'REJECTED' = approved ? 'APPROVED' : 'REJECTED';
    const appIdBig = BigInt(params.id);
    const appIdNum = Number(params.id);
    const nowIso = new Date().toISOString();
    const cleanNote = typeof rawNote === 'string' ? rawNote.trim() || null : null;

    // Pastikan ID admin benar-benar ada di tabel users agar tidak melanggar FK reviewed_by
    let validReviewerId: bigint | null = null;
    if (/^\d{1,20}$/.test(String(admin.id))) {
      const reviewerRow = await prisma.users.findUnique({
        where: { id: BigInt(admin.id) },
        select: { id: true },
      });
      if (reviewerRow) {
        validReviewerId = reviewerRow.id;
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      const app = await tx.mentor_applications.findUnique({
        where: { id: appIdBig },
        include: {
          users_mentor_applications_user_idTousers: {
            select: mentorProfileFields,
          },
        },
      });

      if (!app) {
        throw new ReviewError('Pengajuan tidak ditemukan di database.');
      }

      const now = new Date();
      const changed = await tx.mentor_applications.updateMany({
        where: { id: app.id, status: 'PENDING' },
        data: {
          status,
          reviewed_by: validReviewerId,
          reviewed_at: now,
          updated_at: now,
          catatan_admin: cleanNote,
        },
      });

      if (!changed.count) {
        throw new ReviewError('Pengajuan ini sudah ditinjau.');
      }

      if (approved && !hasMentorProfile(app.users_mentor_applications_user_idTousers)) {
        throw new ReviewError('Profil pemohon belum lengkap.');
      }

      const documents = await tx.mentor_credentials.updateMany({
        where: { mentor_application_id: app.id, user_id: app.user_id },
        data: {
          status_verifikasi: approved ? 'VALID' : 'INVALID',
          updated_at: now,
        },
      });

      if (approved && !documents.count) {
        throw new ReviewError('Pengajuan belum memiliki dokumen kredensial untuk diperiksa.');
      }

      const user = await tx.users.updateMany({
        where: { id: app.user_id, status_mentor: 'PENDING' },
        data: {
          status_mentor: status,
          ...(approved ? { role: 'Mentor' } : {}),
          updated_at: now,
        },
      });

      if (!user.count) {
        throw new ReviewError('Status akun sudah berubah. Muat ulang pengajuan.');
      }

      return {
        id: Number(app.id),
        userId: Number(app.user_id),
        status,
        catatanAdmin: cleanNote,
        reviewedAt: now.toISOString(),
        reviewedBy: validReviewerId ? validReviewerId.toString() : null,
      };
    });

    // Sinkronkan keputusan ke Runtime Store & Vault setelah transaksi database berhasil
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
  } catch (error: any) {
    if (error instanceof ReviewError) {
      return NextResponse.json({ message: error.message }, { status: 409 });
    }
    console.error('Verifikasi pengajuan gagal:', error);
    return NextResponse.json(
      {
        message: 'Keputusan belum tersimpan ke database. Coba kembali.',
        detail: error?.message || 'Internal Server Error',
      },
      { status: 500 }
    );
  }
}
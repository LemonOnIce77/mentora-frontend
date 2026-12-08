import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { adminApproval, hasMentorProfile, mentorProfileFields } from '@/lib/mentor-eligibility';
import {
  saveAppVaultToResponse,
  saveVaultProfileToResponse,
  setSessionCookie,
  type VaultMentorApplication,
} from '@/lib/profile-vault';
import { getRuntimeStore, upsertRuntimeUser } from '@/lib/runtime-store';

export const dynamic = 'force-dynamic';

class ApplicationError extends Error {}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ message: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
    if ((user.role || '').toUpperCase() === 'ADMIN') {
      return NextResponse.json(
        { message: 'Akun administrator tidak dapat mengajukan diri menjadi mentor.' },
        { status: 403 }
      );
    }
    const body = await req.json();
    const skills = (
      Array.isArray(body.skillsOffered)
        ? body.skillsOffered.join(', ')
        : String(body.skillsOffered ?? '')
    ).trim();
    const experience =
      typeof body.pengalamanMengajar === 'string'
        ? body.pengalamanMengajar.trim()
        : '';
    const kind = body.jenisDokumen ?? 'portofolio';
    if (kind !== 'portofolio' && kind !== 'sertifikat' && kind !== 'transkrip') {
      return NextResponse.json({ message: 'Pilih jenis dokumen yang sesuai.' }, { status: 422 });
    }
    const rawDokumenUrl = String(body.dokumenUrl || '').trim();
    const credential = /^\/api\/mentor\/credentials\/(\d{1,20})\/download$/.exec(rawDokumenUrl);
    if (!skills || skills.length > 255 || (!credential && !rawDokumenUrl)) {
      return NextResponse.json(
        { message: 'Isi keahlian dan unggah berkas kredensial terlebih dahulu.' },
        { status: 422 }
      );
    }

    const userId = BigInt(user.id);
    const dokumenNama = String(body.dokumenNama || 'Dokumen_Kredensial.pdf').trim();

    let application: {
      id: string;
      user_id: string;
      bidang_keahlian: string;
      alasan_mengajar: string;
      status: string;
    };

    try {
      application = await prisma.$transaction(async (tx) => {
        const applicant = await tx.users.findUnique({
          where: { id: userId },
          select: { id: true, role: true, status_mentor: true, ...mentorProfileFields },
        });
        if (!applicant) {
          throw new Error('Applicant not found in DB');
        }
        if (!hasMentorProfile(applicant)) {
          throw new ApplicationError(
            'Lengkapi profil dan selesaikan onboarding sebelum mengajukan diri.'
          );
        }
        const now = new Date();
        let doc: { id: bigint; file_name: string } | null = null;
        if (credential) {
          doc = await tx.mentor_credentials.findFirst({
            where: {
              id: BigInt(credential[1]),
              user_id: userId,
              mentor_application_id: null,
            },
            select: { id: true, file_name: true },
          });
        }

        const claimed = await tx.users.updateMany({
          where: {
            id: userId,
            role: { in: ['Mentee', 'Mentor'] },
            status_mentor: { in: ['NONE', 'REJECTED'] },
            mentor_applications_mentor_applications_user_idTousers: {
              none: { status: 'PENDING' },
            },
          },
          data: {
            role: 'Mentee',
            status_mentor: 'PENDING',
            dokumen_kredensial: doc?.file_name || dokumenNama,
            ...(experience ? { pengalaman_mengajar: experience } : {}),
            updated_at: now,
          },
        });
        if (!claimed.count) {
          throw new ApplicationError(
            'Akun sudah menjadi mentor atau memiliki pengajuan yang sedang ditinjau.'
          );
        }
        const app = await tx.mentor_applications.create({
          data: {
            user_id: userId,
            bidang_keahlian: skills,
            alasan_mengajar: experience || `Ingin mengajarkan ${skills}.`,
            status: 'PENDING',
            created_at: now,
            updated_at: now,
          },
        });
        if (doc) {
          await tx.mentor_credentials.updateMany({
            where: { id: doc.id, user_id: userId, mentor_application_id: null },
            data: {
              mentor_application_id: app.id,
              jenis_dokumen: kind,
              updated_at: now,
            },
          });
        }

        // Sinkronkan keahlian yang diajukan ke user_skills (type: teach)
        const skillNames = skills
          .split(',')
          .map((s: string) => s.trim())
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
                user_id: userId,
                skill_id: skillRow.id,
                type: 'teach',
              },
            },
            update: { level: 'mahir', updated_at: now },
            create: {
              user_id: userId,
              skill_id: skillRow.id,
              type: 'teach',
              level: 'mahir',
              created_at: now,
              updated_at: now,
            },
          });
        }

        return {
          id: app.id.toString(),
          user_id: userId.toString(),
          bidang_keahlian: skills,
          alasan_mengajar: app.alasan_mengajar,
          status: app.status,
        };
      });
    } catch (dbError) {
      if (dbError instanceof ApplicationError) throw dbError;
      console.warn(
        'Database offline / unreachable during mentor application, using runtime & vault store:',
        dbError
      );
      application = {
        id: String(Math.floor(Date.now() / 1000)),
        user_id: userId.toString(),
        bidang_keahlian: skills,
        alasan_mengajar: experience || `Ingin mengajarkan ${skills}.`,
        status: 'PENDING',
      };
    }

    // Simpan ke Runtime Store & App Vault agar langsung muncul di Portal Admin Verifikasi Mentor!
    const vaultApp: VaultMentorApplication = {
      id: Number(application.id),
      userId: Number(user.id),
      skillsOffered: skills,
      pengalamanMengajar: application.alasan_mengajar,
      dokumenNama,
      dokumenUrl: rawDokumenUrl,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      user: {
        id: Number(user.id),
        namaLengkap: user.namaLengkap || 'Pengguna Mentora',
        email: user.email || '',
        universitas: user.universitas || 'Belum diisi',
        prodi: user.prodi || '-',
        semester: user.semester || '-',
        domisili: user.domisili || '-',
        statusMentor: 'PENDING',
      },
    };

    const store = getRuntimeStore();
    store.applications = [
      vaultApp,
      ...store.applications.filter(
        (a) => Number(a.id) !== Number(vaultApp.id) && !(Number(a.userId) === Number(user.id) && a.status === 'PENDING')
      ),
    ];

    const updatedUserSession = {
      ...user,
      id: Number(user.id),
      statusMentor: 'PENDING',
      dokumenKredensial: dokumenNama,
    };

    if (user.email) {
      upsertRuntimeUser({
        ...updatedUserSession,
        isLoggedIn: true,
        lastActiveAt: Date.now(),
      });
    }

    const response = NextResponse.json({
      success: true,
      application,
      message: 'Pengajuan dikirim untuk ditinjau admin.',
      user: {
        id: userId.toString(),
        namaLengkap: user.namaLengkap,
        statusMentor: 'PENDING',
        dokumenKredensial: dokumenNama,
      },
    });

    setSessionCookie(response, updatedUserSession);
    if (user.email) {
      saveVaultProfileToResponse(req, response, updatedUserSession);
    }
    saveAppVaultToResponse(req, response, vaultApp);

    return response;
  } catch (error) {
    if (error instanceof ApplicationError) {
      return NextResponse.json({ message: error.message }, { status: 409 });
    }
    console.error('Pengajuan mentor gagal:', error);
    return NextResponse.json(
      { message: 'Gagal menyimpan pengajuan mentor.' },
      { status: 500 }
    );
  }
}

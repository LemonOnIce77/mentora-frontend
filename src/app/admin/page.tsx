'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Loader2, ShieldAlert } from 'lucide-react';
import AdminNavbar from './components/AdminNavbar';
import AdminHero from './components/AdminHero';
import AdminTabs from './components/AdminTabs';
import OverviewTab from './components/OverviewTab';
import AccountsTab, { type AdminAccountItem } from './components/AccountsTab';
import VerificationTab from './components/VerificationTab';
import MentorsTab from './components/MentorsTab';
import SchedulesTab from './components/SchedulesTab';
import SkillsTab, { type ManagedSkillItem } from './components/SkillsTab';
import CertificatesTab, { type CertificateRequestItem } from './components/CertificatesTab';
import ConfirmModal from './components/ConfirmModal';
import ToastStack from './components/ToastStack';
import {
  initialSubmissions,
  mentors as defaultMentors,
  TOTAL_SUBMISSIONS,
  BASE_ACTIVE_MENTORS,
  getInitials,
  type Submission,
  type Mentor,
  type TabKey,
  type ToastItem,
} from './components/adminData';
import {
  AvailabilitySlot,
  BookedSessionRecord,
  generateDefaultAvailabilitySlots,
  loadStoredAvailabilitySlots,
  loadStoredBookedSessions,
} from '@/lib/mentor-schedules';

const CALM_AVATAR = 'bg-primary-soft text-primary border border-primary/20';

export default function AdminPage() {
  const router = useRouter();

  // Auth & role protection
  const [authStatus, setAuthStatus] = useState<'checking' | 'authorized' | 'unauthorized'>('checking');
  const [adminUser, setAdminUser] = useState<{
    namaLengkap?: string;
    namaPanggilan?: string;
    email?: string;
    role?: string;
    fotoProfil?: string;
  } | null>(null);
  const [tab, setTab] = useState<TabKey>('overview');

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
      window.location.replace('/auth?tab=masuk');
    } catch {
      window.location.replace('/auth?tab=masuk');
    }
  };

  // Data states
  const [submissions, setSubmissions] = useState<Submission[]>(initialSubmissions);
  const [mentorsList, setMentorsList] = useState<Mentor[]>(defaultMentors);
  const [accountsList, setAccountsList] = useState<AdminAccountItem[]>([]);
  const [scheduleSlots, setScheduleSlots] = useState<AvailabilitySlot[]>([]);
  const [bookedSessions, setBookedSessions] = useState<BookedSessionRecord[]>([]);
  const [skillsList, setSkillsList] = useState<ManagedSkillItem[]>([]);
  const [certificatesList, setCertificatesList] = useState<CertificateRequestItem[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Modal & Toast states
  const [confirm, setConfirm] = useState<{
    action: 'approve' | 'reject';
    submission: Submission;
  } | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const fetchAdminData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [appRes, mentorRes, usersRes, skillsRes, certsRes, schedRes, sessionsRes] = await Promise.all([
        fetch('/api/admin/applications', { cache: 'no-store' }).catch(() => null),
        fetch('/api/mentor/list', { cache: 'no-store' }).catch(() => null),
        fetch('/api/admin/users', { cache: 'no-store' }).catch(() => null),
        fetch('/api/admin/skills', { cache: 'no-store' }).catch(() => null),
        fetch('/api/admin/certificates', { cache: 'no-store' }).catch(() => null),
        fetch('/api/schedules', { cache: 'no-store' }).catch(() => null),
        fetch('/api/sessions', { cache: 'no-store' }).catch(() => null),
      ]);

      // 1. Pengajuan Mentor
      if (appRes && appRes.ok) {
        const appData = await appRes.json();
        const realApps = appData.applications || [];
        if (realApps.length > 0) {
          const mapped: Submission[] = realApps.map((item: any, idx: number) => {
            const name = item.user?.namaLengkap || 'Calon Mentor';
            const rawStatus = (item.status || 'PENDING').toUpperCase();
            const status =
              rawStatus === 'APPROVED'
                ? 'approved'
                : rawStatus === 'REJECTED'
                  ? 'rejected'
                  : 'pending';

            return {
              id: `SUB-${1000 + (item.id || idx)}`,
              realId: item.id,
              name,
              email: item.user?.email || '-',
              initials: getInitials(name),
              tone: CALM_AVATAR,
              university: item.user?.universitas || 'Universitas Mitra',
              program: item.user?.prodi || 'Mahasiswa Aktif',
              semester: item.user?.semester ? `Semester ${item.user.semester}` : 'Semester Aktif',
              city: item.user?.domisili || 'Indonesia',
              skills: (item.skillsOffered || '')
                .split(',')
                .map((s: string) => s.trim())
                .filter(Boolean),
              experience: item.pengalamanMengajar || 'Pengalaman mengajar dan membimbing sesama mahasiswa.',
              documentName: item.dokumenNama || 'Dokumen_Kredensial.pdf',
              documentUrl: item.dokumenUrl || '#',
              status,
              rejectionReason: item.catatanAdmin || undefined,
              submittedAt: item.createdAt
                ? new Date(item.createdAt).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                : 'Baru saja',
            };
          });

          const merged = [
            ...mapped,
            ...initialSubmissions.filter(
              (demo) => !mapped.some((m) => m.email.toLowerCase() === demo.email.toLowerCase())
            ),
          ];
          setSubmissions(merged);
        }
      }

      // 2. Direktori Mentor
      if (mentorRes && mentorRes.ok) {
        const mentorData = await mentorRes.json();
        const realMentors = mentorData.mentors || [];
        if (realMentors.length > 0) {
          const mappedMentors: Mentor[] = realMentors.map((m: any, idx: number) => {
            const name = m.namaLengkap || 'Mentor Mentora';
            return {
              id: `MTR-${200 + (m.id || idx)}`,
              name,
              initials: getInitials(name),
              tone: CALM_AVATAR,
              program: m.prodi || 'Informatika',
              university: m.universitas || 'Universitas Mitra',
              city: m.domisili || 'Bandung',
              mode: m.modeSesi === 'Offline' ? 'Tatap Muka' : 'Online',
              skills: (m.skills || [])
                .map((s: any) => s.skill?.namaSkill || s.namaSkill)
                .filter(Boolean),
              eduPoints: m.totalPoin || 0,
            };
          });
          setMentorsList(mappedMentors);
        }
      }

      // 3. Akun Pengguna, Status Login & Koin
      if (usersRes && usersRes.ok) {
        const uData = await usersRes.json();
        if (Array.isArray(uData.users)) {
          setAccountsList(uData.users);
        }
      }

      // 4. Master Skill
      if (skillsRes && skillsRes.ok) {
        const sData = await skillsRes.json();
        if (Array.isArray(sData.skills)) {
          setSkillsList(sData.skills);
        }
      }

      // 5. Pengajuan Sertifikat
      if (certsRes && certsRes.ok) {
        const cData = await certsRes.json();
        if (Array.isArray(cData.certificates)) {
          setCertificatesList(cData.certificates);
        }
      }

      // 6. Jadwal Mentor (gabungan API + localStorage + default)
      const localSlots = loadStoredAvailabilitySlots();
      const localBookings = loadStoredBookedSessions();
      let serverBookings: BookedSessionRecord[] = [];
      if (sessionsRes && sessionsRes.ok) {
        const sData = await sessionsRes.json();
        serverBookings = Array.isArray(sData.sessions) ? sData.sessions : [];
      }
      const bookingMap = new Map<string, BookedSessionRecord>();
      [...localBookings, ...serverBookings].forEach((b) => {
        if (b?.id) bookingMap.set(b.id, b);
      });
      setBookedSessions(Array.from(bookingMap.values()));

      let serverSlots: AvailabilitySlot[] = [];
      if (schedRes && schedRes.ok) {
        const scData = await schedRes.json();
        serverSlots = Array.isArray(scData.slots) ? scData.slots : [];
      }

      const fallbackDefaults = generateDefaultAvailabilitySlots();
      const slotMap = new Map<string, AvailabilitySlot>();
      [...fallbackDefaults, ...serverSlots, ...localSlots].forEach((slot) => {
        slotMap.set(`${slot.mentorId}-${slot.tanggal}-${slot.jamMulai}`, slot);
      });
      setScheduleSlots(
        Array.from(slotMap.values()).sort((a, b) =>
          `${a.tanggal} ${a.jamMulai}`.localeCompare(`${b.tanggal} ${b.jamMulai}`),
        ),
      );
    } catch (error) {
      console.error('Gagal menyinkronkan data admin:', error);
      pushToast({
        tone: 'danger',
        title: 'Sinkronisasi Terkendala',
        message: 'Menggunakan data cadangan sementara karena kendala jaringan.',
      });
    } finally {
      setIsRefreshing(false);
    }
  }, [pushToast]);

  // Auth Guard
  useEffect(() => {
    const verifyAdminAccess = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) {
          const sessionData = typeof window !== 'undefined' ? localStorage.getItem('user_session') : null;
          if (sessionData) {
            try {
              const localUser = JSON.parse(sessionData);
              if (localUser && (localUser.role === 'Admin' || localUser.role?.toLowerCase() === 'admin')) {
                setAdminUser(localUser);
                setAuthStatus('authorized');
                await fetchAdminData();
                return;
              }
            } catch {}
          }
          router.replace('/auth');
          return;
        }

        const data = await res.json();
        const currentUser = data.user;

        if (!currentUser || (currentUser.role !== 'Admin' && currentUser.role?.toLowerCase() !== 'admin')) {
          setAuthStatus('unauthorized');
          setTimeout(() => {
            router.replace('/dashboard');
          }, 1800);
          return;
        }

        setAdminUser(currentUser);
        setAuthStatus('authorized');
        await fetchAdminData();
      } catch (error) {
        console.error('Gagal memverifikasi hak akses admin:', error);
        router.replace('/auth');
      }
    };

    verifyAdminAccess();
  }, [router, fetchAdminData]);

  // Review Pengajuan Mentor
  const handleConfirmAction = async (reason?: string) => {
    if (!confirm) return;
    const { action, submission } = confirm;
    setActionLoading(true);

    try {
      if (submission.realId) {
        await fetch(`/api/admin/applications/${submission.realId}/review`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: action === 'approve' ? 'APPROVE' : 'REJECT',
            catatanAdmin: reason || '',
          }),
        }).catch(() => {});
      }

      setSubmissions((prev) =>
        prev.map((item) =>
          item.id === submission.id
            ? {
                ...item,
                status: action === 'approve' ? 'approved' : 'rejected',
                rejectionReason: action === 'reject' ? reason : undefined,
              }
            : item
        )
      );

      if (action === 'approve') {
        const newMentor: Mentor = {
          id: `MTR-${210 + mentorsList.length}`,
          name: submission.name,
          initials: submission.initials,
          tone: CALM_AVATAR,
          program: submission.program,
          university: submission.university,
          city: submission.city,
          mode: 'Online',
          skills: submission.skills,
          eduPoints: 50,
        };
        setMentorsList((prev) => [newMentor, ...prev]);

        pushToast({
          tone: 'success',
          title: 'Calon Mentor Disetujui',
          message: `${submission.name} kini resmi menjadi mentor aktif dan tampil di direktori Mentora.`,
        });
      } else {
        pushToast({
          tone: 'danger',
          title: 'Pengajuan Ditolak',
          message: `Pengajuan ${submission.name} telah ditolak beserta catatan evaluasi.`,
        });
      }
    } finally {
      setActionLoading(false);
      setConfirm(null);
    }
  };

  // Update Koin (EduPoints) akun
  const handleUpdateCoins = async (userId: number, totalPoin: number) => {
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, totalPoin }),
    });
    if (res.ok) {
      setAccountsList((prev) =>
        prev.map((a) => (a.id === userId ? { ...a, totalPoin } : a)),
      );
      pushToast({
        tone: 'success',
        title: 'Koin Diperbarui',
        message: `Saldo EduPoints akun berhasil diperbarui menjadi ${totalPoin} EduPoints.`,
      });
    }
  };

  // CRUD Master Skill
  const handleCreateSkill = async (payload: { namaSkill: string; kategori: string; deskripsi: string }) => {
    const res = await fetch('/api/admin/skills', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.skill) {
        setSkillsList((prev) => [
          data.skill,
          ...prev.filter((s) => s.id !== data.skill.id),
        ]);
      }
      pushToast({
        tone: 'success',
        title: 'Skill Ditambahkan',
        message: `"${payload.namaSkill}" berhasil didaftarkan ke katalog Mentora.`,
      });
    }
  };

  const handleUpdateSkill = async (payload: { id: number; namaSkill: string; kategori: string; deskripsi: string }) => {
    const res = await fetch('/api/admin/skills', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      setSkillsList((prev) =>
        prev.map((s) => (s.id === payload.id ? { ...s, ...(data.skill || payload) } : s)),
      );
      pushToast({
        tone: 'success',
        title: 'Skill Diperbarui',
        message: `Perubahan pada "${payload.namaSkill}" telah disimpan.`,
      });
    }
  };

  const handleDeleteSkill = async (id: number) => {
    const target = skillsList.find((s) => s.id === id);
    const res = await fetch(`/api/admin/skills?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      setSkillsList((prev) => prev.filter((s) => s.id !== id));
      pushToast({
        tone: 'danger',
        title: 'Skill Dihapus',
        message: `Skill "${target?.namaSkill || id}" telah dihapus dari daftar.`,
      });
    }
  };

  // Review Sertifikat
  const handleReviewCertificate = async (id: string, action: 'APPROVE' | 'REJECT', adminNote?: string) => {
    const res = await fetch('/api/admin/certificates', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action, adminNote }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.certificate) {
        setCertificatesList((prev) =>
          prev.map((c) => (c.id === id ? data.certificate : c)),
        );
      }
      pushToast({
        tone: action === 'APPROVE' ? 'success' : 'danger',
        title: action === 'APPROVE' ? 'Sertifikat Diterbitkan' : 'Pengajuan Sertifikat Ditolak',
        message:
          action === 'APPROVE'
            ? `E-Certificate berhasil disetujui (${data.certificate?.certificateNumber || id}).`
            : `Pengajuan sertifikat ${id} telah ditolak.`,
      });
    }
  };

  if (authStatus === 'checking') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-canvas gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-sm font-bold text-ink-secondary">Memverifikasi hak akses Administrator...</p>
      </div>
    );
  }

  if (authStatus === 'unauthorized') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-canvas p-6 text-center">
        <div className="max-w-md bg-surface p-8 rounded-3xl border border-danger-soft shadow-soft-card space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-danger-tint text-danger flex items-center justify-center mx-auto">
            <ShieldAlert className="w-9 h-9" />
          </div>
          <h1 className="text-xl font-extrabold text-ink">Akses Ditolak (403)</h1>
          <p className="text-xs text-ink-muted leading-relaxed">
            Halaman ini khusus untuk akun Administrator Mentora. Anda sedang dialihkan kembali ke dashboard pengguna...
          </p>
        </div>
      </div>
    );
  }

  const pendingCount = submissions.filter((s) => s.status === 'pending').length;
  const approvedCount = submissions.filter((s) => s.status === 'approved').length;
  const activeMentorsCount = Math.max(mentorsList.length, BASE_ACTIVE_MENTORS + Math.max(0, approvedCount - 2));
  const pendingCertificatesCount = certificatesList.filter((c) => c.status === 'PENDING').length;
  const onlineUsersCount = accountsList.filter((a) => a.isLoggedIn).length;

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink antialiased">
      <AdminNavbar
        adminUser={adminUser}
        onLogout={handleLogout}
        isRefreshing={isRefreshing}
        onRefresh={fetchAdminData}
      />

      <main className="flex-1">
        <AdminHero refreshing={isRefreshing} onRefresh={fetchAdminData} />
        <AdminTabs
          tab={tab}
          onChange={setTab}
          pendingCount={pendingCount}
          pendingCertificatesCount={pendingCertificatesCount}
        />

        <div id="dashboard-admin" className="scroll-mt-28">
          {tab === 'overview' && (
            <OverviewTab
              submissions={submissions}
              totalSubmissions={Math.max(submissions.length, TOTAL_SUBMISSIONS)}
              pendingCount={pendingCount}
              activeMentors={activeMentorsCount}
              totalUsersCount={accountsList.length}
              onlineUsersCount={onlineUsersCount}
              totalSkillsCount={skillsList.length}
              pendingCertificatesCount={pendingCertificatesCount}
              onGoTo={setTab}
            />
          )}

          {tab === 'accounts' && (
            <AccountsTab
              accounts={accountsList}
              onUpdateCoins={handleUpdateCoins}
            />
          )}

          {tab === 'verification' && (
            <VerificationTab
              submissions={submissions}
              onApprove={(s) => setConfirm({ action: 'approve', submission: s })}
              onReject={(s) => setConfirm({ action: 'reject', submission: s })}
            />
          )}

          {tab === 'mentors' && (
            <MentorsTab mentors={mentorsList} activeMentors={activeMentorsCount} />
          )}

          {tab === 'schedules' && (
            <SchedulesTab slots={scheduleSlots} bookedSessions={bookedSessions} />
          )}

          {tab === 'skills' && (
            <SkillsTab
              skills={skillsList}
              onCreateSkill={handleCreateSkill}
              onUpdateSkill={handleUpdateSkill}
              onDeleteSkill={handleDeleteSkill}
            />
          )}

          {tab === 'certificates' && (
            <CertificatesTab
              certificates={certificatesList}
              onReviewCertificate={handleReviewCertificate}
            />
          )}
        </div>
      </main>

      <footer className="border-t border-line bg-surface py-5 text-xs text-ink-muted">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 font-bold text-ink-secondary">
            <Image src="/Mentora.svg" alt="" width={20} height={20} />
            <span>Mentora Administrator Workspace</span>
          </div>
          <p>© {new Date().getFullYear()} Mentora Platform. Hak Akses Khusus Administrator Sistem.</p>
        </div>
      </footer>

      <ConfirmModal
        state={confirm}
        onClose={() => {
          if (!actionLoading) setConfirm(null);
        }}
        onConfirm={handleConfirmAction}
        loading={actionLoading}
      />

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}

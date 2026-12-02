"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, ShieldAlert } from "lucide-react";
import AdminSidebar, { ADMIN_TAB_META } from "./components/AdminSidebar";
import AdminNavbar from "./components/AdminNavbar";
import OverviewTab from "./components/OverviewTab";
import AccountsTab, { type AdminAccountItem } from "./components/AccountsTab";
import VerificationTab from "./components/VerificationTab";
import MentorsTab from "./components/MentorsTab";
import SchedulesTab from "./components/SchedulesTab";
import SkillsTab, {
  type ManagedSkillItem,
  type SkillRequestItem,
} from "./components/SkillsTab";
import CertificatesTab, {
  type CertificateRequestItem,
} from "./components/CertificatesTab";
import ConfirmModal from "./components/ConfirmModal";
import ToastStack from "./components/ToastStack";
import {
  getInitials,
  type Submission,
  type Mentor,
  type TabKey,
  type ToastItem,
} from "./components/adminData";
import {
  type AvailabilitySlot,
  type BookedSessionRecord,
} from "@/lib/mentor-schedules";

const CALM_AVATAR = "bg-primary-soft text-primary border border-primary/20";

export default function AdminPage() {
  const router = useRouter();
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);

  // Auth & shell state
  const [authStatus, setAuthStatus] = useState<
    "checking" | "authorized" | "unauthorized"
  >("checking");
  const [adminUser, setAdminUser] = useState<{
    namaLengkap?: string;
    namaPanggilan?: string;
    email?: string;
    role?: string;
    fotoProfil?: string;
  } | null>(null);
  const [tab, setTab] = useState<TabKey>("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Data state
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [mentorsList, setMentorsList] = useState<Mentor[]>([]);
  const [accountsList, setAccountsList] = useState<AdminAccountItem[]>([]);
  const [scheduleSlots, setScheduleSlots] = useState<AvailabilitySlot[]>([]);
  const [bookedSessions, setBookedSessions] = useState<BookedSessionRecord[]>([]);
  const [skillsList, setSkillsList] = useState<ManagedSkillItem[]>([]);
  const [skillRequests, setSkillRequests] = useState<SkillRequestItem[]>([]);
  const [certificatesList, setCertificatesList] = useState<
    CertificateRequestItem[]
  >([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [lastSyncedLabel, setLastSyncedLabel] = useState("baru saja");
  const [actionLoading, setActionLoading] = useState(false);

  // Modal & Toast state
  const [confirm, setConfirm] = useState<{
    action: "approve" | "reject";
    submission: Submission;
  } | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } finally {
      window.location.replace("/auth?tab=masuk");
    }
  };

  const fetchAdminData = useCallback(async () => {
    setIsRefreshing(true);
    setLoadError("");
    try {
      const [
        appRes,
        mentorRes,
        usersRes,
        skillsRes,
        skillReqsRes,
        certsRes,
        schedRes,
        sessionsRes,
      ] = await Promise.all([
        fetch("/api/admin/applications", { cache: "no-store" }).catch(() => null),
        fetch("/api/mentor/list", { cache: "no-store" }).catch(() => null),
        fetch("/api/admin/users", { cache: "no-store" }).catch(() => null),
        fetch("/api/admin/skills", { cache: "no-store" }).catch(() => null),
        fetch("/api/skills/request", { cache: "no-store" }).catch(() => null),
        fetch("/api/admin/certificates", { cache: "no-store" }).catch(() => null),
        fetch("/api/schedules", { cache: "no-store" }).catch(() => null),
        fetch("/api/sessions", { cache: "no-store" }).catch(() => null),
      ]);

      if (skillReqsRes && skillReqsRes.ok) {
        const srData = await skillReqsRes.json();
        setSkillRequests(Array.isArray(srData.requests) ? srData.requests : []);
      }

      // 1. Pengajuan Mentor (data asli dari database)
      if (appRes && appRes.ok) {
        const appData = await appRes.json();
        const realApps = appData.applications || [];
        const mapped: Submission[] = realApps.map((item: any, idx: number) => {
          const name = item.user?.namaLengkap || "Calon Mentor";
          const rawStatus = (item.status || "PENDING").toUpperCase();
          const status =
            rawStatus === "APPROVED"
              ? "approved"
              : rawStatus === "REJECTED"
                ? "rejected"
                : "pending";

          return {
            id: `SUB-${1000 + (item.id || idx)}`,
            realId: item.id,
            name,
            email: item.user?.email || "-",
            initials: getInitials(name),
            tone: CALM_AVATAR,
            university: item.user?.universitas || "Belum diisi",
            program: item.user?.prodi || "Mahasiswa Aktif",
            semester: item.user?.semester
              ? `Semester ${item.user.semester}`
              : "Semester Aktif",
            city: item.user?.domisili || "Indonesia",
            skills: (item.skillsOffered || "")
              .split(",")
              .map((s: string) => s.trim())
              .filter(Boolean),
            experience:
              item.pengalamanMengajar ||
              "Pengalaman mengajar dan membimbing sesama mahasiswa.",
            documentName: item.dokumenNama || "Dokumen_Kredensial.pdf",
            documentUrl: item.dokumenUrl || "#",
            status,
            rejectionReason: item.catatanAdmin || undefined,
            submittedAt: item.createdAt
              ? new Date(item.createdAt).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : "Baru saja",
          };
        });
        setSubmissions(mapped);
      }

      // 2. Direktori Mentor (data asli dari database)
      if (mentorRes && mentorRes.ok) {
        const mentorData = await mentorRes.json();
        const realMentors = mentorData.mentors || [];
        const mappedMentors: Mentor[] = realMentors.map(
          (m: any, idx: number) => {
            const name = m.namaLengkap || "Mentor Mentora";
            return {
              id: `MTR-${200 + (m.id || idx)}`,
              numericId: Number.isFinite(Number(m.id))
                ? Number(m.id)
                : undefined,
              name,
              initials: getInitials(name),
              tone: CALM_AVATAR,
              program: m.prodi || "-",
              university: m.universitas || "Belum diisi",
              city: m.domisili || "-",
              mode: m.modeSesi === "Offline" ? "Tatap Muka" : "Online",
              skills: (m.skills || [])
                .map((s: any) => s.skill?.namaSkill || s.namaSkill)
                .filter(Boolean),
              eduPoints: m.totalPoin || 0,
            };
          },
        );
        setMentorsList(mappedMentors);
      }

      // 3. Akun Pengguna & Koin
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

      // 5. Sertifikat
      if (certsRes && certsRes.ok) {
        const cData = await certsRes.json();
        if (Array.isArray(cData.certificates)) {
          setCertificatesList(cData.certificates);
        }
      }

      // 6. Jadwal & Sesi (data asli dari database tanpa dummy lokal)
      if (sessionsRes && sessionsRes.ok) {
        const sData = await sessionsRes.json();
        setBookedSessions(Array.isArray(sData.sessions) ? sData.sessions : []);
      }

      if (schedRes && schedRes.ok) {
        const scData = await schedRes.json();
        const serverSlots: AvailabilitySlot[] = Array.isArray(scData.slots)
          ? scData.slots
          : [];
        setScheduleSlots(
          [...serverSlots].sort((a, b) =>
            `${a.tanggal} ${a.jamMulai}`.localeCompare(`${b.tanggal} ${b.jamMulai}`),
          ),
        );
      }

      setLastSyncedLabel(
        new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }) + " WIB",
      );
    } catch (error) {
      console.error("Gagal menyinkronkan data admin:", error);
      setLoadError(
        "Sebagian data server belum dapat dimuat. Klik Muat ulang untuk mencoba kembali.",
      );
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  // Auth Guard
  useEffect(() => {
    const verifyAdminAccess = async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!res.ok) {
          router.replace("/auth?tab=masuk");
          return;
        }
        const data = await res.json();
        const currentUser = data.user;

        if (!currentUser || (currentUser.role || "").toLowerCase() !== "admin") {
          setAuthStatus("unauthorized");
          window.setTimeout(() => {
            router.replace("/dashboard");
          }, 1800);
          return;
        }

        setAdminUser(currentUser);
        setAuthStatus("authorized");
        await fetchAdminData();
      } catch (error) {
        console.error("Gagal memverifikasi hak akses admin:", error);
        router.replace("/auth?tab=masuk");
      }
    };

    void verifyAdminAccess();
  }, [router, fetchAdminData]);

  // Review Pengajuan Mentor
  const handleConfirmAction = async (reason?: string) => {
    if (!confirm) return;
    const { action, submission } = confirm;
    setActionLoading(true);

    try {
      if (submission.realId) {
        await fetch(`/api/admin/applications/${submission.realId}/review`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: action === "approve" ? "APPROVE" : "REJECT",
            catatanAdmin: reason || "",
          }),
        }).catch(() => {});
      }

      setSubmissions((prev) =>
        prev.map((item) =>
          item.id === submission.id
            ? {
                ...item,
                status: action === "approve" ? "approved" : "rejected",
                rejectionReason: action === "reject" ? reason : undefined,
              }
            : item,
        ),
      );

      if (action === "approve") {
        const newMentor: Mentor = {
          id: `MTR-${210 + mentorsList.length}`,
          name: submission.name,
          initials: submission.initials,
          tone: CALM_AVATAR,
          program: submission.program,
          university: submission.university,
          city: submission.city,
          mode: "Online",
          skills: submission.skills,
          eduPoints: 50,
        };
        setMentorsList((prev) => [newMentor, ...prev]);

        pushToast({
          tone: "success",
          title: "Mentor disetujui",
          message: `${submission.name} kini aktif sebagai mentor di direktori Mentora.`,
        });
      } else {
        pushToast({
          tone: "danger",
          title: "Pengajuan ditolak",
          message: `Pengajuan ${submission.name} telah ditolak dengan catatan evaluasi.`,
        });
      }
    } finally {
      setActionLoading(false);
      setConfirm(null);
    }
  };

  // Update EduPoints akun
  const handleUpdateCoins = async (userId: number, totalPoin: number) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, totalPoin }),
    });
    if (res.ok) {
      setAccountsList((prev) =>
        prev.map((a) => (a.id === userId ? { ...a, totalPoin } : a)),
      );
      pushToast({
        tone: "success",
        title: "EduPoints diperbarui",
        message: `Saldo akun diperbarui menjadi ${totalPoin} EduPoints.`,
      });
    }
  };

  // CRUD Master Skill
  const handleCreateSkill = async (payload: {
    namaSkill: string;
    kategori: string;
    deskripsi: string;
  }) => {
    const res = await fetch("/api/admin/skills", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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
        tone: "success",
        title: "Skill ditambahkan",
        message: `"${payload.namaSkill}" masuk ke katalog Mentora.`,
      });
    }
  };

  const handleUpdateSkill = async (payload: {
    id: number;
    namaSkill: string;
    kategori: string;
    deskripsi: string;
  }) => {
    const res = await fetch("/api/admin/skills", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      setSkillsList((prev) =>
        prev.map((s) =>
          s.id === payload.id ? { ...s, ...(data.skill || payload) } : s,
        ),
      );
      pushToast({
        tone: "success",
        title: "Skill diperbarui",
        message: `Perubahan pada "${payload.namaSkill}" telah disimpan.`,
      });
    }
  };

  const handleDeleteSkill = async (id: number) => {
    const target = skillsList.find((s) => s.id === id);
    const res = await fetch(`/api/admin/skills?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setSkillsList((prev) => prev.filter((s) => s.id !== id));
      pushToast({
        tone: "danger",
        title: "Skill dihapus",
        message: `Skill "${target?.namaSkill || id}" dihapus dari katalog.`,
      });
    }
  };

  const handleReviewSkillRequest = async (
    id: number,
    action: "APPROVE" | "REJECT",
  ) => {
    const res = await fetch("/api/skills/request", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    if (res.ok) {
      const data = await res.json();
      setSkillRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: action === "APPROVE" ? "APPROVED" : "REJECTED" } : r)),
      );
      if (action === "APPROVE" && data.skill) {
        setSkillsList((prev) => [
          data.skill,
          ...prev.filter((s) => s.id !== data.skill.id),
        ]);
      }
      pushToast({
        tone: action === "APPROVE" ? "success" : "danger",
        title:
          action === "APPROVE"
            ? "Usulan skill disetujui"
            : "Usulan skill ditolak",
        message:
          action === "APPROVE"
            ? `Skill "${data.request?.namaSkill || ""}" kini tersedia untuk semua Mentee & Mentor.`
            : `Usulan skill "${data.request?.namaSkill || ""}" telah ditolak.`,
      });
    }
  };

  // Review Sertifikat
  const handleReviewCertificate = async (
    id: string,
    action: "APPROVE" | "REJECT",
    adminNote?: string,
  ) => {
    const res = await fetch("/api/admin/certificates", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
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
        tone: action === "APPROVE" ? "success" : "danger",
        title:
          action === "APPROVE"
            ? "Sertifikat diterbitkan"
            : "Pengajuan sertifikat ditolak",
        message:
          action === "APPROVE"
            ? `E-Certificate terbit dengan nomor ${data.certificate?.certificateNumber || id}.`
            : `Pengajuan sertifikat ${id} telah ditolak.`,
      });
    }
  };

  if (authStatus === "checking") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas px-4">
        <Loader2
          aria-hidden="true"
          className="size-8 motion-safe:animate-spin text-primary"
        />
        <p role="status" className="text-sm font-semibold text-ink-secondary">
          Memeriksa hak akses administrator...
        </p>
      </div>
    );
  }

  if (authStatus === "unauthorized") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas p-6 text-center">
        <div className="max-w-md space-y-3 rounded-xl border border-danger-soft bg-surface p-6">
          <div className="mx-auto grid size-12 place-items-center rounded-lg bg-danger-tint text-danger">
            <ShieldAlert aria-hidden="true" className="size-6" />
          </div>
          <h1 className="text-lg font-extrabold text-ink">
            Akses ditolak (403)
          </h1>
          <p className="text-sm leading-relaxed text-ink-secondary">
            Halaman ini khusus untuk administrator Mentora. Anda sedang
            dialihkan kembali ke dasbor pengguna.
          </p>
        </div>
      </div>
    );
  }

  const pendingCount = submissions.filter((s) => s.status === "pending").length;
  const pendingCertificatesCount = certificatesList.filter(
    (c) => c.status === "PENDING",
  ).length;
  const activeMeta = ADMIN_TAB_META[tab];

  return (
    <div className="flex min-h-screen bg-canvas text-ink antialiased">
      <AdminSidebar
        tab={tab}
        onChange={setTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        mobileTriggerRef={mobileTriggerRef}
        pendingVerifications={pendingCount}
        pendingCertificates={pendingCertificatesCount}
        adminName={adminUser?.namaLengkap || adminUser?.namaPanggilan || "Admin Mentora"}
        adminEmail={adminUser?.email || "admin@mentora.my.id"}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminNavbar
          pageTitle={activeMeta.pageTitle}
          lastSyncedLabel={lastSyncedLabel}
          adminUser={adminUser}
          onLogout={handleLogout}
          isRefreshing={isRefreshing}
          onRefresh={() => void fetchAdminData()}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          mobileOpen={mobileMenuOpen}
          mobileTriggerRef={mobileTriggerRef}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <p className="mb-5 max-w-2xl text-sm text-ink-secondary">
            {activeMeta.pageDescription}
          </p>

          {loadError && (
            <div
              role="alert"
              className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger-soft bg-danger-tint px-4 py-3 text-sm text-danger"
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
                <span>{loadError}</span>
              </span>
              <button
                type="button"
                onClick={() => void fetchAdminData()}
                className="min-h-9 rounded-lg border border-danger-soft bg-surface px-3 text-xs font-bold text-danger hover:bg-danger-soft"
              >
                Coba lagi
              </button>
            </div>
          )}

          {tab === "overview" && (
            <OverviewTab
              submissions={submissions}
              accounts={accountsList}
              mentors={mentorsList}
              bookedSessionsCount={bookedSessions.length}
              totalSkillsCount={skillsList.length}
              certificates={certificatesList}
              onGoTo={setTab}
              onApprove={(s) => setConfirm({ action: "approve", submission: s })}
              onReject={(s) => setConfirm({ action: "reject", submission: s })}
            />
          )}

          {tab === "accounts" && (
            <AccountsTab
              accounts={accountsList}
              onUpdateCoins={handleUpdateCoins}
            />
          )}

          {tab === "verification" && (
            <VerificationTab
              submissions={submissions}
              onApprove={(s) => setConfirm({ action: "approve", submission: s })}
              onReject={(s) => setConfirm({ action: "reject", submission: s })}
            />
          )}

          {tab === "mentors" && <MentorsTab mentors={mentorsList} />}

          {tab === "schedules" && (
            <SchedulesTab
              slots={scheduleSlots}
              bookedSessions={bookedSessions}
            />
          )}

          {tab === "skills" && (
            <SkillsTab
              skills={skillsList}
              skillRequests={skillRequests}
              onCreateSkill={handleCreateSkill}
              onUpdateSkill={handleUpdateSkill}
              onDeleteSkill={handleDeleteSkill}
              onReviewSkillRequest={handleReviewSkillRequest}
            />
          )}

          {tab === "certificates" && (
            <CertificatesTab
              certificates={certificatesList}
              onReviewCertificate={handleReviewCertificate}
            />
          )}
        </main>

        <footer className="border-t border-line bg-surface px-4 py-4 text-xs text-ink-muted sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <span>Mentora Admin Console</span>
            <span>© {new Date().getFullYear()} Mentora</span>
          </div>
        </footer>
      </div>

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
        onDismiss={(id) =>
          setToasts((prev) => prev.filter((item) => item.id !== id))
        }
      />
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Edit3,
  FileText,
  Loader2,
  LocateFixed,
  MapPin,
  MessageCircle,
  Navigation,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Video,
  X,
  XCircle,
} from "lucide-react";
import { uploadMentorDocument } from "@/lib/upload-mentor-document";
import { dayInWib } from "@/lib/session-date";
import {
  CITY_COORDINATES,
  extractCityName,
  haversineKm,
  resolveCoordinates,
} from "@/lib/community-mentors";
import { cn } from "@/lib/utils";
import MentorDocumentType from "@/components/MentorDocumentType";
import MentorSkillSelector, {
  DEFAULT_REGISTERED_SKILLS,
} from "@/components/MentorSkillSelector";
import ShopeeLocationModal from "@/components/ShopeeLocationModal";
import SkillFilterSelect from "@/components/SkillFilterSelect";
import SearchableCombobox from "@/components/SearchableCombobox";
import {
  PRODI_OPTIONS,
  SEMESTER_OPTIONS,
  UNIVERSITY_OPTIONS,
} from "@/lib/academic-options";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BookingModal, { BookingMentor } from "@/components/BookingModal";
import SessionRatingModal from "@/components/SessionRatingModal";
import {
  Badge,
  FileDropzone,
  Frame,
  FrameFooter,
  FrameHeader,
  FramePanel,
  FrameTitle,
  InlineDot,
  MiniCalendarStrip,
} from "@/components/dashboard-ui/primitives";
import DashboardNavigation, {
  cleanInitials,
  dashboardTab,
  dashboardUrl,
} from "./DashboardNavigation";
import AdminOverview from "./DashboardOverview";
import StudyAgenda from "./StudyAgenda";
import MentorCard from "./MentorCard";
import AvailabilityManager from "./AvailabilityManager";

const PartnerMap = dynamic(() => import("@/components/PartnerMap"), {
  ssr: false,
  loading: () => (
    <div className="rounded-2xl border border-line bg-surface p-6 text-center text-xs font-semibold text-ink-muted">
      Memuat peta sebaran mentor...
    </div>
  ),
});

interface CurrentUser {
  id: number;
  namaLengkap: string;
  namaPanggilan?: string;
  email: string;
  universitas?: string;
  prodi?: string;
  semester?: string;
  domisili?: string;
  tglLahir?: string;
  bio?: string;
  fotoProfil?: string;
  modeSesi?: string;
  role: string;
  statusMentor: string;
  dokumenKredensial?: string;
  totalPoin: number;
  skills: Array<{
    id: number;
    tipe: string;
    level: string;
    skill: { id: number; namaSkill: string; kategori: string };
  }>;
}

interface MentorApplication {
  id: number;
  userId: number;
  skillsOffered: string;
  pengalamanMengajar?: string;
  dokumenUrl: string;
  dokumenNama: string;
  status: string;
  catatanAdmin?: string;
  createdAt: string;
  user: {
    id: number;
    namaLengkap: string;
    email: string;
    universitas?: string;
    prodi?: string;
    semester?: string;
    domisili?: string;
    statusMentor: string;
  };
}

interface MentorUser {
  id: number;
  namaLengkap: string;
  namaPanggilan?: string;
  email?: string;
  universitas?: string;
  prodi?: string;
  semester?: string;
  domisili?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  distanceKm?: number;
  bio?: string;
  pengalamanMengajar?: string;
  tahunPengalaman?: number;
  completedSessionsCount?: number;
  averageRating?: number;
  reviewCount?: number;
  fotoProfil?: string;
  totalPoin: number;
  modeSesi?: string;
  statusMentor: string;
  skills: Array<{
    id: number;
    skill: { id: number; namaSkill: string; kategori: string };
  }>;
}

interface BookedSession {
  id: string;
  mentorId: number | string;
  mentorName: string;
  mentorEmail?: string;
  mentorPhoto?: string;
  menteeId?: number | string;
  menteeName?: string;
  menteeEmail?: string;
  skill: string;
  tanggalSesi: string;
  jamMulai: string;
  jamSelesai: string;
  metode: string;
  lokasi: string;
  topik?: string;
  status: string;
  createdAt: string;
  review?: {
    rating: number;
    comment: string;
    createdAt: string;
  } | null;
}

interface MentorCertificateItem {
  id: string;
  certificateTitle: string;
  skillFocus: string;
  pointsRedeemed: number;
  totalSessionsCompleted: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  certificateNumber?: string;
  adminNote?: string;
  requestedAt: string;
  reviewedAt?: string;
}

const fullDateLabel = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "long",
  timeZone: "UTC",
});

const PAGE_INTRO_COPY: Record<string, { title: string; sub: string }> = {
  mentors: {
    title: "Temukan Mentor Sebayamu",
    sub: "Belajar langsung dari mahasiswa lain yang sudah lebih dulu menguasai materinya — santai, kolaboratif, dan saling berkembang.",
  },
  sessions: {
    title: "Sesi Belajarmu",
    sub: "Pantau jadwal sesi 1-on-1 yang telah kamu pesan atau agendakan bersama mentor.",
  },
  skills: {
    title: "Keahlian Saya",
    sub: "Keahlian yang kamu kuasai dan ingin kamu bagikan kepada sesama mahasiswa.",
  },
  profile: {
    title: "Profil Saya",
    sub: "Informasi akademik dan preferensi belajar yang tampil pada akun Mentora kamu.",
  },
  apply: {
    title: "Status Pengajuan Mentor",
    sub: "Perjalanan pengajuan verifikasi menjadi mentor resmi di komunitas Mentora.",
  },
  overview: {
    title: "Ringkasan Verifikasi",
    sub: "Pantau antrean pengajuan mentor dan status verifikasi akun mahasiswa.",
  },
  admin: {
    title: "Verifikasi Pengajuan Mentor",
    sub: "Tinjau kelayakan dokumen dan verifikasi akun mentor baru.",
  },
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const searchParams = useSearchParams();
  const activeTab = dashboardTab(
    searchParams.get("tab"),
    user?.role === "Admin",
  );
  const sessionView = searchParams.get("view") || "list";
  const showCalendar = sessionView === "calendar";
  const showAvailability = sessionView === "availability";

  const [bookedSessions, setBookedSessions] = useState<BookedSession[]>([]);
  const [bookingMentor, setBookingMentor] = useState<BookingMentor | null>(
    null,
  );
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [todayWib, setTodayWib] = useState(() => dayInWib());
  const [agendaDay, setAgendaDay] = useState<string | null>(null);
  const [bookingDay, setBookingDay] = useState<string>();
  const [brokenImageUrls, setBrokenImageUrls] = useState<
    Record<string, boolean>
  >({});

  const markImageBroken = (url?: string | null) => {
    if (!url) return;
    setBrokenImageUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  useEffect(() => {
    setTodayWib(dayInWib());
  }, []);

  const isSessionForUser = (
    s: BookedSession,
    u: CurrentUser | null,
  ): boolean => {
    if (!u) return false;
    const uid = String(u.id);
    const uEmail = (u.email || "").toLowerCase().trim();
    const isAsMentee =
      (s.menteeId !== undefined &&
        s.menteeId !== null &&
        String(s.menteeId) === uid) ||
      Boolean(
        uEmail &&
          s.menteeEmail &&
          s.menteeEmail.toLowerCase().trim() === uEmail,
      );
    const isAsMentor =
      (s.mentorId !== undefined &&
        s.mentorId !== null &&
        String(s.mentorId) === uid) ||
      Boolean(
        uEmail &&
          s.mentorEmail &&
          s.mentorEmail.toLowerCase().trim() === uEmail,
      );
    return isAsMentee || isAsMentor;
  };

  const loadBookedSessions = async (targetUser: CurrentUser | null = user) => {
    if (!targetUser) {
      setBookedSessions([]);
      return;
    }
    try {
      const res = await fetch("/api/sessions", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const serverSessions: BookedSession[] = Array.isArray(data.sessions)
          ? data.sessions
          : [];
        const filtered = serverSessions
          .filter((s) => isSessionForUser(s, targetUser))
          .sort((a, b) =>
            (b.createdAt || "").localeCompare(a.createdAt || ""),
          );
        setBookedSessions(filtered);
        try {
          localStorage.setItem("mentora_booked_sessions", JSON.stringify(filtered));
        } catch {
          // ignore storage quota errors
        }
        return;
      }
    } catch {
      // Fallback ke cache lokal hanya saat jaringan offline
    }

    try {
      const localRaw: BookedSession[] = JSON.parse(
        localStorage.getItem("mentora_booked_sessions") || "[]",
      );
      const filtered = (Array.isArray(localRaw) ? localRaw : [])
        .filter((s) => isSessionForUser(s, targetUser))
        .sort((a, b) =>
          (b.createdAt || "").localeCompare(a.createdAt || ""),
        );
      setBookedSessions(filtered);
    } catch {
      setBookedSessions([]);
    }
  };

  useEffect(() => {
    if (!user) return;
    void loadBookedSessions(user);

    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        void loadBookedSessions(user);
      }
    };

    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    const pollInterval =
      activeTab === "sessions"
        ? window.setInterval(() => {
            void loadBookedSessions(user);
          }, 10_000)
        : null;

    return () => {
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
      if (pollInterval !== null) window.clearInterval(pollInterval);
    };
  }, [isBookingOpen, user?.id, activeTab]);

  const handleCancelSession = async (sessionId: string) => {
    if (
      !confirm(
        "Apakah kamu yakin ingin membatalkan reservasi sesi belajar ini?",
      )
    ) {
      return;
    }

    const previous = bookedSessions;
    setBookedSessions((prev) => prev.filter((s) => s.id !== sessionId));

    try {
      const res = await fetch(`/api/sessions?id=${encodeURIComponent(sessionId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setBookedSessions(previous);
        alert(err.message || "Gagal membatalkan sesi di server. Silakan coba lagi.");
        return;
      }
      await loadBookedSessions(user);
    } catch {
      setBookedSessions(previous);
      alert("Koneksi bermasalah saat membatalkan sesi.");
    }
  };

  const handleUpdateSessionStatus = async (
    sessionId: string,
    newStatus: "CONFIRMED" | "REJECTED" | "COMPLETED",
  ) => {
    if (
      newStatus === "COMPLETED" &&
      !confirm(
        "Tandai sesi belajar ini sebagai selesai? Mentor akan otomatis mendapatkan +5 EduPoints dan mentee dapat memberikan rating.",
      )
    ) {
      return;
    }

    const previous = bookedSessions;
    setBookedSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, status: newStatus } : s)),
    );

    try {
      const res = await fetch("/api/sessions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: sessionId, status: newStatus }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setBookedSessions(previous);
        alert(err.message || "Gagal memperbarui status sesi di server. Muat ulang halaman dan coba lagi.");
        return;
      }

      await loadBookedSessions(user);
      if (newStatus === "COMPLETED") {
        window.dispatchEvent(new Event("profile-updated"));
        try {
          const meRes = await fetch("/api/auth/me", { cache: "no-store" });
          if (meRes.ok) {
            const meData = await meRes.json();
            if (meData?.user) {
              setUser((prev) =>
                prev
                  ? { ...prev, totalPoin: Number(meData.user.totalPoin ?? prev.totalPoin) }
                  : prev,
              );
            }
          }
        } catch {
          // ignore
        }
      }
    } catch {
      setBookedSessions(previous);
      alert("Koneksi bermasalah saat menyimpan keputusan sesi.");
    }
  };

  // Mentors list state
  const [mentors, setMentors] = useState<MentorUser[]>([]);
  const [mentorListState, setMentorListState] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [mentorListRetry, setMentorListRetry] = useState(0);
  const [searchMentorQuery, setSearchMentorQuery] = useState("");
  const [selectedSkillFilter, setSelectedSkillFilter] = useState("");
  const [selectedCityFilter, setSelectedCityFilter] = useState("");
  const [nearbyLocation, setNearbyLocation] = useState<{
    latitude: number;
    longitude: number;
    label: string;
  } | null>(null);
  const [locatingNearby, setLocatingNearby] = useState(false);
  const [nearbyRadius, setNearbyRadius] = useState<number | null>(null);
  const [mentorSort, setMentorSort] = useState<"default" | "distance" | "poin">("default");
  const [showNearbyMap, setShowNearbyMap] = useState(false);
  const [showDestinationModal, setShowDestinationModal] = useState(false);
  const [showProfileLocationModal, setShowProfileLocationModal] = useState(false);
  const [nearbyStatusMsg, setNearbyStatusMsg] = useState("");
  const [certSubmittingSkill, setCertSubmittingSkill] = useState<string | null>(null);
  const [certSuccessMsg, setCertSuccessMsg] = useState("");
  const [certErrorMsg, setCertErrorMsg] = useState("");
  const [myCertificates, setMyCertificates] = useState<MentorCertificateItem[]>([]);
  const [skillCertProgress, setSkillCertProgress] = useState<
    Record<string, { completedSessions: number; averageRating: number; reviewCount: number }>
  >({});
  const [ratingTargetSession, setRatingTargetSession] = useState<BookedSession | null>(null);

  // Admin applications state
  const [applications, setApplications] = useState<MentorApplication[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [applicationsReady, setApplicationsReady] = useState(false);
  const [adminError, setAdminError] = useState(false);

  // Mentor application form state
  const [selectedApplySkills, setSelectedApplySkills] = useState<string[]>([]);
  const [registeredMasterSkills, setRegisteredMasterSkills] = useState<string[]>(
    DEFAULT_REGISTERED_SKILLS,
  );
  const [applyExperience, setApplyExperience] = useState("");
  const [applyDocName, setApplyDocName] = useState("");
  const [applyDocSize, setApplyDocSize] = useState<number>();
  const [applyDocUrl, setApplyDocUrl] = useState("");
  const [applyLoading, setApplyLoading] = useState(false);
  const [uploadingDocument, setUploadingDocument] = useState(false);
  const [applySuccess, setApplySuccess] = useState(false);
  const [applyError, setApplyError] = useState("");

  // Profile edit state
  const [editProfileMode, setEditProfileMode] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [profileForm, setProfileForm] = useState<{
    namaLengkap: string;
    namaPanggilan: string;
    universitas: string;
    prodi: string;
    semester: string;
    domisili: string;
    bio: string;
    latitude?: number | null;
    longitude?: number | null;
  }>({
    namaLengkap: "",
    namaPanggilan: "",
    universitas: "",
    prodi: "",
    semester: "",
    domisili: "",
    bio: "",
    latitude: null,
    longitude: null,
  });

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      alert("Browser Anda tidak mendukung fitur Geolocation API.");
      return;
    }
    setDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        setProfileForm((prev) => ({
          ...prev,
          latitude: lat,
          longitude: lng,
          domisili: prev.domisili || "Bandung, Jawa Barat",
        }));
        setDetectingLocation(false);
        alert(
          `Lokasi GPS berhasil dideteksi: (${lat}, ${lng}) untuk fitur nearby!`,
        );
      },
      () => {
        setDetectingLocation(false);
        setProfileForm((prev) => ({
          ...prev,
          latitude: -6.974,
          longitude: 107.6303,
          domisili: prev.domisili || "Dayeuhkolot, Bandung",
        }));
        alert(
          "Izin lokasi browser tidak diberikan. Menggunakan koordinat simulasi kampus Bandung (-6.9740, 107.6303).",
        );
      },
      { timeout: 8000 },
    );
  };

  const loadUserData = async () => {
    setLoading(true);
    try {
      const [authRes, profileRes, skillsRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/profile", { cache: "no-store" }),
        fetch("/api/profile/skills", { cache: "no-store" }),
      ]);

      if (authRes.status === 401) {
        setUser(null);
        window.location.replace("/auth?tab=masuk");
        return;
      }
      if (!authRes.ok) throw new Error("Gagal memuat sesi pengguna.");

      const authData = await authRes.json();
      const authUser = authData.user ?? {};

      if (String(authUser.role || "").toUpperCase() === "ADMIN") {
        router.replace("/admin");
        return;
      }
      const isVerifiedMentor =
        String(authUser.role || "").toLowerCase() === "mentor" ||
        authUser.statusMentor === "APPROVED";
      if (isVerifiedMentor && !searchParams.get("tab")) {
        router.replace("/matching");
        return;
      }
      const profileData = profileRes.ok ? await profileRes.json() : {};
      const skillsData = skillsRes.ok ? await skillsRes.json() : {};
      const profile = profileData.profile ?? authUser;

      const skillsFromAPI = [
        ...(skillsData.skillsToLearn ?? []).map((s: any) => ({
          id: Number(s.id),
          tipe: "LEARN",
          level: s.level,
          skill: { id: Number(s.id), namaSkill: s.namaSkill, kategori: "" },
        })),
        ...(skillsData.skillsPossessed ?? []).map((s: any) => ({
          id: Number(s.id),
          tipe: "TEACH",
          level: s.level,
          skill: { id: Number(s.id), namaSkill: s.namaSkill, kategori: "" },
        })),
      ];

      const fallbackSkills = (authUser.skills ?? []).map((s: any) => ({
        ...s,
        tipe:
          String(s.type ?? s.tipe).toLowerCase() === "learn"
            ? "LEARN"
            : "TEACH",
        skill: s.skill ?? s.skills,
      }));

      const mergedUser: CurrentUser = {
        ...authUser,
        ...profile,
        id: Number(profile.id ?? authUser.id),
        namaLengkap: profile.namaLengkap ?? authUser.namaLengkap ?? "",
        email: profile.email ?? authUser.email ?? "",
        role: authUser.role ?? profile.role ?? "Mentee",
        statusMentor: authUser.statusMentor ?? profile.statusMentor ?? "NONE",
        totalPoin: Number(authUser.totalPoin ?? profile.totalPoin ?? 0),
        skills: skillsRes.ok ? skillsFromAPI : fallbackSkills,
      };

      setUser(mergedUser);
      const ownedForApply = Array.from(
        new Set(
          (mergedUser.skills || [])
            .filter((s) => String(s.tipe || (s as any).type).toUpperCase() === "TEACH")
            .map((s) => String(s.skill?.namaSkill || (s as any).namaSkill || "").trim())
            .filter(Boolean),
        ),
      );
      setSelectedApplySkills((prev) => (prev.length > 0 ? prev : ownedForApply));
      fetch("/api/skills", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          const names = (d?.skills || [])
            .map((s: any) => String(s?.namaSkill || s?.nama_skill || "").trim())
            .filter(Boolean);
          if (names.length > 0) {
            setRegisteredMasterSkills(Array.from(new Set(names)));
          }
        })
        .catch(() => {});
      setProfileForm({
        namaLengkap: mergedUser.namaLengkap,
        namaPanggilan: mergedUser.namaPanggilan ?? "",
        universitas: mergedUser.universitas ?? "",
        prodi: mergedUser.prodi ?? "",
        semester: mergedUser.semester ?? "",
        domisili: mergedUser.domisili ?? "",
        bio: mergedUser.bio ?? "",
        latitude: (mergedUser as any).latitude ?? null,
        longitude: (mergedUser as any).longitude ?? null,
      });
    } catch (err) {
      console.error("LOAD DASHBOARD ERROR:", err);
      if (user) alert("Gagal memperbarui data pengguna.");
    } finally {
      setLoading(false);
    }
  };

  const loadAdminApplications = async () => {
    if (!user || user.role !== "Admin") return;
    setAdminLoading(true);
    setAdminError(false);
    try {
      const res = await fetch("/api/admin/applications");
      if (!res.ok) throw new Error("Pengajuan mentor belum bisa dimuat.");
      const data = await res.json();
      setApplications(data.applications || []);
      setApplicationsReady(true);
    } catch (err) {
      setAdminError(true);
      setApplicationsReady(false);
      console.error(err);
    } finally {
      setAdminLoading(false);
    }
  };

  useEffect(() => {
    loadUserData();
    const handleSync = () => {
      void loadUserData();
      setMentorListRetry((n) => n + 1);
    };
    window.addEventListener("profile-updated", handleSync);
    window.addEventListener("focus", handleSync);
    return () => {
      window.removeEventListener("profile-updated", handleSync);
      window.removeEventListener("focus", handleSync);
    };
  }, []);

  useEffect(() => {
    if (!user || activeTab !== "mentors") return;
    let isSubscribed = true;
    const load = async () => {
      setMentorListState("loading");
      try {
        const response = await fetch("/api/mentor/list", { cache: "no-store" });
        if (!response.ok) throw new Error("Daftar mentor belum bisa dimuat.");
        const data = await response.json();
        if (isSubscribed) {
          const loaded = (data.mentors || []) as MentorUser[];
          setMentors(loaded);
          setMentorListState("ready");
        }
      } catch {
        if (isSubscribed) setMentorListState("error");
      }
    };
    void load();
    return () => {
      isSubscribed = false;
    };
  }, [activeTab, user?.id, mentorListRetry]);

  useEffect(() => {
    if (!user || activeTab !== "apply") return;
    let active = true;
    const syncStatus = async () => {
      try {
        const [res, certRes] = await Promise.all([
          fetch("/api/auth/me", { cache: "no-store" }),
          fetch("/api/admin/certificates", { cache: "no-store" }).catch(() => null),
        ]);
        if (certRes && certRes.ok && active) {
          const cData = await certRes.json().catch(() => null);
          if (Array.isArray(cData?.certificates)) {
            setMyCertificates(cData.certificates);
          }
          if (cData?.skillProgress && typeof cData.skillProgress === "object") {
            setSkillCertProgress(cData.skillProgress);
          }
        }
        if (!res.ok || !active) return;
        const data = await res.json();
        const latest = data?.user;
        if (!latest || !active) return;
        setUser((prev) =>
          prev
            ? {
                ...prev,
                role: latest.role ?? prev.role,
                statusMentor: latest.statusMentor ?? prev.statusMentor,
                totalPoin: Number(latest.totalPoin ?? prev.totalPoin),
              }
            : prev,
        );
      } catch {
        // ignore silent refresh error
      }
    };
    void syncStatus();
    return () => {
      active = false;
    };
  }, [activeTab, user?.id]);

  useEffect(() => {
    if (user?.role === "Admin") {
      loadAdminApplications();
    }
  }, [user]);

  const handleUploadCredential = async (file: File) => {
    setApplyError("");
    const MAX_SIZE = 4.5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      setApplyError(
        `Ukuran berkas (${(file.size / (1024 * 1024)).toFixed(1)} MB) melebihi batas maksimal 4.5 MB serverless. Harap kompres berkas atau pilih dokumen yang lebih kecil.`
      );
      return;
    }
    setUploadingDocument(true);
    try {
      const doc = await uploadMentorDocument(file);
      setApplyDocName(doc.fileName);
      setApplyDocSize(file.size);
      setApplyDocUrl(doc.fileUrl);
    } catch (error) {
      setApplyDocName("");
      setApplyDocSize(undefined);
      setApplyDocUrl("");
      setApplyError(
        error instanceof Error ? error.message : "Gagal mengunggah berkas."
      );
    } finally {
      setUploadingDocument(false);
    }
  };

  const handleApplyMentor = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setApplyError("");
    if (selectedApplySkills.length === 0 || !applyDocUrl || uploadingDocument) {
      setApplyError("Mohon pilih minimal satu keahlian yang ingin diajarkan dan unggah dokumen kredensial terlebih dahulu.");
      return;
    }
    setApplyLoading(true);
    try {
      const res = await fetch("/api/mentor/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skillsOffered: selectedApplySkills.join(", "),
          pengalamanMengajar: applyExperience,
          dokumenNama: applyDocName,
          dokumenUrl: applyDocUrl,
          jenisDokumen: new FormData(e.currentTarget).get("jenisDokumen"),
        }),
      });

      if (res.ok) {
        setApplySuccess(true);
        setApplyError("");
        await loadUserData();
      } else {
        const d = await res.json().catch(() => ({}));
        setApplyError(d.message || "Gagal mengirim pengajuan.");
      }
    } catch {
      setApplyError("Terjadi kesalahan pada server saat mengirim pengajuan.");
    } finally {
      setApplyLoading(false);
    }
  };

  const handleReviewApplication = async (
    appId: number,
    action: "APPROVE" | "REJECT",
  ) => {
    const confirmMsg =
      action === "APPROVE"
        ? "Apakah Anda yakin ingin menyetujui dan mengaktifkan akun pengguna ini menjadi Mentor?"
        : "Apakah Anda yakin ingin menolak pengajuan ini?";
    if (!confirm(confirmMsg)) return;

    try {
      const res = await fetch(`/api/admin/applications/${appId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      if (res.ok) {
        await loadAdminApplications();
        alert(
          action === "APPROVE"
            ? "Pengajuan berhasil disetujui. Pengguna kini berstatus Mentor aktif."
            : "Pengajuan telah ditolak.",
        );
      } else {
        alert("Gagal memproses review.");
      }
    } catch {
      alert("Terjadi kesalahan server.");
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || "Gagal memperbarui profil.");
        return;
      }
      window.dispatchEvent(new Event("profile-updated"));
      await loadUserData();
      setEditProfileMode(false);
      alert("Profil berhasil diperbarui!");
    } catch (err) {
      console.error("SAVE PROFILE ERROR:", err);
      alert("Terjadi kesalahan saat menyimpan profil.");
    }
  };

  const isSelfMentor = (m: MentorUser) => {
    if (!user) return false;
    if (user.id && m.id && String(m.id) === String(user.id)) return true;
    if (user.email && m.email && user.email.toLowerCase() === m.email.toLowerCase()) return true;
    if (user.namaLengkap && m.namaLengkap && user.namaLengkap.trim().toLowerCase() === m.namaLengkap.trim().toLowerCase()) return true;
    return false;
  };

  const taughtSkills =
    user?.skills?.filter(
      (s) => String(s.tipe || (s as any).type).toUpperCase() === "TEACH",
    ) || [];
  const learnedSkills =
    user?.skills?.filter(
      (s) => String(s.tipe || (s as any).type).toUpperCase() === "LEARN",
    ) || [];

  const activateNearbyFinder = () => {
    setLocatingNearby(true);
    setNearbyStatusMsg("");

    const applyFallback = () => {
      const userCity = extractCityName(user?.domisili);
      const cityKey = userCity.toLowerCase();
      const matchedCity = CITY_COORDINATES[cityKey] || CITY_COORDINATES.bandung;
      setNearbyLocation({
        latitude: matchedCity.lat,
        longitude: matchedCity.lng,
        label: matchedCity.label,
      });
      setMentorSort("distance");
      setNearbyStatusMsg(
        `Menggunakan titik pusat ${matchedCity.label} untuk menyusun mentor terdekat.`,
      );
      setLocatingNearby(false);
    };

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      applyFallback();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const next = {
          latitude: Number(coords.latitude.toFixed(6)),
          longitude: Number(coords.longitude.toFixed(6)),
          label: "Lokasi GPS Kamu",
        };
        setNearbyLocation(next);
        setMentorSort("distance");
        setNearbyStatusMsg("Lokasi GPS aktif — mentor diurutkan dari jarak terdekat.");
        setLocatingNearby(false);
        fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ latitude: next.latitude, longitude: next.longitude }),
        }).catch(() => {});
      },
      applyFallback,
      { timeout: 8000, enableHighAccuracy: true },
    );
  };

  const handleRequestCertificate = async (skillName: string) => {
    if (!user || certSubmittingSkill) return;
    const cleanSkill = skillName.trim();
    if (!cleanSkill) return;
    setCertSubmittingSkill(cleanSkill);
    setCertSuccessMsg("");
    setCertErrorMsg("");
    try {
      const completedForSkill =
        skillCertProgress[cleanSkill.toLowerCase()]?.completedSessions ??
        bookedSessions.filter(
          (s) =>
            String(s.status).toUpperCase() === "COMPLETED" &&
            String(s.skill || "").trim().toLowerCase() === cleanSkill.toLowerCase() &&
            (String(s.mentorId) === String(user.id) ||
              (user.email && s.mentorEmail?.toLowerCase() === user.email.toLowerCase())),
        ).length;

      const res = await fetch("/api/admin/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          certificateTitle: `Sertifikat Keahlian Mentoring — ${cleanSkill}`,
          skillFocus: cleanSkill,
          pointsRedeemed: 5,
          totalSessionsCompleted: completedForSkill,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (data.certificate) {
          setMyCertificates((prev) => [
            data.certificate,
            ...prev.filter((c) => c.id !== data.certificate.id),
          ]);
        }
        setCertSuccessMsg(
          `Pengajuan Sertifikat Keahlian bidang "${cleanSkill}" berhasil dikirim ke Admin Mentora!`,
        );
      } else {
        setCertErrorMsg(data.message || "Gagal mengirim pengajuan sertifikat.");
      }
    } catch {
      setCertErrorMsg("Gagal mengirim pengajuan sertifikat. Periksa koneksi internetmu.");
    } finally {
      setCertSubmittingSkill(null);
    }
  };

  const query = searchMentorQuery.trim().toLocaleLowerCase("id");
  const hasActiveFilter = Boolean(
    query || selectedSkillFilter || selectedCityFilter || nearbyRadius !== null,
  );
  const skillOptions = Array.from(
    new Set(
      mentors.flatMap((mentor) =>
        mentor.skills.map((item) => item.skill?.namaSkill || (item as any).namaSkill || ""),
      ).filter(Boolean),
    ),
  ).sort((a, b) => a.localeCompare(b, "id"));

  const enrichedMentors = mentors
    .filter((mentor) => !isSelfMentor(mentor))
    .map((mentor, idx) => {
      const city = mentor.city || extractCityName(mentor.domisili);
      const coords = resolveCoordinates(
        mentor.domisili,
        mentor.latitude,
        mentor.longitude,
        mentor.id || idx,
      );
      const distanceKm = nearbyLocation
        ? haversineKm(
            nearbyLocation.latitude,
            nearbyLocation.longitude,
            coords.latitude,
            coords.longitude,
          )
        : mentor.distanceKm;
      return {
        ...mentor,
        city,
        latitude: coords.latitude,
        longitude: coords.longitude,
        distanceKm,
      };
    });

  const cityOptions = Array.from(
    new Set(enrichedMentors.map((m) => m.city).filter((c): c is string => Boolean(c && c !== "Lainnya"))),
  ).sort((a, b) => a.localeCompare(b, "id"));

  const visibleMentors = enrichedMentors
    .filter((mentor) => {
      if (
        selectedSkillFilter &&
        !mentor.skills.some(
          (item) => (item.skill?.namaSkill || (item as any).namaSkill) === selectedSkillFilter,
        )
      ) {
        return false;
      }
      if (
        selectedCityFilter &&
        mentor.city?.toLowerCase() !== selectedCityFilter.toLowerCase() &&
        !mentor.domisili?.toLowerCase().includes(selectedCityFilter.toLowerCase())
      ) {
        return false;
      }
      if (
        nearbyLocation &&
        nearbyRadius !== null &&
        typeof mentor.distanceKm === "number" &&
        mentor.distanceKm > nearbyRadius
      ) {
        return false;
      }
      if (
        query &&
        ![
          mentor.namaLengkap,
          mentor.namaPanggilan,
          mentor.universitas,
          mentor.prodi,
          mentor.domisili,
          mentor.city,
        ].some((value) => value?.toLocaleLowerCase("id").includes(query))
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (mentorSort === "distance" && nearbyLocation) {
        return (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity);
      }
      if (mentorSort === "poin") {
        return (b.totalPoin ?? 0) - (a.totalPoin ?? 0);
      }
      return 0;
    });

  const pendingApps = applications.filter((a) => a.status === "PENDING").length;

  const bookedDaysSet = new Set(
    bookedSessions
      .filter((s) => s.status === "BOOKED" || s.status === "CONFIRMED" || s.status === "PENDING")
      .map((s) => s.tanggalSesi),
  );
  const activeMiniDay = agendaDay ?? todayWib;
  const displayedSessions = agendaDay
    ? bookedSessions.filter((s) => s.tanggalSesi === agendaDay)
    : bookedSessions;

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas">
        <Navbar />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
          {loading ? (
            <div
              role="status"
              aria-label="Memuat dashboard"
              className="flex flex-col gap-6 motion-safe:animate-pulse"
            >
              <div className="h-12 w-72 rounded-xl bg-line/60" />
              <div className="h-10 border-b border-line" />
              <div className="h-64 rounded-2xl border border-line bg-surface" />
            </div>
          ) : (
            <Frame className="mx-auto mt-8 max-w-md">
              <FramePanel className="flex flex-col items-center gap-3 text-center">
                <p role="status" className="text-sm font-semibold text-ink">
                  Dashboard belum bisa dimuat.
                </p>
                <button
                  type="button"
                  onClick={loadUserData}
                  className="action-primary inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold transition-colors"
                >
                  Coba lagi
                </button>
              </FramePanel>
            </Frame>
          )}
        </main>
        <Footer workspace />
      </div>
    );
  }

  const openBooking = (mentor: BookingMentor) => {
    setBookingMentor(mentor);
    setIsBookingOpen(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar />

      <main className="flex-1 bg-canvas">
        <DashboardNavigation
          active={activeTab}
          user={user}
          sessionCount={bookedSessions.length}
          pendingCount={pendingApps}
        />

        <header className="border-b border-line bg-surface">
          <div className="mx-auto w-full max-w-7xl px-4 pt-8 pb-6 sm:px-6 md:pt-10 md:pb-7 lg:px-8">
            <p className="mb-2 text-xs font-bold tracking-[0.14em] text-primary uppercase">
              {user.role.toLowerCase() === "mentor" ||
              user.statusMentor === "APPROVED"
                ? "Ruang Mentor Mentora"
                : "Dasbor Mentora"}
            </p>
            <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              {PAGE_INTRO_COPY[activeTab]?.title || "Dasbor Pembelajaran"}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-secondary">
              {PAGE_INTRO_COPY[activeTab]?.sub ||
                "Kelola aktivitas belajar dan mentoring kamu di Mentora."}
            </p>
          </div>
        </header>

        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          {/* ================= ADMIN OVERVIEW ================= */}
          {activeTab === "overview" && user.role === "Admin" && (
            <div className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-end gap-4">
                <button
                  type="button"
                  onClick={loadAdminApplications}
                  disabled={adminLoading}
                  className="action-secondary inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors disabled:opacity-60"
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  <span>{adminLoading ? "Memuat…" : "Muat ulang"}</span>
                </button>
              </div>

              <AdminOverview
                applications={applicationsReady ? applications : null}
                error={adminError}
              />
            </div>
          )}

          {/* ================= TAB 1: DAFTAR MENTOR ================= */}
          {activeTab === "mentors" && (
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-ink-muted">
                  Pilih mentor mahasiswa untuk menjadwalkan sesi belajar 1-on-1.
                </p>

                {mentorListState === "ready" && (
                  <span className="rounded-full border border-line bg-surface px-3.5 py-1 text-xs font-semibold text-ink-muted shadow-2xs">
                    Menampilkan <strong className="font-bold text-primary">{visibleMentors.length}</strong> Mentor
                  </span>
                )}
              </div>

              <div className="rounded-2xl border border-line bg-surface p-3.5 shadow-soft-card sm:p-5 space-y-3.5">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div
                    role="search"
                    aria-label="Pencarian mentor"
                    className="relative w-full md:flex-1 md:max-w-lg"
                  >
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted sm:left-4"
                    />
                    <input
                      type="search"
                      value={searchMentorQuery}
                      onChange={(event) =>
                        setSearchMentorQuery(event.target.value)
                      }
                      aria-label="Cari mentor, kampus, prodi, atau daerah"
                      placeholder="Cari nama mentor, kampus, prodi, daerah..."
                      className="w-full rounded-full border border-line bg-canvas py-2 pr-9 pl-10 text-xs text-ink placeholder:text-ink-muted transition-colors focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary-accent/20 sm:py-2.5 sm:pr-10 sm:pl-11 sm:text-sm"
                    />
                    {searchMentorQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchMentorQuery("")}
                        aria-label="Bersihkan pencarian"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                      >
                        <X aria-hidden="true" className="size-4" />
                      </button>
                    )}
                  </div>

                  {skillOptions.length > 0 && (
                    <SkillFilterSelect
                      id="dashboard-skill-filter"
                      skills={skillOptions}
                      value={selectedSkillFilter}
                      onChange={setSelectedSkillFilter}
                    />
                  )}
                </div>

                {/* Nearby Peer-Finder & Pemilih Kota Tujuan ala Shopee (FR-09) */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-line/70 pt-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Pemilih Kota Tujuan (Shopee-style Location Picker) */}
                    <button
                      type="button"
                      onClick={() => setShowDestinationModal(true)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition shadow-2xs",
                        selectedCityFilter || nearbyLocation
                          ? "border-primary bg-primary-tint text-primary"
                          : "border-primary/30 bg-primary-tint/50 text-primary hover:bg-primary-soft/60",
                      )}
                    >
                      <MapPin className="size-3.5 shrink-0" />
                      <span>
                        {selectedCityFilter
                          ? `Tujuan: ${selectedCityFilter} (Ganti)`
                          : nearbyLocation
                            ? `Lokasi: ${nearbyLocation.label} (Ganti)`
                            : "Pilih Kota Tujuan (mis. Malang)"}
                      </span>
                    </button>

                    {/* Filter Daerah / Kota Cepat */}
                    <div className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-canvas px-3 py-1.5">
                      <label htmlFor="city-filter" className="sr-only">
                        Filter Daerah
                      </label>
                      <select
                        id="city-filter"
                        value={selectedCityFilter}
                        onChange={(e) => {
                          const nextCity = e.target.value;
                          setSelectedCityFilter(nextCity);
                          if (nextCity) {
                            const info = CITY_COORDINATES[nextCity.toLowerCase()];
                            if (info) {
                              setNearbyLocation({
                                latitude: info.lat,
                                longitude: info.lng,
                                label: info.label,
                              });
                              setMentorSort("distance");
                              setNearbyStatusMsg(
                                `Menampilkan mentor di sekitar ${info.label} (urut terdekat).`,
                              );
                            }
                          }
                        }}
                        className="bg-transparent text-xs font-bold text-ink outline-none cursor-pointer"
                      >
                        <option value="">Semua Daerah</option>
                        {cityOptions.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Tombol Aktifkan Nearby Peer-Finder */}
                    <button
                      type="button"
                      onClick={activateNearbyFinder}
                      disabled={locatingNearby}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition shadow-2xs disabled:opacity-60",
                        nearbyLocation
                          ? "border-primary bg-primary-soft text-primary"
                          : "border-line bg-surface text-ink-secondary hover:border-primary hover:text-primary",
                      )}
                    >
                      <LocateFixed
                        className={cn("size-3.5", locatingNearby && "animate-spin")}
                      />
                      <span>
                        {locatingNearby
                          ? "Mencari lokasi..."
                          : nearbyLocation
                            ? `Terdekat (${nearbyLocation.label})`
                            : "Nearby Peer-Finder (GPS)"}
                      </span>
                    </button>

                    {/* Filter Radius Jarak saat Lokasi Aktif */}
                    {nearbyLocation && (
                      <select
                        aria-label="Filter radius jarak"
                        value={nearbyRadius === null ? "" : String(nearbyRadius)}
                        onChange={(e) =>
                          setNearbyRadius(e.target.value ? Number(e.target.value) : null)
                        }
                        className="rounded-xl border border-primary/30 bg-primary-soft/50 px-3 py-1.5 text-xs font-bold text-primary outline-none cursor-pointer"
                      >
                        <option value="">Semua Radius</option>
                        <option value="5">Radius ≤ 5 km</option>
                        <option value="15">Radius ≤ 15 km</option>
                        <option value="50">Radius ≤ 50 km</option>
                        <option value="150">Radius ≤ 150 km</option>
                      </select>
                    )}

                    {/* Urutkan */}
                    <select
                      aria-label="Urutkan mentor"
                      value={mentorSort}
                      onChange={(e) => setMentorSort(e.target.value as any)}
                      className="rounded-xl border border-line bg-canvas px-3 py-1.5 text-xs font-bold text-ink-secondary outline-none cursor-pointer"
                    >
                      <option value="default">Urutan Default</option>
                      {nearbyLocation && (
                        <option value="distance">Jarak Terdekat (km)</option>
                      )}
                      <option value="poin">EduPoints Tertinggi</option>
                    </select>
                  </div>

                  {/* Toggle Peta Sebaran Mentor & Tautan Pencocokan */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-expanded={showNearbyMap}
                      onClick={() => setShowNearbyMap((v) => !v)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition shadow-2xs",
                        showNearbyMap
                          ? "border-primary bg-primary text-white"
                          : "border-line bg-surface text-primary hover:bg-primary-soft/50",
                      )}
                    >
                      <Navigation className="size-3.5" />
                      <span>{showNearbyMap ? "Tutup Peta" : "Peta Mentor"}</span>
                    </button>

                    {hasActiveFilter && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchMentorQuery("");
                          setSelectedSkillFilter("");
                          setSelectedCityFilter("");
                          setNearbyRadius(null);
                        }}
                        className="text-xs font-bold text-danger hover:underline px-1.5"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                {nearbyStatusMsg && (
                  <p className="text-[11px] font-medium text-primary">
                    📍 {nearbyStatusMsg}
                  </p>
                )}
              </div>

              {/* Peta Nearby Peer-Finder Interaktif */}
              {showNearbyMap && (
                <PartnerMap
                  partners={visibleMentors.map((m) => ({
                    id: String(m.id),
                    namaLengkap: m.namaLengkap,
                    domisili: m.domisili || m.city || "",
                    universitas: m.universitas || "",
                    modeSesi: m.modeSesi || "Fleksibel",
                    skillsDitawarkan: (m.skills || [])
                      .map((s) => s.skill?.namaSkill || (s as any).namaSkill || "")
                      .filter(Boolean),
                    isVerifiedMentor: true,
                    distanceKm: m.distanceKm,
                  }))}
                />
              )}

              {bookingDay && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary-border bg-primary-soft/50 px-5 py-3 text-sm text-ink-secondary">
                  <span>
                    Tanggal sesi pilihanmu:{" "}
                    <strong className="font-semibold text-ink">
                      {fullDateLabel.format(new Date(bookingDay + "T00:00:00Z"))}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setBookingDay(undefined)}
                    className="min-h-9 font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    Hapus tanggal
                  </button>
                </div>
              )}

              {mentorListState !== "ready" ? (
                <div className="rounded-3xl border border-line bg-surface p-6">
                  {mentorListState === "loading" ? (
                    <div
                      role="status"
                      aria-label="Memuat daftar mentor"
                      className="grid grid-cols-1 gap-6 motion-safe:animate-pulse md:grid-cols-2 lg:grid-cols-3"
                    >
                      <div className="h-64 rounded-2xl bg-canvas" />
                      <div className="h-64 rounded-2xl bg-canvas" />
                      <div className="h-64 rounded-2xl bg-canvas" />
                    </div>
                  ) : (
                    <div
                      role="status"
                      className="flex flex-wrap items-center justify-between gap-3 text-sm text-ink-secondary"
                    >
                      <span>Daftar mentor belum bisa dimuat.</span>
                      <button
                        type="button"
                        onClick={() => setMentorListRetry((n) => n + 1)}
                        className="action-secondary min-h-10 rounded-full px-4 text-xs font-semibold transition-colors"
                      >
                        Coba lagi
                      </button>
                    </div>
                  )}
                </div>
              ) : visibleMentors.length === 0 ? (
                <div className="mx-auto max-w-lg rounded-3xl border border-line bg-surface p-12 text-center">
                  <h3 className="text-base font-bold text-ink">
                    {hasActiveFilter
                      ? "Tidak ada mentor ditemukan"
                      : "Belum ada mentor tersedia"}
                  </h3>
                  <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-ink-muted sm:text-sm">
                    {hasActiveFilter
                      ? "Coba kata kunci lain atau hapus filter keahlian untuk melihat seluruh mentor."
                      : user.role.toLowerCase() === "mentor" ||
                          user.statusMentor === "APPROVED"
                        ? "Kamu juga bisa mencari mentee atau sesama mentor melalui Cari Partner."
                        : "Belum ada mentor terverifikasi lainnya saat ini. Pantau berkala atau ajukan dirimu sebagai mentor."}
                  </p>
                  <div className="mt-5">
                    {hasActiveFilter ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchMentorQuery("");
                          setSelectedSkillFilter("");
                          setSelectedCityFilter("");
                          setNearbyRadius(null);
                        }}
                        className="action-secondary inline-flex min-h-10 items-center rounded-full px-5 text-xs font-semibold transition-colors"
                      >
                        Hapus filter pencarian
                      </button>
                    ) : user.role.toLowerCase() === "mentor" ||
                      user.statusMentor === "APPROVED" ? (
                      <Link
                        href="/matching"
                        className="action-primary inline-flex min-h-10 items-center rounded-full px-5 text-xs font-bold transition-colors"
                      >
                        Cari partner belajar
                      </Link>
                    ) : (
                      <Link
                        href="/dashboard?tab=apply"
                        className="action-primary inline-flex min-h-10 items-center rounded-full px-5 text-xs font-bold transition-colors"
                      >
                        Ajukan jadi mentor
                      </Link>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {visibleMentors.map((mentor) => (
                    <MentorCard
                      key={mentor.id}
                      mentor={mentor}
                      own={mentor.id === user.id}
                      onBook={openBooking}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 2: SESI BELAJAR ================= */}
          {activeTab === "sessions" && (
            <div className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <nav
                  aria-label="Tampilan sesi belajar"
                  className="inline-flex flex-wrap rounded-full border border-line bg-surface p-1 shadow-2xs"
                >
                  {[
                    {
                      label: "Daftar sesi",
                      key: "list",
                      href: dashboardUrl("sessions"),
                    },
                    {
                      label: "Kalender",
                      key: "calendar",
                      href: dashboardUrl("sessions") + "&view=calendar",
                    },
                    {
                      label: "Jadwal ketersediaan",
                      key: "availability",
                      href: dashboardUrl("sessions") + "&view=availability",
                    },
                  ].map((view) => (
                    <Link
                      key={view.href}
                      href={view.href}
                      aria-current={
                        sessionView === view.key ? "page" : undefined
                      }
                      className={`inline-flex min-h-9 items-center rounded-full px-4 text-xs font-semibold transition-colors sm:text-sm ${
                        sessionView === view.key
                          ? "bg-primary-soft text-primary font-bold shadow-2xs"
                          : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      {view.label}
                    </Link>
                  ))}
                </nav>

                <button
                  type="button"
                  onClick={() => router.push(dashboardUrl("mentors"))}
                  className="action-primary inline-flex min-h-10 items-center gap-1.5 rounded-full px-5 text-xs font-bold transition-colors sm:text-sm shadow-xs"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Pesan sesi</span>
                </button>
              </div>

              {showAvailability ? (
                <AvailabilityManager
                  mentorId={user.id}
                  mentorName={user.namaLengkap || user.namaPanggilan || "Pengguna"}
                  bookedSessions={bookedSessions}
                />
              ) : showCalendar ? (
                <Frame>
                  <FramePanel padded={false}>
                    <StudyAgenda
                      sessions={bookedSessions}
                      chosenDay={agendaDay}
                      onChooseDay={setAgendaDay}
                      canBook={user.role !== "Admin"}
                      onPickMentor={() => {
                        setBookingDay(agendaDay ?? todayWib);
                        router.push(dashboardUrl("mentors"));
                      }}
                    />
                  </FramePanel>
                </Frame>
              ) : (
                <Frame>
                  <FramePanel>
                    <MiniCalendarStrip
                      today={todayWib}
                      selectedDay={agendaDay}
                      bookedDays={bookedDaysSet}
                      onSelectDay={(day) => {
                        setAgendaDay(day);
                      }}
                    />
                  </FramePanel>

                  {/* Filter Status Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/60 bg-canvas/40 px-4 py-2.5 sm:px-6">
                    <p className="text-xs text-ink-secondary">
                      {agendaDay ? (
                        <span>
                          Menampilkan jadwal tanggal:{" "}
                          <strong className="font-bold text-ink">
                            {fullDateLabel.format(
                              new Date(agendaDay + "T00:00:00Z"),
                            )}
                          </strong>{" "}
                          ({displayedSessions.length} sesi)
                        </span>
                      ) : (
                        <span>
                          Menampilkan{" "}
                          <strong className="font-bold text-ink">
                            semua sesi belajar
                          </strong>{" "}
                          ({bookedSessions.length} sesi terdaftar)
                        </span>
                      )}
                    </p>
                    {agendaDay && (
                      <button
                        type="button"
                        onClick={() => setAgendaDay(null)}
                        className="text-xs font-bold text-primary hover:underline"
                      >
                        Tampilkan semua sesi
                      </button>
                    )}
                  </div>

                  {displayedSessions.length > 0 ? (
                    displayedSessions.map((session) => {
                      const isIncomingMentorOrder =
                        String(user.id) === String(session.mentorId) ||
                        Boolean(
                          user.email &&
                            session.mentorEmail &&
                            user.email.toLowerCase() ===
                              session.mentorEmail.toLowerCase(),
                        );
                      const partnerDisplayName = isIncomingMentorOrder
                        ? session.menteeName || "Mahasiswa Mentee"
                        : session.mentorName;
                      const partnerDisplayPhoto = isIncomingMentorOrder
                        ? ""
                        : session.mentorPhoto || "";
                      const chatTargetId = isIncomingMentorOrder
                        ? session.menteeId
                        : session.mentorId;

                      return (
                      <article
                        key={session.id}
                        className="flex flex-col gap-4 bg-surface px-4 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between"
                      >
                        <div className="flex min-w-0 items-start gap-3 sm:gap-3.5">
                          {partnerDisplayPhoto &&
                          !brokenImageUrls[partnerDisplayPhoto] ? (
                            <img
                              src={partnerDisplayPhoto}
                              alt={partnerDisplayName}
                              onError={() =>
                                markImageBroken(partnerDisplayPhoto)
                              }
                              className="size-10 shrink-0 rounded-xl border border-line object-cover object-top sm:size-11"
                            />
                          ) : (
                            <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-primary-soft text-xs font-extrabold text-primary sm:size-11 sm:text-sm">
                              {cleanInitials(partnerDisplayName)}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                              <h3 className="text-sm font-bold text-ink sm:text-base">
                                {partnerDisplayName}
                              </h3>
                              {isIncomingMentorOrder && (
                                <Badge variant="outline">
                                  Pesanan Masuk (Sebagai Mentor)
                                </Badge>
                              )}
                              {session.status === "PENDING" ? (
                                <Badge variant="warning-light">
                                  {isIncomingMentorOrder
                                    ? "Menunggu Persetujuanmu"
                                    : "Menunggu Persetujuan Mentor"}
                                </Badge>
                              ) : session.status === "REJECTED" ? (
                                <Badge variant="destructive-light">
                                  Ditolak Mentor
                                </Badge>
                              ) : session.status === "COMPLETED" ? (
                                <Badge variant="success-light">
                                  Sesi Selesai
                                </Badge>
                              ) : (
                                <Badge variant="success-light">
                                  Terkonfirmasi
                                </Badge>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-ink-secondary sm:text-sm">
                              Materi:{" "}
                              <strong className="font-semibold text-primary">
                                {session.skill}
                              </strong>
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] tabular-nums text-ink-muted sm:mt-2 sm:gap-x-3 sm:text-xs">
                              <span className="inline-flex items-center gap-1 sm:gap-1.5">
                                <Calendar
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                                <span>
                                  {session.tanggalSesi} · {session.jamMulai}–
                                  {session.jamSelesai} WIB
                                </span>
                              </span>
                              <InlineDot />
                              <span className="inline-flex items-center gap-1 sm:gap-1.5">
                                {session.metode === "Online" ? (
                                  <Video
                                    className="size-3.5 text-primary"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <MapPin
                                    className="size-3.5 text-ink-muted"
                                    aria-hidden="true"
                                  />
                                )}
                                <span>
                                  {session.metode} ({session.lokasi})
                                </span>
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 border-t border-line/60 pt-3 sm:gap-3 lg:border-t-0 lg:pt-0">
                          {/* Tombol Terima / Tolak khusus bagi Mentor yang dituju */}
                          {session.status === "PENDING" && isIncomingMentorOrder && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleUpdateSessionStatus(session.id, "CONFIRMED")}
                                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 py-1 text-xs font-bold text-white shadow-2xs hover:bg-primary-hover transition-colors"
                              >
                                <Check className="size-3.5" aria-hidden="true" />
                                <span>Terima sesi</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateSessionStatus(session.id, "REJECTED")}
                                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-danger-soft bg-danger-tint px-3 py-1 text-xs font-bold text-danger hover:bg-danger-soft transition-colors"
                              >
                                <X className="size-3.5" aria-hidden="true" />
                                <span>Tolak</span>
                              </button>
                            </div>
                          )}

                          {/* Tombol Sesi Selesai saat sesi sudah terkonfirmasi */}
                          {(session.status === "CONFIRMED" ||
                            session.status === "BOOKED") && (
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateSessionStatus(session.id, "COMPLETED")
                              }
                              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 py-1 text-xs font-bold text-white shadow-2xs hover:bg-primary-accent transition-colors"
                            >
                              <CheckCircle2 className="size-3.5" aria-hidden="true" />
                              <span>Sesi Selesai</span>
                            </button>
                          )}

                          {/* Tombol Beri Rating khusus Mentee setelah sesi selesai */}
                          {session.status === "COMPLETED" &&
                            !isIncomingMentorOrder &&
                            (!session.review ? (
                              <button
                                type="button"
                                onClick={() => setRatingTargetSession(session)}
                                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 py-1 text-xs font-bold text-white shadow-2xs hover:bg-primary-accent transition-colors"
                              >
                                <Star className="size-3.5 fill-white text-white" />
                                <span>Beri Rating Mentor</span>
                              </button>
                            ) : (
                              <span className="inline-flex min-h-9 items-center gap-1 rounded-full border border-line bg-canvas px-3 text-xs font-bold text-ink">
                                <Star className="size-3.5 fill-primary text-primary" />
                                <span>Dinilai {session.review.rating}/5</span>
                              </span>
                            ))}

                          {session.status !== "COMPLETED" &&
                            session.status !== "REJECTED" && (
                              <button
                                type="button"
                                onClick={() => handleCancelSession(session.id)}
                                className="inline-flex min-h-9 items-center px-2 text-xs font-semibold text-danger underline-offset-4 hover:underline sm:min-h-10"
                              >
                                {session.status === "PENDING"
                                  ? "Batalkan pengajuan"
                                  : "Batalkan sesi"}
                              </button>
                            )}
                          {!isIncomingMentorOrder && (
                            <Link
                              href={`/mentors/${session.mentorId}`}
                              className="inline-flex min-h-9 items-center px-2 text-xs font-semibold text-primary underline-offset-4 hover:underline sm:min-h-10 sm:text-sm"
                            >
                              Profil
                            </Link>
                          )}
                          {chatTargetId && (
                            <button
                              type="button"
                              onClick={() =>
                                router.push(
                                  `/chat?partnerId=${chatTargetId}&name=${encodeURIComponent(
                                    partnerDisplayName,
                                  )}`,
                                )
                              }
                              className="action-primary inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors sm:min-h-10 sm:px-4 sm:text-sm"
                            >
                              <MessageCircle
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              <span>Buka chat</span>
                            </button>
                          )}
                        </div>
                      </article>
                      );
                    })
                  ) : bookedSessions.length > 0 ? (
                    <FramePanel className="flex flex-col items-center justify-center p-8 text-center sm:p-12">
                      <div className="mb-3 grid size-12 place-items-center rounded-2xl border border-line bg-canvas text-ink-muted">
                        <Calendar className="size-6" aria-hidden="true" />
                      </div>
                      <h3 className="text-base font-bold text-ink">
                        Tidak ada jadwal sesi pada tanggal ini
                      </h3>
                      <p className="mt-1 max-w-md text-xs text-ink-secondary sm:text-sm">
                        Kamu belum memiliki reservasi sesi belajar pada tanggal{" "}
                        <strong className="text-ink">
                          {agendaDay
                            ? fullDateLabel.format(
                                new Date(agendaDay + "T00:00:00Z"),
                              )
                            : ""}
                        </strong>
                        .
                      </p>
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setAgendaDay(null)}
                          className="action-secondary inline-flex min-h-9 items-center rounded-full px-4 text-xs font-semibold transition-colors"
                        >
                          Lihat semua sesi ({bookedSessions.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (agendaDay) setBookingDay(agendaDay);
                            router.push(dashboardUrl("mentors"));
                          }}
                          className="action-primary inline-flex min-h-9 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors"
                        >
                          <Plus className="size-3.5" aria-hidden="true" />
                          <span>Pesan sesi di tanggal ini</span>
                        </button>
                      </div>
                    </FramePanel>
                  ) : (
                    <FramePanel className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="flex flex-col gap-1">
                        <h3 className="text-base font-bold text-ink">
                          Belum ada sesi belajar yang dipesan
                        </h3>
                        <p className="text-sm text-ink-secondary">
                          Pilih mentor dari direktori atau klik tanggal pada kalender untuk menjadwalkan sesi pertukaran skill.
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                        <Link
                          href={dashboardUrl("sessions") + "&view=calendar"}
                          className="action-secondary inline-flex min-h-10 items-center rounded-full px-4 text-xs font-semibold transition-colors sm:text-sm"
                        >
                          Buka kalender
                        </Link>
                        <button
                          type="button"
                          onClick={() => router.push(dashboardUrl("mentors"))}
                          className="action-primary inline-flex min-h-10 items-center rounded-full px-5 text-xs font-bold transition-colors sm:text-sm"
                        >
                          Lihat daftar mentor
                        </button>
                      </div>
                    </FramePanel>
                  )}
                </Frame>
              )}
            </div>
          )}

          {/* ================= TAB 3: KEAHLIAN SAYA ================= */}
          {activeTab === "skills" && (
            <div className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-semibold text-ink-muted">
                  Kelola daftar keahlian untuk pertukaran ilmu dan pencocokan partner belajar.
                </p>

                <button
                  type="button"
                  onClick={() => router.push("/skills")}
                  className="action-primary inline-flex min-h-10 items-center gap-2 rounded-full px-5 text-xs font-bold transition-colors sm:text-sm"
                >
                  <Edit3 className="size-4" aria-hidden="true" />
                  <span>Ubah pilihan skill</span>
                </button>
              </div>

              <Frame>
                <div className="grid grid-cols-1 divide-y divide-line md:grid-cols-2 md:divide-x md:divide-y-0">
                  <div className="flex flex-col gap-4 p-6 sm:p-7">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-bold text-ink">
                          Skill yang ingin dipelajari
                        </h2>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          Target belajar kamu sebagai mentee
                        </p>
                      </div>
                      <Badge variant="outline">Mentee</Badge>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {learnedSkills.map((s) => (
                        <Badge key={s.id} variant="outline">
                          {s.skill?.namaSkill || (s as any).namaSkill || (typeof s === "string" ? s : "")}
                        </Badge>
                      ))}
                      {learnedSkills.length === 0 && (
                        <p className="text-sm text-ink-muted">
                          Belum ada skill yang ditambahkan.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-4 p-6 sm:p-7">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-bold text-ink">
                          Skill yang sudah dimiliki
                        </h2>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {user.role === "Mentor" && user.statusMentor === "APPROVED"
                            ? "Materi yang dapat kamu ajarkan ke sesama mahasiswa"
                            : "Keahlian kamu yang dapat diajarkan setelah diverifikasi sebagai mentor"}
                        </p>
                      </div>
                      <Badge variant={user.role === "Mentor" && user.statusMentor === "APPROVED" ? "success-light" : "outline"}>
                        {user.role === "Mentor" && user.statusMentor === "APPROVED" ? "Mentor Terverifikasi" : "Khusus Mentor"}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {taughtSkills.map((s) => (
                        <Badge key={s.id} variant="outline">
                          {s.skill?.namaSkill || (s as any).namaSkill || (typeof s === "string" ? s : "")}
                        </Badge>
                      ))}
                      {taughtSkills.length === 0 && (
                        <p className="text-sm text-ink-muted">
                          Belum ada skill yang ditambahkan.
                        </p>
                      )}
                    </div>

                    {(user.role !== "Mentor" || user.statusMentor !== "APPROVED") && (
                      <div className="rounded-2xl border border-primary-border bg-primary-tint p-4 space-y-2.5">
                        <p className="text-xs font-bold text-ink flex items-center gap-1.5">
                          <ShieldCheck className="size-4 text-primary" />
                          <span>Status Akun: Mentee (Belum Menjadi Mentor)</span>
                        </p>
                        <p className="text-xs leading-relaxed text-ink-secondary">
                          Skill yang sudah kamu miliki akan tersinkronisasi otomatis ke formulir pengajuan mentor. Hanya mentor yang telah disetujui Admin yang dapat mengajar sesi belajar.
                        </p>
                        <div className="pt-1">
                          <Link
                            href="/dashboard?tab=apply"
                            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-primary-accent transition-colors"
                          >
                            <span>Ajukan diri jadi mentor</span>
                            <ChevronRight className="size-3" />
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <FrameFooter>
                  <span>
                    Perbarui daftar keahlian kapan saja agar rekomendasi partner semakin akurat.
                  </span>
                  <Link
                    href="/skills"
                    className="inline-flex min-h-9 items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    <span>Buka halaman keahlian</span>
                    <ChevronRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </FrameFooter>
              </Frame>
            </div>
          )}

          {/* ================= TAB 4: PROFIL SAYA (blocks.so form-layout-02) ================= */}
          {activeTab === "profile" && (
            <div className="flex flex-col gap-8">
              <div className="flex flex-wrap items-center justify-end gap-3">
                <Link
                  href="/onboarding"
                  className="inline-flex min-h-10 items-center gap-1 px-2 text-xs font-semibold text-primary underline-offset-4 hover:underline sm:text-sm"
                >
                  <span>Ulangi onboarding</span>
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => setEditProfileMode(!editProfileMode)}
                  className="action-secondary inline-flex min-h-10 items-center gap-2 rounded-full px-5 text-xs font-semibold transition-colors sm:text-sm"
                >
                  <Edit3 className="size-4" aria-hidden="true" />
                  <span>
                    {editProfileMode ? "Batal edit" : "Edit profil"}
                  </span>
                </button>
              </div>

              <form
                onSubmit={handleSaveProfile}
                className="flex flex-col gap-8"
              >
                <div className="grid grid-cols-1 gap-6 border-t border-line pt-8 md:grid-cols-3">
                  <div className="flex flex-col gap-1">
                    <h2 className="text-base font-bold text-ink">
                      Identitas &amp; Akademik
                    </h2>
                    <p className="text-sm leading-relaxed text-ink-muted">
                      Informasi kampus dan program studi yang tampil pada profil publikmu.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:col-span-2">
                    <div>
                      <label
                        htmlFor="profile-nama-lengkap"
                        className="mb-1.5 block text-xs font-bold text-ink-secondary"
                      >
                        Nama Lengkap
                      </label>
                      <input
                        id="profile-nama-lengkap"
                        type="text"
                        disabled={!editProfileMode}
                        value={profileForm.namaLengkap}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            namaLengkap: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-accent/20 disabled:bg-surface/60 disabled:text-ink-secondary"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="profile-nama-panggilan"
                        className="mb-1.5 block text-xs font-bold text-ink-secondary"
                      >
                        Nama Panggilan
                      </label>
                      <input
                        id="profile-nama-panggilan"
                        type="text"
                        disabled={!editProfileMode}
                        value={profileForm.namaPanggilan}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            namaPanggilan: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-accent/20 disabled:bg-surface/60 disabled:text-ink-secondary"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="profile-universitas"
                        className="mb-1.5 block text-xs font-bold text-ink-secondary"
                      >
                        Universitas
                      </label>
                      <SearchableCombobox
                        id="profile-universitas"
                        disabled={!editProfileMode}
                        value={profileForm.universitas}
                        onChange={(val) =>
                          setProfileForm({
                            ...profileForm,
                            universitas: val,
                          })
                        }
                        options={UNIVERSITY_OPTIONS}
                        placeholder="Pilih atau ketik universitas..."
                        inputClassName="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-accent/20 disabled:bg-surface/60 disabled:text-ink-secondary"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="profile-prodi"
                        className="mb-1.5 block text-xs font-bold text-ink-secondary"
                      >
                        Program Studi
                      </label>
                      <SearchableCombobox
                        id="profile-prodi"
                        disabled={!editProfileMode}
                        value={profileForm.prodi}
                        onChange={(val) =>
                          setProfileForm({
                            ...profileForm,
                            prodi: val,
                          })
                        }
                        options={PRODI_OPTIONS}
                        placeholder="Pilih atau ketik program studi..."
                        inputClassName="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-accent/20 disabled:bg-surface/60 disabled:text-ink-secondary"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="profile-semester"
                        className="mb-1.5 block text-xs font-bold text-ink-secondary"
                      >
                        Semester
                      </label>
                      <SearchableCombobox
                        id="profile-semester"
                        disabled={!editProfileMode}
                        value={profileForm.semester}
                        onChange={(val) =>
                          setProfileForm({
                            ...profileForm,
                            semester: val,
                          })
                        }
                        options={SEMESTER_OPTIONS}
                        placeholder="Pilih atau ketik semester..."
                        inputClassName="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-accent/20 disabled:bg-surface/60 disabled:text-ink-secondary"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6 border-t border-line pt-8 md:grid-cols-3">
                  <div className="flex flex-col gap-1">
                    <h2 className="text-base font-bold text-ink">
                      Lokasi &amp; Perkenalan
                    </h2>
                    <p className="text-sm leading-relaxed text-ink-muted">
                      Domisili membantu menemukan teman belajar di sekitar lokasi kampusmu.
                    </p>
                  </div>

                  <div className="flex flex-col gap-4 md:col-span-2">
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label
                          htmlFor="profile-domisili"
                          className="block text-xs font-bold text-ink-secondary"
                        >
                          Domisili &amp; Lokasi (Nearby)
                        </label>
                        {editProfileMode && (
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setShowProfileLocationModal(true)}
                              className="inline-flex items-center gap-1 text-xs font-bold text-primary underline-offset-4 hover:underline"
                            >
                              <MapPin className="size-3.5" aria-hidden="true" />
                              <span>Pilih Wilayah</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleDetectLocation}
                              disabled={detectingLocation}
                              className="inline-flex items-center gap-1 text-xs font-bold text-ink-secondary underline-offset-4 hover:text-primary hover:underline"
                            >
                              <LocateFixed className="size-3.5" aria-hidden="true" />
                              <span>
                                {detectingLocation
                                  ? "Mendeteksi…"
                                  : "Deteksi GPS"}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                      <input
                        id="profile-domisili"
                        type="text"
                        disabled={!editProfileMode}
                        value={profileForm.domisili}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            domisili: e.target.value,
                          })
                        }
                        placeholder="mis. Bandung, Jawa Barat"
                        className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-accent/20 disabled:bg-surface/60 disabled:text-ink-secondary"
                      />
                      {profileForm.latitude && profileForm.longitude && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold tabular-nums text-primary">
                          <Check className="size-3.5" aria-hidden="true" />
                          <span>
                            Koordinat terkunci: {profileForm.latitude},{" "}
                            {profileForm.longitude}
                          </span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="profile-bio"
                        className="mb-1.5 block text-xs font-bold text-ink-secondary"
                      >
                        Bio Singkat
                      </label>
                      <textarea
                        id="profile-bio"
                        rows={3}
                        disabled={!editProfileMode}
                        value={profileForm.bio}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            bio: e.target.value,
                          })
                        }
                        className="w-full resize-none rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-accent/20 disabled:bg-surface/60 disabled:text-ink-secondary"
                      />
                    </div>
                  </div>
                </div>

                {editProfileMode && (
                  <div className="flex justify-end gap-3 border-t border-line pt-5">
                    <button
                      type="button"
                      onClick={() => setEditProfileMode(false)}
                      className="action-secondary inline-flex min-h-10 items-center rounded-full px-5 text-xs font-semibold transition-colors sm:text-sm"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="action-primary inline-flex min-h-10 items-center rounded-full px-6 text-xs font-bold transition-colors sm:text-sm"
                    >
                      Simpan perubahan
                    </button>
                  </div>
                )}
              </form>
            </div>
          )}

          {/* ================= TAB 5: STATUS MENTOR (blocks.so form-layout-02) ================= */}
          {activeTab === "apply" && user.role !== "Admin" && (
            <div className="flex flex-col gap-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-ink-secondary">
                  {user.statusMentor === "APPROVED"
                    ? "Profil mentormu telah diverifikasi dan aktif di direktori mentor."
                    : user.statusMentor === "PENDING"
                      ? "Pantau pengajuanmu selama tim admin meninjau dokumen kredensial."
                      : "Ajukan keahlian dan dokumen pendukung untuk mulai mengajar di Mentora."}
                </p>

                {user.statusMentor === "APPROVED" ? (
                  <Badge variant="success-light">Mentor terverifikasi</Badge>
                ) : user.statusMentor === "PENDING" ? (
                  <Badge variant="warning-light">Sedang ditinjau</Badge>
                ) : (
                  <Badge variant="outline">Belum mengajukan</Badge>
                )}
              </div>

              <div className="grid grid-cols-1 gap-8 border-t border-line pt-8 md:grid-cols-3">
                <div className="flex flex-col gap-2">
                  <h2 className="text-base font-bold text-ink">
                    Kredensial &amp; EduPoints
                  </h2>
                  <p className="text-sm leading-relaxed text-ink-muted">
                    Setiap sesi mentoring yang selesai memberikan{" "}
                    <strong className="font-semibold tabular-nums text-primary">
                      +5 EduPoints
                    </strong>{" "}
                    yang dapat ditukar menjadi e-certificate resmi untuk portofoliomu.
                  </p>
                </div>

                <div className="md:col-span-2">
                  {user.statusMentor === "APPROVED" ? (
                    <Frame>
                      <FramePanel className="flex flex-col gap-5">
                        <div className="flex items-start gap-3.5">
                          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                            <Check className="size-5" aria-hidden="true" />
                          </div>
                          <div>
                            <h3 className="text-base font-bold text-ink">
                              Kamu sudah terverifikasi sebagai mentor
                            </h3>
                            <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                              Profil dan keahlianmu tampil di daftar mentor. Mahasiswa lain dapat melihat profil dan memesan sesi belajar denganmu.
                            </p>
                            <div className="mt-2.5">
                              <Link
                                href="/profile"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-bold text-primary transition hover:bg-primary-soft/50"
                              >
                                <span>Lengkapi / Edit Pengalaman Mengajar</span>
                              </Link>
                            </div>
                          </div>
                        </div>

                        {taughtSkills.length > 0 && (
                          <div className="flex flex-col gap-2 border-t border-line pt-4">
                            <p className="text-xs font-bold text-ink-secondary">
                              Keahlian yang tampil di profil mentor
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {taughtSkills.map((s) => (
                                <Badge key={s.id} variant="outline">
                                  {s.skill?.namaSkill || (s as any).namaSkill || (typeof s === "string" ? s : "")}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Panel Portofolio Sertifikat Keahlian per Bidang */}
                        {(() => {
                          const taughtNames = Array.from(
                            new Set(
                              taughtSkills
                                .map((s) =>
                                  String(
                                    s.skill?.namaSkill ||
                                      (s as any).namaSkill ||
                                      "",
                                  ).trim(),
                                )
                                .filter(Boolean),
                            ),
                          );
                          const certSkillNames = myCertificates
                            .map((c) => c.skillFocus)
                            .filter(Boolean);
                          const allSkillTracks = Array.from(
                            new Set([...taughtNames, ...certSkillNames]),
                          );
                          const earnedCount = allSkillTracks.filter((sk) =>
                            myCertificates.some(
                              (c) =>
                                c.status === "APPROVED" &&
                                c.skillFocus.trim().toLowerCase() === sk.toLowerCase(),
                            ),
                          ).length;

                          return (
                            <div className="space-y-4 border-t border-line pt-4">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <h4 className="text-sm font-extrabold text-ink flex items-center gap-1.5">
                                    <Award className="size-4 text-primary" />
                                    <span>Portofolio Sertifikat Keahlian per Bidang</span>
                                  </h4>
                                  <p className="text-xs text-ink-secondary mt-0.5 max-w-xl leading-relaxed">
                                    Kumpulkan E-Certificate resmi untuk setiap bidang keahlian yang kamu ajarkan guna memperkuat portofoliomu. Setiap sertifikat bidang terbuka setelah kamu menyelesaikan minimal <strong>1 sesi mentoring di bidang tersebut</strong>.
                                  </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                                  <span className="rounded-full border border-primary/25 bg-primary-soft px-3 py-1 text-primary">
                                    {earnedCount} / {allSkillTracks.length} Bidang Tersertifikasi
                                  </span>
                                  <span className="rounded-full border border-line bg-canvas px-3 py-1 text-ink-secondary">
                                    {user.totalPoin} EduPoints
                                  </span>
                                </div>
                              </div>

                              {certSuccessMsg && (
                                <div className="rounded-xl border border-success/25 bg-success-tint p-3 text-xs font-semibold text-success">
                                  ✓ {certSuccessMsg}
                                </div>
                              )}
                              {certErrorMsg && (
                                <div className="rounded-xl border border-danger-soft bg-danger-tint p-3 text-xs font-semibold text-danger">
                                  {certErrorMsg}
                                </div>
                              )}

                              {allSkillTracks.length > 0 ? (
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                  {allSkillTracks.map((skillName) => {
                                    const key = skillName.toLowerCase();
                                    const prog = skillCertProgress[key];
                                    const fallbackSessions = bookedSessions.filter(
                                      (s) =>
                                        String(s.status).toUpperCase() === "COMPLETED" &&
                                        String(s.skill || "").trim().toLowerCase() === key &&
                                        (String(s.mentorId) === String(user.id) ||
                                          (user.email &&
                                            s.mentorEmail?.toLowerCase() ===
                                              user.email.toLowerCase())),
                                    ).length;
                                    const completedForSkill = Math.max(
                                      prog?.completedSessions ?? 0,
                                      fallbackSessions,
                                    );
                                    const certsForSkill = myCertificates.filter(
                                      (c) =>
                                        c.skillFocus.trim().toLowerCase() === key,
                                    );
                                    const approvedCert = certsForSkill.find(
                                      (c) => c.status === "APPROVED",
                                    );
                                    const pendingCert = certsForSkill.find(
                                      (c) => c.status === "PENDING",
                                    );
                                    const rejectedCert =
                                      !approvedCert && !pendingCert
                                        ? certsForSkill.find((c) => c.status === "REJECTED")
                                        : undefined;
                                    const pct = Math.min(100, completedForSkill * 100);
                                    const isBusy = certSubmittingSkill === skillName;

                                    return (
                                      <div
                                        key={skillName}
                                        className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition ${
                                          approvedCert
                                            ? "border-primary-border bg-primary-tint"
                                            : "border-line bg-canvas"
                                        }`}
                                      >
                                        <div className="space-y-2">
                                          <div className="flex items-start justify-between gap-2">
                                            <p className="text-sm font-extrabold text-ink">
                                              {skillName}
                                            </p>
                                            {approvedCert ? (
                                              <Badge variant="success-light">Tersertifikasi</Badge>
                                            ) : pendingCert ? (
                                              <Badge variant="warning-light">Menunggu Admin</Badge>
                                            ) : completedForSkill >= 1 ? (
                                              <Badge variant="outline">Siap Diklaim</Badge>
                                            ) : (
                                              <Badge variant="outline">Belum Terbuka</Badge>
                                            )}
                                          </div>

                                          <div className="space-y-1">
                                            <div className="flex items-center justify-between text-[11px] font-semibold text-ink-secondary">
                                              <span>
                                                Sesi bidang ini:{" "}
                                                <strong className="text-ink tabular-nums">
                                                  {completedForSkill} / 1 selesai
                                                </strong>
                                              </span>
                                              {prog && prog.reviewCount > 0 && (
                                                <span className="inline-flex items-center gap-0.5 font-bold text-ink">
                                                  <Star className="size-3 fill-primary text-primary" />
                                                  {prog.averageRating.toFixed(1)}
                                                </span>
                                              )}
                                            </div>
                                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-line/70">
                                              <div
                                                className={`h-full rounded-full transition-all ${
                                                  approvedCert || completedForSkill >= 1
                                                    ? "bg-primary"
                                                    : "bg-ink-muted/40"
                                                }`}
                                                style={{ width: `${pct}%` }}
                                              />
                                            </div>
                                          </div>

                                          {approvedCert?.certificateNumber && (
                                            <p className="tabular-nums tracking-wide text-[11px] font-bold text-primary">
                                              No: {approvedCert.certificateNumber}
                                            </p>
                                          )}
                                          {rejectedCert?.adminNote && (
                                            <p className="text-[11px] text-danger">
                                              Catatan sebelumnya: {rejectedCert.adminNote}
                                            </p>
                                          )}
                                        </div>

                                        <div>
                                          {approvedCert ? (
                                            <Link
                                              href={`/certificates/${encodeURIComponent(approvedCert.certificateNumber || approvedCert.id)}`}
                                              className="action-primary inline-flex w-full min-h-9 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-bold shadow-2xs"
                                            >
                                              <FileText className="size-3.5" />
                                              <span>Lihat &amp; Unduh PDF</span>
                                            </Link>
                                          ) : pendingCert ? (
                                            <p className="rounded-xl border border-line-strong bg-canvas px-3 py-2 text-center text-[11px] font-semibold text-ink-secondary">
                                              Menunggu penerbitan oleh Admin Mentora
                                            </p>
                                          ) : completedForSkill >= 1 ? (
                                            <button
                                              type="button"
                                              disabled={Boolean(certSubmittingSkill)}
                                              onClick={() =>
                                                void handleRequestCertificate(skillName)
                                              }
                                              className="action-primary inline-flex w-full min-h-9 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-bold shadow-2xs disabled:opacity-60"
                                            >
                                              {isBusy ? (
                                                <Loader2 className="size-3.5 animate-spin" />
                                              ) : (
                                                <Award className="size-3.5" />
                                              )}
                                              <span>
                                                {isBusy
                                                  ? "Mengajukan..."
                                                  : `Ajukan Sertifikat ${skillName}`}
                                              </span>
                                            </button>
                                          ) : (
                                            <p className="text-[11px] text-ink-muted leading-relaxed">
                                              Selesaikan minimal 1 sesi mengajar <strong>{skillName}</strong> untuk membuka klaim sertifikat bidang ini.
                                            </p>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <div className="rounded-2xl border border-line bg-canvas p-4 text-xs text-ink-muted">
                                  Tambahkan bidang keahlian yang kamu kuasai di halaman Keahlian untuk mulai mengumpulkan sertifikat portofolio.
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
                          <Link
                            href={`/mentors/${user.id}`}
                            className="action-primary inline-flex min-h-10 items-center rounded-full px-5 text-xs font-bold transition-colors sm:text-sm"
                          >
                            Lihat profil publik &amp; portofolio
                          </Link>
                          <Link
                            href="/skills"
                            className="action-secondary inline-flex min-h-10 items-center rounded-full px-5 text-xs font-semibold transition-colors sm:text-sm"
                          >
                            + Tambah bidang keahlian
                          </Link>
                        </div>
                      </FramePanel>
                    </Frame>
                  ) : user.statusMentor === "PENDING" ? (
                    <Frame>
                      <FramePanel className="flex flex-col gap-4">
                        <div className="flex items-start gap-3">
                          <Clock
                            className="mt-0.5 size-5 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <div>
                            <h3 className="text-base font-bold text-ink">
                              Pengajuan mentor sedang ditinjau
                            </h3>
                            <p className="mt-0.5 text-xs text-ink-secondary">
                              Dokumen kredensial:{" "}
                              <strong className="font-semibold text-ink">
                                {user.dokumenKredensial || "Belum tersedia"}
                              </strong>
                            </p>
                          </div>
                        </div>
                        <p className="text-sm leading-relaxed text-ink-secondary">
                          Tim Admin Mentora sedang memvalidasi kesesuaian nilai dan kualifikasi keahlianmu. Status akunmu akan otomatis berubah setelah disetujui.
                        </p>
                      </FramePanel>
                    </Frame>
                  ) : (
                    <form
                      onSubmit={handleApplyMentor}
                      className="flex flex-col gap-5"
                    >
                      {applyError && (
                        <div
                          role="alert"
                          className="flex items-center gap-2 rounded-xl border border-danger-soft bg-danger-soft p-4 text-xs font-semibold text-danger"
                        >
                          <AlertCircle
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{applyError}</span>
                        </div>
                      )}

                      {applySuccess && (
                        <div
                          role="status"
                          className="flex items-center gap-2 rounded-xl border border-success-soft bg-success-soft p-4 text-xs font-semibold text-success"
                        >
                          <CheckCircle2
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            Pengajuan berhasil dikirim! Menunggu validasi Admin.
                          </span>
                        </div>
                      )}

                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-ink-secondary">
                          Skill yang Ingin Kamu Ajarkan{" "}
                          <span className="text-danger">*</span>
                        </label>
                        <MentorSkillSelector
                          selectedSkills={selectedApplySkills}
                          ownedSkills={taughtSkills
                            .map((s) =>
                              String(
                                s.skill?.namaSkill || (s as any).namaSkill || "",
                              ).trim(),
                            )
                            .filter(Boolean)}
                          registeredSkills={registeredMasterSkills}
                          onChange={setSelectedApplySkills}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="apply-experience"
                          className="mb-1.5 block text-xs font-bold text-ink-secondary"
                        >
                          Pengalaman Bimbingan / Mengajar (Opsional)
                        </label>
                        <textarea
                          id="apply-experience"
                          rows={3}
                          value={applyExperience}
                          onChange={(e) => setApplyExperience(e.target.value)}
                          placeholder="mis. Asisten praktikum mata kuliah DKV semester lalu, aktif sharing ilmu di kelompok belajar..."
                          className="w-full resize-none rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-accent/20"
                        />
                      </div>

                      <div className="flex flex-col gap-2">
                        <MentorDocumentType />
                        <label
                          htmlFor="apply-credential-doc"
                          className="block text-xs font-bold text-ink-secondary"
                        >
                          Upload Dokumen Kredensial{" "}
                          <span className="text-danger">*</span>
                        </label>
                        <FileDropzone
                          id="apply-credential-doc"
                          fileName={applyDocName}
                          fileSize={applyDocSize}
                          uploading={uploadingDocument}
                          disabled={applyLoading}
                          onFileSelected={handleUploadCredential}
                          onClear={() => {
                            setApplyDocName("");
                            setApplyDocSize(undefined);
                            setApplyDocUrl("");
                          }}
                        />
                      </div>

                      <div className="flex justify-end border-t border-line pt-5">
                        <button
                          type="submit"
                          disabled={applyLoading || uploadingDocument}
                          className="action-primary inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold transition-colors disabled:opacity-60"
                        >
                          {applyLoading && (
                            <Loader2
                              className="size-4 animate-spin"
                              aria-hidden="true"
                            />
                          )}
                          <span>Kirim pengajuan akun mentor</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 6: ADMIN VERIFIKASI MENTOR ================= */}
          {activeTab === "admin" && user.role === "Admin" && (
            <div className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-semibold text-ink-muted">
                  Validasi transkrip nilai dan kredensial calon mentor sebelum status aktif dipublikasikan.
                </p>

                <button
                  type="button"
                  onClick={loadAdminApplications}
                  disabled={adminLoading}
                  className="action-secondary inline-flex min-h-9 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors disabled:opacity-60"
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  <span>{adminLoading ? "Memuat…" : "Muat ulang"}</span>
                </button>
              </div>

              <Frame>
                <FrameHeader>
                  <FrameTitle>Antrean pengajuan kredensial</FrameTitle>
                  <Badge variant="outline" className="tabular-nums">
                    {applications.length} total pengajuan
                  </Badge>
                </FrameHeader>

                <FramePanel padded={false}>
                  {adminError || (adminLoading && !applicationsReady) ? (
                    <p role="status" className="p-6 text-sm text-ink-secondary">
                      {adminError
                        ? "Pengajuan belum bisa dimuat. Coba muat ulang."
                        : "Memuat pengajuan…"}
                    </p>
                  ) : applications.length > 0 ? (
                    <ol className="divide-y divide-line">
                      {applications.map((app) => (
                        <li
                          key={app.id}
                          className="flex flex-col items-start justify-between gap-4 p-5 sm:px-6 md:flex-row md:items-center"
                        >
                          <div className="flex min-w-0 flex-col gap-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-bold text-ink sm:text-base">
                                {app.user.namaLengkap}
                              </h3>
                              <span className="text-xs text-ink-muted">
                                {app.user.email}
                              </span>
                              <Badge
                                variant={
                                  app.status === "APPROVED"
                                    ? "success-light"
                                    : app.status === "REJECTED"
                                      ? "destructive-light"
                                      : "warning-light"
                                }
                              >
                                {app.status}
                              </Badge>
                            </div>

                            <div className="flex flex-col gap-1 text-xs text-ink-secondary sm:text-sm">
                              <p className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-ink">
                                  {app.user.universitas}
                                </span>
                                <InlineDot />
                                <span>
                                  {app.user.prodi} (Semester{" "}
                                  {app.user.semester})
                                </span>
                              </p>
                              <p>
                                <span className="font-semibold text-ink">
                                  Skill yang ditawarkan:
                                </span>{" "}
                                {app.skillsOffered}
                              </p>
                              {app.pengalamanMengajar && (
                                <p>
                                  <span className="font-semibold text-ink">
                                    Pengalaman:
                                  </span>{" "}
                                  {app.pengalamanMengajar}
                                </p>
                              )}
                              <p className="flex items-center gap-1.5 pt-1 font-semibold text-primary">
                                <FileText
                                  className="size-4 shrink-0"
                                  aria-hidden="true"
                                />
                                {app.dokumenUrl ? (
                                  <a
                                    className="underline underline-offset-4"
                                    href={app.dokumenUrl}
                                  >
                                    Unduh {app.dokumenNama}
                                  </a>
                                ) : (
                                  <span>Berkas belum tersedia</span>
                                )}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            {app.status === "PENDING" ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleReviewApplication(app.id, "APPROVE")
                                  }
                                  className="inline-flex min-h-10 items-center gap-1.5 action-primary rounded-full px-4 text-xs font-bold transition-colors"
                                >
                                  <Check
                                    className="size-4"
                                    aria-hidden="true"
                                  />
                                  <span>Setujui</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleReviewApplication(app.id, "REJECT")
                                  }
                                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-danger-soft bg-danger-tint px-4 text-xs font-bold text-danger-hover transition-colors hover:bg-danger-soft"
                                >
                                  <XCircle
                                    className="size-4"
                                    aria-hidden="true"
                                  />
                                  <span>Tolak</span>
                                </button>
                              </>
                            ) : (
                              <Badge variant="outline">
                                Sudah diproses ({app.status})
                              </Badge>
                            )}
                          </div>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="p-10 text-center text-sm text-ink-muted">
                      Belum ada pengajuan mentor yang masuk.
                    </p>
                  )}
                </FramePanel>
              </Frame>
            </div>
          )}
        </div>
      </main>

      <BookingModal
        isOpen={isBookingOpen}
        onClose={(bookedDate) => {
          if (bookedDate) {
            setAgendaDay(bookedDate);
            setBookingDay(undefined);
          }
          setIsBookingOpen(false);
        }}
        mentor={bookingMentor}
        initialDate={bookingDay}
      />

      <ShopeeLocationModal
        isOpen={showDestinationModal}
        onClose={() => setShowDestinationModal(false)}
        mode="destination"
        currentLabel={selectedCityFilter || nearbyLocation?.label || user.domisili || ""}
        onSelect={(loc) => {
          setNearbyLocation({
            latitude: loc.latitude,
            longitude: loc.longitude,
            label: loc.label,
          });
          setSelectedCityFilter(loc.source === "manual" ? loc.city : "");
          setMentorSort("distance");
          setNearbyStatusMsg(
            `Menampilkan mentor terdekat di sekitar ${loc.label}.`,
          );
        }}
        onResetAll={() => {
          setSelectedCityFilter("");
          setNearbyLocation(null);
          setNearbyRadius(null);
          setMentorSort("default");
          setNearbyStatusMsg("Menampilkan mentor dari seluruh kota.");
        }}
      />

      <ShopeeLocationModal
        isOpen={showProfileLocationModal}
        onClose={() => setShowProfileLocationModal(false)}
        mode="profile"
        currentLabel={profileForm.domisili}
        onSelect={(loc) => {
          setProfileForm((prev) => ({
            ...prev,
            domisili: loc.label,
            latitude: loc.latitude,
            longitude: loc.longitude,
          }));
        }}
      />

      <SessionRatingModal
        isOpen={Boolean(ratingTargetSession)}
        onClose={() => setRatingTargetSession(null)}
        session={
          ratingTargetSession
            ? {
                id: ratingTargetSession.id,
                mentorName: ratingTargetSession.mentorName,
                skill: ratingTargetSession.skill,
                tanggalSesi: ratingTargetSession.tanggalSesi,
              }
            : null
        }
        onSubmitted={(review) => {
          if (!ratingTargetSession) return;
          const targetId = ratingTargetSession.id;
          setBookedSessions((prev) =>
            prev.map((s) => (s.id === targetId ? { ...s, review } : s)),
          );
        }}
      />

      <Footer workspace />
    </div>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { dayInWib, shiftDay } from "@/lib/session-date";
import {
  AvailabilitySlot,
  BookedSessionRecord,
  ONLINE_PLATFORM_OPTIONS,
  OFFLINE_LOCATION_OPTIONS,
  getMentorAvailabilitySlots,
  hasTimeOverlap,
  isActiveBooking,
  loadStoredBookedSessions,
  parseFlexibleLocations,
} from "@/lib/mentor-schedules";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Video,
  X,
} from "lucide-react";

export interface BookingMentor {
  id: number;
  namaLengkap: string;
  namaPanggilan?: string;
  email?: string;
  universitas?: string;
  prodi?: string;
  fotoProfil?: string;
  skills: Array<{
    id: number;
    skill: { id: number; namaSkill: string; kategori?: string };
  }>;
}

interface BookingModalProps {
  isOpen: boolean;
  onClose: (bookedDate?: string) => void;
  mentor: BookingMentor | null;
  initialDate?: string;
}

const shortDateFormatter = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

export default function BookingModal({
  isOpen,
  onClose,
  mentor,
  initialDate,
}: BookingModalProps) {
  const router = useRouter();
  const dialogRef = React.useRef<HTMLDialogElement>(null);

  // Form State
  const [selectedSkill, setSelectedSkill] = useState("");
  const [selectedSlotId, setSelectedSlotId] = useState<string>("");
  const [tanggalSesi, setTanggalSesi] = useState("");
  const [jamMulai, setJamMulai] = useState("14:00");
  const [jamSelesai, setJamSelesai] = useState("15:30");
  const [metode, setMetode] = useState<"Online" | "Offline">("Online");
  const [lokasiPreset, setLokasiPreset] = useState<string>(ONLINE_PLATFORM_OPTIONS[0].value);
  const [customLokasi, setCustomLokasi] = useState("");
  const [topik, setTopik] = useState("");

  // Schedule & Conflict Data
  const [mentorSlots, setMentorSlots] = useState<AvailabilitySlot[]>([]);
  const [existingBookings, setExistingBookings] = useState<BookedSessionRecord[]>([]);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [currentUser, setCurrentUser] = useState<{
    id: number;
    namaLengkap: string;
    email?: string;
  } | null>(null);

  React.useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) setCurrentUser(data.user);
      })
      .catch(() => {});
  }, []);

  // Muat slot ketersediaan mentor + daftar booking aktif saat modal dibuka
  React.useEffect(() => {
    if (!isOpen || !mentor) return;

    if (mentor.skills && mentor.skills.length > 0) {
      setSelectedSkill(mentor.skills[0].skill.namaSkill);
    } else {
      setSelectedSkill("Mentoring Akademik Umum");
    }

    const bookings = loadStoredBookedSessions();
    setExistingBookings(bookings);

    // Sinkronisasi slot sibuk mentor & user dari server /api/sessions?scope=busy
    fetch(`/api/sessions?scope=busy&mentorId=${mentor.id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.sessions)) {
          setExistingBookings(data.sessions);
        }
      })
      .catch(() => {});

    setMentorSlots([]);

    // Sinkronisasi langsung dengan API jadwal server (source of truth)
    fetch(`/api/schedules?mentorId=${mentor.id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.slots)) {
          const sorted = [...data.slots].sort((a: AvailabilitySlot, b: AvailabilitySlot) =>
            `${a.tanggal} ${a.jamMulai}`.localeCompare(`${b.tanggal} ${b.jamMulai}`),
          );
          setMentorSlots(sorted);
        } else {
          setMentorSlots(getMentorAvailabilitySlots(mentor.id));
        }
      })
      .catch(() => {
        setMentorSlots(getMentorAvailabilitySlots(mentor.id));
      });

    const today = dayInWib();
    const suggested = initialDate ?? shiftDay(today, 1);
    setTanggalSesi(suggested >= today ? suggested : today);
    setSelectedSlotId("");
    setMetode("Online");
    setLokasiPreset(ONLINE_PLATFORM_OPTIONS[0].value);
    setCustomLokasi("");
    setSuccess(false);
    setErrorMsg("");
    setTopik("");
  }, [mentor, isOpen, initialDate]);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [isOpen, mentor]);

  const activeBookings = useMemo(
    () => existingBookings.filter((b) => isActiveBooking(b.status)),
    [existingBookings],
  );

  // Evaluasi status setiap slot ketersediaan mentor (Tersedia / Sudah Dipesan / Bentrok Jadwalmu)
  const annotatedSlots = useMemo(() => {
    if (!mentor) return [];
    const today = dayInWib();
    return mentorSlots
      .filter((s) => s.tanggal >= today)
      .map((slot) => {
        const mentorBusy = activeBookings.some(
          (b) =>
            String(b.mentorId) === String(mentor.id) &&
            hasTimeOverlap(
              b.tanggalSesi,
              b.jamMulai,
              b.jamSelesai,
              slot.tanggal,
              slot.jamMulai,
              slot.jamSelesai,
            ),
        );

        const menteeBusy = Boolean(
          currentUser &&
            activeBookings.some(
              (b) =>
                (String(b.menteeId) === String(currentUser.id) || !b.menteeId) &&
                String(b.mentorId) !== String(mentor.id) &&
                hasTimeOverlap(
                  b.tanggalSesi,
                  b.jamMulai,
                  b.jamSelesai,
                  slot.tanggal,
                  slot.jamMulai,
                  slot.jamSelesai,
                ),
            ),
        );

        const isPast = Date.parse(`${slot.tanggal}T${slot.jamMulai}+07:00`) <= Date.now();
        const status: "available" | "booked" | "mentee_conflict" | "past" = isPast
          ? "past"
          : mentorBusy
            ? "booked"
            : menteeBusy
              ? "mentee_conflict"
              : "available";

        return { ...slot, status };
      });
  }, [mentorSlots, activeBookings, mentor, currentUser]);

  // Pilih otomatis slot tersedia pertama saat slot selesai dimuat
  React.useEffect(() => {
    if (!isOpen || selectedSlotId || annotatedSlots.length === 0) return;
    const preferred =
      annotatedSlots.find((s) => s.status === "available" && (!initialDate || s.tanggal === initialDate)) ||
      annotatedSlots.find((s) => s.status === "available");
    if (preferred) {
      setSelectedSlotId(preferred.id);
      setTanggalSesi(preferred.tanggal);
      setJamMulai(preferred.jamMulai);
      setJamSelesai(preferred.jamSelesai);
      const nextMethod: "Online" | "Offline" =
        preferred.metode === "Offline" ? "Offline" : "Online";
      setMetode(nextMethod);
      const targetLoc =
        preferred.metode === "Fleksibel"
          ? parseFlexibleLocations(preferred.lokasiDefault).online
          : preferred.lokasiDefault;
      const options =
        nextMethod === "Online" ? ONLINE_PLATFORM_OPTIONS : OFFLINE_LOCATION_OPTIONS;
      const matchOpt = options.find((o) => o.value !== "__custom__" && o.value === targetLoc);
      if (matchOpt) {
        setLokasiPreset(matchOpt.value);
        setCustomLokasi("");
      } else if (targetLoc && preferred.metode !== "Fleksibel") {
        setLokasiPreset("__custom__");
        setCustomLokasi(targetLoc);
      } else if (targetLoc && targetLoc !== options[0].value) {
        setLokasiPreset("__custom__");
        setCustomLokasi(targetLoc);
      } else {
        setLokasiPreset(options[0].value);
        setCustomLokasi("");
      }
    }
  }, [annotatedSlots, isOpen, selectedSlotId, initialDate]);

  if (!isOpen || !mentor) return null;

  const resolvedLokasi =
    lokasiPreset === "__custom__" ? customLokasi.trim() : lokasiPreset;
  const start = Date.parse(`${tanggalSesi}T${jamMulai}+07:00`);
  const end = Date.parse(`${tanggalSesi}T${jamSelesai}+07:00`);
  const duration = (end - start) / 60_000;
  const closeBooking = () => onClose(success ? tanggalSesi : undefined);

  const selectedSlot = selectedSlotId
    ? annotatedSlots.find((s) => s.id === selectedSlotId) || null
    : null;
  const lockedMetode: "Online" | "Offline" | null =
    selectedSlot && (selectedSlot.metode === "Online" || selectedSlot.metode === "Offline")
      ? selectedSlot.metode
      : null;

  const locationOptions =
    metode === "Online" ? ONLINE_PLATFORM_OPTIONS : OFFLINE_LOCATION_OPTIONS;

  const applyLocationForSlotMethod = (
    targetMethod: "Online" | "Offline",
    slot: AvailabilitySlot | null,
  ) => {
    const opts =
      targetMethod === "Online" ? ONLINE_PLATFORM_OPTIONS : OFFLINE_LOCATION_OPTIONS;
    if (!slot) {
      setLokasiPreset(opts[0].value);
      setCustomLokasi("");
      return;
    }
    const rawTarget =
      slot.metode === "Fleksibel"
        ? targetMethod === "Online"
          ? parseFlexibleLocations(slot.lokasiDefault).online
          : parseFlexibleLocations(slot.lokasiDefault).offline
        : slot.lokasiDefault;
    const matchOpt = opts.find(
      (o) => o.value !== "__custom__" && o.value.toLowerCase() === String(rawTarget || "").trim().toLowerCase(),
    );
    if (matchOpt) {
      setLokasiPreset(matchOpt.value);
      setCustomLokasi("");
    } else if (rawTarget && rawTarget.trim()) {
      setLokasiPreset("__custom__");
      setCustomLokasi(rawTarget.trim());
    } else {
      setLokasiPreset(opts[0].value);
      setCustomLokasi("");
    }
  };

  const handleMetodeChange = (newMetode: "Online" | "Offline") => {
    if (lockedMetode && newMetode !== lockedMetode) return;
    setMetode(newMetode);
    applyLocationForSlotMethod(newMetode, selectedSlot);
  };

  const handlePickSlot = (slot: (typeof annotatedSlots)[number]) => {
    if (slot.status !== "available") return;
    setSelectedSlotId(slot.id);
    setTanggalSesi(slot.tanggal);
    setJamMulai(slot.jamMulai);
    setJamSelesai(slot.jamSelesai);
    if (slot.metode === "Online" || slot.metode === "Offline") {
      setMetode(slot.metode);
      applyLocationForSlotMethod(slot.metode, slot);
    } else {
      applyLocationForSlotMethod(metode, slot);
    }
    setErrorMsg("");
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const isSelfBooking = Boolean(
      currentUser &&
        (String(currentUser.id) === String(mentor.id) ||
          (currentUser.email &&
            (mentor as any).email &&
            currentUser.email.toLowerCase() === (mentor as any).email.toLowerCase()) ||
          (currentUser.namaLengkap &&
            mentor.namaLengkap &&
            currentUser.namaLengkap.trim().toLowerCase() ===
              mentor.namaLengkap.trim().toLowerCase())),
    );

    if (isSelfBooking) {
      setErrorMsg("Kamu tidak dapat mengajukan sesi belajar ke profil sendiri.");
      return;
    }

    if (!selectedSkill) {
      setErrorMsg("Pilih skill atau materi yang ingin dipelajari.");
      return;
    }
    if (!tanggalSesi || !jamMulai || !jamSelesai) {
      setErrorMsg("Pilih slot jadwal kosong yang tersedia terlebih dahulu.");
      return;
    }
    if (Date.parse(`${tanggalSesi}T${jamMulai}+07:00`) <= Date.now()) {
      setErrorMsg("Pilih tanggal dan jam mulai yang belum lewat (WIB).");
      return;
    }
    if (jamMulai >= jamSelesai) {
      setErrorMsg("Jam selesai harus lebih akhir dari jam mulai sesi.");
      return;
    }
    if (!resolvedLokasi) {
      setErrorMsg(
        metode === "Online"
          ? "Pilih platform atau isi tautan rapat online."
          : "Pilih tempat bertemu atau isi lokasi tatap muka.",
      );
      return;
    }
    if (lockedMetode && metode !== lockedMetode) {
      setErrorMsg(`Slot yang dipilih hanya tersedia untuk metode ${lockedMetode}.`);
      return;
    }

    // Validasi anti-bentrok untuk Mentor & Mentee
    const mentorClash = activeBookings.find(
      (b) =>
        String(b.mentorId) === String(mentor.id) &&
        hasTimeOverlap(b.tanggalSesi, b.jamMulai, b.jamSelesai, tanggalSesi, jamMulai, jamSelesai),
    );
    if (mentorClash) {
      setErrorMsg(
        `Jadwal mentor pada ${tanggalSesi} (${jamMulai}–${jamSelesai} WIB) sudah dipesan. Silakan pilih slot lain yang bertanda Tersedia.`,
      );
      return;
    }

    const menteeClash = activeBookings.find(
      (b) =>
        currentUser &&
        (String(b.menteeId) === String(currentUser.id) || !b.menteeId) &&
        hasTimeOverlap(b.tanggalSesi, b.jamMulai, b.jamSelesai, tanggalSesi, jamMulai, jamSelesai),
    );
    if (menteeClash) {
      setErrorMsg(
        `Waktu ini bentrok dengan jadwal sesimu sendiri bersama ${menteeClash.mentorName} (${menteeClash.jamMulai}–${menteeClash.jamSelesai} WIB).`,
      );
      return;
    }

    setLoading(true);

    try {
      const bookingData: BookedSessionRecord = {
        id: `sesi-${Date.now()}`,
        mentorId: mentor.id,
        mentorName: mentor.namaLengkap,
        mentorEmail: mentor.email || undefined,
        mentorPhoto: mentor.fotoProfil || "",
        menteeId: currentUser?.id,
        menteeName: currentUser?.namaLengkap || "Mentee",
        menteeEmail: currentUser?.email || undefined,
        skill: selectedSkill,
        tanggalSesi,
        jamMulai,
        jamSelesai,
        metode,
        lokasi: resolvedLokasi,
        topik: topik.trim() || "Diskusi materi & konsultasi belajar",
        status: "PENDING",
        createdAt: new Date().toISOString(),
      };

      // Kirim ke server /api/sessions agar mentor & admin menerima reservasi secara real-time di database
      const srvRes = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bookingData),
      });
      const srvJson = await srvRes.json().catch(() => ({}));
      if (!srvRes.ok) {
        setErrorMsg(
          srvJson.message || "Gagal menyimpan reservasi sesi di server. Silakan coba lagi.",
        );
        setLoading(false);
        return;
      }

      const savedBooking: BookedSessionRecord = srvJson.session || bookingData;
      const latest = loadStoredBookedSessions().filter((b) => b.id !== savedBooking.id);
      latest.unshift(savedBooking);
      localStorage.setItem("mentora_booked_sessions", JSON.stringify(latest));
      setExistingBookings(latest);

      setSuccess(true);
    } catch {
      setErrorMsg("Terjadi kendala saat menyimpan reservasi sesi.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoToChat = () => {
    closeBooking();
    router.push(
      `/chat?partnerId=${mentor.id}&name=${encodeURIComponent(mentor.namaLengkap)}`,
    );
  };

  const availableCount = annotatedSlots.filter((s) => s.status === "available").length;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="booking-title"
      onCancel={(event) => {
        event.preventDefault();
        closeBooking();
      }}
      className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-3xl overflow-y-auto rounded-2xl border border-line bg-surface p-0 text-ink backdrop:bg-ink/55"
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5 sm:px-7">
        <h2 id="booking-title" className="text-lg font-bold tracking-tight sm:text-xl">
          {success ? "Sesi berhasil diajukan" : "Pesan sesi belajar"}
        </h2>
        <button
          type="button"
          onClick={closeBooking}
          aria-label="Tutup formulir"
          className="grid size-9 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-canvas"
        >
          <X size={18} />
        </button>
      </div>

      <div className="grid min-w-0 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.5fr)]">
        <aside className="flex items-start gap-3 border-b border-line bg-canvas p-5 sm:block sm:border-b-0 sm:border-r sm:p-6">
          {mentor.fotoProfil ? (
            <img
              src={mentor.fotoProfil}
              alt=""
              className="size-12 shrink-0 rounded-xl object-cover"
            />
          ) : (
            <div
              aria-hidden="true"
              className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary-soft text-xl font-bold text-primary"
            >
              {(mentor.namaPanggilan || mentor.namaLengkap).charAt(0)}
            </div>
          )}
          <div className="min-w-0 sm:mt-4">
            <h3 className="break-words text-base font-bold leading-tight tracking-tight sm:text-lg">
              {mentor.namaLengkap}
            </h3>
            <p className="mt-1 break-words text-xs leading-relaxed text-ink-muted sm:text-sm">
              {[mentor.prodi, mentor.universitas].filter(Boolean).join(" · ")}
            </p>
            <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-ink-secondary">
              <ShieldCheck className="size-4 text-success" aria-hidden="true" />
              Mentor terverifikasi
            </p>
          </div>

          {!success && (
            <dl className="mt-5 hidden space-y-3 border-t border-line pt-4 text-sm sm:block">
              <div>
                <dt className="text-xs text-ink-muted">Slot kosong tersedia</dt>
                <dd className="mt-0.5 font-bold text-success">
                  {availableCount} jadwal terbuka
                </dd>
              </div>
              {duration > 0 && (
                <div>
                  <dt className="text-xs text-ink-muted">Durasi sesi dipilih</dt>
                  <dd className="mt-0.5 font-semibold text-ink">{duration} menit</dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-ink-muted">Zona waktu</dt>
                <dd className="mt-0.5 font-semibold text-ink">WIB (UTC+7)</dd>
              </div>
            </dl>
          )}
        </aside>

        <div className="min-w-0 p-5 sm:p-6">
          {success ? (
            <div className="space-y-4 py-4 text-center animate-in zoom-in-95 duration-200">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl border border-primary-border bg-primary-soft text-primary shadow-inner">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <div>
                <h4 className="text-lg font-extrabold text-ink">
                  Pengajuan Sesi Terkirim!
                </h4>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-ink-muted">
                  Permintaan sesi belajar bersama{" "}
                  <strong className="text-ink">{mentor.namaLengkap}</strong> telah dikirim untuk
                  materi <strong className="text-primary">{selectedSkill}</strong>. Status saat ini{" "}
                  <strong className="font-semibold text-ink">
                    Menunggu Persetujuan Mentor
                  </strong>
                  .
                </p>
              </div>

              <div className="space-y-2 rounded-2xl border border-line bg-canvas p-4 text-left text-xs">
                <div className="flex items-center justify-between text-ink-muted">
                  <span>Tanggal:</span>
                  <strong className="text-ink">{tanggalSesi}</strong>
                </div>
                <div className="flex items-center justify-between text-ink-muted">
                  <span>Waktu:</span>
                  <strong className="text-ink">
                    {jamMulai} - {jamSelesai} WIB
                  </strong>
                </div>
                <div className="flex items-center justify-between text-ink-muted">
                  <span>Metode &amp; Lokasi:</span>
                  <strong className="text-ink">
                    {metode} ({resolvedLokasi})
                  </strong>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
                <button
                  type="button"
                  onClick={handleGoToChat}
                  className="action-primary flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-bold shadow-xs transition"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Kirim Pesan ke Mentor</span>
                </button>
                <button
                  type="button"
                  onClick={closeBooking}
                  className="rounded-xl border border-line bg-surface px-5 py-3 text-xs font-bold text-ink-secondary transition hover:bg-canvas"
                >
                  Tutup
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitBooking} className="space-y-4">
              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-danger-soft bg-danger-tint p-3 text-xs font-semibold text-danger"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Pilih Skill */}
              <div>
                <label
                  htmlFor="booking-skill"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-ink-secondary"
                >
                  <BookOpen className="h-3.5 w-3.5 text-primary" />
                  <span>Keahlian / Materi yang Dipelajari</span>
                </label>
                <select
                  id="booking-skill"
                  value={selectedSkill}
                  onChange={(e) => setSelectedSkill(e.target.value)}
                  className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm font-medium text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary-accent/20"
                  required
                >
                  {mentor.skills && mentor.skills.length > 0 ? (
                    mentor.skills.map((s) => (
                      <option key={s.id} value={s.skill.namaSkill}>
                        {s.skill.namaSkill}{" "}
                        {s.skill.kategori ? `(${s.skill.kategori})` : ""}
                      </option>
                    ))
                  ) : (
                    <option value="Mentoring Akademik Umum">
                      Mentoring Akademik Umum
                    </option>
                  )}
                </select>
              </div>

              {/* Jadwal Ketersediaan Mentor (Slot Anti-Bentrok) */}
              <div className="rounded-2xl border border-line bg-canvas p-3.5">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-ink">
                    <Calendar className="size-3.5 text-primary" />
                    <span>Jadwal Kosong Mentor (Pilih Slot Tersedia)</span>
                  </label>
                  <span className="text-[11px] font-semibold text-primary">
                    {availableCount} slot tersedia
                  </span>
                </div>

                {annotatedSlots.length > 0 ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {annotatedSlots.map((slot) => {
                      const isSelected = selectedSlotId === slot.id;
                      const isAvailable = slot.status === "available";
                      const dateObj = new Date(slot.tanggal + "T00:00:00Z");
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          disabled={!isAvailable}
                          onClick={() => handlePickSlot(slot)}
                          className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition ${
                            !isAvailable
                              ? "cursor-not-allowed border-line/70 bg-surface/50 opacity-60"
                              : isSelected
                                ? "border-primary bg-primary-soft/60 ring-2 ring-primary/20"
                                : "border-line bg-surface hover:border-primary/50"
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-1">
                            <span className="text-xs font-bold text-ink">
                              {shortDateFormatter.format(dateObj)}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                slot.status === "available"
                                  ? "border-primary-border bg-primary-soft text-primary"
                                  : slot.status === "booked"
                                    ? "border-danger-soft bg-danger-tint text-danger"
                                    : slot.status === "mentee_conflict"
                                      ? "border-line-strong bg-canvas text-ink-secondary"
                                      : "border-line bg-canvas text-ink-muted"
                              }`}
                            >
                              {slot.status === "available"
                                ? "Tersedia"
                                : slot.status === "booked"
                                  ? "Sudah Dipesan"
                                  : slot.status === "mentee_conflict"
                                    ? "Bentrok Jadwalmu"
                                    : "Lewat"}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold tabular-nums text-ink-secondary">
                            <Clock className="size-3 text-ink-muted" />
                            <span>
                              {slot.jamMulai}–{slot.jamSelesai} WIB
                            </span>
                            <span className="text-ink-muted">·</span>
                            <span className="text-primary">{slot.metode}</span>
                          </div>
                          {slot.lokasiDefault && (
                            <p className="mt-1 w-full truncate text-[10px] text-ink-muted">
                              {slot.lokasiDefault}
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-ink-muted">
                    Belum ada slot terjadwal. Silakan pilih tanggal dan jam secara manual di bawah.
                  </p>
                )}

                {/* Konfirmasi Tanggal & Jam Terpilih */}
                <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-line/70 pt-3 min-[440px]:grid-cols-3">
                  <label className="min-w-0 text-[11px] font-bold text-ink-secondary">
                    Tanggal Sesi
                    <input
                      id="booking-date"
                      type="date"
                      value={tanggalSesi}
                      onChange={(e) => {
                        setTanggalSesi(e.target.value);
                        setSelectedSlotId("");
                      }}
                      min={dayInWib()}
                      required
                      className="mt-1 block min-h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-ink"
                    />
                  </label>
                  <label className="min-w-0 text-[11px] font-bold text-ink-secondary">
                    Mulai (WIB)
                    <input
                      id="booking-start"
                      type="time"
                      value={jamMulai}
                      onChange={(e) => {
                        setJamMulai(e.target.value);
                        setSelectedSlotId("");
                      }}
                      required
                      className="mt-1 block min-h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-ink"
                    />
                  </label>
                  <label className="min-w-0 text-[11px] font-bold text-ink-secondary">
                    Selesai (WIB)
                    <input
                      type="time"
                      value={jamSelesai}
                      onChange={(e) => {
                        setJamSelesai(e.target.value);
                        setSelectedSlotId("");
                      }}
                      required
                      className="mt-1 block min-h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-ink"
                    />
                  </label>
                </div>
              </div>

              {/* Pilihan Metode Sesi */}
              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
                  <label className="block text-xs font-bold text-ink-secondary">
                    Metode Belajar
                  </label>
                  {lockedMetode && (
                    <span className="rounded-full border border-primary/25 bg-primary-soft px-2 py-0.5 text-[10px] font-bold text-primary">
                      Khusus {lockedMetode} sesuai jadwal mentor
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={lockedMetode === "Offline"}
                    aria-pressed={metode === "Online"}
                    onClick={() => handleMetodeChange("Online")}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                      lockedMetode === "Offline"
                        ? "cursor-not-allowed border-line/60 bg-canvas/60 text-ink-muted opacity-45"
                        : metode === "Online"
                          ? "border-primary bg-primary-tint/70 text-primary"
                          : "border-line bg-surface text-ink-secondary hover:bg-canvas"
                    }`}
                  >
                    <Video className="h-4 w-4" />
                    <span>Daring (Online)</span>
                  </button>

                  <button
                    type="button"
                    disabled={lockedMetode === "Online"}
                    aria-pressed={metode === "Offline"}
                    onClick={() => handleMetodeChange("Offline")}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                      lockedMetode === "Online"
                        ? "cursor-not-allowed border-line/60 bg-canvas/60 text-ink-muted opacity-45"
                        : metode === "Offline"
                          ? "border-primary bg-primary-soft/60 text-primary"
                          : "border-line bg-surface text-ink-secondary hover:bg-canvas"
                    }`}
                  >
                    <MapPin className="h-4 w-4" />
                    <span>Tatap Muka (Offline)</span>
                  </button>
                </div>
              </div>

              {/* Dropdown Tautan Platform Online / Tempat Bertemu Offline */}
              <div className="space-y-2">
                <label
                  htmlFor="booking-location-select"
                  className="block text-xs font-bold text-ink-secondary"
                >
                  {metode === "Online"
                    ? "Pilih Platform / Tautan Online"
                    : "Pilih Tempat / Ruang Bertemu"}
                </label>
                <select
                  id="booking-location-select"
                  value={lokasiPreset}
                  onChange={(e) => setLokasiPreset(e.target.value)}
                  required
                  className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm font-medium text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary-accent/20"
                >
                  {locationOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                {lokasiPreset === "__custom__" && (
                  <input
                    type="text"
                    value={customLokasi}
                    onChange={(e) => setCustomLokasi(e.target.value)}
                    placeholder={
                      metode === "Online"
                        ? "Masukkan tautan atau nama platform rapat (mis. https://meet.google.com/...)"
                        : "Masukkan nama lokasi bertemu (mis. Gedung Deli Lt. 2 / Kafe Bojongsoang)"
                    }
                    required
                    className="w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary-accent/20"
                  />
                )}
              </div>

              {/* Topik / Catatan */}
              <div>
                <label
                  htmlFor="booking-topic"
                  className="mb-1.5 block text-xs font-bold text-ink-secondary"
                >
                  Topik / Pokok Pembahasan (Opsional)
                </label>
                <textarea
                  id="booking-topic"
                  rows={2}
                  value={topik}
                  onChange={(e) => setTopik(e.target.value)}
                  placeholder="mis. Konsultasi pengerjaan tugas proyek, tips portfolio, atau latihan studi kasus..."
                  className="w-full resize-none rounded-xl border border-line px-3.5 py-2 text-xs text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary-accent/20"
                />
              </div>

              {/* Submit Button */}
              <div className="flex items-center justify-end gap-2.5 border-t border-line pt-3">
                <button
                  type="button"
                  onClick={closeBooking}
                  className="rounded-xl px-4 py-2.5 text-xs font-bold text-ink-muted transition hover:bg-canvas"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="action-primary flex items-center gap-2 rounded-xl px-6 py-2.5 text-xs font-bold shadow-xs transition disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Memproses Reservasi...</span>
                    </>
                  ) : (
                    <span>Konfirmasi sesi</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </dialog>
  );
}

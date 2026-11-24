"use client";

import React, { useEffect, useState } from "react";
import { dayInWib, shiftDay } from "@/lib/session-date";
import {
  AvailabilitySlot,
  BookedSessionRecord,
  OFFLINE_LOCATION_OPTIONS,
  ONLINE_PLATFORM_OPTIONS,
  generateDefaultAvailabilitySlots,
  hasTimeOverlap,
  isActiveBooking,
  loadStoredAvailabilitySlots,
  saveStoredAvailabilitySlots,
} from "@/lib/mentor-schedules";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  MapPin,
  Plus,
  Trash2,
  Video,
  X,
} from "lucide-react";

type Props = {
  mentorId: number;
  mentorName: string;
  bookedSessions: BookedSessionRecord[];
};

const shortDateLabel = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export default function AvailabilityManager({
  mentorId,
  mentorName,
  bookedSessions,
}: Props) {
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tanggal, setTanggal] = useState(() => shiftDay(dayInWib(), 1));
  const [jamMulai, setJamMulai] = useState("10:00");
  const [jamSelesai, setJamSelesai] = useState("11:30");
  const [metode, setMetode] = useState<"Online" | "Offline" | "Fleksibel">("Online");
  const [lokasiDefault, setLokasiDefault] = useState<string>(ONLINE_PLATFORM_OPTIONS[0].value);
  const [catatan, setCatatan] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    const allStored = loadStoredAvailabilitySlots();
    const mine = allStored.filter((s) => Number(s.mentorId) === Number(mentorId));
    if (mine.length > 0) {
      setSlots(
        mine.sort((a, b) => `${a.tanggal} ${a.jamMulai}`.localeCompare(`${b.tanggal} ${b.jamMulai}`)),
      );
    } else {
      const defaults = generateDefaultAvailabilitySlots(mentorId, mentorName);
      setSlots(defaults);
    }
  }, [mentorId, mentorName]);

  const persistMentorSlots = (nextMine: AvailabilitySlot[]) => {
    const sorted = [...nextMine].sort((a, b) =>
      `${a.tanggal} ${a.jamMulai}`.localeCompare(`${b.tanggal} ${b.jamMulai}`),
    );
    setSlots(sorted);
    const others = loadStoredAvailabilitySlots().filter(
      (s) => Number(s.mentorId) !== Number(mentorId),
    );
    saveStoredAvailabilitySlots([...others, ...sorted]);
  };

  const resetForm = () => {
    setEditingId(null);
    setTanggal(shiftDay(dayInWib(), 1));
    setJamMulai("10:00");
    setJamSelesai("11:30");
    setMetode("Online");
    setLokasiDefault(ONLINE_PLATFORM_OPTIONS[0].value);
    setCatatan("");
    setErrorMsg("");
  };

  const handleMethodSelect = (m: "Online" | "Offline" | "Fleksibel") => {
    setMetode(m);
    if (m === "Offline") {
      setLokasiDefault(OFFLINE_LOCATION_OPTIONS[0].value);
    } else {
      setLokasiDefault(ONLINE_PLATFORM_OPTIONS[0].value);
    }
  };

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!tanggal || !jamMulai || !jamSelesai) {
      setErrorMsg("Tanggal, jam mulai, dan jam selesai wajib diisi.");
      return;
    }
    if (jamMulai >= jamSelesai) {
      setErrorMsg("Jam selesai harus lebih akhir daripada jam mulai.");
      return;
    }

    // Validasi anti-tumpang tindih (FR-11)
    const overlap = slots.find(
      (s) =>
        s.id !== editingId &&
        hasTimeOverlap(s.tanggal, s.jamMulai, s.jamSelesai, tanggal, jamMulai, jamSelesai),
    );
    if (overlap) {
      setErrorMsg(
        `Jadwal bentrok dengan slot lain pada ${overlap.tanggal} (${overlap.jamMulai}–${overlap.jamSelesai} WIB). Pilih jam yang tidak tumpang tindih.`,
      );
      return;
    }

    if (editingId) {
      const updated = slots.map((s) =>
        s.id === editingId
          ? { ...s, tanggal, jamMulai, jamSelesai, metode, lokasiDefault, catatan }
          : s,
      );
      persistMentorSlots(updated);
      fetch("/api/schedules", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId,
          tanggal,
          jamMulai,
          jamSelesai,
          metode,
          lokasiDefault,
          catatan,
        }),
      }).catch(() => {});
      setSuccessMsg("Jadwal ketersediaan berhasil diperbarui.");
      resetForm();
      return;
    }

    const newSlot: AvailabilitySlot = {
      id: `slot-${mentorId}-${Date.now()}`,
      mentorId,
      mentorName,
      tanggal,
      jamMulai,
      jamSelesai,
      metode,
      lokasiDefault,
      catatan: catatan.trim() || "Slot terbuka untuk mentoring 1-on-1",
    };

    persistMentorSlots([...slots, newSlot]);
    fetch("/api/schedules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newSlot),
    }).catch(() => {});
    setSuccessMsg("Slot jadwal ketersediaan baru berhasil ditambahkan.");
    resetForm();
  };

  const handleEdit = (slot: AvailabilitySlot) => {
    setEditingId(slot.id);
    setTanggal(slot.tanggal);
    setJamMulai(slot.jamMulai);
    setJamSelesai(slot.jamSelesai);
    setMetode(slot.metode);
    setLokasiDefault(slot.lokasiDefault);
    setCatatan(slot.catatan || "");
    setErrorMsg("");
    setSuccessMsg("");
  };

  const handleDelete = (id: string) => {
    const next = slots.filter((s) => s.id !== id);
    persistMentorSlots(next);
    fetch(`/api/schedules?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
    if (editingId === id) resetForm();
    setSuccessMsg("Slot jadwal berhasil dihapus.");
  };

  const isSlotBooked = (slot: AvailabilitySlot) =>
    bookedSessions.some(
      (b) =>
        isActiveBooking(b.status) &&
        String(b.mentorId) === String(mentorId) &&
        hasTimeOverlap(
          b.tanggalSesi,
          b.jamMulai,
          b.jamSelesai,
          slot.tanggal,
          slot.jamMulai,
          slot.jamSelesai,
        ),
    );

  const locationChoices =
    metode === "Offline"
      ? OFFLINE_LOCATION_OPTIONS.filter((o) => o.value !== "__custom__")
      : ONLINE_PLATFORM_OPTIONS.filter((o) => o.value !== "__custom__");

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Form Tambah / Ubah Jadwal */}
      <form
        onSubmit={handleSaveSlot}
        className="rounded-2xl border border-line bg-surface p-5 shadow-soft-card lg:col-span-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
          <div>
            <h3 className="text-sm font-extrabold text-ink">
              {editingId ? "Ubah Slot Ketersediaan" : "Tambah Jadwal Ketersediaan"}
            </h3>
            <p className="text-xs text-ink-muted">
              Atur waktu kosong agar mentee dapat memilih jadwal tanpa bentrok.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg p-1.5 text-ink-muted hover:bg-canvas hover:text-ink"
              title="Batal ubah"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-danger-soft bg-danger-tint p-3 text-xs font-semibold text-danger">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-success/25 bg-success-tint p-3 text-xs font-semibold text-success">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-bold text-ink-secondary">
            Tanggal Tersedia
          </label>
          <input
            type="date"
            value={tanggal}
            min={dayInWib()}
            onChange={(e) => setTanggal(e.target.value)}
            required
            className="w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink outline-none focus:border-primary"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-ink-secondary">
              Jam Mulai (WIB)
            </label>
            <input
              type="time"
              value={jamMulai}
              onChange={(e) => setJamMulai(e.target.value)}
              required
              className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-ink-secondary">
              Jam Selesai (WIB)
            </label>
            <input
              type="time"
              value={jamSelesai}
              onChange={(e) => setJamSelesai(e.target.value)}
              required
              className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-ink-secondary">
            Metode Sesi
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(["Online", "Offline", "Fleksibel"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => handleMethodSelect(m)}
                className={`rounded-xl border py-2 text-xs font-bold transition ${
                  metode === m
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-line bg-surface text-ink-secondary hover:bg-canvas"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-ink-secondary">
            {metode === "Offline" ? "Pilihan Lokasi Tatap Muka" : "Pilihan Platform Online"}
          </label>
          <select
            value={lokasiDefault}
            onChange={(e) => setLokasiDefault(e.target.value)}
            className="w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink outline-none focus:border-primary"
          >
            {locationChoices.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-ink-secondary">
            Catatan Singkat (Opsional)
          </label>
          <input
            type="text"
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="mis. Fokus bahas studi kasus UI/UX atau debugging"
            className="w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-xs text-ink outline-none focus:border-primary"
          />
        </div>

        <button
          type="submit"
          className="action-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shadow-xs transition"
        >
          <Plus className="size-4" />
          <span>{editingId ? "Simpan Perubahan Jadwal" : "Tambahkan Slot Tersedia"}</span>
        </button>
      </form>

      {/* Daftar Slot Ketersediaan */}
      <div className="rounded-2xl border border-line bg-surface p-5 shadow-soft-card lg:col-span-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <div>
            <h3 className="text-sm font-extrabold text-ink">
              Daftar Jadwal Ketersediaan Kamu
            </h3>
            <p className="text-xs text-ink-muted">
              Slot yang sudah dipesan otomatis ditandai tidak tersedia.
            </p>
          </div>
          <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">
            {slots.length} Slot
          </span>
        </div>

        {slots.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-canvas p-8 text-center text-xs text-ink-muted">
            Belum ada slot jadwal ketersediaan. Tambahkan slot di sebelah kiri agar mentee bisa melihat waktu kosongmu.
          </div>
        ) : (
          <div className="divide-y divide-line">
            {slots.map((slot) => {
              const booked = isSlotBooked(slot);
              return (
                <div
                  key={slot.id}
                  className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
                        <Calendar className="size-3.5 text-primary" />
                        {shortDateLabel.format(new Date(slot.tanggal + "T00:00:00Z"))}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          booked
                            ? "bg-danger-tint text-danger border border-danger-soft"
                            : "bg-success-soft text-success border border-success/20"
                        }`}
                      >
                        {booked ? "Tidak Tersedia (Terpakai)" : "Tersedia"}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-ink-secondary">
                      <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                        <Clock className="size-3.5 text-ink-muted" />
                        {slot.jamMulai}–{slot.jamSelesai} WIB
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        {slot.metode === "Offline" ? (
                          <MapPin className="size-3.5 text-ink-muted" />
                        ) : (
                          <Video className="size-3.5 text-primary" />
                        )}
                        {slot.metode} ({slot.lokasiDefault})
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={booked}
                      onClick={() => handleEdit(slot)}
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-bold text-ink-secondary hover:border-primary hover:text-primary disabled:opacity-40"
                    >
                      <Edit3 className="size-3.5" />
                      <span>Ubah</span>
                    </button>
                    <button
                      type="button"
                      disabled={booked}
                      onClick={() => handleDelete(slot.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-danger-soft bg-danger-tint px-2.5 py-1.5 text-xs font-bold text-danger hover:bg-danger-soft disabled:opacity-40"
                    >
                      <Trash2 className="size-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

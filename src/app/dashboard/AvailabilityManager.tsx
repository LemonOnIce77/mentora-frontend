"use client";

import React, { useCallback, useEffect, useState } from "react";
import { dayInWib, shiftDay } from "@/lib/session-date";
import {
  AvailabilitySlot,
  BookedSessionRecord,
  OFFLINE_LOCATION_OPTIONS,
  ONLINE_PLATFORM_OPTIONS,
  formatFlexibleLocations,
  hasTimeOverlap,
  isActiveBooking,
  loadStoredAvailabilitySlots,
  parseFlexibleLocations,
  saveStoredAvailabilitySlots,
} from "@/lib/mentor-schedules";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  Loader2,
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
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tanggal, setTanggal] = useState(() => shiftDay(dayInWib(), 1));
  const [jamMulai, setJamMulai] = useState("10:00");
  const [jamSelesai, setJamSelesai] = useState("11:30");
  const [metode, setMetode] = useState<"Online" | "Offline" | "Fleksibel">("Online");
  const [lokasiOnline, setLokasiOnline] = useState<string>(ONLINE_PLATFORM_OPTIONS[0].value);
  const [customOnlineLokasi, setCustomOnlineLokasi] = useState("");
  const [lokasiOffline, setLokasiOffline] = useState<string>(OFFLINE_LOCATION_OPTIONS[0].value);
  const [customOfflineLokasi, setCustomOfflineLokasi] = useState("");
  const [catatan, setCatatan] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const persistMentorSlots = useCallback(
    (nextMine: AvailabilitySlot[]) => {
      const sorted = [...nextMine].sort((a, b) =>
        `${a.tanggal} ${a.jamMulai}`.localeCompare(`${b.tanggal} ${b.jamMulai}`),
      );
      setSlots(sorted);
      const others = loadStoredAvailabilitySlots().filter(
        (s) => Number(s.mentorId) !== Number(mentorId),
      );
      saveStoredAvailabilitySlots([...others, ...sorted]);
    },
    [mentorId],
  );

  useEffect(() => {
    let active = true;
    setLoadingSlots(true);
    fetch(`/api/schedules?mentorId=${mentorId}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Gagal memuat jadwal dari server");
        const data = await res.json();
        if (!active) return;
        const serverSlots = Array.isArray(data?.slots) ? (data.slots as AvailabilitySlot[]) : [];
        persistMentorSlots(serverSlots);
      })
      .catch(() => {
        if (!active) return;
        const mine = loadStoredAvailabilitySlots().filter(
          (s) => Number(s.mentorId) === Number(mentorId),
        );
        setSlots(
          mine.sort((a, b) => `${a.tanggal} ${a.jamMulai}`.localeCompare(`${b.tanggal} ${b.jamMulai}`)),
        );
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });

    return () => {
      active = false;
    };
  }, [mentorId, persistMentorSlots]);

  const resetForm = () => {
    setEditingId(null);
    setTanggal(shiftDay(dayInWib(), 1));
    setJamMulai("10:00");
    setJamSelesai("11:30");
    setMetode("Online");
    setLokasiOnline(ONLINE_PLATFORM_OPTIONS[0].value);
    setCustomOnlineLokasi("");
    setLokasiOffline(OFFLINE_LOCATION_OPTIONS[0].value);
    setCustomOfflineLokasi("");
    setCatatan("");
    setErrorMsg("");
  };

  const handleMethodSelect = (m: "Online" | "Offline" | "Fleksibel") => {
    setMetode(m);
    if (!lokasiOnline) setLokasiOnline(ONLINE_PLATFORM_OPTIONS[0].value);
    if (!lokasiOffline) setLokasiOffline(OFFLINE_LOCATION_OPTIONS[0].value);
  };

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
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

    const resolvedOnline =
      lokasiOnline === "__custom__" ? customOnlineLokasi.trim() : lokasiOnline.trim();
    const resolvedOffline =
      lokasiOffline === "__custom__" ? customOfflineLokasi.trim() : lokasiOffline.trim();

    if ((metode === "Online" || metode === "Fleksibel") && !resolvedOnline) {
      setErrorMsg("Pilih platform atau isi tautan online terlebih dahulu.");
      return;
    }
    if ((metode === "Offline" || metode === "Fleksibel") && !resolvedOffline) {
      setErrorMsg("Pilih atau isi lokasi tatap muka terlebih dahulu.");
      return;
    }

    const resolvedLokasiDefault =
      metode === "Online"
        ? resolvedOnline
        : metode === "Offline"
          ? resolvedOffline
          : formatFlexibleLocations(resolvedOnline, resolvedOffline);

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

    setSaving(true);
    try {
      if (editingId) {
        const res = await fetch("/api/schedules", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingId,
            tanggal,
            jamMulai,
            jamSelesai,
            metode,
            lokasiDefault: resolvedLokasiDefault,
            catatan: catatan.trim(),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setErrorMsg(data.message || "Gagal memperbarui slot jadwal di server.");
          return;
        }
        const savedSlot: AvailabilitySlot = data.slot || {
          id: editingId,
          mentorId,
          mentorName,
          tanggal,
          jamMulai,
          jamSelesai,
          metode,
          lokasiDefault: resolvedLokasiDefault,
          catatan: catatan.trim(),
        };
        persistMentorSlots(slots.map((s) => (s.id === editingId ? savedSlot : s)));
        setSuccessMsg("Jadwal ketersediaan berhasil diperbarui.");
        resetForm();
        return;
      }

      const newId = `slot-${mentorId}-${Date.now()}`;
      const payload: AvailabilitySlot = {
        id: newId,
        mentorId,
        mentorName,
        tanggal,
        jamMulai,
        jamSelesai,
        metode,
        lokasiDefault: resolvedLokasiDefault,
        catatan: catatan.trim() || "Slot terbuka untuk mentoring 1-on-1",
      };

      const res = await fetch("/api/schedules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.message || "Gagal menyimpan slot jadwal ke server.");
        return;
      }
      const createdSlot: AvailabilitySlot = data.slot || payload;
      persistMentorSlots([...slots.filter((s) => s.id !== createdSlot.id), createdSlot]);
      setSuccessMsg("Slot jadwal ketersediaan baru berhasil disimpan dan langsung tampil di Mentee.");
      resetForm();
    } catch {
      setErrorMsg("Kendala koneksi saat menyimpan slot jadwal ke server.");
    } finally {
      setSaving(false);
    }
  };

  const applyPresetOrCustomOnline = (val: string) => {
    const clean = val.trim();
    const matched = ONLINE_PLATFORM_OPTIONS.find(
      (o) => o.value !== "__custom__" && o.value.toLowerCase() === clean.toLowerCase(),
    );
    if (matched) {
      setLokasiOnline(matched.value);
      setCustomOnlineLokasi("");
    } else if (clean) {
      setLokasiOnline("__custom__");
      setCustomOnlineLokasi(clean);
    } else {
      setLokasiOnline(ONLINE_PLATFORM_OPTIONS[0].value);
      setCustomOnlineLokasi("");
    }
  };

  const applyPresetOrCustomOffline = (val: string) => {
    const clean = val.trim();
    const matched = OFFLINE_LOCATION_OPTIONS.find(
      (o) => o.value !== "__custom__" && o.value.toLowerCase() === clean.toLowerCase(),
    );
    if (matched) {
      setLokasiOffline(matched.value);
      setCustomOfflineLokasi("");
    } else if (clean) {
      setLokasiOffline("__custom__");
      setCustomOfflineLokasi(clean);
    } else {
      setLokasiOffline(OFFLINE_LOCATION_OPTIONS[0].value);
      setCustomOfflineLokasi("");
    }
  };

  const handleEdit = (slot: AvailabilitySlot) => {
    setEditingId(slot.id);
    setTanggal(slot.tanggal);
    setJamMulai(slot.jamMulai);
    setJamSelesai(slot.jamSelesai);
    setMetode(slot.metode);
    if (slot.metode === "Fleksibel") {
      const parsed = parseFlexibleLocations(slot.lokasiDefault);
      applyPresetOrCustomOnline(parsed.online);
      applyPresetOrCustomOffline(parsed.offline);
    } else if (slot.metode === "Offline") {
      applyPresetOrCustomOffline(slot.lokasiDefault);
      setLokasiOnline(ONLINE_PLATFORM_OPTIONS[0].value);
      setCustomOnlineLokasi("");
    } else {
      applyPresetOrCustomOnline(slot.lokasiDefault);
      setLokasiOffline(OFFLINE_LOCATION_OPTIONS[0].value);
      setCustomOfflineLokasi("");
    }
    setCatatan(slot.catatan || "");
    setErrorMsg("");
    setSuccessMsg("");
  };

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await fetch(`/api/schedules?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(data.message || "Gagal menghapus slot jadwal di server.");
        return;
      }
      const next = slots.filter((s) => s.id !== id);
      persistMentorSlots(next);
      if (editingId === id) resetForm();
      setSuccessMsg("Slot jadwal berhasil dihapus.");
    } catch {
      setErrorMsg("Kendala koneksi saat menghapus slot jadwal.");
    } finally {
      setDeletingId(null);
    }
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

  const isSlotPast = (slot: AvailabilitySlot) =>
    Date.parse(`${slot.tanggal}T${slot.jamMulai}+07:00`) <= Date.now();

  const activeSlotsCount = slots.filter((s) => !isSlotPast(s)).length;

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
              className="w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink outline-none focus:border-primary"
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
              className="w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink outline-none focus:border-primary"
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

        {(metode === "Online" || metode === "Fleksibel") && (
          <div className="space-y-2">
            <label
              htmlFor="availability-online-select"
              className="block text-xs font-bold text-ink-secondary"
            >
              Pilihan Platform Online
            </label>
            <select
              id="availability-online-select"
              value={lokasiOnline}
              onChange={(e) => setLokasiOnline(e.target.value)}
              className="w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink outline-none focus:border-primary"
            >
              {ONLINE_PLATFORM_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {lokasiOnline === "__custom__" && (
              <input
                type="text"
                value={customOnlineLokasi}
                onChange={(e) => setCustomOnlineLokasi(e.target.value)}
                placeholder="mis. https://meet.google.com/... atau Discord"
                required
                className="w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-xs text-ink outline-none focus:border-primary"
              />
            )}
          </div>
        )}

        {(metode === "Offline" || metode === "Fleksibel") && (
          <div className="space-y-2">
            <label
              htmlFor="availability-offline-select"
              className="block text-xs font-bold text-ink-secondary"
            >
              Pilihan Lokasi Tatap Muka (Offline)
            </label>
            <select
              id="availability-offline-select"
              value={lokasiOffline}
              onChange={(e) => setLokasiOffline(e.target.value)}
              className="w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink outline-none focus:border-primary"
            >
              {OFFLINE_LOCATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {lokasiOffline === "__custom__" && (
              <input
                type="text"
                value={customOfflineLokasi}
                onChange={(e) => setCustomOfflineLokasi(e.target.value)}
                placeholder="mis. Gedung Deli Lt. 2 / Kafe Area Kampus"
                required
                className="w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-xs text-ink outline-none focus:border-primary"
              />
            )}
          </div>
        )}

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
          disabled={saving}
          className="action-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shadow-xs transition disabled:opacity-60"
        >
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          <span>
            {saving
              ? "Menyimpan..."
              : editingId
                ? "Simpan Perubahan Jadwal"
                : "Tambahkan Slot Tersedia"}
          </span>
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
              Slot aktif yang tampil di formulir pemesanan mentee tersinkronisasi langsung dengan server.
            </p>
          </div>
          <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">
            {activeSlotsCount} Slot Aktif
          </span>
        </div>

        {loadingSlots ? (
          <div className="flex items-center justify-center gap-2 py-10 text-xs font-semibold text-ink-muted">
            <Loader2 className="size-4 animate-spin text-primary" />
            <span>Memuat jadwal dari server...</span>
          </div>
        ) : slots.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-canvas p-8 text-center text-xs text-ink-muted">
            Belum ada slot jadwal ketersediaan. Tambahkan slot di sebelah kiri agar mentee bisa melihat waktu kosongmu.
          </div>
        ) : (
          <div className="divide-y divide-line">
            {slots.map((slot) => {
              const booked = isSlotBooked(slot);
              const past = isSlotPast(slot);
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
                          past
                            ? "bg-canvas text-ink-muted border border-line"
                            : booked
                              ? "bg-danger-tint text-danger border border-danger-soft"
                              : "bg-primary-soft text-primary border border-primary-border"
                        }`}
                      >
                        {past
                          ? "Sudah Lewat"
                          : booked
                            ? "Tidak Tersedia (Terpakai)"
                            : "Tersedia"}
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
                      disabled={booked || saving || deletingId === slot.id}
                      onClick={() => handleEdit(slot)}
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-bold text-ink-secondary hover:border-primary hover:text-primary disabled:opacity-40"
                    >
                      <Edit3 className="size-3.5" />
                      <span>Ubah</span>
                    </button>
                    <button
                      type="button"
                      disabled={booked || saving || deletingId === slot.id}
                      onClick={() => void handleDelete(slot.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-danger-soft bg-danger-tint px-2.5 py-1.5 text-xs font-bold text-danger hover:bg-danger-soft disabled:opacity-40"
                    >
                      {deletingId === slot.id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="size-3.5" />
                      )}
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

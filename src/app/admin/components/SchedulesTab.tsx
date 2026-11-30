"use client";

import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import {
  AvailabilitySlot,
  BookedSessionRecord,
  hasTimeOverlap,
  isActiveBooking,
} from "@/lib/mentor-schedules";

type Props = {
  slots: AvailabilitySlot[];
  bookedSessions: BookedSessionRecord[];
};

const dateFmt = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export default function SchedulesTab({ slots, bookedSessions }: Props) {
  const [view, setView] = useState<"availability" | "sessions">("availability");
  const [query, setQuery] = useState("");
  const [methodFilter, setMethodFilter] = useState<
    "ALL" | "Online" | "Offline" | "Fleksibel"
  >("ALL");

  const filteredSlots = useMemo(() => {
    const q = query.trim().toLowerCase();
    return slots.filter((s) => {
      if (methodFilter !== "ALL" && s.metode !== methodFilter) return false;
      if (!q) return true;
      return [s.mentorName, s.tanggal, s.lokasiDefault, s.metode]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [slots, query, methodFilter]);

  const filteredSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookedSessions.filter((b) => {
      if (!q) return true;
      return [
        b.mentorName,
        b.menteeName || "",
        b.skill,
        b.tanggalSesi,
        b.lokasi,
        b.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [bookedSessions, query]);

  const checkSlotBooked = (slot: AvailabilitySlot) =>
    bookedSessions.find(
      (b) =>
        isActiveBooking(b.status) &&
        String(b.mentorId) === String(slot.mentorId) &&
        hasTimeOverlap(
          b.tanggalSesi,
          b.jamMulai,
          b.jamSelesai,
          slot.tanggal,
          slot.jamMulai,
          slot.jamSelesai,
        ),
    );

  const hasFilter =
    query.trim().length > 0 || (view === "availability" && methodFilter !== "ALL");

  return (
    <div className="space-y-5">
      {/* Toolbar Mode & Pencarian */}
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Pilih tampilan jadwal"
            className="inline-flex rounded-lg border border-line bg-canvas p-1"
          >
            <button
              type="button"
              aria-pressed={view === "availability"}
              onClick={() => setView("availability")}
              className={`min-h-9 rounded-md px-3 text-xs font-semibold transition-colors ${
                view === "availability"
                  ? "bg-primary text-white"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              Slot ketersediaan ({slots.length})
            </button>
            <button
              type="button"
              aria-pressed={view === "sessions"}
              onClick={() => setView("sessions")}
              className={`min-h-9 rounded-md px-3 text-xs font-semibold transition-colors ${
                view === "sessions"
                  ? "bg-primary text-white"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              Sesi terjadwal ({bookedSessions.length})
            </button>
          </div>

          {view === "availability" && (
            <div>
              <label htmlFor="schedule-method-filter" className="sr-only">
                Filter metode pertemuan
              </label>
              <select
                id="schedule-method-filter"
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value as any)}
                className="min-h-10 rounded-lg border border-slate-400/80 bg-surface px-3 text-xs font-semibold text-ink focus-visible:border-primary"
              >
                <option value="ALL">Semua metode</option>
                <option value="Online">Online</option>
                <option value="Offline">Offline</option>
                <option value="Fleksibel">Fleksibel</option>
              </select>
            </div>
          )}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
          />
          <label htmlFor="schedule-search" className="sr-only">
            Cari jadwal atau sesi belajar
          </label>
          <input
            id="schedule-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari mentor, tanggal, lokasi..."
            className="min-h-10 w-full rounded-lg border border-slate-400/80 bg-surface py-2 pr-3 pl-9 text-sm text-ink placeholder:text-ink-muted focus-visible:border-primary"
          />
        </div>
      </div>

      {view === "availability" ? (
        <>
          {/* Mobile Slots */}
          <div className="space-y-3 md:hidden">
            {filteredSlots.map((slot) => {
              const booking = checkSlotBooked(slot);
              return (
                <article
                  key={slot.id}
                  className="rounded-xl border border-line bg-surface p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-ink">
                      {slot.mentorName}
                    </p>
                    {booking ? (
                      <span className="shrink-0 rounded-full border border-warning-soft bg-warning-tint px-2.5 py-0.5 text-xs font-semibold text-warning-accent">
                        Terisi ({booking.menteeName || "Mentee"})
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full border border-success/25 bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success">
                        Tersedia
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-ink-secondary tabular-nums">
                    {dateFmt.format(new Date(slot.tanggal + "T00:00:00Z"))} ·{" "}
                    {slot.jamMulai} - {slot.jamSelesai} WIB
                  </p>
                  <p className="text-xs text-ink-muted">
                    {slot.metode} · {slot.lokasiDefault}
                  </p>
                </article>
              );
            })}
          </div>

          {/* Desktop Slots */}
          <div className="hidden overflow-hidden rounded-xl border border-line bg-surface md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-line bg-canvas">
                    <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                      Mentor
                    </th>
                    <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                      Tanggal
                    </th>
                    <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                      Waktu (WIB)
                    </th>
                    <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                      Metode &amp; lokasi
                    </th>
                    <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                      Status slot
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-sm">
                  {filteredSlots.map((slot) => {
                    const booking = checkSlotBooked(slot);
                    return (
                      <tr
                        key={slot.id}
                        className="transition-colors hover:bg-canvas/70"
                      >
                        <td className="px-5 py-3.5 font-bold text-ink">
                          {slot.mentorName}
                        </td>
                        <td className="px-5 py-3.5 text-sm text-ink-secondary tabular-nums">
                          {dateFmt.format(new Date(slot.tanggal + "T00:00:00Z"))}
                        </td>
                        <td className="px-5 py-3.5 text-sm font-semibold text-ink tabular-nums">
                          {slot.jamMulai} - {slot.jamSelesai}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-ink-secondary">
                          {slot.metode} · {slot.lokasiDefault}
                        </td>
                        <td className="px-5 py-3.5">
                          {booking ? (
                            <span className="inline-flex rounded-full border border-warning-soft bg-warning-tint px-2.5 py-0.5 text-xs font-semibold text-warning-accent">
                              Terisi ({booking.menteeName || "Mentee"})
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full border border-success/25 bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success">
                              Tersedia
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {filteredSlots.length === 0 && (
            <div className="rounded-xl border border-line bg-surface px-6 py-10 text-center">
              <p className="text-sm font-bold text-ink">
                {hasFilter
                  ? "Tidak ada slot jadwal yang cocok"
                  : "Belum ada slot ketersediaan mentor"}
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                {hasFilter
                  ? "Coba pilih metode lain atau bersihkan pencarian."
                  : "Slot yang dibuka mentor akan tampil di daftar ini."}
              </p>
              {hasFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setMethodFilter("ALL");
                  }}
                  className="mt-4 min-h-10 rounded-lg border border-slate-400/80 bg-surface px-4 text-xs font-semibold text-ink transition-colors hover:bg-canvas"
                >
                  Reset filter
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          {/* Mobile Booked Sessions */}
          <div className="space-y-3 md:hidden">
            {filteredSessions.map((ses) => (
              <article
                key={ses.id}
                className="rounded-xl border border-line bg-surface p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-ink">{ses.skill}</p>
                    <p className="text-xs text-ink-secondary">
                      Mentor: {ses.mentorName} · Mentee:{" "}
                      {ses.menteeName || "Mahasiswa"}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      ses.status === "PENDING"
                        ? "border-warning-soft bg-warning-tint text-warning-accent"
                        : ses.status === "REJECTED"
                          ? "border-danger-soft bg-danger-tint text-danger"
                          : "border-success/25 bg-success-soft text-success"
                    }`}
                  >
                    {ses.status === "PENDING"
                      ? "Menunggu"
                      : ses.status === "REJECTED"
                        ? "Ditolak"
                        : "Terkonfirmasi"}
                  </span>
                </div>
                <p className="text-xs font-semibold text-ink tabular-nums">
                  {ses.tanggalSesi} · {ses.jamMulai} - {ses.jamSelesai} WIB
                </p>
                <p className="text-xs text-ink-muted">
                  {ses.metode} ({ses.lokasi})
                </p>
              </article>
            ))}
          </div>

          {/* Desktop Booked Sessions */}
          <div className="hidden overflow-hidden rounded-xl border border-line bg-surface md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-line bg-canvas">
                    <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                      Mentor
                    </th>
                    <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                      Mentee
                    </th>
                    <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                      Materi
                    </th>
                    <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                      Jadwal &amp; lokasi
                    </th>
                    <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-sm">
                  {filteredSessions.map((ses) => (
                    <tr
                      key={ses.id}
                      className="transition-colors hover:bg-canvas/70"
                    >
                      <td className="px-5 py-3.5 font-bold text-ink">
                        {ses.mentorName}
                      </td>
                      <td className="px-5 py-3.5 text-ink-secondary">
                        {ses.menteeName || "Mahasiswa"}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-md border border-line bg-canvas px-2.5 py-0.5 text-xs font-semibold text-ink">
                          {ses.skill}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-sm font-semibold text-ink tabular-nums">
                          {ses.tanggalSesi} · {ses.jamMulai} - {ses.jamSelesai}{" "}
                          WIB
                        </p>
                        <p className="text-xs text-ink-muted">
                          {ses.metode} ({ses.lokasi})
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            ses.status === "PENDING"
                              ? "border-warning-soft bg-warning-tint text-warning-accent"
                              : ses.status === "REJECTED"
                                ? "border-danger-soft bg-danger-tint text-danger"
                                : "border-success/25 bg-success-soft text-success"
                          }`}
                        >
                          {ses.status === "PENDING"
                            ? "Menunggu persetujuan"
                            : ses.status === "REJECTED"
                              ? "Ditolak"
                              : "Terkonfirmasi"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {filteredSessions.length === 0 && (
            <div className="rounded-xl border border-line bg-surface px-6 py-10 text-center">
              <p className="text-sm font-bold text-ink">
                {query.trim()
                  ? "Tidak ada sesi yang cocok dengan pencarian"
                  : "Belum ada sesi belajar terjadwal"}
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                {query.trim()
                  ? "Coba gunakan kata kunci mentor, mentee, atau materi lainnya."
                  : "Reservasi sesi yang diajukan mahasiswa akan tampil di daftar ini secara otomatis."}
              </p>
              {query.trim() && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="mt-4 min-h-10 rounded-lg border border-slate-400/80 bg-surface px-4 text-xs font-semibold text-ink transition-colors hover:bg-canvas"
                >
                  Bersihkan pencarian
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

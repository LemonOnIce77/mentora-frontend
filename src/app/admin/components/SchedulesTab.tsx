"use client";

import React, { useMemo, useState } from "react";
import { CalendarDays, Clock, MapPin, Search, Video } from "lucide-react";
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
  const [methodFilter, setMethodFilter] = useState<"ALL" | "Online" | "Offline" | "Fleksibel">("ALL");

  const filteredSlots = useMemo(() => {
    const q = query.trim().toLowerCase();
    return slots.filter((s) => {
      if (methodFilter !== "ALL" && s.metode !== methodFilter) return false;
      if (!q) return true;
      return [s.mentorName, s.tanggal, s.lokasiDefault, s.metode].join(" ").toLowerCase().includes(q);
    });
  }, [slots, query, methodFilter]);

  const filteredSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookedSessions.filter((b) => {
      if (!q) return true;
      return [b.mentorName, b.menteeName || "", b.skill, b.tanggalSesi, b.lokasi, b.status]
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

  return (
    <section role="tabpanel" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
          Monitoring Jadwal Mentor &amp; Sesi Belajar
        </h2>
        <p className="text-sm text-ink-secondary">
          Lihat seluruh slot jadwal ketersediaan mentor yang aktif serta pemesanan sesi mentoring antara mentee dan mentor.
        </p>
      </div>

      {/* Switcher & Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-soft-card sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-line bg-canvas p-1">
            <button
              type="button"
              onClick={() => setView("availability")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                view === "availability"
                  ? "bg-primary text-white shadow-2xs"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              Slot Ketersediaan Mentor ({slots.length})
            </button>
            <button
              type="button"
              onClick={() => setView("sessions")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                view === "sessions"
                  ? "bg-primary text-white shadow-2xs"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              Sesi Terjadwal ({bookedSessions.length})
            </button>
          </div>

          {view === "availability" && (
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value as any)}
              className="rounded-xl border border-line bg-canvas px-3 py-1.5 text-xs font-bold text-ink-secondary outline-none focus:border-primary"
            >
              <option value="ALL">Semua Metode</option>
              <option value="Online">Online</option>
              <option value="Offline">Offline</option>
              <option value="Fleksibel">Fleksibel</option>
            </select>
          )}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari mentor, tanggal, lokasi..."
            className="w-full rounded-xl border border-line bg-canvas py-2 pl-9 pr-3 text-xs text-ink outline-none focus:border-primary focus:bg-surface"
          />
        </div>
      </div>

      {view === "availability" ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-soft-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-canvas">
                  {["Mentor", "Tanggal", "Jam (WIB)", "Metode & Lokasi", "Status Slot"].map((h) => (
                    <th
                      key={h}
                      className="px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-ink-muted"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {filteredSlots.map((slot) => {
                  const booking = checkSlotBooked(slot);
                  return (
                    <tr key={slot.id} className="transition hover:bg-canvas/70">
                      <td className="px-5 py-3.5 font-bold text-ink">{slot.mentorName}</td>
                      <td className="px-5 py-3.5 text-xs font-semibold text-ink-secondary">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="size-3.5 text-primary" />
                          {dateFmt.format(new Date(slot.tanggal + "T00:00:00Z"))}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-bold tabular-nums text-ink">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3.5 text-ink-muted" />
                          {slot.jamMulai}–{slot.jamSelesai}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ink-secondary">
                        <span className="inline-flex items-center gap-1.5">
                          {slot.metode === "Offline" ? (
                            <MapPin className="size-3.5 text-ink-muted" />
                          ) : (
                            <Video className="size-3.5 text-primary" />
                          )}
                          <span>
                            {slot.metode} · {slot.lokasiDefault}
                          </span>
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        {booking ? (
                          <span className="inline-flex rounded-full border border-warning-soft bg-warning-tint px-2.5 py-0.5 text-[11px] font-bold text-warning-accent">
                            Terisi ({booking.menteeName || "Mentee"})
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full border border-success/25 bg-success-soft px-2.5 py-0.5 text-[11px] font-bold text-success">
                            Tersedia
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredSlots.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-xs text-ink-muted">
                      Belum ada slot jadwal mentor yang cocok.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-soft-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-canvas">
                  {["Mentor", "Mentee", "Materi / Skill", "Jadwal & Lokasi", "Status Sesi"].map((h) => (
                    <th
                      key={h}
                      className="px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-ink-muted"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {filteredSessions.map((ses) => (
                  <tr key={ses.id} className="transition hover:bg-canvas/70">
                    <td className="px-5 py-3.5 font-bold text-ink">{ses.mentorName}</td>
                    <td className="px-5 py-3.5 text-xs font-semibold text-ink-secondary">
                      {ses.menteeName || "Mahasiswa Mentee"}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="rounded-lg border border-line bg-canvas px-2.5 py-1 text-xs font-bold text-primary">
                        {ses.skill}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-ink-secondary">
                      <p className="font-bold text-ink">
                        {ses.tanggalSesi} · {ses.jamMulai}–{ses.jamSelesai} WIB
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {ses.metode} ({ses.lokasi})
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                          ses.status === "PENDING"
                            ? "border-warning-soft bg-warning-tint text-warning-accent"
                            : ses.status === "REJECTED"
                              ? "border-danger-soft bg-danger-tint text-danger"
                              : "border-success/25 bg-success-soft text-success"
                        }`}
                      >
                        {ses.status === "PENDING"
                          ? "Menunggu Persetujuan"
                          : ses.status === "REJECTED"
                            ? "Ditolak"
                            : "Terkonfirmasi"}
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredSessions.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-xs text-ink-muted">
                      Belum ada reservasi sesi belajar yang tercatat.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

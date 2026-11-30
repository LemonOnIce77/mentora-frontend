"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, Search } from "lucide-react";
import type { Mentor } from "./adminData";

type Props = {
  mentors: Mentor[];
};

export default function MentorsTab({ mentors }: Props) {
  const [query, setQuery] = useState("");
  const [cityFilter, setCityFilter] = useState("ALL");
  const [modeFilter, setModeFilter] = useState<"ALL" | "Online" | "Tatap Muka">("ALL");

  const cities = useMemo(() => {
    return Array.from(
      new Set(
        mentors
          .map((m) => m.city.split(",")[0]?.trim())
          .filter((c): c is string => Boolean(c && c !== "-")),
      ),
    ).sort((a, b) => a.localeCompare(b, "id"));
  }, [mentors]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mentors.filter((m) => {
      if (modeFilter !== "ALL" && m.mode !== modeFilter) return false;
      if (
        cityFilter !== "ALL" &&
        !m.city.toLowerCase().includes(cityFilter.toLowerCase())
      ) {
        return false;
      }
      if (!q) return true;
      return [m.name, m.program, m.university, m.city, ...m.skills]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [mentors, query, cityFilter, modeFilter]);

  const hasFilter =
    query.trim().length > 0 || cityFilter !== "ALL" || modeFilter !== "ALL";

  return (
    <div className="space-y-5">
      {/* Toolbar Pencarian & Filter */}
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter mode sesi mentor"
            className="inline-flex rounded-lg border border-line bg-canvas p-1"
          >
            {(["ALL", "Online", "Tatap Muka"] as const).map((mode) => {
              const active = modeFilter === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setModeFilter(mode)}
                  className={`min-h-9 rounded-md px-3 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-primary text-white"
                      : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  {mode === "ALL" ? "Semua mode" : mode}
                </button>
              );
            })}
          </div>

          <div>
            <label htmlFor="mentor-city-filter" className="sr-only">
              Filter kota mentor
            </label>
            <select
              id="mentor-city-filter"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="min-h-10 rounded-lg border border-slate-400/80 bg-surface px-3 text-xs font-semibold text-ink focus-visible:border-primary"
            >
              <option value="ALL">Semua kota ({cities.length})</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <span className="text-xs font-medium text-ink-muted tabular-nums">
            {filtered.length} dari {mentors.length} mentor
          </span>
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
          />
          <label htmlFor="cari-mentor" className="sr-only">
            Cari mentor terverifikasi
          </label>
          <input
            id="cari-mentor"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, kampus, atau keahlian..."
            className="min-h-10 w-full rounded-lg border border-slate-400/80 bg-surface py-2 pr-3 pl-9 text-sm text-ink placeholder:text-ink-muted focus-visible:border-primary"
          />
        </div>
      </div>

      {/* Tampilan Mobile: Daftar Ringkas Tanpa Scroll Horizontal */}
      <div className="space-y-3 md:hidden">
        {filtered.map((m) => (
          <article
            key={m.id}
            className="rounded-xl border border-line bg-surface p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-extrabold text-primary">
                  {m.initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink">{m.name}</p>
                  <p className="truncate text-xs text-ink-secondary">
                    {m.program}, {m.university}
                  </p>
                </div>
              </div>
              <span className="shrink-0 whitespace-nowrap rounded-full border border-primary/25 bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary tabular-nums">
                {m.eduPoints} pts
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <span>{m.city}</span>
              <span>·</span>
              <span>{m.mode}</span>
              <span>·</span>
              <span className="tabular-nums">{m.id}</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {m.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-md border border-line bg-canvas px-2 py-0.5 text-xs font-medium text-ink-secondary"
                >
                  {skill}
                </span>
              ))}
            </div>

            {m.numericId && (
              <div className="border-t border-line pt-3">
                <Link
                  href={`/mentors/${m.numericId}`}
                  className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-primary underline-offset-4 hover:underline"
                >
                  <span>Lihat profil publik</span>
                  <ExternalLink aria-hidden="true" className="size-3.5" />
                </Link>
              </div>
            )}
          </article>
        ))}
      </div>

      {/* Tampilan Desktop/Tablet: Tabel Direktori Rapi */}
      <div className="hidden overflow-hidden rounded-xl border border-line bg-surface md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-line bg-canvas">
                <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                  Mentor
                </th>
                <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                  Kampus &amp; prodi
                </th>
                <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                  Kota &amp; mode
                </th>
                <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                  Keahlian
                </th>
                <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                  EduPoints
                </th>
                <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                  Profil
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-sm">
              {filtered.map((m) => (
                <tr key={m.id} className="transition-colors hover:bg-canvas/70">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-extrabold text-primary">
                        {m.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-bold text-ink">{m.name}</p>
                        <p className="text-xs text-ink-muted tabular-nums">
                          {m.id}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-ink">{m.university}</p>
                    <p className="text-xs text-ink-muted">{m.program}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-ink">{m.city}</p>
                    <p className="text-xs text-ink-muted">{m.mode}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex flex-wrap gap-1">
                      {m.skills.slice(0, 3).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md border border-line bg-canvas px-2 py-0.5 text-xs font-medium text-ink-secondary"
                        >
                          {skill}
                        </span>
                      ))}
                      {m.skills.length > 3 && (
                        <span className="px-1 py-0.5 text-xs text-ink-muted">
                          +{m.skills.length - 3}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="inline-flex whitespace-nowrap rounded-full border border-primary/25 bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary tabular-nums">
                      {m.eduPoints} pts
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    {m.numericId ? (
                      <Link
                        href={`/mentors/${m.numericId}`}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft"
                      >
                        <span>Lihat</span>
                        <ExternalLink aria-hidden="true" className="size-3.5" />
                      </Link>
                    ) : (
                      <span className="text-xs text-ink-muted">Terverifikasi</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="rounded-xl border border-line bg-surface px-6 py-10 text-center">
          <p className="text-sm font-bold text-ink">
            {hasFilter
              ? "Tidak ada mentor yang cocok dengan filter"
              : "Belum ada mentor terverifikasi"}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            {hasFilter
              ? "Coba pilih kota lain atau hapus kata kunci pencarian."
              : "Mentor yang disetujui melalui halaman Verifikasi mentor akan tampil otomatis di sini."}
          </p>
          {hasFilter && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCityFilter("ALL");
                setModeFilter("ALL");
              }}
              className="mt-4 min-h-10 rounded-lg border border-slate-400/80 bg-surface px-4 text-xs font-semibold text-ink transition-colors hover:bg-canvas"
            >
              Reset filter
            </button>
          )}
        </div>
      )}
    </div>
  );
}

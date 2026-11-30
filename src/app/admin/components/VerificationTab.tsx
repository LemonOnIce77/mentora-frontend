"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  ExternalLink,
  FileText,
  Inbox,
  Search,
  XCircle,
} from "lucide-react";
import type { Submission, SubmissionStatus } from "./adminData";

type Props = {
  submissions: Submission[];
  onApprove: (submission: Submission) => void;
  onReject: (submission: Submission) => void;
};

type FilterKey = "all" | SubmissionStatus;

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "pending", label: "Menunggu" },
  { key: "approved", label: "Disetujui" },
  { key: "rejected", label: "Ditolak" },
];

const STATUS_STYLE: Record<
  SubmissionStatus,
  { label: string; badgeClass: string }
> = {
  pending: {
    label: "Menunggu tinjauan",
    badgeClass: "border-warning-soft bg-warning-tint text-warning-accent",
  },
  approved: {
    label: "Disetujui",
    badgeClass: "border-success/25 bg-success-soft text-success",
  },
  rejected: {
    label: "Ditolak",
    badgeClass: "border-danger-soft bg-danger-tint text-danger",
  },
};

export default function VerificationTab({
  submissions,
  onApprove,
  onReject,
}: Props) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const [query, setQuery] = useState("");

  const counts = useMemo(
    () => ({
      all: submissions.length,
      pending: submissions.filter((s) => s.status === "pending").length,
      approved: submissions.filter((s) => s.status === "approved").length,
      rejected: submissions.filter((s) => s.status === "rejected").length,
    }),
    [submissions],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return submissions.filter((s) => {
      const matchStatus = filter === "all" || s.status === filter;
      const matchQuery =
        q.length === 0 ||
        [s.name, s.email, s.university, s.program, s.city, ...s.skills]
          .join(" ")
          .toLowerCase()
          .includes(q);
      return matchStatus && matchQuery;
    });
  }, [submissions, filter, query]);

  const hasFilter = filter !== "all" || query.trim().length > 0;

  return (
    <div className="space-y-5">
      {/* Toolbar Filter & Pencarian */}
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter status pengajuan mentor"
          className="inline-flex flex-wrap rounded-lg border border-line bg-canvas p-1"
        >
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(f.key)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-primary text-white"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`tabular-nums ${
                    active ? "text-white/90" : "text-ink-muted"
                  }`}
                >
                  ({counts[f.key]})
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-80">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
          />
          <label htmlFor="cari-pengajuan" className="sr-only">
            Cari pengajuan calon mentor
          </label>
          <input
            id="cari-pengajuan"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, kampus, atau keahlian..."
            className="min-h-10 w-full rounded-lg border border-slate-400/80 bg-surface py-2 pr-3 pl-9 text-sm text-ink placeholder:text-ink-muted focus-visible:border-primary"
          />
        </div>
      </div>

      {/* Daftar Pengajuan */}
      <div className="space-y-4">
        {filtered.map((s) => {
          const status = STATUS_STYLE[s.status] || STATUS_STYLE.pending;
          return (
            <article
              key={s.id}
              className="overflow-hidden rounded-xl border border-line bg-surface"
            >
              <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)]">
                {/* Identitas Pemohon */}
                <div className="border-b border-line bg-canvas/60 p-5 lg:border-r lg:border-b-0">
                  <div className="flex items-start gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-extrabold text-primary">
                      {s.initials}
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-bold text-ink">
                        {s.name}
                      </h2>
                      <p className="truncate text-xs text-ink-muted">
                        {s.email}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3.5">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${status.badgeClass}`}
                    >
                      {status.label}
                    </span>
                  </div>

                  <dl className="mt-4 space-y-2.5 border-t border-line pt-4 text-xs">
                    <div>
                      <dt className="font-semibold text-ink-muted">
                        Asal kampus
                      </dt>
                      <dd className="mt-0.5 font-semibold text-ink">
                        {s.university}
                      </dd>
                      <dd className="text-ink-secondary">
                        {s.program} · {s.semester}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink-muted">Domisili</dt>
                      <dd className="mt-0.5 font-semibold text-ink">
                        {s.city}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink-muted">
                        Kode &amp; waktu masuk
                      </dt>
                      <dd className="mt-0.5 text-ink-secondary tabular-nums">
                        {s.id} · {s.submittedAt}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Detail Verifikasi */}
                <div className="flex flex-col justify-between p-5 space-y-5">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-xs font-semibold text-ink-muted">
                        Keahlian yang diajukan untuk diajar
                      </h3>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {s.skills.length > 0 ? (
                          s.skills.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-lg border border-line bg-canvas px-2.5 py-1 text-xs font-semibold text-ink"
                            >
                              {skill}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-ink-muted">
                            Belum mencantumkan keahlian.
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xs font-semibold text-ink-muted">
                        Pengalaman mengajar atau asistensi
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                        {s.experience}
                      </p>
                    </div>

                    <div className="flex flex-col gap-3 rounded-lg border border-line bg-canvas px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-center gap-3">
                        <FileText
                          aria-hidden="true"
                          className="size-4 shrink-0 text-primary"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ink-muted">
                            Berkas kredensial
                          </p>
                          <p className="truncate text-sm font-semibold text-ink">
                            {s.documentName}
                          </p>
                        </div>
                      </div>
                      {s.documentUrl && s.documentUrl !== "#" ? (
                        <a
                          href={s.documentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-400/80 bg-surface px-3.5 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft"
                        >
                          <span>Buka berkas</span>
                          <ExternalLink aria-hidden="true" className="size-3.5" />
                        </a>
                      ) : (
                        <span className="text-xs text-ink-muted">
                          Berkas belum terlampir
                        </span>
                      )}
                    </div>

                    {s.status === "rejected" && s.rejectionReason && (
                      <div className="rounded-lg border border-danger-soft bg-danger-tint px-4 py-3 text-xs text-danger">
                        <p className="font-bold">Catatan penolakan admin</p>
                        <p className="mt-1 leading-relaxed">
                          {s.rejectionReason}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Baris Aksi */}
                  <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                    {s.status === "pending" && (
                      <>
                        <p className="text-xs text-ink-muted">
                          Periksa keaslian transkrip atau portofolio sebelum menyetujui.
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onReject(s)}
                            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-danger-soft bg-danger-tint px-4 text-xs font-bold text-danger transition-colors hover:bg-danger-soft"
                          >
                            <XCircle aria-hidden="true" className="size-4" />
                            <span>Tolak</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onApprove(s)}
                            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-success px-4 text-xs font-bold text-white transition-colors hover:bg-success-hover"
                          >
                            <Check aria-hidden="true" className="size-4" strokeWidth={2.5} />
                            <span>Setujui menjadi mentor</span>
                          </button>
                        </div>
                      </>
                    )}

                    {s.status === "approved" && (
                      <p className="inline-flex items-center gap-2 text-xs font-semibold text-success">
                        <CheckCircle2 aria-hidden="true" className="size-4" />
                        <span>Pengajuan disetujui dan akun mentor aktif.</span>
                      </p>
                    )}

                    {s.status === "rejected" && (
                      <p className="inline-flex items-center gap-2 text-xs font-semibold text-danger">
                        <XCircle aria-hidden="true" className="size-4" />
                        <span>Pengajuan ini telah ditolak.</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}

        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-line bg-surface px-6 py-12 text-center">
            <Inbox aria-hidden="true" className="size-8 text-ink-muted" />
            <p className="mt-3 text-sm font-bold text-ink">
              {hasFilter
                ? "Tidak ada pengajuan yang sesuai filter"
                : "Belum ada pengajuan mentor masuk"}
            </p>
            <p className="mt-1 max-w-sm text-xs text-ink-secondary">
              {hasFilter
                ? "Ubah filter status atau bersihkan kata kunci pencarian untuk melihat daftar pengajuan lainnya."
                : "Saat mahasiswa mengajukan diri menjadi mentor, berkasnya akan muncul otomatis di daftar ini."}
            </p>
            {hasFilter && (
              <button
                type="button"
                onClick={() => {
                  setFilter("all");
                  setQuery("");
                }}
                className="mt-4 min-h-10 rounded-lg border border-slate-400/80 bg-surface px-4 text-xs font-semibold text-ink transition-colors hover:bg-canvas"
              >
                Reset filter
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import React from "react";
import { Check, CheckCircle2, FileText, XCircle } from "lucide-react";
import type { Mentor, Submission, TabKey } from "./adminData";
import type { AdminAccountItem } from "./AccountsTab";
import type { CertificateRequestItem } from "./CertificatesTab";

type Props = {
  submissions: Submission[];
  accounts: AdminAccountItem[];
  mentors: Mentor[];
  bookedSessionsCount: number;
  totalSkillsCount: number;
  certificates: CertificateRequestItem[];
  onGoTo: (tab: TabKey) => void;
  onApprove: (submission: Submission) => void;
  onReject: (submission: Submission) => void;
};

export default function OverviewTab({
  submissions,
  accounts,
  mentors,
  bookedSessionsCount,
  totalSkillsCount,
  certificates,
  onGoTo,
  onApprove,
  onReject,
}: Props) {
  const pendingSubmissions = submissions.filter((s) => s.status === "pending");
  const approvedSubmissions = submissions.filter((s) => s.status === "approved");
  const rejectedSubmissions = submissions.filter((s) => s.status === "rejected");
  const pendingCertificates = certificates.filter((c) => c.status === "PENDING");

  const onlineUsersCount = accounts.filter((a) => a.isLoggedIn).length;
  const mentorRoleCount = accounts.filter((a) => a.role.toLowerCase() === "mentor").length;
  const menteeRoleCount = accounts.filter((a) => a.role.toLowerCase() === "mentee").length;
  const adminRoleCount = accounts.filter((a) => a.role.toLowerCase() === "admin").length;

  const uniqueCampuses = new Set(
    mentors
      .map((m) => m.university.trim())
      .filter((u) => u && u !== "-" && u !== "Belum diisi"),
  ).size;

  const totalSubmissions = submissions.length;
  const denom = Math.max(1, totalSubmissions);

  const summaryItems: Array<{
    label: string;
    value: string;
    detail: string;
    target: TabKey;
    highlight?: boolean;
  }> = [
    {
      label: "Verifikasi menunggu",
      value: String(pendingSubmissions.length),
      detail:
        pendingSubmissions.length > 0
          ? `Dari ${totalSubmissions} total pengajuan`
          : "Antrean bersih saat ini",
      target: "verification",
      highlight: pendingSubmissions.length > 0,
    },
    {
      label: "Sertifikat menunggu",
      value: String(pendingCertificates.length),
      detail: `${certificates.length} total permohonan tercatat`,
      target: "certificates",
    },
    {
      label: "Akun aktif login",
      value: `${onlineUsersCount} / ${accounts.length}`,
      detail: `${menteeRoleCount} mentee, ${mentorRoleCount} mentor`,
      target: "accounts",
    },
    {
      label: "Mentor terverifikasi",
      value: String(mentors.length),
      detail:
        uniqueCampuses > 0
          ? `Tercatat di ${uniqueCampuses} kampus`
          : "Terdaftar pada direktori",
      target: "mentors",
    },
  ];

  const statusRows = [
    {
      label: "Menunggu tinjauan",
      count: pendingSubmissions.length,
      barClass: "bg-warning-accent",
      textClass: "text-warning-accent",
    },
    {
      label: "Disetujui menjadi mentor",
      count: approvedSubmissions.length,
      barClass: "bg-success",
      textClass: "text-success",
    },
    {
      label: "Ditolak",
      count: rejectedSubmissions.length,
      barClass: "bg-danger",
      textClass: "text-danger",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Strip Metrik Operasional Nyata (tanpa angka fiktif atau shadow berlebihan) */}
      <section aria-label="Ringkasan angka operasional">
        <div className="grid grid-cols-1 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4">
          {summaryItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onGoTo(item.target)}
              className="flex min-h-[104px] flex-col justify-between p-4 text-left transition-colors duration-150 hover:bg-canvas sm:p-5"
            >
              <span className="text-xs font-semibold text-ink-muted">
                {item.label}
              </span>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span
                  className={`text-2xl font-extrabold tracking-tight tabular-nums ${
                    item.highlight ? "text-warning-accent" : "text-ink"
                  }`}
                >
                  {item.value}
                </span>
                <span className="text-xs font-semibold text-primary">
                  Buka
                </span>
              </div>
              <span className="mt-1 text-xs text-ink-secondary">
                {item.detail}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Tata Letak Asimetris: Antrean Keputusan Utama + Ledger Data Nyata */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        {/* Kolom Utama: Antrean Tindakan */}
        <div className="space-y-6">
          <section
            aria-labelledby="heading-antrean-verifikasi"
            className="overflow-hidden rounded-xl border border-line bg-surface"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2
                  id="heading-antrean-verifikasi"
                  className="text-base font-bold text-ink"
                >
                  Antrean verifikasi mentor
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Tinjau pengajuan yang masih menunggu keputusan langsung dari
                  daftar ini.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onGoTo("verification")}
                className="min-h-9 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft"
              >
                Lihat semua ({totalSubmissions})
              </button>
            </div>

            {pendingSubmissions.length > 0 ? (
              <ul className="divide-y divide-line">
                {pendingSubmissions.slice(0, 5).map((sub) => (
                  <li
                    key={sub.id}
                    className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex items-start gap-3">
                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-extrabold text-primary">
                          {sub.initials}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-bold text-ink">
                              {sub.name}
                            </p>
                            <span className="text-xs text-ink-muted tabular-nums">
                              {sub.id}
                            </span>
                          </div>
                          <p className="text-xs text-ink-secondary">
                            {sub.program}, {sub.university} ({sub.semester})
                          </p>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            {sub.city} · Diajukan {sub.submittedAt}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-13 text-xs text-ink-secondary sm:pl-[52px]">
                        <span>
                          <strong className="font-semibold text-ink">
                            Keahlian:
                          </strong>{" "}
                          {sub.skills.join(", ") || "Belum dicantumkan"}
                        </span>
                      </div>

                      {sub.documentName && (
                        <div className="flex items-center gap-1.5 pl-13 text-xs text-ink-muted sm:pl-[52px]">
                          <FileText aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                          {sub.documentUrl && sub.documentUrl !== "#" ? (
                            <a
                              href={sub.documentUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="truncate font-semibold text-primary underline-offset-4 hover:underline"
                            >
                              {sub.documentName}
                            </a>
                          ) : (
                            <span className="truncate">{sub.documentName}</span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-stretch">
                      <button
                        type="button"
                        onClick={() => onApprove(sub)}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-success px-3.5 text-xs font-bold text-white transition-colors hover:bg-success-hover"
                      >
                        <Check aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
                        <span>Setujui</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onReject(sub)}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-danger-soft bg-danger-tint px-3.5 text-xs font-bold text-danger transition-colors hover:bg-danger-soft"
                      >
                        <XCircle aria-hidden="true" className="size-3.5" />
                        <span>Tolak</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                <CheckCircle2
                  aria-hidden="true"
                  className="size-8 text-success"
                />
                <p className="mt-2.5 text-sm font-bold text-ink">
                  Tidak ada pengajuan mentor yang menunggu
                </p>
                <p className="mt-1 max-w-sm text-xs text-ink-secondary">
                  Semua pengajuan yang masuk telah diproses. Anda dapat meninjau
                  riwayat keputusan pada halaman Verifikasi mentor.
                </p>
                <button
                  type="button"
                  onClick={() => onGoTo("verification")}
                  className="mt-4 min-h-10 rounded-lg border border-slate-400/80 bg-surface px-4 text-xs font-semibold text-ink transition-colors hover:bg-canvas"
                >
                  Buka riwayat verifikasi
                </button>
              </div>
            )}
          </section>

          {pendingCertificates.length > 0 && (
            <section
              aria-labelledby="heading-sertifikat-menunggu"
              className="overflow-hidden rounded-xl border border-line bg-surface"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
                <div>
                  <h2
                    id="heading-sertifikat-menunggu"
                    className="text-base font-bold text-ink"
                  >
                    Permohonan E-Certificate menunggu
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {pendingCertificates.length} pengajuan penukaran EduPoints
                    belum diterbitkan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onGoTo("certificates")}
                  className="min-h-9 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft"
                >
                  Kelola sertifikat
                </button>
              </div>
              <ul className="divide-y divide-line">
                {pendingCertificates.slice(0, 3).map((cert) => (
                  <li
                    key={cert.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">
                        {cert.userName}
                      </p>
                      <p className="truncate text-xs text-ink-secondary">
                        {cert.certificateTitle} ({cert.pointsRedeemed} EduPoints)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onGoTo("certificates")}
                      className="min-h-9 shrink-0 rounded-lg border border-line bg-canvas px-3 text-xs font-semibold text-ink transition-colors hover:border-primary hover:text-primary"
                    >
                      Tinjau
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Kolom Sekunder: Distribusi Nyata & Rekap Platform */}
        <aside className="space-y-6">
          <section
            aria-labelledby="heading-distribusi-status"
            className="rounded-xl border border-line bg-surface p-5"
          >
            <h2
              id="heading-distribusi-status"
              className="text-base font-bold text-ink"
            >
              Distribusi status pengajuan
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Berdasarkan {totalSubmissions} pengajuan yang tercatat di sistem.
            </p>

            <ul className="mt-5 space-y-4">
              {statusRows.map((row) => {
                const pct = Math.round((row.count / denom) * 100);
                return (
                  <li key={row.label}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink-secondary">
                        {row.label}
                      </span>
                      <span className={`font-bold tabular-nums ${row.textClass}`}>
                        {row.count} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-canvas">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full rounded-full ${row.barClass}`}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section
            aria-labelledby="heading-rekap-data"
            className="rounded-xl border border-line bg-surface p-5"
          >
            <h2
              id="heading-rekap-data"
              className="text-base font-bold text-ink"
            >
              Komposisi data platform
            </h2>
            <dl className="mt-4 divide-y divide-line text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-secondary">Akun mentee</dt>
                <dd className="font-bold text-ink tabular-nums">
                  {menteeRoleCount}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-secondary">Akun mentor</dt>
                <dd className="font-bold text-ink tabular-nums">
                  {mentorRoleCount}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-secondary">Akun administrator</dt>
                <dd className="font-bold text-ink tabular-nums">
                  {adminRoleCount}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-secondary">Sesi belajar tercatat</dt>
                <dd className="font-bold text-ink tabular-nums">
                  <button
                    type="button"
                    onClick={() => onGoTo("schedules")}
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    {bookedSessionsCount} sesi
                  </button>
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-secondary">Master skill katalog</dt>
                <dd className="font-bold text-ink tabular-nums">
                  <button
                    type="button"
                    onClick={() => onGoTo("skills")}
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    {totalSkillsCount} skill
                  </button>
                </dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}

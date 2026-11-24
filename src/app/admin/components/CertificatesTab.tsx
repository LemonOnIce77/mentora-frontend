"use client";

import React, { useMemo, useState } from "react";
import { Award, CheckCircle2, Clock, Coins, Search, XCircle } from "lucide-react";

export interface CertificateRequestItem {
  id: string;
  userId: number;
  userName: string;
  userEmail: string;
  university: string;
  role: string;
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

type Props = {
  certificates: CertificateRequestItem[];
  onReviewCertificate: (id: string, action: "APPROVE" | "REJECT", note?: string) => Promise<void>;
};

export default function CertificatesTab({ certificates, onReviewCertificate }: Props) {
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED">("ALL");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return certificates.filter((c) => {
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (!q) return true;
      return [c.userName, c.userEmail, c.certificateTitle, c.skillFocus, c.university, c.certificateNumber || ""]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [certificates, statusFilter, query]);

  const pendingCount = certificates.filter((c) => c.status === "PENDING").length;
  const approvedCount = certificates.filter((c) => c.status === "APPROVED").length;
  const rejectedCount = certificates.filter((c) => c.status === "REJECTED").length;

  const handleAction = async (id: string, action: "APPROVE" | "REJECT") => {
    let note = "";
    if (action === "REJECT") {
      const promptRes = window.prompt("Masukkan alasan penolakan pengajuan sertifikat (opsional):");
      if (promptRes === null) return;
      note = promptRes;
    }
    setBusyId(id);
    try {
      await onReviewCertificate(id, action, note);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section role="tabpanel" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
          Pengajuan &amp; Penerbitan E-Certificate
        </h2>
        <p className="text-sm text-ink-secondary">
          Tinjau permohonan penukaran EduPoints menjadi E-Certificate resmi Mentora dari mentor dan peserta aktif.
        </p>
      </div>

      {/* Ringkasan */}
      <div className="grid gap-3.5 sm:grid-cols-3">
        <div className="rounded-2xl border border-warning-soft bg-surface p-4 shadow-soft-card">
          <p className="text-[11px] font-bold uppercase tracking-wider text-warning-accent">
            Menunggu Persetujuan
          </p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-extrabold text-ink tabular-nums">
            <Clock className="size-5 text-warning-accent" />
            {pendingCount}
          </p>
        </div>
        <div className="rounded-2xl border border-success/25 bg-surface p-4 shadow-soft-card">
          <p className="text-[11px] font-bold uppercase tracking-wider text-success">
            Sertifikat Terbit
          </p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-extrabold text-ink tabular-nums">
            <Award className="size-5 text-success" />
            {approvedCount}
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-soft-card">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            Ditolak
          </p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-extrabold text-ink tabular-nums">
            <XCircle className="size-5 text-danger" />
            {rejectedCount}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-soft-card sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "PENDING", "APPROVED", "REJECTED"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                statusFilter === st
                  ? "border-primary bg-primary text-white"
                  : "border-line bg-canvas text-ink-secondary hover:text-ink"
              }`}
            >
              {st === "ALL"
                ? `Semua (${certificates.length})`
                : st === "PENDING"
                  ? `Menunggu (${pendingCount})`
                  : st === "APPROVED"
                    ? `Disetujui (${approvedCount})`
                    : `Ditolak (${rejectedCount})`}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama pemohon, judul sertifikat..."
            className="w-full rounded-xl border border-line bg-canvas py-2 pl-9 pr-3 text-xs text-ink outline-none focus:border-primary focus:bg-surface"
          />
        </div>
      </div>

      {/* Kartu Pengajuan Sertifikat */}
      <div className="space-y-4">
        {filtered.map((cert) => (
          <article
            key={cert.id}
            className="rounded-2xl border border-line bg-surface p-5 shadow-soft-card transition hover:border-primary/30"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-ink-muted">{cert.id}</span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                      cert.status === "PENDING"
                        ? "border-warning-soft bg-warning-tint text-warning-accent"
                        : cert.status === "APPROVED"
                          ? "border-success/25 bg-success-soft text-success"
                          : "border-danger-soft bg-danger-tint text-danger"
                    }`}
                  >
                    {cert.status === "PENDING"
                      ? "Menunggu Tinjauan"
                      : cert.status === "APPROVED"
                        ? "Terbit & Disetujui"
                        : "Ditolak"}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-warning-soft bg-warning-tint px-2.5 py-0.5 text-[11px] font-bold text-warning-accent">
                    <Coins className="size-3" />
                    {cert.pointsRedeemed} EduPoints
                  </span>
                </div>

                <h3 className="text-base font-extrabold text-ink">{cert.certificateTitle}</h3>
                <p className="text-xs text-ink-secondary">
                  Pemohon: <strong className="text-ink">{cert.userName}</strong> ({cert.role} · {cert.university}) · {cert.userEmail}
                </p>
                <p className="text-xs text-ink-muted">
                  Bidang: <strong className="text-primary">{cert.skillFocus}</strong> · Total sesi selesai:{" "}
                  <strong className="text-ink">{cert.totalSessionsCompleted} sesi</strong> · Diajukan:{" "}
                  {new Date(cert.requestedAt).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>

                {cert.certificateNumber && (
                  <p className="inline-flex items-center gap-1.5 rounded-lg border border-success/25 bg-success-tint px-3 py-1 text-xs font-bold text-success">
                    <Award className="size-3.5" />
                    No. Sertifikat: {cert.certificateNumber}
                  </p>
                )}

                {cert.adminNote && (
                  <p className="text-xs italic text-ink-muted">Catatan Admin: {cert.adminNote}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {cert.status === "PENDING" ? (
                  <>
                    <button
                      type="button"
                      disabled={busyId === cert.id}
                      onClick={() => handleAction(cert.id, "APPROVE")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-success px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-success/90 disabled:opacity-60"
                    >
                      <CheckCircle2 className="size-4" />
                      <span>Setujui &amp; Terbitkan</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === cert.id}
                      onClick={() => handleAction(cert.id, "REJECT")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-danger-soft bg-danger-tint px-4 py-2 text-xs font-bold text-danger transition hover:bg-danger-soft disabled:opacity-60"
                    >
                      <XCircle className="size-4" />
                      <span>Tolak</span>
                    </button>
                  </>
                ) : (
                  <span className="text-xs font-semibold text-ink-muted">
                    Ditinjau{" "}
                    {cert.reviewedAt
                      ? new Date(cert.reviewedAt).toLocaleDateString("id-ID")
                      : "sebelumnya"}
                  </span>
                )}
              </div>
            </div>
          </article>
        ))}
        {filtered.length === 0 && (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center text-xs text-ink-muted">
            Tidak ada pengajuan sertifikat pada kategori ini.
          </div>
        )}
      </div>
    </section>
  );
}

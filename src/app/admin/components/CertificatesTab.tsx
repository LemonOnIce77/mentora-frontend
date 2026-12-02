"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Award, CheckCircle2, ExternalLink, Search, X, XCircle } from "lucide-react";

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
  onReviewCertificate: (
    id: string,
    action: "APPROVE" | "REJECT",
    note?: string,
  ) => Promise<void>;
};

export default function CertificatesTab({
  certificates,
  onReviewCertificate,
}: Props) {
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "PENDING" | "APPROVED" | "REJECTED"
  >("ALL");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] =
    useState<CertificateRequestItem | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const rejectCloseRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!rejectTarget) return;
    setRejectNote("");
    rejectCloseRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busyId) setRejectTarget(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [rejectTarget, busyId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return certificates.filter((c) => {
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (!q) return true;
      return [
        c.userName,
        c.userEmail,
        c.certificateTitle,
        c.skillFocus,
        c.university,
        c.certificateNumber || "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [certificates, statusFilter, query]);

  const pendingCount = certificates.filter((c) => c.status === "PENDING").length;
  const approvedCount = certificates.filter((c) => c.status === "APPROVED").length;
  const rejectedCount = certificates.filter((c) => c.status === "REJECTED").length;
  const hasFilter = statusFilter !== "ALL" || query.trim().length > 0;

  const handleApprove = async (id: string) => {
    setBusyId(id);
    try {
      await onReviewCertificate(id, "APPROVE");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    try {
      await onReviewCertificate(rejectTarget.id, "REJECT", rejectNote.trim());
      setRejectTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Strip Ringkasan 1 Baris */}
      <div className="grid grid-cols-1 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface sm:grid-cols-3 sm:divide-y-0 sm:divide-x">
        <div className="p-4">
          <p className="text-xs font-semibold text-ink-muted">
            Menunggu persetujuan
          </p>
          <p className="mt-1 text-xl font-extrabold text-warning-accent tabular-nums">
            {pendingCount}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs font-semibold text-ink-muted">
            Sertifikat terbit
          </p>
          <p className="mt-1 text-xl font-extrabold text-success tabular-nums">
            {approvedCount}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs font-semibold text-ink-muted">Ditolak</p>
          <p className="mt-1 text-xl font-extrabold text-danger tabular-nums">
            {rejectedCount}
          </p>
        </div>
      </div>

      {/* Toolbar Filter & Pencarian */}
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter status sertifikat"
          className="inline-flex flex-wrap rounded-lg border border-line bg-canvas p-1"
        >
          {(["ALL", "PENDING", "APPROVED", "REJECTED"] as const).map((st) => {
            const active = statusFilter === st;
            const label =
              st === "ALL"
                ? `Semua (${certificates.length})`
                : st === "PENDING"
                  ? `Menunggu (${pendingCount})`
                  : st === "APPROVED"
                    ? `Terbit (${approvedCount})`
                    : `Ditolak (${rejectedCount})`;
            return (
              <button
                key={st}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(st)}
                className={`min-h-9 rounded-md px-3 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-primary text-white"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
          />
          <label htmlFor="cert-search-input" className="sr-only">
            Cari pengajuan sertifikat
          </label>
          <input
            id="cert-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari pemohon atau judul sertifikat..."
            className="min-h-10 w-full rounded-lg border border-slate-400/80 bg-surface py-2 pr-3 pl-9 text-sm text-ink placeholder:text-ink-muted focus-visible:border-primary"
          />
        </div>
      </div>

      {/* Daftar Pengajuan Sertifikat */}
      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {filtered.length > 0 ? (
          <ul className="divide-y divide-line">
            {filtered.map((cert) => (
              <li
                key={cert.id}
                className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-ink-muted tabular-nums">
                      {cert.id}
                    </span>
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        cert.status === "PENDING"
                          ? "border-warning-soft bg-warning-tint text-warning-accent"
                          : cert.status === "APPROVED"
                            ? "border-success/25 bg-success-soft text-success"
                            : "border-danger-soft bg-danger-tint text-danger"
                      }`}
                    >
                      {cert.status === "PENDING"
                        ? "Menunggu tinjauan"
                        : cert.status === "APPROVED"
                          ? "Terbit"
                          : "Ditolak"}
                    </span>
                    <span className="inline-flex whitespace-nowrap rounded-full border border-primary/25 bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary tabular-nums">
                      {cert.pointsRedeemed} EduPoints
                    </span>
                  </div>

                  <h2 className="text-base font-bold text-ink">
                    {cert.certificateTitle}
                  </h2>
                  <p className="text-sm text-ink-secondary">
                    <strong className="font-semibold text-ink">
                      {cert.userName}
                    </strong>{" "}
                    ({cert.role}, {cert.university}) · {cert.userEmail}
                  </p>
                  <p className="text-xs text-ink-muted">
                    Bidang: {cert.skillFocus} · Sesi selesai:{" "}
                    <span className="tabular-nums">
                      {cert.totalSessionsCompleted} sesi
                    </span>{" "}
                    · Diajukan{" "}
                    {new Date(cert.requestedAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>

                  {cert.certificateNumber && (
                    <p className="inline-flex items-center gap-1.5 rounded-lg border border-success/25 bg-success-tint px-3 py-1 text-xs font-semibold text-success tabular-nums">
                      <Award aria-hidden="true" className="size-3.5" />
                      <span>No. sertifikat: {cert.certificateNumber}</span>
                    </p>
                  )}

                  {cert.adminNote && (
                    <p className="text-xs text-ink-secondary">
                      Catatan admin: {cert.adminNote}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {cert.status === "PENDING" ? (
                    <>
                      <button
                        type="button"
                        disabled={busyId === cert.id}
                        onClick={() => void handleApprove(cert.id)}
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-success px-4 text-xs font-bold text-white transition-colors hover:bg-success-hover disabled:opacity-60"
                      >
                        <CheckCircle2 aria-hidden="true" className="size-4" />
                        <span>Setujui &amp; terbitkan</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === cert.id}
                        onClick={() => setRejectTarget(cert)}
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-danger-soft bg-danger-tint px-4 text-xs font-bold text-danger transition-colors hover:bg-danger-soft disabled:opacity-60"
                      >
                        <XCircle aria-hidden="true" className="size-4" />
                        <span>Tolak</span>
                      </button>
                    </>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2.5">
                      {cert.status === "APPROVED" && (
                        <Link
                          href={`/certificates/${encodeURIComponent(cert.certificateNumber || cert.id)}`}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-primary/30 bg-primary-soft px-3 text-xs font-bold text-primary transition-colors hover:bg-primary/15"
                        >
                          <ExternalLink aria-hidden="true" className="size-3.5" />
                          <span>Lihat sertifikat</span>
                        </Link>
                      )}
                      <span className="text-xs text-ink-muted tabular-nums">
                        Ditinjau{" "}
                        {cert.reviewedAt
                          ? new Date(cert.reviewedAt).toLocaleDateString("id-ID")
                          : "sebelumnya"}
                      </span>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-bold text-ink">
              {hasFilter
                ? "Tidak ada pengajuan sertifikat yang cocok"
                : "Belum ada pengajuan E-Certificate"}
            </p>
            <p className="mt-1 text-xs text-ink-secondary">
              {hasFilter
                ? "Coba pilih status lain atau hapus kata kunci pencarian."
                : "Permohonan penukaran EduPoints dari mentor akan tampil di sini."}
            </p>
            {hasFilter && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("ALL");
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

      {/* Dialog Penolakan Sertifikat Aksesibel (menggantikan window.prompt) */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-cert-title"
          onClick={() => {
            if (!busyId) setRejectTarget(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-line bg-surface p-5 shadow-cloud"
          >
            <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
              <div>
                <h2 id="reject-cert-title" className="text-base font-bold text-ink">
                  Tolak pengajuan sertifikat?
                </h2>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Pemohon: {rejectTarget.userName} ({rejectTarget.id})
                </p>
              </div>
              <button
                ref={rejectCloseRef}
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => setRejectTarget(null)}
                aria-label="Tutup dialog penolakan"
                className="grid size-9 place-items-center rounded-lg text-ink-muted hover:bg-canvas hover:text-ink"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>

            <div className="mt-4">
              <label
                htmlFor="reject-cert-note"
                className="block text-xs font-semibold text-ink-secondary"
              >
                Catatan penolakan (opsional)
              </label>
              <textarea
                id="reject-cert-note"
                rows={3}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="Contoh: Jumlah sesi selesai belum memenuhi syarat minimum penukaran."
                className="mt-1.5 w-full resize-none rounded-lg border border-slate-400/80 bg-surface p-3 text-sm text-ink placeholder:text-ink-muted focus-visible:border-danger"
              />
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => setRejectTarget(null)}
                className="min-h-11 rounded-lg border border-slate-400/80 bg-surface px-4 text-sm font-semibold text-ink-secondary hover:bg-canvas"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => void handleConfirmReject()}
                className="min-h-11 rounded-lg bg-danger px-4 text-sm font-bold text-white hover:bg-danger-hover disabled:opacity-60"
              >
                {busyId ? "Memproses..." : "Tolak pengajuan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

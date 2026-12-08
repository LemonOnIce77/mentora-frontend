"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Printer,
  ShieldCheck,
  Star,
} from "lucide-react";

interface CertificateDetail {
  id: string;
  userId: number;
  userName: string;
  userEmail: string;
  university: string;
  prodi?: string;
  role: string;
  certificateTitle: string;
  skillFocus: string;
  pointsRedeemed: number;
  totalSessionsCompleted: number;
  averageRating: number;
  reviewCount: number;
  status: string;
  certificateNumber: string;
  adminNote?: string;
  requestedAt: string;
  reviewedAt?: string | null;
}

export default function CertificateViewPage() {
  const params = useParams();
  const certKey = String(params?.id || "");
  const [loading, setLoading] = useState(true);
  const [cert, setCert] = useState<CertificateDetail | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!certKey) return;
    let active = true;
    fetch(`/api/certificates/${encodeURIComponent(certKey)}`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok || !data.certificate) {
          setError(data.message || "Sertifikat tidak ditemukan atau belum diterbitkan.");
          return;
        }
        setCert(data.certificate);
      })
      .catch(() => {
        if (active) setError("Gagal memuat data sertifikat.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [certKey]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-canvas gap-3 text-ink-muted">
        <Loader2 className="size-8 animate-spin text-primary" />
        <p className="text-sm font-semibold">Memuat E-Certificate resmi Mentora...</p>
      </div>
    );
  }

  if (error || !cert) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas p-6">
        <div className="max-w-md w-full rounded-3xl border border-line bg-surface p-8 text-center shadow-soft-card space-y-4">
          <AlertCircle className="size-12 text-danger mx-auto" />
          <h1 className="text-lg font-extrabold text-ink">Sertifikat Tidak Tersedia</h1>
          <p className="text-xs text-ink-muted leading-relaxed">
            {error || "Nomor sertifikat tidak ditemukan."}
          </p>
          <Link
            href="/dashboard?tab=apply"
            className="action-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold"
          >
            <ArrowLeft className="size-4" />
            <span>Kembali ke Status Mentor</span>
          </Link>
        </div>
      </div>
    );
  }

  const issueDate = new Date(cert.reviewedAt || cert.requestedAt).toLocaleDateString(
    "id-ID",
    { day: "numeric", month: "long", year: "numeric" },
  );

  const isApproved = cert.status === "APPROVED";

  return (
    <div className="min-h-screen bg-canvas py-8 px-4 sm:px-6 lg:px-8 print:bg-white print:p-0">
      <style jsx global>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 10mm;
          }
          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>

      {/* Toolbar — hidden when printing to PDF */}
      <div className="mx-auto mb-6 flex max-w-5xl flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/dashboard?tab=apply"
          className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-xs font-bold text-ink shadow-2xs transition hover:border-primary hover:text-primary"
        >
          <ArrowLeft className="size-4 text-primary" />
          <span>Kembali ke Status Mentor</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          {isApproved && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success-soft bg-success-tint px-3 py-1.5 text-xs font-bold text-success">
              <ShieldCheck className="size-4" />
              <span>Terverifikasi Resmi</span>
            </span>
          )}
          <button
            type="button"
            onClick={handleCopyLink}
            className="action-secondary inline-flex min-h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-bold"
          >
            {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
            <span>{copied ? "Tautan Disalin" : "Salin Tautan Verifikasi"}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="action-primary inline-flex min-h-10 items-center gap-2 rounded-xl px-5 text-xs font-bold shadow-xs"
          >
            <Printer className="size-4" />
            <span>Cetak / Unduh PDF</span>
          </button>
        </div>
      </div>

      {/* Formal E-Certificate Sheet */}
      <article className="mx-auto max-w-5xl rounded-3xl border-2 border-primary/30 bg-surface p-3 shadow-cloud print:max-w-none print:rounded-none print:border-primary print:shadow-none sm:p-5">
        <div className="relative overflow-hidden rounded-2xl border border-primary/25 bg-surface px-6 py-10 sm:px-14 sm:py-14">
          {/* Top Academic Blue Accent Bar */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-2 bg-primary"
          />

          {/* Header */}
          <div className="flex flex-col items-center justify-between gap-4 border-b border-line pb-6 sm:flex-row">
            <div className="flex items-center gap-3">
              <Image
                src="/Mentora.svg"
                alt="Mentora Logo"
                width={44}
                height={44}
                className="object-contain"
              />
              <div>
                <p className="text-xl font-extrabold tracking-tight text-ink">
                  Mentora
                </p>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                  Peer-to-Peer Learning Platform
                </p>
              </div>
            </div>

            <div className="text-center sm:text-right">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Nomor Sertifikat Resmi
              </p>
              <p className="mt-0.5 tabular-nums tracking-wide text-sm font-extrabold text-primary">
                {cert.certificateNumber || cert.id}
              </p>
            </div>
          </div>

          {/* Center Body */}
          <div className="py-10 text-center space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary-soft px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.18em] text-primary">
              <Award className="size-4" />
              <span>Sertifikat Keahlian Mentoring</span>
            </div>

            <p className="text-sm font-medium text-ink-secondary">
              Dengan ini menyatakan bahwa mahasiswa berikut telah diverifikasi dan berkontribusi aktif sebagai Mentor resmi Mentora:
            </p>

            <div className="space-y-1.5 py-2">
              <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
                {cert.userName}
              </h1>
              <p className="text-sm font-semibold text-ink-secondary">
                {cert.university}
                {cert.prodi ? ` · ${cert.prodi}` : ""}
              </p>
            </div>

            <div className="mx-auto max-w-2xl rounded-2xl border border-primary/20 bg-primary-tint/50 px-6 py-4 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                Bidang Keahlian Terverifikasi
              </p>
              <p className="text-xl font-extrabold text-ink sm:text-2xl">
                {cert.skillFocus}
              </p>
              <p className="text-xs text-ink-secondary">
                {cert.certificateTitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-xs font-bold text-ink-secondary">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-3.5 py-1.5">
                <CheckCircle2 className="size-4 text-success" />
                <span>{cert.totalSessionsCompleted} Sesi Mentoring Selesai</span>
              </span>
              {cert.reviewCount > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-warning-border/60 bg-warning-tint px-3.5 py-1.5 text-warning">
                  <Star className="size-4 fill-warning-highlight text-warning-stroke" />
                  <span>
                    Rating {cert.averageRating.toFixed(1)}/5 ({cert.reviewCount} ulasan mentee)
                  </span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft px-3.5 py-1.5 text-primary">
                <ShieldCheck className="size-4" />
                <span>Status: {isApproved ? "Sah & Terverifikasi" : cert.status}</span>
              </span>
            </div>
          </div>

          {/* Footer Signature & Verification */}
          <div className="grid grid-cols-1 items-end gap-6 border-t border-line pt-8 sm:grid-cols-3">
            <div className="text-center sm:text-left">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Tanggal Diterbitkan
              </p>
              <p className="mt-1 text-sm font-bold text-ink">{issueDate}</p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                Bandung, Indonesia
              </p>
            </div>

            <div className="flex flex-col items-center justify-center text-center">
              <div className="grid size-16 place-items-center rounded-full border-2 border-primary bg-primary-soft text-primary">
                <ShieldCheck className="size-8" />
              </div>
              <p className="mt-2 text-[10px] font-bold uppercase tracking-widest text-primary">
                Mentora Official Seal
              </p>
            </div>

            <div className="text-center sm:text-right">
              <p className="text-lg font-extrabold tracking-tight text-primary">
                Tim Verifikasi Mentora
              </p>
              <div className="mt-1 ml-auto mr-auto sm:mr-0 h-px w-44 bg-line" />
              <p className="mt-1.5 text-xs font-extrabold text-ink">
                Administrator Mentora Platform
              </p>
              <p className="text-[11px] text-ink-muted">
                Verifikasi: mentora.my.id/certificates/{cert.certificateNumber || cert.id}
              </p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}

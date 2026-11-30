"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Loader2, ShieldCheck, X, XCircle } from "lucide-react";
import type { Submission } from "./adminData";

type Props = {
  state: { action: "approve" | "reject"; submission: Submission } | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  loading?: boolean;
};

const QUICK_REASONS = [
  "Dokumen tidak terbaca jelas",
  "Transkrip nilai belum resmi",
  "Kualifikasi keahlian belum mencukupi",
];

export default function ConfirmModal({
  state,
  onClose,
  onConfirm,
  loading = false,
}: Props) {
  const [reason, setReason] = useState("");
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (state) {
      setReason("");
      closeBtnRef.current?.focus();
    }
  }, [state]);

  useEffect(() => {
    if (!state) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !loading) onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [state, onClose, loading]);

  if (!state) return null;

  const approve = state.action === "approve";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-4 sm:items-center"
      onClick={() => {
        if (!loading) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-xl border border-line bg-surface shadow-cloud"
      >
        <div className="flex items-start gap-3.5 border-b border-line p-5">
          <span
            className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${
              approve
                ? "bg-success-soft text-success"
                : "bg-danger-tint text-danger"
            }`}
          >
            {approve ? (
              <ShieldCheck aria-hidden="true" className="size-5" />
            ) : (
              <XCircle aria-hidden="true" className="size-5" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <h2
              id="confirm-modal-title"
              className="text-base font-bold text-ink"
            >
              {approve
                ? "Setujui pengajuan mentor ini?"
                : "Tolak pengajuan calon mentor ini?"}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
              {approve ? (
                <>
                  Peran akun{" "}
                  <strong className="text-ink">{state.submission.name}</strong>{" "}
                  akan diubah menjadi Mentor dan profilnya tampil di direktori
                  mahasiswa.
                </>
              ) : (
                <>
                  Pengajuan{" "}
                  <strong className="text-ink">{state.submission.name}</strong>{" "}
                  akan ditolak. Tambahkan catatan singkat agar pemohon tahu
                  bagian yang perlu diperbaiki.
                </>
              )}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            disabled={loading}
            onClick={onClose}
            aria-label="Tutup dialog"
            className="grid size-10 shrink-0 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-50"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>

        <div className="p-5">
          <div className="rounded-lg border border-line bg-canvas p-3.5">
            <p className="text-xs font-semibold text-ink-muted">
              Ringkasan pemohon
            </p>
            <p className="mt-1 text-sm font-bold text-ink">
              {state.submission.name}{" "}
              <span className="font-medium text-ink-muted tabular-nums">
                ({state.submission.id})
              </span>
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {state.submission.program}, {state.submission.university}
            </p>
          </div>

          {!approve && (
            <div className="mt-4">
              <label
                htmlFor="alasan-penolakan"
                className="block text-xs font-semibold text-ink-secondary"
              >
                Catatan alasan penolakan
              </label>
              <textarea
                id="alasan-penolakan"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Tulis alasan evaluasi dokumen atau kualifikasi..."
                className="mt-1.5 w-full resize-none rounded-lg border border-slate-400/80 bg-surface p-3 text-sm text-ink placeholder:text-ink-muted focus-visible:border-danger focus-visible:outline-2 focus-visible:outline-danger"
              />
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-ink-muted">
                  Alasan cepat:
                </span>
                {QUICK_REASONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReason(r)}
                    className="min-h-8 rounded-lg border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-primary hover:text-ink"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="min-h-11 rounded-lg border border-slate-400/80 bg-surface px-4 text-sm font-semibold text-ink-secondary transition-colors hover:bg-canvas disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => onConfirm(reason)}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-bold text-white transition-colors disabled:opacity-70 ${
                approve
                  ? "bg-success hover:bg-success-hover"
                  : "bg-danger hover:bg-danger-hover"
              }`}
            >
              {loading ? (
                <>
                  <Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" />
                  <span>Memproses...</span>
                </>
              ) : approve ? (
                <>
                  <Check aria-hidden="true" className="size-4" strokeWidth={2.5} />
                  <span>Setujui mentor</span>
                </>
              ) : (
                <>
                  <XCircle aria-hidden="true" className="size-4" />
                  <span>Tolak pengajuan</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

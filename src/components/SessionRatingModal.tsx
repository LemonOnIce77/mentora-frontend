"use client";

import React, { useState } from "react";
import { Loader2, Star, X } from "lucide-react";

const RATING_LABELS: Record<number, string> = {
  1: "Kurang membantu",
  2: "Cukup membantu",
  3: "Baik",
  4: "Sangat baik",
  5: "Luar biasa membantu!",
};

interface SessionRatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: {
    id: string;
    mentorName: string;
    skill: string;
    tanggalSesi: string;
  } | null;
  onSubmitted: (review: { rating: number; comment: string; createdAt: string }) => void;
}

export default function SessionRatingModal({
  isOpen,
  onClose,
  session,
  onSubmitted,
}: SessionRatingModalProps) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen || !session) return null;

  const activeStars = hoverRating || rating;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/sessions/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: session.id,
          rating,
          comment: comment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Gagal mengirim rating.");
        return;
      }
      onSubmitted({
        rating: data.review?.rating ?? rating,
        comment: data.review?.comment ?? comment.trim(),
        createdAt: data.review?.createdAt ?? new Date().toISOString(),
      });
      setComment("");
      setRating(5);
      onClose();
    } catch {
      setError("Terjadi kendala jaringan saat mengirim rating.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rating-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
              Penilaian Sesi Belajar
            </p>
            <h2 id="rating-modal-title" className="mt-0.5 text-lg font-extrabold text-ink">
              Beri Rating untuk {session.mentorName}
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Materi: <strong className="text-ink-secondary">{session.skill}</strong> · {session.tanggalSesi}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal rating"
            className="rounded-xl p-1.5 text-ink-muted hover:bg-canvas hover:text-ink transition"
          >
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-2xl border border-line bg-canvas p-4 text-center">
            <p className="text-xs font-bold text-ink-secondary mb-2.5">
              Bagaimana pengalaman belajarmu bersama mentor?
            </p>
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= activeStars;
                return (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Beri ${star} bintang`}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                    className="p-1 transition-transform hover:scale-110 focus-visible:outline-primary"
                  >
                    <Star
                      className={`size-8 transition-colors ${
                        filled
                          ? "fill-warning-highlight text-warning-stroke"
                          : "text-line hover:text-warning-border"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs font-bold text-primary">
              {activeStars} / 5 — {RATING_LABELS[activeStars]}
            </p>
          </div>

          <div>
            <label
              htmlFor="rating-comment"
              className="block text-xs font-bold text-ink-secondary mb-1.5"
            >
              Ulasan singkat (opsional)
            </label>
            <textarea
              id="rating-comment"
              rows={3}
              maxLength={500}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Ceritakan gaya mengajar mentor, kejelasan materi, atau hal yang paling membantumu..."
              className="w-full resize-none rounded-xl border border-line bg-surface p-3 text-xs sm:text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary-accent/20"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-danger-soft bg-danger-tint px-3.5 py-2.5 text-xs font-semibold text-danger"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="action-secondary inline-flex min-h-10 items-center rounded-xl px-4 text-xs font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="action-primary inline-flex min-h-10 items-center gap-1.5 rounded-xl px-5 text-xs font-bold disabled:opacity-60"
            >
              {submitting && <Loader2 className="size-3.5 animate-spin" />}
              <span>Kirim Rating</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

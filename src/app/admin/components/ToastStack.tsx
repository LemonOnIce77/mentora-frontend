"use client";

import React from "react";
import { CheckCircle2, X, XCircle } from "lucide-react";
import type { ToastItem } from "./adminData";

type Props = {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
};

export default function ToastStack({ toasts, onDismiss }: Props) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5 sm:top-16 sm:right-6 sm:bottom-auto"
    >
      {toasts.map((toast) => {
        const success = toast.tone === "success";
        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto rounded-xl border border-line bg-surface p-4 shadow-cloud"
          >
            <div className="flex items-start gap-3">
              <span
                className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg ${
                  success
                    ? "bg-success-soft text-success"
                    : "bg-danger-tint text-danger"
                }`}
              >
                {success ? (
                  <CheckCircle2 aria-hidden="true" className="size-4" />
                ) : (
                  <XCircle aria-hidden="true" className="size-4" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-ink">{toast.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                  {toast.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Tutup notifikasi"
                className="grid size-8 shrink-0 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

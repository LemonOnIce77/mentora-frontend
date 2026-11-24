"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  ShieldCheck,
  LogOut,
  ChevronDown,
  RefreshCw,
} from "lucide-react";

type Props = {
  adminUser: {
    namaLengkap?: string;
    namaPanggilan?: string;
    email?: string;
    role?: string;
    fotoProfil?: string;
  } | null;
  onLogout: () => void;
  isRefreshing?: boolean;
  onRefresh?: () => void;
};

/**
 * Slim, proporsional, single-row Admin Topbar (h-14).
 * Tab navigasi ditempatkan secara terpisah di AdminTabs agar navbar tidak besar atau berdesakan.
 */
export default function AdminNavbar({
  adminUser,
  onLogout,
  isRefreshing = false,
  onRefresh,
}: Props) {
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const displayName =
    adminUser?.namaLengkap || adminUser?.namaPanggilan || "Admin Mentora";
  const initial = displayName.trim().charAt(0).toUpperCase() || "A";

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-line bg-surface/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Compact Brand + Admin Console Badge */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <Image
              src="/Mentora.svg"
              alt="Mentora Logo"
              width={24}
              height={24}
              className="size-6 shrink-0"
              priority
            />
            <span className="text-base font-extrabold tracking-tight text-ink whitespace-nowrap">
              Mentora
            </span>
          </div>

          <span aria-hidden="true" className="h-4 border-l border-line shrink-0" />

          <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-primary/20 bg-primary-soft px-2 py-0.5 text-[11px] font-bold text-primary whitespace-nowrap">
            <ShieldCheck className="size-3 shrink-0" />
            <span>Admin Console</span>
          </span>
        </div>

        {/* Right: Compact Actions & Profile Dropdown */}
        <div className="flex items-center gap-2 shrink-0">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              title="Perbarui Data"
              aria-label="Perbarui Data"
              className="grid size-8 place-items-center rounded-lg border border-line bg-surface text-ink-muted hover:bg-canvas hover:text-ink transition disabled:opacity-60"
            >
              <RefreshCw
                className={`size-3.5 ${isRefreshing ? "animate-spin text-primary" : ""}`}
              />
            </button>
          )}

          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ink-secondary whitespace-nowrap">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-75" />
              <span className="relative inline-flex size-1.5 rounded-full bg-success" />
            </span>
            <span>Super Admin</span>
          </span>

          <div className="relative">
            <button
              type="button"
              onClick={() => setUserDropdownOpen((v) => !v)}
              aria-expanded={userDropdownOpen}
              className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-2.5 hover:bg-canvas transition"
            >
              <span className="grid size-7 place-items-center rounded-full bg-primary-soft text-xs font-extrabold text-primary">
                {initial}
              </span>
              <span className="hidden sm:inline max-w-[130px] truncate text-xs font-bold text-ink whitespace-nowrap">
                {displayName}
              </span>
              <ChevronDown
                className={`size-3.5 text-ink-muted transition-transform ${
                  userDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {userDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-line bg-surface p-2 shadow-soft-card">
                <div className="border-b border-line px-3 py-2">
                  <p className="truncate text-xs font-bold text-ink">
                    {displayName}
                  </p>
                  <p className="truncate text-[11px] text-ink-muted">
                    {adminUser?.email || "admin@mentora.my.id"}
                  </p>
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setUserDropdownOpen(false);
                      onLogout();
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-danger hover:bg-danger-soft transition"
                  >
                    <LogOut className="size-3.5" />
                    <span>Keluar dari Akun Admin</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

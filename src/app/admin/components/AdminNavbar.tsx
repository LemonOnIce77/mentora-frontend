"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, Menu, RefreshCw } from "lucide-react";

type Props = {
  pageTitle: string;
  lastSyncedLabel: string;
  adminUser: {
    namaLengkap?: string;
    namaPanggilan?: string;
    email?: string;
  } | null;
  onLogout: () => void;
  isRefreshing: boolean;
  onRefresh: () => void;
  onOpenMobileMenu: () => void;
  mobileOpen: boolean;
  mobileTriggerRef: React.RefObject<HTMLButtonElement>;
};

export default function AdminNavbar({
  pageTitle,
  lastSyncedLabel,
  adminUser,
  onLogout,
  isRefreshing,
  onRefresh,
  onOpenMobileMenu,
  mobileOpen,
  mobileTriggerRef,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const displayName =
    adminUser?.namaLengkap || adminUser?.namaPanggilan || "Admin Mentora";
  const initial = displayName.trim().charAt(0).toUpperCase() || "A";

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          ref={mobileTriggerRef}
          type="button"
          onClick={onOpenMobileMenu}
          aria-expanded={mobileOpen}
          aria-label="Buka menu navigasi admin"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-400/70 bg-surface px-3 text-xs font-bold text-ink transition-colors hover:bg-canvas lg:hidden"
        >
          <Menu aria-hidden="true" className="size-4" />
          <span>Menu</span>
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-base font-extrabold tracking-tight text-ink sm:text-lg">
            {pageTitle}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <span className="hidden md:inline text-xs text-ink-muted tabular-nums">
          {isRefreshing ? "Menyinkronkan data..." : `Sinkron ${lastSyncedLabel}`}
        </span>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-400/70 bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:bg-canvas disabled:opacity-60"
        >
          <RefreshCw
            aria-hidden="true"
            className={`size-3.5 ${isRefreshing ? "motion-safe:animate-spin text-primary" : "text-ink-muted"}`}
          />
          <span className="hidden sm:inline">
            {isRefreshing ? "Memuat..." : "Muat ulang"}
          </span>
        </button>

        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label="Menu akun administrator"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-xs font-bold text-ink transition-colors hover:bg-canvas"
          >
            <span className="grid size-7 place-items-center rounded-full bg-primary-soft text-xs font-extrabold text-primary">
              {initial}
            </span>
            <span className="hidden sm:inline max-w-[140px] truncate">
              {displayName}
            </span>
            <ChevronDown
              aria-hidden="true"
              className={`size-3.5 text-ink-muted transition-transform duration-150 ${
                menuOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full mt-2 w-60 rounded-xl border border-line bg-surface p-2 shadow-cloud"
            >
              <div className="border-b border-line px-3 py-2">
                <p className="truncate text-sm font-bold text-ink">
                  {displayName}
                </p>
                <p className="truncate text-xs text-ink-muted">
                  {adminUser?.email || "admin@mentora.my.id"}
                </p>
              </div>
              <div className="pt-1.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-xs font-bold text-danger transition-colors hover:bg-danger-tint"
                >
                  <LogOut aria-hidden="true" className="size-4" />
                  <span>Keluar dari akun admin</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

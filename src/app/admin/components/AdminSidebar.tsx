"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import {
  Activity,
  Award,
  CalendarDays,
  Layers,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import type { TabKey } from "./adminData";

export type NavItemMeta = {
  key: TabKey;
  label: string;
  pageTitle: string;
  pageDescription: string;
  icon: typeof Activity;
};

export const ADMIN_NAV_GROUPS: { groupLabel: string; items: NavItemMeta[] }[] = [
  {
    groupLabel: "Tinjauan & Antrean",
    items: [
      {
        key: "overview",
        label: "Ringkasan",
        pageTitle: "Ringkasan operasional",
        pageDescription:
          "Antrean verifikasi yang menunggu keputusan serta komposisi nyata pengguna Mentora.",
        icon: Activity,
      },
      {
        key: "verification",
        label: "Verifikasi mentor",
        pageTitle: "Verifikasi calon mentor",
        pageDescription:
          "Periksa berkas kredensial akademik dan pengalaman mengajar sebelum mengaktifkan akun mentor.",
        icon: ShieldCheck,
      },
      {
        key: "certificates",
        label: "Sertifikat",
        pageTitle: "Pengajuan E-Certificate",
        pageDescription:
          "Tinjau penukaran EduPoints untuk penerbitan E-Certificate resmi Mentora.",
        icon: Award,
      },
    ],
  },
  {
    groupLabel: "Data Platform",
    items: [
      {
        key: "accounts",
        label: "Akun & EduPoints",
        pageTitle: "Akun pengguna & EduPoints",
        pageDescription:
          "Daftar seluruh akun terdaftar, status sesi login, peran, dan penyesuaian saldo EduPoints.",
        icon: UserCheck,
      },
      {
        key: "mentors",
        label: "Direktori mentor",
        pageTitle: "Direktori mentor terverifikasi",
        pageDescription:
          "Profil mentor aktif yang telah lolos verifikasi dan tampil bagi mahasiswa.",
        icon: Users,
      },
      {
        key: "schedules",
        label: "Jadwal & sesi",
        pageTitle: "Jadwal ketersediaan & sesi belajar",
        pageDescription:
          "Pantau slot waktu yang dibuka mentor serta status reservasi sesi berjalan.",
        icon: CalendarDays,
      },
      {
        key: "skills",
        label: "Master skill",
        pageTitle: "Katalog master skill",
        pageDescription:
          "Kelola daftar keahlian resmi yang tersedia pada onboarding, profil, dan pencarian mentor.",
        icon: Layers,
      },
    ],
  },
];

export const ADMIN_TAB_META: Record<TabKey, NavItemMeta> = ADMIN_NAV_GROUPS.flatMap(
  (g) => g.items,
).reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<TabKey, NavItemMeta>,
);

type Props = {
  tab: TabKey;
  onChange: (tab: TabKey) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  mobileTriggerRef: React.RefObject<HTMLButtonElement>;
  pendingVerifications: number;
  pendingCertificates: number;
  adminName: string;
  adminEmail: string;
  onLogout: () => void;
};

export default function AdminSidebar({
  tab,
  onChange,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  mobileTriggerRef,
  pendingVerifications,
  pendingCertificates,
  adminName,
  adminEmail,
  onLogout,
}: Props) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    closeBtnRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseMobile();
        mobileTriggerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [mobileOpen, onCloseMobile, mobileTriggerRef]);

  const badgeCount = (key: TabKey) => {
    if (key === "verification") return pendingVerifications;
    if (key === "certificates") return pendingCertificates;
    return 0;
  };

  const renderNavList = (isIconOnly: boolean, closeAfterSelect: boolean) => (
    <nav aria-label="Navigasi konsol admin" className="flex-1 overflow-y-auto px-2.5 py-4 space-y-6">
      {ADMIN_NAV_GROUPS.map((group) => (
        <div key={group.groupLabel}>
          {!isIconOnly ? (
            <p className="px-3 pb-2 text-xs font-semibold text-ink-muted">
              {group.groupLabel}
            </p>
          ) : (
            <div aria-hidden="true" className="mx-3 mb-2 border-t border-line" />
          )}
          <ul className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              const count = badgeCount(item.key);

              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(item.key);
                      if (closeAfterSelect) {
                        onCloseMobile();
                        mobileTriggerRef.current?.focus();
                      }
                    }}
                    aria-current={active ? "page" : undefined}
                    aria-label={
                      isIconOnly
                        ? count > 0
                          ? `${item.label} (${count} menunggu)`
                          : item.label
                        : undefined
                    }
                    title={isIconOnly ? item.label : undefined}
                    className={`group relative flex min-h-11 w-full items-center rounded-lg text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-primary ${
                      isIconOnly
                        ? "justify-center px-2"
                        : "justify-between gap-2.5 px-3"
                    } ${
                      active
                        ? "bg-primary-soft font-bold text-primary"
                        : "font-medium text-ink-secondary hover:bg-canvas hover:text-ink"
                    }`}
                  >
                    {/* Penanda aktif non-warna: batang vertikal tetap terlihat baik saat expanded maupun icon-only */}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-primary"
                      />
                    )}
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon
                        aria-hidden="true"
                        className={`size-4 shrink-0 ${
                          active
                            ? "text-primary"
                            : "text-ink-muted group-hover:text-ink"
                        }`}
                        strokeWidth={active ? 2.25 : 1.9}
                      />
                      {!isIconOnly && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </span>

                    {!isIconOnly && count > 0 && (
                      <span
                        className={`inline-flex min-w-6 items-center justify-center rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                          active
                            ? "bg-primary text-white"
                            : "bg-primary-soft text-primary"
                        }`}
                      >
                        {count}
                      </span>
                    )}

                    {isIconOnly && count > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 right-1.5 flex size-2 rounded-full bg-primary"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar Rail */}
      <aside
        aria-label="Menu utama administrator"
        className={`hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:shrink-0 lg:flex-col border-r border-line bg-surface transition-[width] duration-200 ${
          collapsed ? "lg:w-[72px]" : "lg:w-[252px]"
        }`}
      >
        {/* Brand & Collapse Header */}
        <div
          className={`flex h-14 items-center border-b border-line ${
            collapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          {!collapsed && (
            <div className="flex min-w-0 items-center gap-2.5">
              <Image
                src="/Mentora.svg"
                alt="Mentora"
                width={26}
                height={26}
                className="size-6.5 shrink-0"
                priority
              />
              <div className="min-w-0 leading-tight">
                <span className="block truncate text-base font-extrabold tracking-tight text-ink">
                  Mentora
                </span>
                <span className="block truncate text-xs font-medium text-ink-muted">
                  Konsol admin
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Perluas menu samping" : "Ciutkan menu samping"}
            title={collapsed ? "Perluas menu samping" : "Ciutkan menu samping"}
            className="grid size-9 shrink-0 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
          >
            {collapsed ? (
              <PanelLeftOpen aria-hidden="true" className="size-4" />
            ) : (
              <PanelLeftClose aria-hidden="true" className="size-4" />
            )}
          </button>
        </div>

        {renderNavList(collapsed, false)}

        {/* Sidebar Footer: Account & Logout */}
        <div className="border-t border-line p-2.5">
          {!collapsed ? (
            <div className="rounded-lg bg-canvas px-3 py-2.5">
              <p className="truncate text-xs font-bold text-ink">{adminName}</p>
              <p className="truncate text-xs text-ink-muted">{adminEmail}</p>
              <button
                type="button"
                onClick={onLogout}
                className="mt-2.5 inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-lg border border-danger-soft bg-surface px-3 text-xs font-bold text-danger transition-colors hover:bg-danger-tint"
              >
                <LogOut aria-hidden="true" className="size-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onLogout}
              aria-label="Keluar dari akun admin"
              title="Keluar dari akun admin"
              className="grid min-h-11 w-full place-items-center rounded-lg text-danger transition-colors hover:bg-danger-tint"
            >
              <LogOut aria-hidden="true" className="size-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Navigation Sheet */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi konsol admin"
        >
          <div
            aria-hidden="true"
            onClick={() => {
              onCloseMobile();
              mobileTriggerRef.current?.focus();
            }}
            className="fixed inset-0 bg-ink/45"
          />
          <div className="relative z-10 flex h-full w-[280px] max-w-[85vw] flex-col border-r border-line bg-surface shadow-cloud">
            <div className="flex h-14 items-center justify-between border-b border-line px-4">
              <div className="flex items-center gap-2.5">
                <Image
                  src="/Mentora.svg"
                  alt="Mentora"
                  width={24}
                  height={24}
                  className="size-6 shrink-0"
                />
                <span className="text-base font-extrabold tracking-tight text-ink">
                  Mentora Admin
                </span>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => {
                  onCloseMobile();
                  mobileTriggerRef.current?.focus();
                }}
                aria-label="Tutup menu navigasi"
                className="grid size-11 place-items-center rounded-lg text-ink-muted hover:bg-canvas hover:text-ink"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            {renderNavList(false, true)}

            <div className="border-t border-line p-3">
              <p className="truncate text-xs font-bold text-ink">{adminName}</p>
              <p className="truncate text-xs text-ink-muted">{adminEmail}</p>
              <button
                type="button"
                onClick={() => {
                  onCloseMobile();
                  onLogout();
                }}
                className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-danger-soft bg-danger-tint px-3 text-sm font-bold text-danger transition-colors hover:bg-danger-soft"
              >
                <LogOut aria-hidden="true" className="size-4" />
                <span>Keluar dari admin</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

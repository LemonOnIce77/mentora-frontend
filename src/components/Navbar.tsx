"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  LayoutDashboard,
  UserRound,
  Menu,
  X,
  LogIn,
  LogOut,
  UserPlus,
  MessageSquare,
  ShieldCheck,
  Users,
  Layers,
} from "lucide-react";
import { useSession } from "@/components/SessionProvider";
import { accountHome } from "@/lib/account-home";

const guestNavLinks = [
  { label: "Beranda", href: "/" },
  { label: "Tentang", href: "/tentang" },
  { label: "Testimoni", href: "/testimoni" },
  { label: "FAQ", href: "/faq" },
];

const menteeNavLinks = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Keahlian", href: "/skills" },
  { label: "Pesan & Diskusi", href: "/chat" },
];

const mentorNavLinks = [
  { label: "Cari Partner", href: "/matching" },
  { label: "Keahlian", href: "/skills" },
  { label: "Pesan & Diskusi", href: "/chat" },
];

const adminNavLinks = [
  { label: "Dashboard Admin", href: "/admin" },
];

const WORKSPACE_PREFIXES = [
  "/dashboard",
  "/matching",
  "/skills",
  "/chat",
  "/profile",
  "/mentor",
  "/onboarding",
  "/admin",
];

interface CurrentUser {
  id?: number;
  namaLengkap?: string;
  namaPanggilan?: string;
  email?: string;
  fotoProfil?: string | null;
  foto_profil?: string | null;
  role?: string;
  statusMentor?: string;
  onboardingCompleted?: boolean;
}

export default function Navbar() {
  const pathname = usePathname();
  const { profile: sessionProfile, authLoading: sessionLoading } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [localProfile, setLocalProfile] = useState<CurrentUser | null>(null);
  const [localLoading, setLocalLoading] = useState(true);
  const [imageError, setImageError] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      if (!response.ok) {
        setLocalProfile(null);
        setImageError(false);
        return;
      }

      const result = await response.json();
      setLocalProfile(result?.user ?? null);
      setImageError(false);
    } catch (error) {
      console.error("Gagal memeriksa sesi pengguna:", error);
      setLocalProfile(null);
    } finally {
      setLocalLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();

    const refreshAuth = () => void loadProfile();
    window.addEventListener("auth-changed", refreshAuth);
    window.addEventListener("profile-updated", refreshAuth);
    window.addEventListener("focus", refreshAuth);

    return () => {
      window.removeEventListener("auth-changed", refreshAuth);
      window.removeEventListener("profile-updated", refreshAuth);
      window.removeEventListener("focus", refreshAuth);
    };
  }, [loadProfile, pathname]);

  const profile: CurrentUser | null = localProfile ?? sessionProfile;
  const authLoading = localLoading && sessionLoading && !profile;
  const isWorkspaceRoute = WORKSPACE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/"),
  );

  const displayName =
    profile?.namaLengkap || profile?.namaPanggilan || "Pengguna Mentora";
  const initial = displayName.trim().charAt(0).toUpperCase() || "U";
  const photo = profile?.fotoProfil || profile?.foto_profil || null;
  const role = profile?.role || "Pengguna Mentora";
  const isAdmin = (profile?.role || "").toLowerCase() === "admin";
  const isVerifiedMentor =
    !isAdmin &&
    ((profile?.role || "").toLowerCase() === "mentor" ||
      profile?.statusMentor === "APPROVED");

  // Setelah login, menu halaman awal (Beranda, Tentang, Testimoni, FAQ) TIDAK ditampilkan lagi.
  // Mentee menggunakan Dashboard tanpa Cari Partner; Mentor mendapat Cari Partner + Dashboard; Admin khusus Dashboard Admin.
  const visibleNavLinks = isAdmin
    ? adminNavLinks
    : profile
      ? isVerifiedMentor
        ? mentorNavLinks
        : menteeNavLinks
      : authLoading && isWorkspaceRoute
        ? menteeNavLinks
        : guestNavLinks;

  const brandHref = profile
    ? accountHome({
        role: profile.role || "Mentee",
        statusMentor: profile.statusMentor,
        onboardingCompleted: profile.onboardingCompleted !== false,
      })
    : isWorkspaceRoute
      ? "/dashboard"
      : "/";

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (isVerifiedMentor && href === "/matching") {
      return (
        pathname === "/matching" ||
        pathname.startsWith("/matching/") ||
        pathname === "/dashboard" ||
        pathname.startsWith("/dashboard/")
      );
    }
    return pathname === href || pathname.startsWith(href + "/");
  };

  const closeMenus = () => {
    setMobileOpen(false);
    setAccountOpen(false);
  };

  const handleNavigation = (_href?: string) => {
    closeMenus();
  };

  const handleLogout = async () => {
    if (logoutLoading) return;
    setLogoutLoading(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) throw new Error("Logout gagal.");

      setLocalProfile(null);
      setImageError(false);
      closeMenus();
      window.dispatchEvent(new Event("auth-changed"));
      window.location.replace("/");
    } catch (error) {
      console.error("Gagal logout:", error);
      alert("Gagal keluar dari akun. Silakan coba kembali.");
      setLogoutLoading(false);
    }
  };

  const Avatar = ({ size = "w-9 h-9" }: { size?: string }) => (
    <div
      className={`${size} rounded-full overflow-hidden bg-primary-soft text-primary flex items-center justify-center font-bold shrink-0`}
    >
      {photo && !imageError ? (
        <img
          src={photo}
          alt={displayName}
          className="w-full h-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <span className="text-base">{initial}</span>
      )}
    </div>
  );

  return (
    <header className="sticky top-0 z-50 w-full bg-surface border-b border-line shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 sm:h-20 flex items-center justify-between gap-4">
          <Link
            href={brandHref}
            onClick={() => handleNavigation(brandHref)}
            className="flex items-center gap-2.5 shrink-0"
          >
            <Image
              src="/Mentora.svg"
              alt="Mentora Logo"
              width={38}
              height={38}
              className="object-contain"
            />
            <span className="text-xl sm:text-2xl font-extrabold text-ink tracking-tight">
              Mentora
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-7">
            {visibleNavLinks.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => handleNavigation(item.href)}
                  aria-current={active ? "page" : undefined}
                  className={`text-sm font-bold transition-colors duration-200 ${
                    active
                      ? "text-primary"
                      : "text-ink-secondary hover:text-primary"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Area akun: akun hanya muncul jika API mengembalikan user. */}
          <div className="hidden lg:flex items-center">
            {authLoading ? (
              <div className="h-11 w-44 rounded-full bg-canvas animate-pulse" />
            ) : profile ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountOpen((value) => !value)}
                  aria-expanded={accountOpen}
                  className="flex items-center gap-3 px-3.5 py-1.5 rounded-full border border-line bg-surface shadow-2xs hover:bg-canvas transition"
                >
                  <Avatar />
                  <div className="text-left min-w-0">
                    <p className="text-sm font-bold text-ink max-w-[150px] truncate">
                      {displayName}
                    </p>
                    <p className="text-[11px] text-primary font-semibold">
                      {role}
                    </p>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-ink-muted transition-transform ${
                      accountOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {accountOpen && (
                  <div className="absolute right-0 top-full mt-3 w-60 bg-surface rounded-2xl border border-line shadow-cloud p-2">
                    <div className="px-3 py-3 border-b border-line mb-2 flex items-center gap-3">
                      <Avatar size="w-11 h-11" />
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-ink truncate">
                          {displayName}
                        </p>
                        <p className="text-xs text-ink-muted truncate">
                          {profile.email || ""}
                        </p>
                      </div>
                    </div>
                    {isAdmin ? (
                      <Link
                        href="/admin"
                        onClick={closeMenus}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-primary hover:bg-primary-soft"
                      >
                        <ShieldCheck className="w-4 h-4 text-primary" /> Dashboard Admin
                      </Link>
                    ) : (
                      <>
                        <Link
                          href="/profile"
                          onClick={closeMenus}
                          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-ink-secondary hover:bg-primary-tint hover:text-primary"
                        >
                          <UserRound className="w-4 h-4" /> Profil Saya
                        </Link>
                        {isVerifiedMentor ? (
                          <Link
                            href="/matching"
                            onClick={closeMenus}
                            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-ink-secondary hover:bg-primary-tint hover:text-primary"
                          >
                            <Users className="w-4 h-4" /> Cari Partner
                          </Link>
                        ) : (
                          <Link
                            href="/dashboard"
                            onClick={closeMenus}
                            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-ink-secondary hover:bg-primary-tint hover:text-primary"
                          >
                            <LayoutDashboard className="w-4 h-4" /> Dashboard
                          </Link>
                        )}
                        <Link
                          href="/skills"
                          onClick={closeMenus}
                          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-ink-secondary hover:bg-primary-tint hover:text-primary"
                        >
                          <Layers className="w-4 h-4" /> Keahlian Saya
                        </Link>
                        <Link
                          href="/chat"
                          onClick={closeMenus}
                          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-ink-secondary hover:bg-primary-tint hover:text-primary"
                        >
                          <MessageSquare className="w-4 h-4" /> Pesan &amp; Diskusi
                        </Link>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={logoutLoading}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-danger hover:bg-danger-tint disabled:opacity-60"
                    >
                      <LogOut className="w-4 h-4" />{" "}
                      {logoutLoading ? "Keluar..." : "Keluar"}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/auth?tab=masuk"
                  className="px-4 py-2 rounded-full text-sm font-semibold text-ink-secondary hover:bg-canvas transition"
                >
                  Masuk
                </Link>
                <Link
                  href="/auth?tab=daftar"
                  className="action-primary px-5 py-2.5 rounded-full text-sm font-bold transition"
                >
                  Daftar
                </Link>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            className="lg:hidden p-2 rounded-xl text-ink-secondary hover:bg-canvas"
            aria-label="Buka menu navigasi"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-line py-4">
            <nav className="flex flex-col gap-1">
              {visibleNavLinks.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => handleNavigation(item.href)}
                    className={`px-4 py-3 rounded-xl text-sm font-semibold ${
                      active
                        ? "bg-primary-tint text-primary"
                        : "text-ink-secondary hover:bg-canvas"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-3 pt-3 border-t border-line">
              {authLoading ? (
                <div className="mx-4 h-12 rounded-xl bg-canvas animate-pulse" />
              ) : profile ? (
                <>
                  <div className="flex items-center gap-3 px-4 py-3 mb-2 bg-canvas rounded-xl">
                    <Avatar size="w-11 h-11" />
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-ink truncate">
                        {displayName}
                      </p>
                      <p className="text-xs text-primary font-semibold">{role}</p>
                    </div>
                  </div>
                  {isAdmin ? (
                    <Link
                      href="/admin"
                      onClick={closeMenus}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-primary hover:bg-primary-soft"
                    >
                      <ShieldCheck className="w-5 h-5 text-primary" /> Dashboard Admin
                    </Link>
                  ) : (
                    <>
                      <Link
                        href="/profile"
                        onClick={closeMenus}
                        className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-ink-secondary hover:bg-canvas"
                      >
                        <UserRound className="w-5 h-5" /> Profil Saya
                      </Link>
                      {isVerifiedMentor ? (
                        <Link
                          href="/matching"
                          onClick={closeMenus}
                          className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-primary hover:bg-primary-tint"
                        >
                          <Users className="w-5 h-5" /> Cari Partner
                        </Link>
                      ) : (
                        <Link
                          href="/dashboard"
                          onClick={closeMenus}
                          className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-primary hover:bg-primary-tint"
                        >
                          <LayoutDashboard className="w-5 h-5" /> Dashboard
                        </Link>
                      )}
                      <Link
                        href="/chat"
                        onClick={closeMenus}
                        className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-ink-secondary hover:bg-canvas"
                      >
                        <MessageSquare className="w-5 h-5" /> Pesan &amp; Diskusi
                      </Link>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={logoutLoading}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-danger hover:bg-danger-tint disabled:opacity-60"
                  >
                    <LogOut className="w-5 h-5" />{" "}
                    {logoutLoading ? "Keluar..." : "Keluar"}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/auth?tab=masuk"
                    onClick={closeMenus}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-ink-secondary hover:bg-canvas"
                  >
                    <LogIn className="w-5 h-5" /> Masuk
                  </Link>
                  <Link
                    href="/auth?tab=daftar"
                    onClick={closeMenus}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-primary hover:bg-primary-tint"
                  >
                    <UserPlus className="w-5 h-5" /> Daftar Akun
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

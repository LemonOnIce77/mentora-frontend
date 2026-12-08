"use client";

import React, { useMemo, useState } from "react";
import { Check, Edit3, Search, X } from "lucide-react";
import { getInitials } from "./adminData";

export interface AdminAccountItem {
  id: number;
  namaLengkap: string;
  email: string;
  role: string;
  statusMentor: string;
  universitas: string;
  prodi: string;
  domisili: string;
  totalPoin: number;
  isLoggedIn: boolean;
  lastActive: string;
  onboardingCompleted: boolean;
}

type Props = {
  accounts: AdminAccountItem[];
  onUpdateCoins: (userId: number, newPoints: number) => Promise<void>;
};

export default function AccountsTab({ accounts, onUpdateCoins }: Props) {
  const [roleFilter, setRoleFilter] = useState<"ALL" | "Admin" | "Mentor" | "Mentee">("ALL");
  const [onlyOnline, setOnlyOnline] = useState(false);
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [coinDraft, setCoinDraft] = useState<string>("0");
  const [savingId, setSavingId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (roleFilter !== "ALL" && acc.role.toLowerCase() !== roleFilter.toLowerCase()) {
        return false;
      }
      if (onlyOnline && !acc.isLoggedIn) return false;
      if (!q) return true;
      return [acc.namaLengkap, acc.email, acc.universitas, acc.prodi, acc.role, acc.domisili]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [accounts, roleFilter, onlyOnline, query]);

  const onlineCount = accounts.filter((a) => a.isLoggedIn).length;
  const mentorCount = accounts.filter((a) => a.role.toLowerCase() === "mentor").length;
  const menteeCount = accounts.filter((a) => a.role.toLowerCase() === "mentee").length;
  const totalCoins = accounts.reduce((sum, a) => sum + (a.totalPoin || 0), 0);
  const hasFilter = roleFilter !== "ALL" || onlyOnline || query.trim().length > 0;

  const startEditCoin = (acc: AdminAccountItem) => {
    setEditingId(acc.id);
    setCoinDraft(String(acc.totalPoin || 0));
  };

  const commitEditCoin = async (userId: number) => {
    const val = Math.max(0, Math.floor(Number(coinDraft) || 0));
    setSavingId(userId);
    try {
      await onUpdateCoins(userId, val);
      setEditingId(null);
    } finally {
      setSavingId(null);
    }
  };

  const renderRoleBadge = (role: string, statusMentor: string) => {
    const r = role.toLowerCase();
    if (r === "admin") {
      return (
        <span className="inline-flex items-center whitespace-nowrap rounded-full border border-primary/25 bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">
          Admin
        </span>
      );
    }
    if (r === "mentor") {
      return (
        <span className="inline-flex items-center whitespace-nowrap rounded-full border border-primary-border bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">
          Mentor
        </span>
      );
    }
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded-full border border-line bg-canvas px-2.5 py-0.5 text-xs font-semibold text-ink-secondary">
        Mentee{statusMentor === "PENDING" ? " (calon mentor)" : ""}
      </span>
    );
  };

  const renderCoinControl = (acc: AdminAccountItem) => {
    if (editingId === acc.id) {
      return (
        <div className="flex items-center gap-1.5">
          <label htmlFor={`coin-input-${acc.id}`} className="sr-only">
            Jumlah EduPoints untuk {acc.namaLengkap}
          </label>
          <input
            id={`coin-input-${acc.id}`}
            type="number"
            min={0}
            autoFocus
            value={coinDraft}
            onChange={(e) => setCoinDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void commitEditCoin(acc.id);
              } else if (e.key === "Escape") {
                setEditingId(null);
              }
            }}
            className="min-h-9 w-24 rounded-lg border border-primary bg-surface px-2.5 text-sm font-bold text-ink tabular-nums"
          />
          <button
            type="button"
            disabled={savingId === acc.id}
            onClick={() => void commitEditCoin(acc.id)}
            aria-label={`Simpan EduPoints ${acc.namaLengkap}`}
            className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-white transition-colors hover:bg-primary-hover disabled:opacity-60"
          >
            <Check aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setEditingId(null)}
            aria-label="Batal ubah EduPoints"
            className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-surface text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2 whitespace-nowrap">
        <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-primary/25 bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary tabular-nums">
          {acc.totalPoin} pts
        </span>
        <button
          type="button"
          onClick={() => startEditCoin(acc)}
          aria-label={`Ubah EduPoints untuk ${acc.namaLengkap}`}
          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-ink-secondary transition-colors hover:border-primary hover:text-primary"
        >
          <Edit3 aria-hidden="true" className="size-3.5" />
          <span>Ubah</span>
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Ledger Ringkas 1 Baris */}
      <div className="grid grid-cols-2 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface sm:grid-cols-4 sm:divide-y-0 sm:divide-x">
        <div className="p-4">
          <p className="text-xs font-semibold text-ink-muted">Total akun</p>
          <p className="mt-1 text-xl font-extrabold text-ink tabular-nums">
            {accounts.length}
          </p>
          <p className="mt-0.5 text-xs text-ink-secondary">
            {mentorCount} mentor, {menteeCount} mentee
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs font-semibold text-ink-muted">Sedang login</p>
          <p className="mt-1 text-xl font-extrabold text-primary tabular-nums">
            {onlineCount}
          </p>
          <p className="mt-0.5 text-xs text-ink-secondary">Sesi aktif tercatat</p>
        </div>
        <div className="p-4">
          <p className="text-xs font-semibold text-ink-muted">Total EduPoints</p>
          <p className="mt-1 text-xl font-extrabold text-primary tabular-nums">
            {totalCoins}
          </p>
          <p className="mt-0.5 text-xs text-ink-secondary">Akumulasi seluruh akun</p>
        </div>
        <div className="p-4">
          <p className="text-xs font-semibold text-ink-muted">Rata-rata koin</p>
          <p className="mt-1 text-xl font-extrabold text-ink tabular-nums">
            {accounts.length > 0 ? Math.round(totalCoins / accounts.length) : 0} pts
          </p>
          <p className="mt-0.5 text-xs text-ink-secondary">Per akun terdaftar</p>
        </div>
      </div>

      {/* Toolbar Filter & Pencarian */}
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter peran pengguna"
            className="inline-flex flex-wrap rounded-lg border border-line bg-canvas p-1"
          >
            {(["ALL", "Admin", "Mentor", "Mentee"] as const).map((r) => {
              const active = roleFilter === r;
              return (
                <button
                  key={r}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRoleFilter(r)}
                  className={`min-h-9 rounded-md px-3 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-primary text-white"
                      : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  {r === "ALL" ? "Semua peran" : r}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={onlyOnline}
            onClick={() => setOnlyOnline((v) => !v)}
            className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors ${
              onlyOnline
                ? "border-primary bg-primary-soft text-primary"
                : "border-line-strong bg-surface text-ink-secondary hover:bg-canvas hover:text-ink"
            }`}
          >
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-primary"
            />
            <span>Hanya sedang login ({onlineCount})</span>
          </button>
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
          />
          <label htmlFor="accounts-search" className="sr-only">
            Cari pengguna berdasarkan nama, email, atau kampus
          </label>
          <input
            id="accounts-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, email, kampus..."
            className="min-h-10 w-full rounded-lg border border-line-strong bg-surface py-2 pr-3 pl-9 text-sm text-ink placeholder:text-ink-muted focus-visible:border-primary"
          />
        </div>
      </div>

      {/* Tampilan Mobile: Daftar Kartu Terstruktur (bebas horizontal scroll) */}
      <div className="space-y-3 md:hidden">
        {filtered.map((acc) => (
          <article
            key={acc.id}
            className="rounded-xl border border-line bg-surface p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-extrabold text-primary">
                  {getInitials(acc.namaLengkap)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink">
                    {acc.namaLengkap}
                  </p>
                  <p className="truncate text-xs text-ink-muted">{acc.email}</p>
                </div>
              </div>
              {renderRoleBadge(acc.role, acc.statusMentor)}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs">
              <div>
                <p className="font-semibold text-ink">{acc.universitas}</p>
                <p className="text-ink-muted">
                  {acc.prodi} · {acc.domisili}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  acc.isLoggedIn
                    ? "border-primary-border bg-primary-soft text-primary"
                    : "border-line bg-canvas text-ink-muted"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${
                    acc.isLoggedIn ? "bg-primary" : "bg-ink-muted"
                  }`}
                />
                {acc.isLoggedIn ? "Aktif" : acc.lastActive}
              </span>
            </div>

            <div className="flex items-center justify-between border-t border-line pt-3">
              <span className="text-xs font-semibold text-ink-muted">
                Saldo EduPoints
              </span>
              {renderCoinControl(acc)}
            </div>
          </article>
        ))}
      </div>

      {/* Tampilan Desktop/Tablet: Tabel Data */}
      <div className="hidden overflow-hidden rounded-xl border border-line bg-surface md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-line bg-canvas">
                <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                  Pengguna
                </th>
                <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                  Status sesi
                </th>
                <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                  Peran
                </th>
                <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                  Kampus &amp; domisili
                </th>
                <th scope="col" className="px-5 py-3 text-xs font-semibold text-ink-muted">
                  EduPoints
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-sm">
              {filtered.map((acc) => (
                <tr key={acc.id} className="transition-colors hover:bg-canvas/70">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-extrabold text-primary">
                        {getInitials(acc.namaLengkap)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-bold text-ink">
                          {acc.namaLengkap}
                        </p>
                        <p className="truncate text-xs text-ink-muted">
                          {acc.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        acc.isLoggedIn
                          ? "border-primary-border bg-primary-soft text-primary"
                          : "border-line bg-canvas text-ink-muted"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`size-1.5 shrink-0 rounded-full ${
                          acc.isLoggedIn ? "bg-primary" : "bg-ink-muted"
                        }`}
                      />
                      {acc.isLoggedIn ? "Sedang login" : "Offline"}
                    </span>
                    <p className="mt-1 text-xs text-ink-muted">
                      {acc.lastActive}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    {renderRoleBadge(acc.role, acc.statusMentor)}
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="text-sm font-semibold text-ink">
                      {acc.universitas}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {acc.prodi} · {acc.domisili}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">{renderCoinControl(acc)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Empty State Bermakna */}
      {filtered.length === 0 && (
        <div className="rounded-xl border border-line bg-surface px-6 py-10 text-center">
          <p className="text-sm font-bold text-ink">
            {hasFilter
              ? "Tidak ada akun yang cocok dengan filter aktif"
              : "Belum ada akun pengguna terdaftar"}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            {hasFilter
              ? "Coba ubah kata kunci pencarian atau tampilkan kembali semua peran."
              : "Akun baru yang mendaftar lewat email atau Google akan langsung tampil di sini."}
          </p>
          {hasFilter && (
            <button
              type="button"
              onClick={() => {
                setRoleFilter("ALL");
                setOnlyOnline(false);
                setQuery("");
              }}
              className="mt-4 min-h-10 rounded-lg border border-line-strong bg-surface px-4 text-xs font-semibold text-ink transition-colors hover:bg-canvas"
            >
              Reset filter
            </button>
          )}
        </div>
      )}
    </div>
  );
}

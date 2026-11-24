"use client";

import React, { useMemo, useState } from "react";
import { Award, Check, Coins, Edit3, Search, ShieldCheck, UserCheck, Users, X } from "lucide-react";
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
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ONLINE">("ALL");
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [coinDraft, setCoinDraft] = useState<string>("0");
  const [savingId, setSavingId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (roleFilter !== "ALL" && acc.role.toLowerCase() !== roleFilter.toLowerCase()) return false;
      if (statusFilter === "ONLINE" && !acc.isLoggedIn) return false;
      if (!q) return true;
      return [acc.namaLengkap, acc.email, acc.universitas, acc.prodi, acc.role, acc.domisili]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [accounts, roleFilter, statusFilter, query]);

  const onlineCount = accounts.filter((a) => a.isLoggedIn).length;
  const mentorCount = accounts.filter((a) => a.role.toLowerCase() === "mentor").length;
  const menteeCount = accounts.filter((a) => a.role.toLowerCase() === "mentee").length;
  const totalCoins = accounts.reduce((sum, a) => sum + (a.totalPoin || 0), 0);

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

  const roleBadge = (role: string, statusMentor: string) => {
    const r = role.toLowerCase();
    if (r === "admin") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary-soft px-2.5 py-0.5 text-[11px] font-bold text-primary">
          <ShieldCheck className="size-3" />
          Admin
        </span>
      );
    }
    if (r === "mentor") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-success/25 bg-success-soft px-2.5 py-0.5 text-[11px] font-bold text-success">
          <UserCheck className="size-3" />
          Mentor
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas px-2.5 py-0.5 text-[11px] font-bold text-ink-secondary">
        <Users className="size-3" />
        Mentee{statusMentor === "PENDING" ? " (Calon Mentor)" : ""}
      </span>
    );
  };

  return (
    <section
      role="tabpanel"
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
          Daftar Akun Pengguna, Status Login &amp; Koin (EduPoints)
        </h2>
        <p className="text-sm text-ink-secondary">
          Pantau siapa saja yang terdaftar dan aktif login beserta perannya (Admin, Mentor, Mentee) serta saldo koin EduPoints setiap akun.
        </p>
      </div>

      {/* Ringkasan Akun & Koin */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-soft-card">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Total Akun Terdaftar</p>
          <p className="mt-1 text-2xl font-extrabold text-ink tabular-nums">{accounts.length}</p>
          <p className="mt-0.5 text-xs text-ink-muted">{mentorCount} Mentor · {menteeCount} Mentee</p>
        </div>
        <div className="rounded-2xl border border-success/25 bg-surface p-4 shadow-soft-card">
          <p className="text-[11px] font-bold uppercase tracking-wider text-success">Sedang Login / Aktif</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-extrabold text-ink tabular-nums">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-75" />
              <span className="relative inline-flex size-2.5 rounded-full bg-success" />
            </span>
            {onlineCount} Akun
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">Sesi pengguna aktif saat ini</p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-soft-card">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Total Koin (EduPoints)</p>
          <p className="mt-1 flex items-center gap-1.5 text-2xl font-extrabold text-warning-accent tabular-nums">
            <Award className="size-5" />
            {totalCoins}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">Akumulasi koin seluruh akun</p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-soft-card">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Rata-rata Koin / Akun</p>
          <p className="mt-1 text-2xl font-extrabold text-primary tabular-nums">
            {accounts.length > 0 ? Math.round(totalCoins / accounts.length) : 0} pts
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">Dapat disesuaikan langsung oleh Admin</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-soft-card sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["ALL", "Admin", "Mentor", "Mentee"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                roleFilter === r
                  ? "border-primary bg-primary text-white"
                  : "border-line bg-canvas text-ink-secondary hover:text-ink"
              }`}
            >
              {r === "ALL" ? "Semua Peran" : r}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === "ONLINE" ? "ALL" : "ONLINE")}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              statusFilter === "ONLINE"
                ? "border-success bg-success-soft text-success"
                : "border-line bg-canvas text-ink-secondary hover:text-ink"
            }`}
          >
            <span className="size-2 rounded-full bg-success" />
            <span>Hanya Sedang Login ({onlineCount})</span>
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, email, kampus..."
            className="w-full rounded-xl border border-line bg-canvas py-2 pl-9 pr-3 text-xs text-ink outline-none focus:border-primary focus:bg-surface"
          />
        </div>
      </div>

      {/* Tabel Akun & Koin */}
      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-soft-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line bg-canvas">
                {["Pengguna & Email", "Status Login", "Peran (Sebagai)", "Kampus & Domisili", "Koin (EduPoints)"].map(
                  (head) => (
                    <th
                      key={head}
                      className="px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-ink-muted"
                    >
                      {head}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-sm">
              {filtered.map((acc) => (
                <tr key={acc.id} className="transition hover:bg-canvas/70">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary-soft text-xs font-extrabold text-primary">
                        {getInitials(acc.namaLengkap)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-bold text-ink">{acc.namaLengkap}</p>
                        <p className="truncate text-xs text-ink-muted">{acc.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    {acc.isLoggedIn ? (
                      <div className="space-y-0.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success-tint px-2.5 py-0.5 text-[11px] font-bold text-success">
                          <span className="size-1.5 rounded-full bg-success" />
                          Sedang Login
                        </span>
                        <p className="text-[11px] text-ink-muted">{acc.lastActive}</p>
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                          <span className="size-1.5 rounded-full bg-ink-muted/50" />
                          Offline
                        </span>
                        <p className="text-[11px] text-ink-muted">{acc.lastActive}</p>
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3.5">{roleBadge(acc.role, acc.statusMentor)}</td>
                  <td className="px-5 py-3.5">
                    <p className="text-xs font-semibold text-ink">{acc.universitas}</p>
                    <p className="text-[11px] text-ink-muted">
                      {acc.prodi} · {acc.domisili}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    {editingId === acc.id ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          value={coinDraft}
                          onChange={(e) => setCoinDraft(e.target.value)}
                          className="w-20 rounded-lg border border-primary bg-surface px-2 py-1 text-xs font-bold text-ink outline-none"
                        />
                        <button
                          type="button"
                          disabled={savingId === acc.id}
                          onClick={() => commitEditCoin(acc.id)}
                          className="grid size-7 place-items-center rounded-lg bg-success text-white hover:bg-success/90"
                          title="Simpan koin"
                        >
                          <Check className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="grid size-7 place-items-center rounded-lg border border-line bg-canvas text-ink-muted hover:text-ink"
                          title="Batal"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-warning-soft bg-warning-tint px-3 py-1 text-xs font-extrabold text-warning-accent tabular-nums">
                          <Coins className="size-3.5" />
                          {acc.totalPoin} EduPoints
                        </span>
                        <button
                          type="button"
                          onClick={() => startEditCoin(acc)}
                          className="rounded-lg border border-line bg-surface p-1.5 text-ink-muted hover:border-primary hover:text-primary transition"
                          title="Ubah jumlah koin"
                        >
                          <Edit3 className="size-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-xs text-ink-muted">
                    Tidak ada akun yang cocok dengan filter pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

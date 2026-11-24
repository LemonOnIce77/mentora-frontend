"use client";

import React, { useMemo, useState } from "react";
import { Edit3, Layers, Plus, Search, Trash2, Users, X } from "lucide-react";

export interface ManagedSkillItem {
  id: number;
  namaSkill: string;
  kategori: string;
  deskripsi: string;
  usageCount: number;
}

type Props = {
  skills: ManagedSkillItem[];
  onCreateSkill: (payload: { namaSkill: string; kategori: string; deskripsi: string }) => Promise<void>;
  onUpdateSkill: (payload: { id: number; namaSkill: string; kategori: string; deskripsi: string }) => Promise<void>;
  onDeleteSkill: (id: number) => Promise<void>;
};

const CATEGORIES = ["Design", "Tech", "Data", "Communication", "Language", "Business", "General"];

export default function SkillsTab({
  skills,
  onCreateSkill,
  onUpdateSkill,
  onDeleteSkill,
}: Props) {
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [namaSkill, setNamaSkill] = useState("");
  const [kategori, setKategori] = useState("Tech");
  const [deskripsi, setDeskripsi] = useState("");
  const [saving, setSaving] = useState(false);

  const categoriesAvailable = useMemo(() => {
    const set = new Set<string>(CATEGORIES);
    skills.forEach((s) => {
      if (s.kategori) set.add(s.kategori);
    });
    return Array.from(set);
  }, [skills]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return skills.filter((s) => {
      if (catFilter !== "ALL" && s.kategori.toLowerCase() !== catFilter.toLowerCase()) return false;
      if (!q) return true;
      return [s.namaSkill, s.kategori, s.deskripsi].join(" ").toLowerCase().includes(q);
    });
  }, [skills, query, catFilter]);

  const resetForm = () => {
    setEditingId(null);
    setNamaSkill("");
    setKategori("Tech");
    setDeskripsi("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaSkill.trim()) return;
    setSaving(true);
    try {
      if (editingId) {
        await onUpdateSkill({
          id: editingId,
          namaSkill: namaSkill.trim(),
          kategori,
          deskripsi: deskripsi.trim() || `Keahlian ${namaSkill.trim()}`,
        });
      } else {
        await onCreateSkill({
          namaSkill: namaSkill.trim(),
          kategori,
          deskripsi: deskripsi.trim() || `Keahlian ${namaSkill.trim()}`,
        });
      }
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (item: ManagedSkillItem) => {
    setEditingId(item.id);
    setNamaSkill(item.namaSkill);
    setKategori(item.kategori || "General");
    setDeskripsi(item.deskripsi || "");
  };

  return (
    <section role="tabpanel" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
          Pengelolaan Master Skill Terdaftar
        </h2>
        <p className="text-sm text-ink-secondary">
          Lihat seluruh keahlian yang terdaftar di platform Mentora, tambahkan katalog skill baru, atau perbarui kategori dan deskripsinya.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form Tambah / Ubah Skill */}
        <form
          onSubmit={handleSubmit}
          className="h-fit rounded-2xl border border-line bg-surface p-5 shadow-soft-card lg:col-span-4 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="text-sm font-extrabold text-ink flex items-center gap-2">
              <Layers className="size-4 text-primary" />
              <span>{editingId ? "Edit Data Skill" : "Tambah Skill Baru"}</span>
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg p-1 text-ink-muted hover:bg-canvas hover:text-ink"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-ink-secondary">Nama Skill</label>
            <input
              type="text"
              value={namaSkill}
              onChange={(e) => setNamaSkill(e.target.value)}
              placeholder="mis. Mobile Development (Flutter)"
              required
              className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm text-ink outline-none focus:border-primary focus:bg-surface"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-ink-secondary">Kategori</label>
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm font-semibold text-ink outline-none focus:border-primary focus:bg-surface"
            >
              {categoriesAvailable.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-ink-secondary">Deskripsi Singkat</label>
            <textarea
              rows={3}
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              placeholder="Jelaskan cakupan materi atau praktik keahlian ini..."
              className="w-full resize-none rounded-xl border border-line bg-canvas px-3.5 py-2 text-xs text-ink outline-none focus:border-primary focus:bg-surface"
            />
          </div>

          <button
            type="submit"
            disabled={saving || !namaSkill.trim()}
            className="action-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shadow-xs transition disabled:opacity-60"
          >
            <Plus className="size-4" />
            <span>
              {saving
                ? "Menyimpan..."
                : editingId
                  ? "Simpan Perubahan Skill"
                  : "Daftarkan Skill Baru"}
            </span>
          </button>
        </form>

        {/* Daftar Skill Terdaftar */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-soft-card sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCatFilter("ALL")}
                className={`rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                  catFilter === "ALL"
                    ? "border-primary bg-primary text-white"
                    : "border-line bg-canvas text-ink-secondary hover:text-ink"
                }`}
              >
                Semua ({skills.length})
              </button>
              {categoriesAvailable.map((c) => {
                const count = skills.filter((s) => s.kategori.toLowerCase() === c.toLowerCase()).length;
                if (count === 0) return null;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCatFilter(c)}
                    className={`rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                      catFilter === c
                        ? "border-primary bg-primary text-white"
                        : "border-line bg-canvas text-ink-secondary hover:text-ink"
                    }`}
                  >
                    {c} ({count})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama skill..."
                className="w-full rounded-xl border border-line bg-canvas py-1.5 pl-8 pr-3 text-xs text-ink outline-none focus:border-primary focus:bg-surface"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-4 shadow-soft-card transition hover:border-primary/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-extrabold text-ink">{item.namaSkill}</h4>
                      <span className="mt-1 inline-block rounded-md border border-primary/20 bg-primary-soft px-2 py-0.5 text-[10px] font-bold text-primary">
                        {item.kategori}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-canvas border border-line px-2 py-0.5 text-[11px] font-semibold text-ink-muted">
                      <Users className="size-3" />
                      {item.usageCount} pengguna
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
                    {item.deskripsi || "Keahlian aktif dalam katalog Mentora."}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-end gap-2 border-t border-line/70 pt-3">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-bold text-ink-secondary hover:border-primary hover:text-primary"
                  >
                    <Edit3 className="size-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSkill(item.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-danger-soft bg-danger-tint px-2.5 py-1 text-xs font-bold text-danger hover:bg-danger-soft"
                  >
                    <Trash2 className="size-3" />
                    <span>Hapus</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
          {filtered.length === 0 && (
            <div className="rounded-2xl border border-line bg-surface p-10 text-center text-xs text-ink-muted">
              Tidak ada skill yang sesuai dengan pencarian.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

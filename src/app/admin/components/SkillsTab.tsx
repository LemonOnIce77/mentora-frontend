"use client";

import React, { useMemo, useState } from "react";
import { Edit3, Plus, Search, Trash2, X } from "lucide-react";

export interface ManagedSkillItem {
  id: number;
  namaSkill: string;
  kategori: string;
  deskripsi: string;
  usageCount: number;
}

type Props = {
  skills: ManagedSkillItem[];
  onCreateSkill: (payload: {
    namaSkill: string;
    kategori: string;
    deskripsi: string;
  }) => Promise<void>;
  onUpdateSkill: (payload: {
    id: number;
    namaSkill: string;
    kategori: string;
    deskripsi: string;
  }) => Promise<void>;
  onDeleteSkill: (id: number) => Promise<void>;
};

const CATEGORIES = [
  "Design",
  "Tech",
  "Data",
  "Communication",
  "Language",
  "Business",
  "General",
];

export default function SkillsTab({
  skills,
  onCreateSkill,
  onUpdateSkill,
  onDeleteSkill,
}: Props) {
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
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
      if (
        catFilter !== "ALL" &&
        s.kategori.toLowerCase() !== catFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return [s.namaSkill, s.kategori, s.deskripsi]
        .join(" ")
        .toLowerCase()
        .includes(q);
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
    setConfirmDeleteId(null);
    setNamaSkill(item.namaSkill);
    setKategori(item.kategori || "General");
    setDeskripsi(item.deskripsi || "");
  };

  const hasFilter = catFilter !== "ALL" || query.trim().length > 0;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[330px_minmax(0,1fr)]">
      {/* Panel Form Tambah / Ubah */}
      <form
        onSubmit={handleSubmit}
        className="h-fit rounded-xl border border-line bg-surface p-5 lg:sticky lg:top-20 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h2 className="text-base font-bold text-ink">
            {editingId ? "Edit master skill" : "Tambah skill baru"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              aria-label="Batal edit skill"
              className="grid size-8 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          )}
        </div>

        <div>
          <label
            htmlFor="skill-name-input"
            className="block text-xs font-semibold text-ink-secondary"
          >
            Nama skill
          </label>
          <input
            id="skill-name-input"
            type="text"
            value={namaSkill}
            onChange={(e) => setNamaSkill(e.target.value)}
            placeholder="Contoh: Mobile Development"
            required
            className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-400/80 bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus-visible:border-primary"
          />
        </div>

        <div>
          <label
            htmlFor="skill-category-select"
            className="block text-xs font-semibold text-ink-secondary"
          >
            Kategori
          </label>
          <select
            id="skill-category-select"
            value={kategori}
            onChange={(e) => setKategori(e.target.value)}
            className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-400/80 bg-surface px-3 text-sm font-medium text-ink focus-visible:border-primary"
          >
            {categoriesAvailable.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="skill-desc-input"
            className="block text-xs font-semibold text-ink-secondary"
          >
            Deskripsi singkat
          </label>
          <textarea
            id="skill-desc-input"
            rows={3}
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            placeholder="Ringkasan ruang lingkup materi keahlian..."
            className="mt-1.5 w-full resize-none rounded-lg border border-slate-400/80 bg-surface p-3 text-sm text-ink placeholder:text-ink-muted focus-visible:border-primary"
          />
        </div>

        <button
          type="submit"
          disabled={saving || !namaSkill.trim()}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-bold text-white transition-colors hover:bg-primary-accent disabled:opacity-60"
        >
          <Plus aria-hidden="true" className="size-4" />
          <span>
            {saving
              ? "Menyimpan..."
              : editingId
                ? "Simpan perubahan"
                : "Tambahkan ke katalog"}
          </span>
        </button>
      </form>

      {/* Katalog Skill Terdaftar */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <label htmlFor="skill-cat-filter" className="sr-only">
              Filter kategori skill
            </label>
            <select
              id="skill-cat-filter"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="min-h-10 rounded-lg border border-slate-400/80 bg-surface px-3 text-xs font-semibold text-ink focus-visible:border-primary"
            >
              <option value="ALL">Semua kategori ({skills.length})</option>
              {categoriesAvailable.map((c) => {
                const count = skills.filter(
                  (s) => s.kategori.toLowerCase() === c.toLowerCase(),
                ).length;
                if (count === 0) return null;
                return (
                  <option key={c} value={c}>
                    {c} ({count})
                  </option>
                );
              })}
            </select>
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
            />
            <label htmlFor="skill-search-input" className="sr-only">
              Cari master skill
            </label>
            <input
              id="skill-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama atau kategori skill..."
              className="min-h-10 w-full rounded-lg border border-slate-400/80 bg-surface py-2 pr-3 pl-9 text-sm text-ink placeholder:text-ink-muted focus-visible:border-primary"
            />
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          {filtered.length > 0 ? (
            <ul className="divide-y divide-line">
              {filtered.map((item) => {
                const confirming = confirmDeleteId === item.id;
                return (
                  <li
                    key={item.id}
                    className="flex flex-col gap-3 p-4 transition-colors hover:bg-canvas/50 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-bold text-ink">
                          {item.namaSkill}
                        </h2>
                        <span className="rounded-md border border-line bg-canvas px-2 py-0.5 text-xs font-semibold text-ink-secondary">
                          {item.kategori}
                        </span>
                        <span className="text-xs text-ink-muted tabular-nums">
                          {item.usageCount} pengguna
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                        {item.deskripsi || "Keahlian aktif dalam katalog Mentora."}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {confirming ? (
                        <>
                          <span className="text-xs font-semibold text-danger">
                            Hapus?
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteSkill(item.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-9 rounded-lg bg-danger px-3 text-xs font-bold text-white transition-colors hover:bg-danger-hover"
                          >
                            Ya, hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-9 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink-secondary transition-colors hover:bg-canvas"
                          >
                            Batal
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink-secondary transition-colors hover:border-primary hover:text-primary"
                          >
                            <Edit3 aria-hidden="true" className="size-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-danger-soft bg-danger-tint px-3 text-xs font-semibold text-danger transition-colors hover:bg-danger-soft"
                          >
                            <Trash2 aria-hidden="true" className="size-3.5" />
                            <span>Hapus</span>
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-bold text-ink">
                {hasFilter
                  ? "Tidak ada skill yang sesuai filter"
                  : "Katalog master skill masih kosong"}
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                {hasFilter
                  ? "Bersihkan pencarian atau pilih kategori lain."
                  : "Gunakan formulir di samping untuk menambahkan skill pertama ke katalog."}
              </p>
              {hasFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setCatFilter("ALL");
                    setQuery("");
                  }}
                  className="mt-4 min-h-10 rounded-lg border border-slate-400/80 bg-surface px-4 text-xs font-semibold text-ink transition-colors hover:bg-canvas"
                >
                  Reset filter
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

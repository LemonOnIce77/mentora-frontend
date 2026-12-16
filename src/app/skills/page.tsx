'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Layers, BookOpen, AlertCircle, Loader2, Save, Search, Send, Clock } from 'lucide-react';
import { X, Check, CheckCircle2, ArrowLeft } from '@/components/animated-icons';

const FALLBACK_SKILLS = [
  'UI/UX Design',
  'Figma',
  'Programming',
  'Web Development',
  'Data Analysis',
  'Machine Learning',
  'Graphic Design',
  'Public Speaking',
  'English',
  'Marketing',
  'Design Thinking',
  'Business Management',
];

const SKILL_CATEGORIES = [
  'Tech',
  'Design',
  'Data',
  'Business',
  'Communication',
  'Language',
  'General',
];

interface SkillRequestItem {
  id: number;
  namaSkill: string;
  kategori: string;
  targetType?: 'learn' | 'teach';
  alasan: string;
  status: string;
  adminNote?: string;
  createdAt: string;
}

export default function SkillManagementPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Skill states
  const [skillsToLearn, setSkillsToLearn] = useState<string[]>([]);
  const [skillsPossessed, setSkillsPossessed] = useState<string[]>([]);
  const [modeSesi, setModeSesi] = useState<'Online' | 'Offline' | 'Fleksibel'>('Online');
  const [isMentorAccount, setIsMentorAccount] = useState(false);

  // Search filter for official catalog
  const [learnSearch, setLearnSearch] = useState('');
  const [teachSearch, setTeachSearch] = useState('');
  const [catalogSkills, setCatalogSkills] = useState<string[]>(FALLBACK_SKILLS);

  // Propose new skill to Admin
  const [reqName, setReqName] = useState('');
  const [reqCategory, setReqCategory] = useState('Tech');
  const [reqTargetType, setReqTargetType] = useState<'learn' | 'teach'>('learn');
  const [reqReason, setReqReason] = useState('');
  const [reqSubmitting, setReqSubmitting] = useState(false);
  const [reqFeedback, setReqFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [myRequests, setMyRequests] = useState<SkillRequestItem[]>([]);

  const fetchUserSkills = async () => {
    try {
      const [authRes, profileSkillsRes, masterRes, reqRes] = await Promise.all([
        fetch('/api/auth/me', { cache: 'no-store' }),
        fetch('/api/profile/skills', { cache: 'no-store' }).catch(() => null),
        fetch('/api/skills', { cache: 'no-store' }).catch(() => null),
        fetch('/api/skills/request', { cache: 'no-store' }).catch(() => null),
      ]);

      if (!authRes.ok) {
        if (authRes.status === 401) {
          router.push('/auth');
          return;
        }
        throw new Error('Gagal memuat profil');
      }

      const data = await authRes.json();
      if (String(data?.user?.role || '').toUpperCase() === 'ADMIN') {
        router.replace('/admin');
        return;
      }

      const learnSet = new Set<string>();
      const teachSet = new Set<string>();

      if (data && data.user) {
        if (data.user.modeSesi) {
          setModeSesi(data.user.modeSesi);
        }
        setIsMentorAccount(
          String(data.user.role || '').toLowerCase() === 'mentor' ||
            data.user.statusMentor === 'APPROVED',
        );

        const rawList = Array.isArray(data.user.skills) ? data.user.skills : [];
        rawList.forEach((s: any) => {
          const name = String(
            s?.skill?.namaSkill || s?.skills?.nama_skill || s?.namaSkill || (typeof s === 'string' ? s : '')
          ).trim();
          if (!name) return;
          const tipe = String(s?.tipe || s?.type || 'LEARN').toUpperCase();
          if (tipe === 'TEACH') teachSet.add(name);
          else learnSet.add(name);
        });
      }

      if (profileSkillsRes && profileSkillsRes.ok) {
        try {
          const ps = await profileSkillsRes.json();
          if (ps?.success) {
            learnSet.clear();
            teachSet.clear();
            (ps.skillsToLearn || []).forEach((s: any) => {
              const name = String(s?.namaSkill || s?.nama_skill || (typeof s === 'string' ? s : '')).trim();
              if (name) learnSet.add(name);
            });
            (ps.skillsPossessed || []).forEach((s: any) => {
              const name = String(s?.namaSkill || s?.nama_skill || (typeof s === 'string' ? s : '')).trim();
              if (name) teachSet.add(name);
            });
          }
        } catch {
          // ignore
        }
      }

      if (masterRes && masterRes.ok) {
        try {
          const ms = await masterRes.json();
          const masterNames: string[] = Array.from(
            new Set(
              (ms?.skills || [])
                .map((s: any) => String(s?.namaSkill || s?.nama_skill || '').trim())
                .filter(Boolean)
            )
          );
          if (masterNames.length > 0) {
            setCatalogSkills(masterNames.sort((a, b) => a.localeCompare(b)));
          }
        } catch {
          // fallback
        }
      }

      if (reqRes && reqRes.ok) {
        try {
          const rq = await reqRes.json();
          setMyRequests(Array.isArray(rq?.requests) ? rq.requests : []);
        } catch {
          // ignore
        }
      }

      setSkillsToLearn(Array.from(learnSet));
      setSkillsPossessed(Array.from(teachSet));
    } catch {
      setErrorMsg('Gagal mengambil data keahlian pengguna.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchUserSkills();
  }, []);

  const filteredLearnCatalog = useMemo(() => {
    const q = learnSearch.trim().toLowerCase();
    return q ? catalogSkills.filter((sk) => sk.toLowerCase().includes(q)) : catalogSkills;
  }, [catalogSkills, learnSearch]);

  const filteredTeachCatalog = useMemo(() => {
    const q = teachSearch.trim().toLowerCase();
    return q ? catalogSkills.filter((sk) => sk.toLowerCase().includes(q)) : catalogSkills;
  }, [catalogSkills, teachSearch]);

  const addLearnSkill = (skill: string) => {
    const s = skill.trim();
    if (!s) return;
    if (!skillsToLearn.includes(s)) {
      setSkillsToLearn((prev) => [...prev, s]);
    }
  };

  const removeLearnSkill = (skill: string) => {
    setSkillsToLearn((prev) => prev.filter((item) => item !== skill));
  };

  const addTeachSkill = (skill: string) => {
    const s = skill.trim();
    if (!s) return;
    if (!skillsPossessed.includes(s)) {
      setSkillsPossessed((prev) => [...prev, s]);
    }
  };

  const removeTeachSkill = (skill: string) => {
    setSkillsPossessed((prev) => prev.filter((item) => item !== skill));
  };

  const handleSaveSkills = async () => {
    if (skillsToLearn.length === 0 && !(isMentorAccount && skillsPossessed.length > 0)) {
      setErrorMsg('Pilih minimal 1 skill yang ingin kamu pelajari.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch('/api/profile/onboarding/step2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skillsToLearn,
          skillsPossessed,
          modeSesi,
        }),
      });

      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        await fetchUserSkills();
        window.dispatchEvent(new Event('profile-updated'));
        router.refresh();
        setSuccessMsg('Data keahlian berhasil diperbarui dan tersimpan ke profil.');
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        setErrorMsg(d.message || 'Gagal menyimpan perubahan.');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch {
      setErrorMsg('Terjadi kendala koneksi server.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  const handleProposeSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = reqName.trim();
    if (!clean) return;

    setReqSubmitting(true);
    setReqFeedback(null);

    try {
      const res = await fetch('/api/skills/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          namaSkill: clean,
          kategori: reqCategory,
          targetType: reqTargetType,
          alasan: reqReason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReqFeedback({ type: 'error', text: data.message || 'Gagal mengirim usulan skill.' });
        return;
      }
      setReqFeedback({
        type: 'success',
        text: data.message || `Usulan "${clean}" terkirim untuk ditinjau Admin.`,
      });
      if (data.request) {
        setMyRequests((prev) => [data.request, ...prev]);
      }
      setReqName('');
      setReqReason('');
    } catch {
      setReqFeedback({ type: 'error', text: 'Kendala jaringan saat mengirim usulan skill.' });
    } finally {
      setReqSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-3 text-ink-muted">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm font-semibold">Memuat katalog keahlian Mentora...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <Navbar />

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1">
        <div className="mb-6">
          <Link
            href="/dashboard?tab=skills"
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-bold text-ink shadow-2xs transition hover:border-primary hover:text-primary hover:bg-primary-soft/30 active:scale-[0.98]"
          >
            <ArrowLeft className="w-4 h-4 text-primary" />
            <span>Kembali ke Keahlian Saya</span>
          </Link>
        </div>

        {/* Header Title Card */}
        <div className="bg-surface rounded-3xl p-6 sm:p-8 border border-line shadow-soft-card mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-tint border border-primary-border text-primary text-xs font-bold uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5" />
              <span>KATALOG SKILL RESMI ({catalogSkills.length})</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
              Keahlian &amp; Minat Belajar
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted max-w-2xl leading-relaxed">
              Pilih keahlian dari katalog terkurasi Mentora agar pencocokan mentor dan partner belajar tetap rapi, relevan, dan akurat.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSaveSkills}
            disabled={saving}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl action-primary text-xs font-bold shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-60 whitespace-nowrap"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Simpan Perubahan Skill</span>
          </button>
        </div>

        {successMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-success-tint border border-success-soft text-success text-xs font-semibold flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-success" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-danger-tint border border-danger-soft text-danger text-xs font-semibold flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-danger" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 2-Columns Grid: LEARN vs TEACH */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Card 1: Skill Ingin Dipelajari */}
          <div className="bg-surface rounded-3xl p-6 sm:p-7 border border-line shadow-soft-card flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-line mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-canvas text-primary border border-line flex items-center justify-center">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-ink">Skill yang Ingin Dipelajari</h2>
                    <p className="text-[11px] text-ink-muted">Target belajar kamu saat ini</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-canvas text-primary border border-line text-xs font-bold">
                  {skillsToLearn.length} Dipilih
                </span>
              </div>

              <div className="min-h-[92px] p-4 rounded-2xl bg-canvas border border-line mb-5">
                {skillsToLearn.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {skillsToLearn.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface text-ink border border-line text-xs font-semibold shadow-xs"
                      >
                        <span>{skill}</span>
                        <button
                          type="button"
                          onClick={() => removeLearnSkill(skill)}
                          className="hover:text-danger transition p-0.5 rounded-full hover:bg-danger-tint"
                          title="Hapus skill"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-ink-muted italic py-4">
                    Belum ada skill yang dipilih. Pilih dari katalog resmi di bawah.
                  </div>
                )}
              </div>

              {/* Search Official Catalog */}
              <div className="mb-3">
                <label className="sr-only" htmlFor="search-learn-skill">
                  Cari skill di katalog
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-muted" />
                  <input
                    id="search-learn-skill"
                    type="search"
                    value={learnSearch}
                    onChange={(e) => setLearnSearch(e.target.value)}
                    placeholder="Cari skill di katalog resmi Mentora..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-line bg-canvas text-xs text-ink focus:bg-surface focus:ring-2 focus:ring-primary-accent/20 focus:border-primary outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider block mb-2">
                  Katalog Resmi ({filteredLearnCatalog.length}):
                </span>
                <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1">
                  {filteredLearnCatalog.length > 0 ? (
                    filteredLearnCatalog.map((sk) => {
                      const isSelected = skillsToLearn.includes(sk);
                      return (
                        <button
                          key={sk}
                          type="button"
                          onClick={() => (isSelected ? removeLearnSkill(sk) : addLearnSkill(sk))}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition border flex items-center gap-1 ${
                            isSelected
                              ? 'bg-primary-tint text-primary border-primary'
                              : 'bg-surface text-ink-secondary border-line hover:border-ink-muted'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          <span>{sk}</span>
                        </button>
                      );
                    })
                  ) : (
                    <p className="text-xs text-ink-muted py-2">
                      Tidak ditemukan di katalog. Kamu bisa mengusulkannya ke Admin di bagian bawah.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Skill yang Sudah Dikuasai */}
          <div className="bg-surface rounded-3xl p-6 sm:p-7 border border-line shadow-soft-card flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-line mb-5">
                <div className="flex items-center gap-2.5">
                  <div>
                    <h2 className="text-base font-bold text-ink">Skill yang Sudah Dimiliki</h2>
                    <p className="text-[11px] text-ink-muted">Keahlian yang dikuasai &amp; dapat diajarkan</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-canvas text-ink-secondary border border-line text-xs font-bold">
                  {skillsPossessed.length} Dikuasai
                </span>
              </div>

              <div className="min-h-[92px] p-4 rounded-2xl bg-canvas border border-line mb-5">
                {skillsPossessed.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {skillsPossessed.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface text-ink-secondary border border-line text-xs font-semibold shadow-xs"
                      >
                        <span>{skill}</span>
                        <button
                          type="button"
                          onClick={() => removeTeachSkill(skill)}
                          className="hover:text-danger transition p-0.5 rounded-full hover:bg-danger-tint"
                          title="Hapus skill"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-ink-muted italic py-4">
                    Belum ada keahlian yang dipilih. Pilih dari katalog resmi di bawah.
                  </div>
                )}
              </div>

              <div className="mb-3">
                <label className="sr-only" htmlFor="search-teach-skill">
                  Cari skill yang dikuasai di katalog
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-muted" />
                  <input
                    id="search-teach-skill"
                    type="search"
                    value={teachSearch}
                    onChange={(e) => setTeachSearch(e.target.value)}
                    placeholder="Cari skill yang dikuasai di katalog resmi..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-line bg-canvas text-xs text-ink focus:bg-surface focus:ring-2 focus:ring-primary-accent/20 focus:border-primary outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider block mb-2">
                  Katalog Resmi ({filteredTeachCatalog.length}):
                </span>
                <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1">
                  {filteredTeachCatalog.length > 0 ? (
                    filteredTeachCatalog.map((sk) => {
                      const isSelected = skillsPossessed.includes(sk);
                      return (
                        <button
                          key={sk}
                          type="button"
                          onClick={() => (isSelected ? removeTeachSkill(sk) : addTeachSkill(sk))}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition border flex items-center gap-1 ${
                            isSelected
                              ? 'bg-primary-tint text-primary border-primary'
                              : 'bg-surface text-ink-secondary border-line hover:border-subtle'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          <span>{sk}</span>
                        </button>
                      );
                    })
                  ) : (
                    <p className="text-xs text-ink-muted py-2">
                      Tidak ditemukan di katalog. Kamu bisa mengusulkannya ke Admin di bawah.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Usulkan Skill Baru ke Admin */}
        <section className="bg-surface rounded-3xl p-6 sm:p-7 border border-line shadow-soft-card mb-8 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-ink">
                Skill yang Kamu Cari Belum Ada? Usulkan ke Admin
              </h2>
              <p className="text-xs text-ink-muted mt-0.5 max-w-2xl">
                Pilih apakah skill ini ingin kamu pelajari atau sudah kamu kuasai. Begitu disetujui Admin, skill langsung masuk katalog resmi <strong>dan otomatis terpasang ke profilmu</strong> tanpa perlu menambahkan ulang.
              </p>
            </div>
          </div>

          {reqFeedback && (
            <div
              className={`rounded-xl px-4 py-3 text-xs font-semibold border ${
                reqFeedback.type === 'success'
                  ? 'bg-success-tint border-success-soft text-success'
                  : 'bg-danger-tint border-danger-soft text-danger'
              }`}
            >
              {reqFeedback.text}
            </div>
          )}

          <form onSubmit={handleProposeSkill} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <input
              type="text"
              value={reqName}
              onChange={(e) => setReqName(e.target.value)}
              placeholder="Nama skill (mis. Flutter, Blender 3D, Copywriting)"
              required
              minLength={2}
              maxLength={60}
              className="sm:col-span-4 px-3.5 py-2.5 rounded-xl border border-line bg-canvas text-xs text-ink focus:bg-surface focus:border-primary outline-none"
            />
            <select
              aria-label="Penempatan skill di profil"
              value={reqTargetType}
              onChange={(e) => setReqTargetType(e.target.value as 'learn' | 'teach')}
              className="sm:col-span-3 px-3 py-2.5 rounded-xl border border-line bg-canvas text-xs font-semibold text-ink focus:bg-surface focus:border-primary outline-none"
            >
              <option value="learn">Untuk: Ingin Dipelajari</option>
              <option value="teach">Untuk: Sudah Dimiliki</option>
            </select>
            <select
              aria-label="Kategori skill yang diusulkan"
              value={reqCategory}
              onChange={(e) => setReqCategory(e.target.value)}
              className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-line bg-canvas text-xs font-semibold text-ink focus:bg-surface focus:border-primary outline-none"
            >
              {SKILL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={reqReason}
              onChange={(e) => setReqReason(e.target.value)}
              placeholder="Catatan singkat (opsional)"
              maxLength={140}
              className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-line bg-canvas text-xs text-ink focus:bg-surface focus:border-primary outline-none"
            />
            <button
              type="submit"
              disabled={reqSubmitting || !reqName.trim()}
              className="sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl action-primary text-xs font-bold disabled:opacity-60 transition"
            >
              {reqSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span className="sm:hidden">Usulkan</span>
            </button>
          </form>

          {myRequests.length > 0 && (
            <div className="pt-3 border-t border-line space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Status Usulan Skill Kamu
              </p>
              <div className="flex flex-wrap gap-2">
                {myRequests.slice(0, 10).map((r) => (
                  <span
                    key={r.id}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                      r.status === 'APPROVED'
                        ? 'border-primary-border bg-primary-soft text-primary'
                        : r.status === 'REJECTED'
                          ? 'border-danger-soft bg-danger-tint text-danger'
                          : 'border-line bg-canvas text-ink-secondary'
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    <span>{r.namaSkill}</span>
                    <span className="text-[10px] opacity-80">
                      · {r.targetType === 'teach' ? 'Dimiliki' : 'Dipelajari'}
                    </span>
                    <span className="opacity-75">
                      ({r.status === 'APPROVED' ? 'Disetujui & Terpasang' : r.status === 'REJECTED' ? 'Ditolak' : 'Menunggu Admin'})
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Preferensi Pelaksanaan Sesi */}
        <div className="bg-surface rounded-3xl p-6 sm:p-7 border border-line shadow-soft-card flex flex-col sm:flex-row items-center justify-between gap-6 mb-8">
          <div>
            <h3 className="text-base font-bold text-ink">Preferensi Pelaksanaan Sesi Belajar</h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Pilih kenyamanan metode belajar kamu dengan teman sejawat.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 w-full sm:w-auto">
            {(['Online', 'Offline', 'Fleksibel'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setModeSesi(mode)}
                className={`py-2 px-5 rounded-xl text-xs font-bold transition-all text-center border ${
                  modeSesi === mode
                    ? 'border-primary bg-primary-tint text-primary shadow-xs'
                    : 'border-line bg-surface text-ink-secondary hover:bg-canvas'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="flex items-center justify-between pt-2">
          <Link
            href="/dashboard?tab=skills"
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-5 py-2.5 text-xs font-bold text-ink-secondary shadow-2xs transition hover:border-primary hover:text-primary active:scale-[0.98]"
          >
            <ArrowLeft className="w-4 h-4 text-primary" />
            <span>Batal &amp; Kembali</span>
          </Link>

          <button
            type="button"
            onClick={handleSaveSkills}
            disabled={saving}
            className="px-7 py-3 rounded-2xl action-primary text-xs font-bold shadow-xs transition flex items-center gap-2 disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Simpan Perubahan Skill</span>
          </button>
        </div>
      </main>

      <Footer workspace />
    </div>
  );
}

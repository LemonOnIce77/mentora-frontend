'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import {
  AlertCircle,
  Loader2,
  MessageSquareText,
  Star,
} from 'lucide-react';
import { ArrowLeft, Send } from '@/components/animated-icons';

import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useSession } from '@/components/SessionProvider';
import SearchableCombobox from '@/components/SearchableCombobox';
import {
  PRODI_OPTIONS,
  UNIVERSITY_OPTIONS,
  type ComboboxOption,
} from '@/lib/academic-options';

export default function TulisUlasanPage() {
  const router = useRouter();
  const { profile } = useSession();

  const [nama, setNama] = useState('');
  const [peran, setPeran] = useState<'Mentee' | 'Mentor'>('Mentee');
  const [kampus, setKampus] = useState('');
  const [prodi, setProdi] = useState('');
  const [rating, setRating] = useState(0);

  const [namaMentor, setNamaMentor] = useState('');
  const [topik, setTopik] = useState('');
  const [ulasan, setUlasan] = useState('');
  const [manfaat, setManfaat] = useState('');

  const [mentorOptions, setMentorOptions] = useState<ComboboxOption[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!profile) return;

    const sessionName = profile.namaLengkap || profile.namaPanggilan || '';
    if (sessionName) {
      setNama((prev) => prev || sessionName);
    }
    if (profile.role === 'Mentor' || profile.statusMentor === 'APPROVED') {
      setPeran('Mentor');
    }

    let active = true;
    fetch('/api/profile', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.profile) return;
        const p = data.profile;
        if (p.universitas) setKampus((prev) => prev || p.universitas);
        if (p.prodi) setProdi((prev) => prev || p.prodi);
      })
      .catch(() => {
        // Optional prefill only
      });

    return () => {
      active = false;
    };
  }, [profile]);

  useEffect(() => {
    let active = true;
    fetch('/api/mentor/list', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !Array.isArray(data?.mentors)) return;
        const seen = new Set<string>();
        const opts: ComboboxOption[] = [];
        for (const m of data.mentors) {
          const fullName = String(m?.namaLengkap || '').trim();
          if (!fullName) continue;
          const key = fullName.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          const subtitle = [m.prodi, m.universitas]
            .filter((v: unknown) => typeof v === 'string' && v.trim() && v !== '-')
            .join(' · ');
          opts.push({
            value: fullName,
            subtitle: subtitle || undefined,
          });
        }
        setMentorOptions(opts);
      })
      .catch(() => {
        // Mentor autocomplete is best-effort; user can still type freely
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg('');

    const cleanNama = nama.trim();
    const cleanMentor = namaMentor.trim();
    const cleanTopik = topik.trim();
    const cleanUlasan = ulasan.trim();

    if (cleanNama.length < 2) {
      setErrorMsg('Nama lengkap minimal 2 karakter.');
      return;
    }
    if (cleanMentor.length < 2) {
      setErrorMsg('Silakan pilih atau ketik nama mentor.');
      return;
    }
    if (cleanTopik.length < 2) {
      setErrorMsg('Silakan isi topik sesi mentoring.');
      return;
    }
    if (rating === 0) {
      setErrorMsg('Silakan pilih rating bintang terlebih dahulu.');
      return;
    }
    if (cleanUlasan.length < 10) {
      setErrorMsg('Ulasan pengalaman minimal 10 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/testimonials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama: cleanNama,
          peran,
          kampus: kampus.trim(),
          prodi: prodi.trim(),
          namaMentor: cleanMentor,
          topik: cleanTopik,
          rating,
          ulasan: cleanUlasan,
          manfaat: manfaat.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(
          data.message || 'Gagal mengirim ulasan. Silakan coba lagi.',
        );
        return;
      }

      router.push('/testimoni?terkirim=1');
    } catch {
      setErrorMsg('Terjadi kesalahan koneksi. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <Navbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          {/* KEMBALI */}
          <Link
            href="/testimoni"
            className="inline-flex items-center gap-2 text-sm font-semibold text-ink-muted hover:text-primary transition mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Testimoni
          </Link>

          {/* FORM CARD */}
          <div className="bg-surface rounded-3xl border border-line shadow-soft-card">
            {/* HEADER */}
            <div className="p-6 sm:p-8 border-b border-line">
              <div className="w-12 h-12 rounded-2xl bg-primary-tint text-primary flex items-center justify-center mb-5">
                <MessageSquareText className="w-6 h-6" />
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
                Tulis Ulasan
              </h1>

              <p className="text-sm text-ink-muted mt-2 leading-relaxed">
                Bagikan pengalamanmu selama mengikuti sesi mentoring bersama
                Mentora.
              </p>
            </div>

            {/* FORM */}
            <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
              {/* IDENTITAS PENULIS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label
                    htmlFor="testimoni-nama"
                    className="block text-sm font-bold text-ink"
                  >
                    Nama Kamu <span className="text-danger">*</span>
                  </label>
                  <input
                    id="testimoni-nama"
                    type="text"
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Masukkan nama lengkap"
                    required
                    className="w-full px-4 py-3 rounded-xl border border-line bg-surface text-sm text-ink placeholder:text-ink-muted outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft transition"
                  />
                </div>

                <div className="space-y-2">
                  <span className="block text-sm font-bold text-ink">
                    Peran <span className="text-danger">*</span>
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Mentee', 'Mentor'] as const).map((roleOption) => {
                      const active = peran === roleOption;
                      return (
                        <button
                          key={roleOption}
                          type="button"
                          onClick={() => setPeran(roleOption)}
                          aria-pressed={active}
                          className={`px-3.5 py-3 rounded-xl border text-sm font-semibold transition ${
                            active
                              ? 'border-primary bg-primary-soft text-primary'
                              : 'border-line bg-surface text-ink-secondary hover:bg-canvas hover:text-ink'
                          }`}
                        >
                          {roleOption}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="testimoni-kampus"
                    className="block text-sm font-bold text-ink"
                  >
                    Universitas / Kampus{' '}
                    <span className="text-ink-muted font-normal">(Opsional)</span>
                  </label>
                  <SearchableCombobox
                    id="testimoni-kampus"
                    value={kampus}
                    onChange={setKampus}
                    options={UNIVERSITY_OPTIONS}
                    placeholder="Pilih atau ketik universitas..."
                    inputClassName="w-full px-4 py-3 rounded-xl border border-line bg-surface text-sm text-ink placeholder:text-ink-muted outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft transition"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="testimoni-prodi"
                    className="block text-sm font-bold text-ink"
                  >
                    Program Studi{' '}
                    <span className="text-ink-muted font-normal">(Opsional)</span>
                  </label>
                  <SearchableCombobox
                    id="testimoni-prodi"
                    value={prodi}
                    onChange={setProdi}
                    options={PRODI_OPTIONS}
                    placeholder="Pilih atau ketik program studi..."
                    inputClassName="w-full px-4 py-3 rounded-xl border border-line bg-surface text-sm text-ink placeholder:text-ink-muted outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft transition"
                  />
                </div>
              </div>

              {/* NAMA MENTOR */}
              <div className="space-y-2">
                <label
                  htmlFor="testimoni-mentor"
                  className="block text-sm font-bold text-ink"
                >
                  Nama Mentor <span className="text-danger">*</span>
                </label>
                <SearchableCombobox
                  id="testimoni-mentor"
                  value={namaMentor}
                  onChange={setNamaMentor}
                  options={mentorOptions}
                  placeholder="Pilih atau ketik nama mentor"
                  required
                  emptyHint="Nama mentor belum ada di daftar — langsung ketik manual saja."
                  inputClassName="w-full px-4 py-3.5 rounded-xl border border-line bg-surface text-sm text-ink placeholder:text-ink-muted outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft transition"
                />
              </div>

              {/* TOPIK SESI */}
              <div className="space-y-2">
                <label
                  htmlFor="testimoni-topik"
                  className="block text-sm font-bold text-ink"
                >
                  Topik Sesi Mentoring <span className="text-danger">*</span>
                </label>
                <input
                  id="testimoni-topik"
                  type="text"
                  value={topik}
                  onChange={(e) => setTopik(e.target.value)}
                  placeholder="Contoh: UI/UX Design, Laravel, Python"
                  required
                  className="w-full px-4 py-3.5 rounded-xl border border-line bg-surface text-sm text-ink placeholder:text-ink-muted outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft transition"
                />
              </div>

              {/* RATING */}
              <div className="space-y-3">
                <span className="block text-sm font-bold text-ink">
                  Bagaimana pengalamanmu? <span className="text-danger">*</span>
                </span>
                <p className="text-xs text-ink-muted">
                  Berikan penilaian dari 1 sampai 5 bintang.
                </p>

                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Berikan ${star} bintang`}
                      aria-pressed={rating === star}
                      className="p-1 hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`w-9 h-9 transition-colors ${
                          star <= rating
                            ? 'fill-primary text-primary'
                            : 'text-line hover:text-primary-border'
                        }`}
                      />
                    </button>
                  ))}
                </div>

                <p
                  className={`text-xs font-semibold ${
                    rating === 0 ? 'text-ink-muted' : 'text-primary'
                  }`}
                >
                  {rating === 0
                    ? 'Belum ada rating dipilih'
                    : `${rating} dari 5 bintang`}
                </p>
              </div>

              {/* ULASAN */}
              <div className="space-y-2">
                <label
                  htmlFor="testimoni-ulasan"
                  className="block text-sm font-bold text-ink"
                >
                  Ceritakan Pengalamanmu <span className="text-danger">*</span>
                </label>
                <textarea
                  id="testimoni-ulasan"
                  value={ulasan}
                  onChange={(e) => setUlasan(e.target.value)}
                  placeholder="Ceritakan bagaimana pengalamanmu selama mengikuti sesi mentoring..."
                  required
                  minLength={10}
                  rows={5}
                  className="w-full px-4 py-3.5 rounded-xl border border-line bg-surface text-sm text-ink placeholder:text-ink-muted outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft transition resize-none"
                />
                <p className="text-[11px] text-ink-muted">Minimal 10 karakter.</p>
              </div>

              {/* MANFAAT */}
              <div className="space-y-2">
                <label
                  htmlFor="testimoni-manfaat"
                  className="block text-sm font-bold text-ink"
                >
                  Apa Manfaat yang Kamu Dapatkan?
                  <span className="text-ink-muted font-normal"> (Opsional)</span>
                </label>
                <textarea
                  id="testimoni-manfaat"
                  value={manfaat}
                  onChange={(e) => setManfaat(e.target.value)}
                  placeholder="Contoh: Lebih memahami materi, menyelesaikan tugas, atau memperoleh skill baru..."
                  rows={3}
                  className="w-full px-4 py-3.5 rounded-xl border border-line bg-surface text-sm text-ink placeholder:text-ink-muted outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft transition resize-none"
                />
              </div>

              {/* ERROR MESSAGE */}
              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-4 rounded-xl bg-danger-tint border border-danger-soft text-sm text-danger leading-relaxed"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* BUTTON */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 px-6 py-4 rounded-xl action-primary text-sm font-bold shadow-sm transition disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Mengirim Ulasan...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Kirim Ulasan</span>
                  </>
                )}
              </button>

              <p className="text-center text-[11px] text-ink-muted">
                Pastikan ulasan yang kamu berikan sesuai dengan pengalaman
                selama sesi mentoring.
              </p>
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

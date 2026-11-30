"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Sparkles,
  Camera,
  ArrowRight,
  ArrowLeft,
  Check,
  CheckCircle2,
  Info,
  Lightbulb,
  Upload,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { SKILL_CATALOG, type SkillPreset } from "@/lib/skill-catalog";

type SkillPickerProps = {
  title: string;
  description: string;
  selected: string[];
  presets: SkillPreset[];
  onToggle: (skill: string) => void;
  tone: "blue" | "emerald";
};

function SkillPicker({ title, description, selected, presets, onToggle, tone }: SkillPickerProps) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const results = presets.filter((preset) => {
    if (!normalizedQuery) return true;
    return `${preset.namaSkill} ${preset.kategori} ${preset.deskripsi ?? ""}`
      .toLocaleLowerCase()
      .includes(normalizedQuery);
  }).slice(0, normalizedQuery ? 30 : 80);
  const accent = tone === "blue"
    ? { selected: "border-blue-500 bg-blue-50 text-[#2563EB]", icon: "text-[#2563EB]" }
    : { selected: "border-emerald-500 bg-emerald-50 text-emerald-700", icon: "text-emerald-600" };

  return (
    <section className="bg-white rounded-3xl p-7 border border-slate-200/80 shadow-sm space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-400 mt-0.5">{description}</p>
        </div>
        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
          {selected.length} dipilih
        </span>
      </div>

      <label className="relative block">
        <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari preset skill, misalnya Python atau desain..."
          className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100"
        />
      </label>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2" aria-label="Skill yang dipilih">
          {selected.map((skill) => (
            <span key={skill} className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold ${accent.selected}`}>
              {skill}
              <button type="button" onClick={() => onToggle(skill)} aria-label={`Hapus ${skill}`} className="rounded-full p-0.5 hover:bg-black/5">
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="max-h-72 overflow-y-auto rounded-2xl border border-slate-100 bg-slate-50/70 p-2">
        {results.length > 0 ? (
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {results.map((preset) => {
              const isSelected = selected.some((item) => item.toLocaleLowerCase() === preset.namaSkill.toLocaleLowerCase());
              return (
                <button
                  key={preset.namaSkill}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onToggle(preset.namaSkill)}
                  className={`flex min-h-12 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition ${isSelected ? accent.selected : "border-transparent bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"}`}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold">{preset.namaSkill}</span>
                    <span className="mt-0.5 block text-[10px] text-slate-400">{preset.kategori}</span>
                  </span>
                  {isSelected && <Check className={`h-4 w-4 shrink-0 stroke-[3] ${accent.icon}`} />}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="px-3 py-8 text-center text-xs text-slate-500">Preset skill tidak ditemukan. Coba kata kunci lain.</p>
        )}
      </div>
      <p className="text-[11px] text-slate-400">Pilih dari daftar preset agar skill dapat dicocokkan dengan pengguna lain.</p>
    </section>
  );
}

export default function OnboardingPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  // Step 1: Data Diri State
  // Nama lengkap dapat diambil dari data registrasi; data profil lainnya diisi pengguna.
  const [namaLengkap, setNamaLengkap] = useState("");
  const [namaPanggilan, setNamaPanggilan] = useState("");
  const [universitas, setUniversitas] = useState("");
  const [prodi, setProdi] = useState("");
  const [semester, setSemester] = useState("");
  const [domisili, setDomisili] = useState("");
  const [tglLahir, setTglLahir] = useState("");
  const [bio, setBio] = useState("");
  const [fotoProfil, setFotoProfil] = useState<string>("");

  // Step 2: Minat & Skill State
  // Pengguna memilih sendiri skill yang ingin dipelajari dan yang sudah dikuasai.
  const [skillsToLearn, setSkillsToLearn] = useState<string[]>([]);
  const [skillsPossessed, setSkillsPossessed] = useState<string[]>([]);
  const [skillCatalog, setSkillCatalog] = useState<SkillPreset[]>(SKILL_CATALOG);
  const [modeSesi, setModeSesi] = useState<"Online" | "Offline" | "Fleksibel">(
    "Fleksibel",
  );

  useEffect(() => {
    let active = true;
    fetch("/api/skills")
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!active || !Array.isArray(data?.skills)) return;
        const presets = data.skills
          .map((skill: any) => ({
            namaSkill: String(skill.namaSkill ?? skill.nama_skill ?? "").trim(),
            kategori: String(skill.kategori ?? "Lainnya"),
            deskripsi: skill.deskripsi ? String(skill.deskripsi) : undefined,
          }))
          .filter((skill: SkillPreset) => skill.namaSkill);
        if (presets.length) setSkillCatalog(presets);
      })
      .catch((error) => console.error("Gagal memuat katalog skill:", error));

    return () => { active = false; };
  }, []);

  // Fetch current user if logged in

  useEffect(() => {
    let active = true;

    const loadUserData = async () => {
      try {
        // Ambil profil terbaru dari database
        const res = await fetch("/api/profile");

        if (res.status === 401) {
          router.push("/auth");
          return;
        }

        if (!res.ok) {
          throw new Error("Gagal mengambil profil");
        }

        const data = await res.json();
        const user = data.profile;

        if (!active || !user) return;

        setNamaLengkap(user.namaLengkap ?? "");
        setNamaPanggilan(user.namaPanggilan ?? "");
        setUniversitas(user.universitas ?? "");
        setProdi(user.prodi ?? "");
        setSemester(user.semester ?? "");
        setDomisili(user.domisili ?? "");
        setTglLahir(user.tglLahir ?? "");
        setBio(user.bio ?? "");
        setFotoProfil(user.fotoProfil ?? "");

        if (user.modeSesi) {
          setModeSesi(user.modeSesi);
        }

        // Ambil skill pengguna
        const skillRes = await fetch("/api/profile/skills");

        if (skillRes.ok) {
          const skillData = await skillRes.json();

          if (!active) return;

          setSkillsToLearn(
            (skillData.skillsToLearn ?? []).map(
              (skill: any) => skill.namaSkill,
            ),
          );

          setSkillsPossessed(
            (skillData.skillsPossessed ?? []).map(
              (skill: any) => skill.namaSkill,
            ),
          );
        }
      } catch (error) {
        console.error("Gagal memuat data onboarding:", error);
      } finally {
        if (active) setInitialLoading(false);
      }
    };

    loadUserData();

    return () => {
      active = false;
    };
  }, [router]);

  // Handle Photo Upload simulated / FileReader
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("Ukuran foto maksimal 2MB");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFotoProfil(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/profile/onboarding/step1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          namaLengkap,
          namaPanggilan,
          universitas,
          prodi,
          semester,
          domisili,
          tglLahir,
          bio,
          fotoProfil,
        }),
      });
      if (res.ok) {
        setCurrentStep(2);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        alert("Gagal menyimpan profil.");
      }
    } catch (err) {
      alert("Terjadi kesalahan pada server.");
    } finally {
      setLoading(false);
    }
  };

  const toggleSkill = (setter: React.Dispatch<React.SetStateAction<string[]>>) => (skill: string) => {
    setter((current) => {
      const exists = current.some((item) => item.toLocaleLowerCase() === skill.toLocaleLowerCase());
      return exists
        ? current.filter((item) => item.toLocaleLowerCase() !== skill.toLocaleLowerCase())
        : [...current, skill];
    });
  };

  const handleFinalSubmit = async () => {
    if (skillsToLearn.length === 0 || skillsPossessed.length === 0) {
      alert("Pilih minimal 1 skill yang ingin dipelajari dan 1 skill yang sudah kamu kuasai.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/profile/onboarding/step2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skillsToLearn,
          skillsPossessed,
          modeSesi,
        }),
      });

      if (res.ok) {
        router.push("/dashboard");
      } else {
        alert("Gagal menyelesaikan onboarding.");
      }
    } catch (err) {
      alert("Terjadi kesalahan pada server.");
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFB]">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <Loader2 className="w-8 h-8 animate-spin text-[#2563EB]" />
          <p className="text-sm font-semibold">Memuat profil Mentora...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFB] flex flex-col">
      {/* Top Header with Stepper */}
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-500 via-[#2563EB] to-indigo-500 flex items-center justify-center">
              <div className="grid grid-cols-2 gap-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
              </div>
            </div>
            <span className="text-xl font-extrabold text-slate-900">
              Mentora
            </span>
          </Link>

          {/* Stepper Progress bar matching mockup */}
          <div className="flex items-center gap-3 sm:gap-6 text-xs font-semibold">
            {/* Step 1 */}
            <div className="flex items-center gap-2">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  currentStep === 1
                    ? "bg-[#2563EB] text-white"
                    : "bg-emerald-500 text-white"
                }`}
              >
                {currentStep === 2 ? "✓" : "1"}
              </div>
              <span
                className={
                  currentStep === 1
                    ? "text-slate-900 font-bold"
                    : "text-slate-500"
                }
              >
                Data Diri
              </span>
            </div>

            <div className="w-8 sm:w-16 h-0.5 bg-slate-200"></div>

            {/* Step 2 */}
            <div className="flex items-center gap-2">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  currentStep === 2
                    ? "bg-[#2563EB] text-white"
                    : "bg-slate-200 text-slate-500"
                }`}
              >
                2
              </div>
              <span
                className={
                  currentStep === 2
                    ? "text-slate-900 font-bold"
                    : "text-slate-400"
                }
              >
                Minat & Skill
              </span>
            </div>

            <div className="w-8 sm:w-16 h-0.5 bg-slate-200"></div>

            {/* Step 3 */}
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center text-xs font-bold">
                3
              </div>
              <span className="text-slate-400 hidden sm:inline">Selesai</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-10">
        {/* ================= STEP 1: DATA DIRI ================= */}
        {currentStep === 1 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Column: Context & Guidelines */}
            <div className="lg:col-span-5 space-y-6">
              <div className="inline-block px-3 py-1 rounded-full bg-blue-50 text-[#2563EB] text-xs font-bold tracking-wider uppercase">
                LANGKAH 1 DARI 2
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
                Yuk, lengkapi <br />
                data dirimu!
              </h1>

              <p className="text-sm text-slate-600 leading-relaxed">
                Data ini membantu Mentora memberi rekomendasi partner dan sesi
                belajar yang lebih relevan.
              </p>

              <div className="pt-2 font-handwriting text-2xl font-bold text-slate-800 -rotate-2">
                Satu langkah lagi <br />
                menuju versi terbaik <br />
                dirimu! 🚀
              </div>

              {/* Informative Card */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm space-y-2.5">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-blue-600" />
                  Kenapa data ini penting?
                </h4>
                <ul className="text-xs text-slate-500 space-y-1.5 pl-1">
                  <li>• Rekomendasi partner belajar lebih relevan</li>
                  <li>• Pencocokan kampus & jurusan sesuai kurikulum</li>
                  <li>
                    • Pengalaman belajar tatap muka / daring lebih personal
                  </li>
                </ul>
              </div>
            </div>

            {/* Right Column: Form (Informasi Profil) */}
            <div className="lg:col-span-7">
              <form
                onSubmit={handleStep1Submit}
                className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-sm space-y-6"
              >
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Informasi Profil
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Mulai dengan informasi dasar tentang dirimu.
                  </p>
                </div>

                {/* Foto Profil Upload */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Foto Profil
                  </label>
                  <div className="flex items-center gap-5">
                    <div className="relative group">
                      {fotoProfil ? (
                        <img
                          src={fotoProfil}
                          alt="Avatar"
                          className="w-20 h-20 rounded-2xl object-cover border-2 border-blue-100 shadow-sm"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-2xl bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400">
                          <Camera className="w-6 h-6" />
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 transition">
                        <Upload className="w-3.5 h-3.5 text-[#2563EB]" />
                        <span>Klik untuk upload foto</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                      <p className="text-[11px] text-slate-400 mt-1">
                        JPG, PNG maks. 2MB
                      </p>
                    </div>
                  </div>
                </div>

                {/* 2-Columns Form Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Lengkap <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={namaLengkap}
                      onChange={(e) => setNamaLengkap(e.target.value)}
                      placeholder="mis. Aulia Rahisa Putri"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Panggilan <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={namaPanggilan}
                      onChange={(e) => setNamaPanggilan(e.target.value)}
                      placeholder="mis. Aulia"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Universitas <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={universitas}
                      onChange={(e) => setUniversitas(e.target.value)}
                      placeholder="mis. Universitas Telkom"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Program Studi <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={prodi}
                      onChange={(e) => setProdi(e.target.value)}
                      placeholder="mis. Desain Komunikasi Visual"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Semester <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={semester}
                      onChange={(e) => setSemester(e.target.value)}
                      placeholder="mis. 4 (Semester Empat)"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Domisili <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={domisili}
                      onChange={(e) => setDomisili(e.target.value)}
                      placeholder="mis. Depok, Jawa Barat"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tanggal Lahir <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={tglLahir}
                    onChange={(e) => setTglLahir(e.target.value)}
                    placeholder="mis. 14 Agustus 2003"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Bio Singkat
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tuliskan perkenalan singkat mengenai dirimu..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] outline-none resize-none"
                  />
                </div>

                {/* Bottom Actions */}
                <div className="pt-4 flex items-center justify-between border-t border-slate-100">
                  <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Kembali</span>
                  </Link>

                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold shadow-md transition disabled:opacity-60"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : null}
                    <span>Lanjut ke Minat & Skill</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ================= STEP 2: MINAT & SKILL ================= */}
        {currentStep === 2 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Area: Skill Selectors */}
            <div className="lg:col-span-8 space-y-8">
              <div>
                <div className="inline-block px-3 py-1 rounded-full bg-blue-50 text-[#2563EB] text-xs font-bold tracking-wider uppercase mb-2">
                  PILIH AKTIVITAS KEMAMPUAN LEBIH CEPAT
                </div>
                <h1 className="text-3xl font-extrabold text-slate-900">
                  Pilih skill yang ingin kamu pelajari
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Pilih minimal 1 (disarankan 3) agar rekomendasi teman belajar
                  di Mentora lebih tepat.
                </p>
              </div>

              <SkillPicker
                title="Skill yang Ingin Kamu Pelajari"
                description="Cari dan pilih preset skill yang ingin kamu kuasai. Kamu bisa memilih lebih dari satu."
                selected={skillsToLearn}
                presets={skillCatalog}
                onToggle={toggleSkill(setSkillsToLearn)}
                tone="blue"
              />

              <SkillPicker
                title="Skill yang Sudah Kamu Kuasai"
                description="Pilih skill yang bisa kamu ajarkan kepada partner belajar."
                selected={skillsPossessed}
                presets={skillCatalog}
                onToggle={toggleSkill(setSkillsPossessed)}
                tone="emerald"
              />

              {/* Section 3: Mode Sesi yang Disukai */}
              <div className="bg-white rounded-3xl p-7 border border-slate-200/80 shadow-sm space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Mode Sesi yang Kamu Sukai
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Pilih preferensi pelaksanaan sesi belajar.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {(["Online", "Offline", "Fleksibel"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setModeSesi(mode)}
                      className={`py-3 px-4 rounded-xl text-xs font-bold text-center border transition-all ${
                        modeSesi === mode
                          ? "border-[#2563EB] bg-blue-50 text-[#2563EB] shadow-xs"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bottom Navigation */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali</span>
                </button>
              </div>
            </div>

            {/* Right Column: Tips & Complete Action */}
            <div className="lg:col-span-4 space-y-5">
              {/* Blue Card Graphic */}
              <div className="bg-[#2563EB] text-white p-6 rounded-3xl shadow-lg relative overflow-hidden">
                <div className="relative z-10 space-y-4">
                  <h3 className="text-lg font-black leading-snug">
                    Mulai perjalanan <br />
                    belajarmu hari ini <br />
                    bareng Mentora! 🚀
                  </h3>
                  <div className="font-handwriting text-2xl font-bold -rotate-2 text-blue-100">
                    More Skills Brighter Friends
                  </div>
                </div>
                {/* Decorative circle */}
                <div className="absolute -bottom-6 -right-6 w-28 h-28 bg-white/10 rounded-full blur-xl pointer-events-none"></div>
              </div>

              {/* Green Tip Box */}
              <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-xs text-slate-700 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                  <Lightbulb className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tips Belajar</span>
                </div>
                <p className="leading-relaxed">
                  Fokus dulu ke skill yang benar-benar ingin kamu pelajari.
                  Pilihan ini bisa diubah kapan saja lewat halaman Profil.
                </p>
              </div>

              {/* Yellow Tip Box */}
              <div className="p-5 rounded-2xl bg-[#FEF08A]/70 border border-amber-300 text-xs text-slate-800 space-y-2">
                <h4 className="font-bold text-amber-900">
                  Tips memilih skill:
                </h4>
                <ol className="list-decimal list-inside space-y-1 text-slate-700 leading-relaxed">
                  <li>Pilih minat yang paling relevan</li>
                  <li>Kelompokkan skill yang sudah kamu kuasai</li>
                  <li>Sesuaikan mode sesi sesuai kenyamananmu</li>
                </ol>
              </div>

              {/* Final Complete Button */}
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={loading}
                className="w-full py-4 px-6 rounded-2xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold shadow-lg hover:shadow-xl transition flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>Selesai & Masuk Mentora</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

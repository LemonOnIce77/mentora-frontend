'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import BookingModal from '@/components/BookingModal';
import { Award, BookOpen, Briefcase, Calendar, ExternalLink, Loader2, AlertCircle, Star } from 'lucide-react';
import {
  ArrowLeft,
  CheckCircle2,
  GraduationCap,
  MapPin,
  ShieldCheck,
  MessageSquare,
} from '@/components/animated-icons';

interface MentorSkill {
  id: number;
  tipe?: string;
  level?: string;
  skill: {
    id: number;
    namaSkill: string;
    kategori: string;
  };
}

interface MentorReviewItem {
  id: number;
  sessionId: string;
  menteeName: string;
  skill: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface MentorCertificateSummary {
  id: string;
  skillFocus: string;
  certificateTitle: string;
  certificateNumber: string;
  totalSessionsCompleted: number;
  reviewedAt: string | null;
}

interface MentorDetail {
  id: number;
  namaLengkap: string;
  namaPanggilan?: string;
  email?: string;
  universitas?: string;
  prodi?: string;
  semester?: string;
  domisili?: string;
  bio?: string;
  pengalamanMengajar?: string;
  tahunPengalaman?: number;
  tautanPortofolio?: string;
  fotoProfil?: string;
  totalPoin: number;
  completedSessionsCount?: number;
  averageRating?: number;
  reviewCount?: number;
  reviews?: MentorReviewItem[];
  certificates?: MentorCertificateSummary[];
  modeSesi?: string;
  statusMentor: string;
  skills: MentorSkill[];
}

export default function MentorDetailPage() {
  const params = useParams();
  const router = useRouter();
  const mentorId = params?.id;

  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<{
    id: number;
    email: string;
    namaLengkap?: string;
    role?: string;
    statusMentor?: string;
  } | null>(null);
  const [mentor, setMentor] = useState<MentorDetail | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  useEffect(() => {
    const fetchMentorDetail = async () => {
      try {
        const authRes = await fetch('/api/auth/me', { cache: 'no-store' });
        if (!authRes.ok) {
          router.replace('/auth');
          return;
        }
        const authData = await authRes.json();
        const me = authData?.user || null;
        if (me) {
          setCurrentUser(me);
        }

        const isViewingSelf = Boolean(me && String(me.id) === String(mentorId));

        const detailRes = await fetch(`/api/mentor/${mentorId}`, {
          cache: 'no-store',
        }).catch(() => null);
        if (detailRes && detailRes.ok) {
          const data = await detailRes.json();
          if (
            data.mentor &&
            (data.mentor.statusMentor === 'APPROVED' ||
              String(data.mentor.role || '').toLowerCase() === 'mentor' ||
              isViewingSelf)
          ) {
            setMentor(data.mentor);
            return;
          }
        }

        const listRes = await fetch('/api/mentor/list', { cache: 'no-store' });
        if (listRes.ok) {
          const listData = await listRes.json();
          const found = (listData.mentors || []).find(
            (m: MentorDetail) =>
              String(m.id) === String(mentorId) &&
              (m.statusMentor === 'APPROVED' || isViewingSelf)
          );
          if (found) {
            setMentor(found);
            return;
          }
        }

        if (
          isViewingSelf &&
          me &&
          (me.statusMentor === 'APPROVED' ||
            String(me.role || '').toLowerCase() === 'mentor')
        ) {
          setMentor({
            id: Number(me.id),
            namaLengkap: me.namaLengkap || 'Mentor Mentora',
            namaPanggilan: me.namaPanggilan || '',
            email: me.email || '',
            universitas: me.universitas || '',
            prodi: me.prodi || '',
            semester: me.semester || '',
            domisili: me.domisili || '',
            bio: me.bio || '',
            fotoProfil: me.fotoProfil || '',
            totalPoin: Number(me.totalPoin || 0),
            modeSesi: me.modeSesi || 'Fleksibel',
            statusMentor: 'APPROVED',
            skills: Array.isArray(me.skills) ? me.skills : [],
          });
          return;
        }

        setNotFound(true);
      } catch (error) {
        console.error('Error memuat detail mentor:', error);
        setNotFound(true);
      } finally {
        setIsLoading(false);
      }
    };

    if (mentorId) {
      fetchMentorDetail();
    }
  }, [mentorId, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-canvas">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center">
          <Loader2 className="w-10 h-10 text-primary animate-spin mb-3" />
          <p className="text-sm font-bold text-ink-secondary">Membuka profil mentor...</p>
        </div>
        <Footer workspace />
      </div>
    );
  }

  const isAdmin = String(currentUser?.role || '').toUpperCase() === 'ADMIN';
  const isVerifiedMentor =
    !isAdmin &&
    (String(currentUser?.role || '').toLowerCase() === 'mentor' ||
      currentUser?.statusMentor === 'APPROVED');

  if (notFound || !mentor) {
    return (
      <div className="min-h-screen flex flex-col bg-canvas">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-surface rounded-3xl p-8 border border-line text-center shadow-soft-card">
            <AlertCircle className="w-12 h-12 text-danger mx-auto mb-3" />
            <h2 className="text-lg font-extrabold text-ink">Profil Mentor Tidak Tersedia</h2>
            <p className="text-xs text-ink-muted mt-1.5 mb-6 leading-relaxed">
              Akun mentor tidak ditemukan atau belum berstatus aktif terverifikasi.
            </p>
            <Link
              href={isAdmin ? '/admin' : '/mentors'}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl action-primary text-xs font-bold transition shadow-xs"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{isAdmin ? 'Kembali ke Konsol Admin' : 'Kembali ke Daftar Mentor'}</span>
            </Link>
          </div>
        </div>
        <Footer workspace />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          {isAdmin ? (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-xs font-bold text-ink shadow-2xs transition hover:border-primary hover:text-primary active:scale-[0.98]"
            >
              <ArrowLeft className="w-4 h-4 text-primary" />
              <span>Kembali ke Konsol Admin</span>
            </Link>
          ) : (
            <>
              <Link
                href={isVerifiedMentor ? '/matching' : '/dashboard'}
                className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-xs font-bold text-ink shadow-2xs transition hover:border-primary hover:text-primary active:scale-[0.98]"
              >
                <ArrowLeft className="w-4 h-4 text-primary" />
                <span>{isVerifiedMentor ? 'Kembali ke Cari Partner' : 'Kembali ke Dashboard'}</span>
              </Link>
              <Link
                href="/mentors"
                className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink-muted shadow-2xs transition hover:text-ink active:scale-[0.98]"
              >
                <span>Daftar Mentor</span>
              </Link>
            </>
          )}
        </div>

        <div className="bg-surface rounded-3xl border border-line shadow-soft-card overflow-hidden">
          <div aria-hidden="true" className="h-36 border-b border-line bg-gradient-to-b from-primary-soft/55 to-primary-tint sm:h-44" />

          <div className="relative z-10 px-6 sm:px-8 pb-8">
            {/* Foto Profil & Badges Bar */}
            <div className="relative z-20 flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-16 sm:-mt-20 mb-6">
              <div className="relative z-30 flex items-end gap-4 sm:gap-5">
                {mentor.fotoProfil ? (
                  <img
                    src={mentor.fotoProfil}
                    alt={mentor.namaLengkap}
                    className="relative z-30 w-28 h-28 sm:w-32 sm:h-32 rounded-3xl object-cover object-top border-4 border-white shadow-xl bg-surface shrink-0 ring-1 ring-ink/5"
                  />
                ) : (
                  <div className="relative z-30 w-28 h-28 sm:w-32 sm:h-32 rounded-3xl bg-primary-soft text-primary border-4 border-surface shadow-soft-card flex items-center justify-center font-extrabold text-3xl sm:text-4xl shrink-0">
                    {(mentor.namaPanggilan || mentor.namaLengkap).charAt(0)}
                  </div>
                )}

                <div className="pb-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-tint text-success border border-success-soft text-xs font-bold shadow-2xs">
                    <ShieldCheck className="w-4 h-4 text-success" />
                    <span>Mentor Terverifikasi</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pb-2">
                <div className="px-3.5 py-2 rounded-2xl bg-warning-tint border border-warning-border/60 text-warning text-xs font-extrabold flex items-center gap-1.5 shadow-2xs">
                  <Star className="w-4 h-4 fill-warning-highlight text-warning-stroke" />
                  <span>
                    {mentor.reviewCount && mentor.reviewCount > 0
                      ? `${(mentor.averageRating || 0).toFixed(1)} (${mentor.reviewCount} ulasan)`
                      : 'Belum ada rating'}
                  </span>
                </div>
                <div className="px-3.5 py-2 rounded-2xl bg-canvas border border-line text-ink-secondary text-xs font-extrabold flex items-center gap-1.5 shadow-2xs">
                  <CheckCircle2 className="w-4 h-4 text-success" />
                  <span>{mentor.completedSessionsCount || 0} Sesi Selesai</span>
                </div>
                <div className="px-3.5 py-2 rounded-2xl bg-primary-soft border border-primary/25 text-primary text-xs font-extrabold flex items-center gap-1.5 shadow-2xs">
                  <Award className="w-4 h-4 text-primary" />
                  <span>{mentor.totalPoin || 0} EduPoints</span>
                </div>
              </div>
            </div>

            {/* Nama & Info Akademik */}
            <div className="space-y-3 pb-6 border-b border-line">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
                    {mentor.namaLengkap}
                  </h1>
                  <CheckCircle2 className="w-5 h-5 fill-success text-white shrink-0" />
                </div>

                {mentor.namaPanggilan && (
                  <p className="text-xs font-semibold text-ink-muted mt-0.5">
                    Nama Panggilan: <span className="text-ink-secondary">{mentor.namaPanggilan}</span>
                  </p>
                )}
              </div>

              {/* Chips Info */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-canvas border border-line font-semibold text-ink-secondary">
                  <GraduationCap className="w-4 h-4 text-primary" />
                  <span>
                    {mentor.universitas || 'Universitas belum diatur'}
                    {mentor.prodi ? ` • ${mentor.prodi}` : ''}
                    {mentor.semester ? ` (Semester ${mentor.semester})` : ''}
                  </span>
                </span>

                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-canvas border border-line font-medium text-ink-secondary">
                  <MapPin className="w-4 h-4 text-ink-muted" />
                  <span>{mentor.domisili || 'Indonesia'}</span>
                </span>

                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-tint border border-primary-soft/60 font-semibold text-primary">
                  <Calendar className="w-4 h-4 text-primary" />
                  <span>Mode: {mentor.modeSesi || 'Online / Fleksibel'}</span>
                </span>
              </div>
            </div>

            <div className="py-6 border-b border-line space-y-2">
              <h2 className="text-sm font-extrabold text-ink uppercase tracking-wider">
                Tentang Mentor
              </h2>
              <p className="text-sm text-ink-secondary leading-relaxed">
                {mentor.bio ||
                  'Mentor ini siap membantu sesama mahasiswa memahami materi kuliah, mengerjakan proyek, dan berbagi pengalaman belajar secara kolaboratif.'}
              </p>
            </div>

            {/* Pengalaman Mengajar & Portofolio */}
            <div className="py-6 border-b border-line space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-ink uppercase tracking-wider flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-primary" />
                  <span>Pengalaman Mengajar &amp; Mentoring</span>
                </h2>
                {mentor.tahunPengalaman ? (
                  <span className="rounded-full border border-primary/25 bg-primary-soft px-3 py-1 text-[11px] font-bold text-primary">
                    {mentor.tahunPengalaman}+ Tahun Pengalaman
                  </span>
                ) : null}
              </div>
              <div className="rounded-2xl border border-line bg-canvas p-4 space-y-2.5">
                {mentor.pengalamanMengajar ? (
                  <p className="text-sm text-ink-secondary leading-relaxed whitespace-pre-wrap">
                    {mentor.pengalamanMengajar}
                  </p>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-ink-muted italic leading-relaxed">
                      Mentor belum menambahkan catatan pengalaman mengajar khusus.
                    </p>
                    {currentUser && Number(currentUser.id) === Number(mentor.id) && (
                      <Link
                        href="/profile"
                        className="text-xs font-bold text-primary hover:underline"
                      >
                        Isi Pengalaman di Profil →
                      </Link>
                    )}
                  </div>
                )}
                {mentor.tautanPortofolio &&
                  /^https?:\/\//i.test(mentor.tautanPortofolio) && (
                    <a
                      href={mentor.tautanPortofolio}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Lihat Portofolio Mentor</span>
                    </a>
                  )}
              </div>
            </div>

            <div className="py-6 border-b border-line space-y-4">
              <h2 className="text-sm font-extrabold text-ink uppercase tracking-wider flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-primary" />
                <span>Keahlian yang Diajarkan</span>
              </h2>

              {mentor.skills && mentor.skills.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {mentor.skills.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-2xl bg-canvas border border-line flex items-center justify-between"
                    >
                      <div>
                        <p className="text-sm font-bold text-ink">
                          {item.skill.namaSkill}
                        </p>
                        <p className="text-[11px] font-medium text-ink-muted">
                          Kategori: {item.skill.kategori || 'Umum'}
                        </p>
                      </div>
                      {item.level && (
                        <span className="px-2.5 py-1 rounded-lg bg-canvas text-ink-secondary text-[11px] font-bold border border-line">
                          {item.level}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ink-muted italic">
                  Belum ada rincian keahlian yang ditambahkan.
                </p>
              )}
            </div>

            {/* Portofolio Sertifikat Keahlian Terverifikasi */}
            <div className="py-6 border-b border-line space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-ink uppercase tracking-wider flex items-center gap-2">
                  <Award className="w-4 h-4 text-primary" />
                  <span>Portofolio Sertifikat Keahlian</span>
                </h2>
                {mentor.certificates && mentor.certificates.length > 0 && (
                  <span className="rounded-full border border-primary/25 bg-primary-soft px-3 py-1 text-[11px] font-bold text-primary">
                    {mentor.certificates.length} Sertifikat Terverifikasi
                  </span>
                )}
              </div>

              {mentor.certificates && mentor.certificates.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {mentor.certificates.map((cert) => (
                    <div
                      key={cert.id}
                      className="rounded-2xl border border-primary/25 bg-primary-tint/35 p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-extrabold text-ink">
                            {cert.skillFocus}
                          </p>
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-tint border border-success-soft px-2 py-0.5 text-[10px] font-bold text-success">
                            <ShieldCheck className="w-3 h-3" />
                            <span>Resmi</span>
                          </span>
                        </div>
                        <p className="font-mono text-[11px] font-bold text-primary">
                          {cert.certificateNumber}
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {cert.totalSessionsCompleted} sesi mentoring selesai
                          {cert.reviewedAt
                            ? ` · Terbit ${new Date(cert.reviewedAt).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}`
                            : ''}
                        </p>
                      </div>
                      <Link
                        href={`/certificates/${encodeURIComponent(cert.certificateNumber || cert.id)}`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-primary/30 bg-surface px-3 py-2 text-xs font-bold text-primary transition hover:bg-primary hover:text-white"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Lihat &amp; Verifikasi Sertifikat</span>
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-line bg-canvas p-4 text-xs text-ink-muted">
                  Mentor ini belum menerbitkan sertifikat keahlian di portofolio publiknya.
                </div>
              )}
            </div>

            {/* Ulasan & Rating Mentee */}
            <div className="pt-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-ink uppercase tracking-wider flex items-center gap-2">
                  <Star className="w-4 h-4 fill-warning-highlight text-warning-stroke" />
                  <span>Ulasan &amp; Rating dari Mentee</span>
                </h2>
                {mentor.reviewCount && mentor.reviewCount > 0 ? (
                  <span className="text-xs font-bold text-ink-secondary">
                    Rata-rata <strong className="text-ink">{(mentor.averageRating || 0).toFixed(1)}/5</strong> dari {mentor.reviewCount} ulasan
                  </span>
                ) : null}
              </div>

              {mentor.reviews && mentor.reviews.length > 0 ? (
                <div className="grid grid-cols-1 gap-3">
                  {mentor.reviews.map((rev) => (
                    <article
                      key={rev.id}
                      className="rounded-2xl border border-line bg-canvas p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-ink">
                            {rev.menteeName}
                          </span>
                          <span className="rounded-md border border-line bg-surface px-2 py-0.5 text-[10px] font-semibold text-primary">
                            {rev.skill}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-3.5 h-3.5 ${
                                star <= rev.rating
                                  ? 'fill-warning-highlight text-warning-stroke'
                                  : 'text-line'
                              }`}
                            />
                          ))}
                          <span className="ml-1 text-[11px] font-bold text-ink-secondary">
                            {rev.rating}.0
                          </span>
                        </div>
                      </div>
                      {rev.comment && (
                        <p className="text-xs text-ink-secondary leading-relaxed">
                          &ldquo;{rev.comment}&rdquo;
                        </p>
                      )}
                      <p className="text-[10px] text-ink-muted">
                        {new Date(rev.createdAt).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </p>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-line bg-canvas p-5 text-center">
                  <p className="text-xs text-ink-muted">
                    Belum ada ulasan dari mentee. Jadilah yang pertama menyelesaikan sesi belajar dan memberikan rating untuk mentor ini!
                  </p>
                </div>
              )}
            </div>

            {(() => {
              const isOwnProfile = Boolean(
                currentUser &&
                  mentor &&
                  (String(currentUser.id) === String(mentor.id) ||
                    (currentUser.email &&
                      mentor.email &&
                      currentUser.email.toLowerCase() === mentor.email.toLowerCase()) ||
                    (currentUser.namaLengkap &&
                      mentor.namaLengkap &&
                      currentUser.namaLengkap.trim().toLowerCase() ===
                        mentor.namaLengkap.trim().toLowerCase()))
              );

              if (isAdmin) {
                return (
                  <div className="mt-8 pt-6 border-t border-line flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5 text-xs text-ink-secondary">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft px-3 py-1 font-bold text-primary shrink-0">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Mode Tinjauan Admin</span>
                      </span>
                      <span className="text-ink-muted">
                        Akun administrator hanya meninjau profil mentor dan tidak dapat memesan sesi belajar.
                      </span>
                    </div>
                    <Link
                      href="/admin"
                      className="action-secondary inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Kembali ke Konsol Admin</span>
                    </Link>
                  </div>
                );
              }

              return (
                <div className="mt-8 pt-6 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-4">
                  <p className="text-xs text-ink-muted">
                    {isOwnProfile
                      ? 'Ini adalah profil akun kamu. Kamu tidak dapat mengajukan sesi belajar ke profil sendiri.'
                      : 'Pilih waktu yang sesuai untuk memulai mentoring.'}
                  </p>
                  {isOwnProfile ? (
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-primary-soft bg-primary-soft px-3.5 py-2 text-xs font-bold text-primary">
                        <CheckCircle2 className="size-4" />
                        <span>Profil Kamu</span>
                      </span>
                      <Link
                        href="/profile"
                        className="action-secondary inline-flex items-center rounded-xl px-4 py-2 text-xs font-bold"
                      >
                        Edit Profil
                      </Link>
                    </div>
                  ) : (
                    <button
                      onClick={() => setIsBookingOpen(true)}
                      className="w-full sm:w-auto px-6 py-3 rounded-xl action-primary text-xs font-bold shadow-xs transition flex items-center justify-center gap-2"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Ajukan Sesi Belajar</span>
                    </button>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      </main>

      {!isAdmin && (
        <BookingModal
          isOpen={isBookingOpen}
          onClose={() => setIsBookingOpen(false)}
          mentor={mentor}
        />
      )}

      <Footer workspace />
    </div>
  );
}

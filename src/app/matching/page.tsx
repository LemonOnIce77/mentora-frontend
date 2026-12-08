'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, ArrowDownWideNarrow, Loader2, LocateFixed } from 'lucide-react';
import {
  CheckCircle2,
  GraduationCap,
  MapPin,
  MessageCircle,
  Search,
  Users,
} from '@/components/animated-icons';
import dynamic from 'next/dynamic';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ShopeeLocationModal from '@/components/ShopeeLocationModal';
import DashboardNavigation from '@/app/dashboard/DashboardNavigation';

const PartnerMap = dynamic(() => import('@/components/PartnerMap'), {
  ssr: false,
  loading: () => <p role="status">Memuat peta...</p>,
});

type Skill = {
  id?: number;
  tipe?: string;
  skill: { id?: number; namaSkill: string; kategori?: string };
};

type User = {
  id: number | string;
  email?: string;
  namaLengkap: string;
  namaPanggilan?: string;
  universitas?: string;
  prodi?: string;
  domisili?: string;
  fotoProfil?: string;
  role?: string;
  statusMentor?: string;
  totalPoin?: number;
  latitude?: number | null;
  longitude?: number | null;
  skills?: Skill[];
};

type Partner = {
  id: string;
  namaLengkap: string;
  universitas: string;
  prodi: string;
  domisili: string;
  fotoProfil?: string;
  role?: string;
  isVerifiedMentor: boolean;
  matchScore: number;
  latitude: number;
  longitude: number;
  modeSesi: string;
  skillsDitawarkan: string[];
  skillsDibutuhkan: string[];
  distanceKm?: number;
};

const CAMPUS = { latitude: -6.974, longitude: 107.6303 };

const haversine = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const rad = (n: number) => (n * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
};

export default function MatchingPage() {
  const router = useRouter();
  const [showMap, setShowMap] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [sessionCount, setSessionCount] = useState(0);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [search, setSearch] = useState('');
  const [radius, setRadius] = useState<number | null>(null);
  const [sort, setSort] = useState<'score' | 'distance'>('score');
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [destinationLabel, setDestinationLabel] = useState<string>('');
  const [destinationCity, setDestinationCity] = useState<string>('');
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  const [missingSkills, setMissingSkills] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [authRes, sessionsRes] = await Promise.all([
          fetch('/api/auth/me', { cache: 'no-store' }),
          fetch('/api/sessions', { cache: 'no-store' }).catch(() => null),
        ]);

        if (!authRes.ok) {
          router.replace('/auth?tab=masuk');
          return;
        }
        const authData = await authRes.json();
        const current: User | null = authData.user;
        if (!current) {
          router.replace('/auth?tab=masuk');
          return;
        }

        const roleLower = String(current.role || '').toLowerCase();
        if (roleLower === 'admin') {
          router.replace('/admin');
          return;
        }
        const isVerifiedMentor =
          roleLower === 'mentor' || current.statusMentor === 'APPROVED';
        if (!isVerifiedMentor) {
          router.replace('/dashboard');
          return;
        }

        if (cancelled) return;

        setUser(current);

        if (sessionsRes && sessionsRes.ok) {
          try {
            const sData = await sessionsRes.json();
            if (!cancelled && Array.isArray(sData.sessions)) {
              setSessionCount(sData.sessions.length);
            }
          } catch {
            // Abaikan error count sesi
          }
        }

        if (Number.isFinite(current.latitude) && Number.isFinite(current.longitude)) {
          setLocation({
            latitude: current.latitude as number,
            longitude: current.longitude as number,
          });
        }
        if (new URLSearchParams(window.location.search).get('sekitar') === '1') {
          setShowMap(true);
          try {
            const nearby = JSON.parse(sessionStorage.getItem('mentora-nearby') || 'null');
            if (Number.isFinite(nearby?.latitude) && Number.isFinite(nearby?.longitude)) {
              setLocation(nearby);
              setSort('distance');
            }
            sessionStorage.removeItem('mentora-nearby');
          } catch {
            // Browser storage may be disabled.
          }
        }

        const baseLatitude = Number.isFinite(current.latitude)
          ? (current.latitude as number)
          : CAMPUS.latitude;
        const baseLongitude = Number.isFinite(current.longitude)
          ? (current.longitude as number)
          : CAMPUS.longitude;

        const isSelfPartner = (p: any) => {
          if (!current) return false;
          if (p.id && current.id && String(p.id) === String(current.id)) return true;
          if (
            p.email &&
            current.email &&
            p.email.toLowerCase() === current.email.toLowerCase()
          ) {
            return true;
          }
          return false;
        };

        const matchRes = await fetch('/api/matching', { cache: 'no-store' });
        if (matchRes.status === 403) {
          router.replace('/dashboard');
          return;
        }

        let matches: Partner[] = [];
        if (matchRes.ok) {
          const payload = await matchRes.json();
          if (!cancelled) {
            setMissingSkills(Boolean(payload.missing_skills));
          }
          matches = (payload.matches || payload.partners || [])
            .filter((item: any) => !isSelfPartner(item))
            .map((item: any, index: number) => ({
              id: String(item.id),
              namaLengkap:
                item.namaLengkap || item.nama_lengkap || item.name || 'Partner belajar',
              universitas: item.universitas || 'Universitas belum diatur',
              prodi: item.prodi || 'Program studi belum diatur',
              domisili: item.domisili || 'Lokasi belum diatur',
              fotoProfil: item.fotoProfil || item.foto_profil,
              role:
                item.role ||
                (item.isVerifiedMentor || item.statusMentor === 'APPROVED'
                  ? 'Mentor'
                  : 'Mentee'),
              isVerifiedMentor: Boolean(
                item.isVerifiedMentor ?? item.statusMentor === 'APPROVED',
              ),
              matchScore: Number(item.matchScore ?? 50),
              latitude: Number(item.latitude ?? baseLatitude + (index + 1) * 0.003),
              longitude: Number(item.longitude ?? baseLongitude + (index + 1) * 0.002),
              modeSesi: item.modeSesi || item.mode_sesi || 'Fleksibel',
              skillsDitawarkan: Array.isArray(item.skillsDitawarkan)
                ? item.skillsDitawarkan
                : [],
              skillsDibutuhkan: Array.isArray(item.skillsDibutuhkan)
                ? item.skillsDibutuhkan
                : [],
            }));
        }

        if (!cancelled) setPartners(matches);
      } catch (error) {
        console.error('Gagal memuat rekomendasi partner:', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const withDistance = useMemo(
    () =>
      partners.map((p) => ({
        ...p,
        distanceKm:
          location && Number.isFinite(p.latitude) && Number.isFinite(p.longitude)
            ? haversine(location.latitude, location.longitude, p.latitude, p.longitude)
            : undefined,
      })),
    [partners, location],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const cityQ = destinationCity.trim().toLowerCase();
    const results = withDistance.filter((p) => {
      const searchable = [
        p.namaLengkap,
        p.universitas,
        p.prodi,
        p.domisili,
        p.role || '',
        ...p.skillsDitawarkan,
        ...p.skillsDibutuhkan,
      ]
        .join(' ')
        .toLowerCase();
      const matchCity = !cityQ || p.domisili.toLowerCase().includes(cityQ);
      return (
        (!q || searchable.includes(q)) &&
        matchCity &&
        (radius === null || (p.distanceKm !== undefined && p.distanceKm <= radius))
      );
    });
    return results.sort((a, b) =>
      sort === 'score'
        ? b.matchScore - a.matchScore
        : (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity),
    );
  }, [withDistance, search, destinationCity, radius, sort]);

  const activateLocation = () => {
    setLocating(true);
    setLocationMessage('');
    const useFallback = () => {
      setLocation(CAMPUS);
      setLocationMessage(
        'Lokasi GPS tidak tersedia; menggunakan titik kampus untuk sementara.',
      );
      setLocating(false);
    };
    if (!navigator.geolocation) {
      useFallback();
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const next = {
          latitude: Number(coords.latitude.toFixed(6)),
          longitude: Number(coords.longitude.toFixed(6)),
        };
        setLocation(next);
        setLocating(false);
        setLocationMessage('Lokasi terdekat berhasil diaktifkan.');
        try {
          await fetch('/api/profile', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(next),
          });
        } catch {
          // current session remains usable
        }
      },
      useFallback,
      { timeout: 10000, enableHighAccuracy: true },
    );
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex flex-col bg-canvas">
        <Navbar />
        <div className="flex-1 flex items-center justify-center gap-3 text-ink-muted">
          <Loader2 className="animate-spin text-primary" />
          Memuat ruang partner belajar...
        </div>
        <Footer workspace />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <Navbar />

      <DashboardNavigation
        active="matching"
        sessionCount={sessionCount}
        user={{
          fotoProfil: user.fotoProfil,
          namaLengkap: user.namaLengkap,
          namaPanggilan: user.namaPanggilan,
          universitas: user.universitas,
          prodi: user.prodi,
          domisili: user.domisili,
          role: user.role || 'Mentor',
          statusMentor: user.statusMentor || 'APPROVED',
          totalPoin: Number(user.totalPoin || 0),
        }}
      />

      <header className="border-b border-line/60 bg-gradient-to-b from-primary-soft/50 to-canvas">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 pt-8 pb-6 sm:px-6 md:flex-row md:items-end md:justify-between md:pt-10 md:pb-7 lg:px-8">
          <div>
            <p className="mb-2 text-xs font-bold tracking-[0.14em] text-primary uppercase">
              Ruang Mentor Mentora
            </p>
            <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              Cari Partner Belajar
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-secondary">
              Temukan mentee maupun sesama mentor aktif berdasarkan kecocokan
              pertukaran keahlian dan lokasi terdekat.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink-secondary shadow-2xs md:self-auto">
            <Users className="h-4 w-4 text-primary" />
            <span>
              <strong className="font-bold text-primary">{filtered.length}</strong>{' '}
              partner aktif ditemukan
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 flex-1">
        <section className="rounded-3xl border border-line bg-surface p-4 sm:p-5 shadow-soft-card space-y-4">
          <div className="flex flex-col lg:flex-row gap-2.5 sm:gap-3">
            <label className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
              <input
                aria-label="Cari partner"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, kampus, prodi, domisili, atau skill..."
                className="w-full rounded-xl border border-line py-2.5 sm:py-3 pl-10 pr-4 text-xs sm:text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary-accent/20"
              />
            </label>
            <button
              type="button"
              onClick={() => setShowLocationModal(true)}
              className="inline-flex min-h-10 sm:min-h-11 items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-bold text-ink-secondary transition hover:border-primary hover:bg-primary-tint hover:text-primary shadow-2xs"
            >
              <MapPin className="h-4 w-4 text-primary" />
              <span>
                {destinationLabel
                  ? `Tujuan: ${destinationLabel} (Ubah)`
                  : 'Pilih Kota Tujuan (mis. Malang)'}
              </span>
            </button>
            <button
              type="button"
              onClick={activateLocation}
              disabled={locating}
              className="inline-flex min-h-10 sm:min-h-11 items-center justify-center gap-2 rounded-xl action-primary px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-bold disabled:opacity-60 transition shadow-xs"
            >
              <LocateFixed className="h-4 w-4" />
              <span>
                {locating
                  ? 'Mendeteksi lokasi...'
                  : location
                    ? 'Perbarui Lokasi GPS'
                    : 'Aktifkan GPS'}
              </span>
            </button>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="mr-1 text-[11px] sm:text-xs font-bold uppercase tracking-wide text-ink-muted">
                Radius:
              </span>
              {(
                [
                  { label: 'Semua Jarak', value: null },
                  { label: '≤ 5 km', value: 5 },
                  { label: '≤ 10 km', value: 10 },
                  { label: '≤ 25 km', value: 25 },
                ] as const
              ).map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setRadius(item.value)}
                  aria-pressed={radius === item.value}
                  className="filter-chip text-xs py-1 px-3"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-ink-muted sm:ml-auto">
              <ArrowDownWideNarrow className="h-4 w-4" />
              <span>Urutkan:</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as 'score' | 'distance')}
                className="rounded-xl border border-line bg-surface px-3 py-1.5 sm:py-2 text-xs sm:text-sm text-ink outline-none focus:border-primary"
              >
                <option value="score">Skor Kecocokan Tertinggi</option>
                <option value="distance" disabled={!location}>
                  Lokasi Terdekat
                </option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {location ? (
              <span className="rounded-full border border-line bg-canvas px-3 py-1.5 font-semibold text-ink-secondary">
                <MapPin className="mr-1 inline h-3.5 w-3.5" />
                Lokasi aktif: {location.latitude.toFixed(4)},{' '}
                {location.longitude.toFixed(4)}
              </span>
            ) : (
              <span className="text-ink-muted">
                Aktifkan lokasi untuk melihat jarak dan mengurutkan partner
                terdekat.
              </span>
            )}
            {locationMessage && (
              <span className="text-ink-muted">{locationMessage}</span>
            )}
          </div>
        </section>

        <div className="space-y-3">
          <button
            type="button"
            aria-expanded={showMap}
            onClick={() => setShowMap(!showMap)}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition shadow-2xs ${
              showMap
                ? 'border-primary bg-primary-tint text-primary'
                : 'border-line-strong bg-surface text-ink-secondary hover:border-primary hover:bg-primary-tint hover:text-primary'
            }`}
          >
            <MapPin className="size-4 text-primary" />
            {showMap ? 'Tutup peta' : 'Lihat peta'}
          </button>
          {showMap && <PartnerMap partners={filtered} />}
        </div>

        {missingSkills && (
          <div className="rounded-2xl border border-warning-border/60 bg-warning-tint p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-ink-secondary">
              <AlertCircle className="size-4 shrink-0 text-warning" />
              <span>
                Lengkapi daftar keahlian di profilmu agar skor kecocokan pertukaran skill
                dengan mentee dan mentor lain lebih akurat.
              </span>
            </div>
            <Link
              href="/dashboard?tab=skills"
              className="inline-flex shrink-0 items-center justify-center rounded-xl border border-warning-border bg-surface px-4 py-2 text-xs font-bold text-warning transition hover:bg-warning-soft/60 shadow-2xs"
            >
              Lengkapi Skill
            </Link>
          </div>
        )}

        {filtered.length ? (
          <section className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((partner) => (
              <article
                key={partner.id}
                className="bg-surface rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-line shadow-soft-card hover:shadow-cloud transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {partner.fotoProfil ? (
                        <img
                          src={partner.fotoProfil}
                          alt=""
                          className="h-12 w-12 rounded-2xl object-cover border border-line shrink-0"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-lg font-extrabold text-primary">
                          {partner.namaLengkap.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h2 className="truncate font-bold text-ink">
                          {partner.namaLengkap}
                        </h2>
                        <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted">
                          <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate text-ink-secondary">
                            {partner.prodi} · {partner.universitas}
                          </span>
                        </p>
                      </div>
                    </div>
                    {partner.isVerifiedMentor && (
                      <span title="Mentor terverifikasi">
                        <CheckCircle2 className="h-5 w-5 shrink-0 fill-success text-white" />
                      </span>
                    )}
                  </div>

                  <p className="mt-3 flex items-center gap-1 text-xs text-ink-muted">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{partner.domisili}</span>
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="rounded-full border border-primary-soft bg-primary-soft px-3 py-1 text-xs font-extrabold text-primary">
                      {partner.matchScore}% Match
                    </span>
                    <span
                      className={
                        partner.isVerifiedMentor
                          ? 'rounded-full border border-success-soft bg-success-tint px-3 py-1 text-xs font-bold text-success'
                          : 'rounded-full border border-line bg-canvas px-3 py-1 text-xs font-bold text-ink-secondary'
                      }
                    >
                      {partner.isVerifiedMentor ? 'Mentor Terverifikasi' : 'Mentee'}
                    </span>
                    {partner.distanceKm !== undefined && (
                      <span className="rounded-full border border-line bg-canvas px-3 py-1 text-xs font-bold text-ink-secondary">
                        {partner.distanceKm} km
                      </span>
                    )}
                  </div>

                  {partner.skillsDitawarkan.length > 0 && (
                    <div className="mt-5 rounded-2xl border border-line bg-canvas p-3">
                      <p className="text-[11px] font-bold uppercase text-ink-secondary">
                        Skill yang dikuasai / ditawarkan
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {partner.skillsDitawarkan.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-lg border border-line bg-surface px-2 py-1 text-xs font-semibold text-ink-secondary"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {partner.skillsDibutuhkan.length > 0 && (
                    <div className="mt-3 rounded-2xl border border-line bg-canvas p-3">
                      <p className="text-[11px] font-bold uppercase text-ink-secondary">
                        Skill yang ingin dipelajari
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {partner.skillsDibutuhkan.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-lg border border-line bg-surface px-2 py-1 text-xs font-semibold text-ink-secondary"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {partner.skillsDitawarkan.length === 0 &&
                    partner.skillsDibutuhkan.length === 0 && (
                      <div className="mt-4 rounded-2xl border border-line bg-canvas p-3 text-xs text-ink-muted">
                        Pengguna ini belum menambahkan rincian keahlian.
                      </div>
                    )}
                </div>

                <div className="mt-5 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        `/chat?partnerId=${encodeURIComponent(partner.id)}&name=${encodeURIComponent(partner.namaLengkap)}`,
                      )
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-xl action-primary px-4 py-3 text-xs font-bold transition shadow-xs"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Pilih Mitra &amp; Lanjut ke Chat
                  </button>
                  {partner.isVerifiedMentor && (
                    <Link
                      href={`/mentors/${partner.id}`}
                      className="flex w-full items-center justify-center rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-xs font-bold text-ink-secondary transition hover:border-primary hover:bg-primary-tint hover:text-primary"
                    >
                      Lihat Profil Mentor
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </section>
        ) : (
          <section className="rounded-3xl border border-line bg-surface p-12 text-center">
            <Users className="mx-auto h-12 w-12 text-ink-muted" />
            <h2 className="mt-3 font-bold text-ink">
              Belum ada partner aktif yang sesuai
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Coba ubah kata pencarian, reset filter kota, atau perluas radius lokasi.
            </p>
          </section>
        )}
      </main>

      <ShopeeLocationModal
        isOpen={showLocationModal}
        onClose={() => setShowLocationModal(false)}
        mode="destination"
        currentLabel={destinationLabel || user.domisili || ''}
        onSelect={(loc) => {
          setLocation({ latitude: loc.latitude, longitude: loc.longitude });
          setDestinationLabel(loc.label);
          setDestinationCity(loc.source === 'manual' ? loc.city : '');
          setSort('distance');
          setLocationMessage(`Menampilkan partner belajar di sekitar ${loc.label}.`);
        }}
        onResetAll={() => {
          setDestinationLabel('');
          setDestinationCity('');
          setRadius(null);
          setLocationMessage('Menampilkan partner dari seluruh kota.');
        }}
      />

      <Footer workspace />
    </div>
  );
}

const DEFAULT_BACKEND_API_URL = 'http://127.0.0.1:8000/api';

export function backendApiUrl(path: string) {
  const baseUrl = (process.env.NEXT_PUBLIC_API_URL || DEFAULT_BACKEND_API_URL)
    .trim()
    .replace(/\/+$/, '');
  return `${baseUrl}/${path.replace(/^\/+/, '')}`;
}

export function normalizeBackendUser(user: any) {
  if (!user) return null;

  return {
    id: Number(user.id),
    namaLengkap: user.nama_lengkap ?? user.namaLengkap ?? '',
    namaPanggilan: user.nama_panggilan ?? user.namaPanggilan ?? '',
    email: user.email ?? '',
    universitas: user.universitas ?? '',
    prodi: user.prodi ?? '',
    semester: user.semester ?? '',
    domisili: user.domisili ?? '',
    tglLahir: user.tgl_lahir ?? user.tglLahir ?? '',
    bio: user.bio ?? '',
    fotoProfil: user.foto_profil ?? user.fotoProfil ?? '',
    modeSesi: user.mode_sesi ?? user.modeSesi ?? 'Fleksibel',
    role: user.role ?? 'Mentee',
    statusMentor: user.status_mentor ?? user.statusMentor ?? 'NONE',
    dokumenKredensial:
      user.dokumen_kredensial ?? user.dokumenKredensial ?? '',
    totalPoin: Number(user.total_poin ?? user.totalPoin ?? 0),
    onboardingCompleted: Boolean(
      user.onboarding_completed ?? user.onboardingCompleted ?? false,
    ),
    skills: user.skills ?? [],
  };
}

export async function requestBackend(
  req: Request,
  path: string,
  init: RequestInit = {},
) {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
    || req.headers.get('cookie')?.match(/(?:^|;\s*)mentora_token=([^;]+)/)?.[1];
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${decodeURIComponent(token)}`);

  return fetch(backendApiUrl(path), {
    ...init,
    headers,
    cache: 'no-store',
  });
}

export function normalizeBackendProfile(profile: any) {
  const user = normalizeBackendUser(profile);
  if (!user) return null;
  return {
    ...user,
    latitude: profile.latitude ?? null,
    longitude: profile.longitude ?? null,
  };
}

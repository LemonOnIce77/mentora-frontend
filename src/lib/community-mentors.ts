export interface CommunityMentor {
  id: number;
  namaLengkap: string;
  namaPanggilan: string;
  universitas: string;
  prodi: string;
  semester: string;
  domisili: string;
  city: string;
  latitude: number;
  longitude: number;
  bio: string;
  fotoProfil: string;
  role: string;
  statusMentor: string;
  totalPoin: number;
  modeSesi: string;
  skills: Array<{
    id: number;
    skill: { id: number; namaSkill: string; kategori: string };
  }>;
}

export const CITY_COORDINATES: Record<string, { lat: number; lng: number; label: string }> = {
  bandung: { lat: -6.9733, lng: 107.6303, label: "Bandung" },
  depok: { lat: -6.3646, lng: 106.8287, label: "Depok" },
  jakarta: { lat: -6.2088, lng: 106.8456, label: "Jakarta" },
  surabaya: { lat: -7.2824, lng: 112.7949, label: "Surabaya" },
  yogyakarta: { lat: -7.7713, lng: 110.3775, label: "Yogyakarta" },
  malang: { lat: -7.9525, lng: 112.6139, label: "Malang" },
  semarang: { lat: -7.0507, lng: 110.4381, label: "Semarang" },
  surakarta: { lat: -7.5588, lng: 110.8565, label: "Surakarta" },
  medan: { lat: 3.5621, lng: 98.6565, label: "Medan" },
};

export function extractCityName(domisili?: string | null): string {
  if (!domisili) return "Lainnya";
  const lower = domisili.toLowerCase();
  for (const [key, info] of Object.entries(CITY_COORDINATES)) {
    if (lower.includes(key)) return info.label;
  }
  const firstPart = domisili.split(",")[0]?.trim();
  return firstPart || "Lainnya";
}

export function resolveCoordinates(
  domisili?: string | null,
  latitude?: number | null,
  longitude?: number | null,
  seedOffset = 0,
): { latitude: number; longitude: number } {
  if (
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude)
  ) {
    return { latitude, longitude };
  }
  const lower = (domisili || "").toLowerCase();
  for (const [key, info] of Object.entries(CITY_COORDINATES)) {
    if (lower.includes(key)) {
      return {
        latitude: Number((info.lat + ((seedOffset % 5) - 2) * 0.0045).toFixed(5)),
        longitude: Number((info.lng + (((seedOffset * 3) % 5) - 2) * 0.0045).toFixed(5)),
      };
    }
  }
  return {
    latitude: Number((-6.9733 + ((seedOffset % 5) - 2) * 0.005).toFixed(5)),
    longitude: Number((107.6303 + (((seedOffset * 2) % 5) - 2) * 0.005).toFixed(5)),
  };
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = (n: number) => (n * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

export const DEFAULT_COMMUNITY_MENTORS: CommunityMentor[] = [
  {
    id: 4,
    namaLengkap: "Sulthoni Prima Rafasya",
    namaPanggilan: "Sulthoni",
    universitas: "Universitas Telkom",
    prodi: "Informatika",
    semester: "6",
    domisili: "Bandung, Jawa Barat",
    city: "Bandung",
    latitude: -6.9731,
    longitude: 107.6308,
    bio: "Pengembang fullstack dan pegiat competitive programming. Senang berbagi logika pemrograman dan backend web.",
    fotoProfil: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80",
    role: "Mentor",
    statusMentor: "APPROVED",
    totalPoin: 45,
    modeSesi: "Fleksibel",
    skills: [
      { id: 20, skill: { id: 20, namaSkill: "Programming", kategori: "Pemrograman Web" } },
      { id: 21, skill: { id: 21, namaSkill: "Web Development", kategori: "Pemrograman Web" } },
    ],
  },
  {
    id: 5,
    namaLengkap: "Aulia Rahisa Putri",
    namaPanggilan: "Aulia",
    universitas: "Universitas Telkom",
    prodi: "Desain Komunikasi Visual",
    semester: "4",
    domisili: "Depok, Jawa Barat",
    city: "Depok",
    latitude: -6.3646,
    longitude: 106.8287,
    bio: "Mahasiswa DKV yang berfokus pada desain produk, visual branding, dan perancangan prototipe interaktif di Figma.",
    fotoProfil: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&auto=format&fit=crop&q=80",
    role: "Mentor",
    statusMentor: "APPROVED",
    totalPoin: 30,
    modeSesi: "Online",
    skills: [
      { id: 16, skill: { id: 16, namaSkill: "UI/UX Design", kategori: "Desain UI/UX" } },
      { id: 17, skill: { id: 17, namaSkill: "Figma", kategori: "Desain UI/UX" } },
      { id: 19, skill: { id: 19, namaSkill: "Design Thinking", kategori: "Desain UI/UX" } },
    ],
  },
  {
    id: 7,
    namaLengkap: "Nara Pratama",
    namaPanggilan: "Nara",
    universitas: "Institut Teknologi Sepuluh Nopember",
    prodi: "Sistem Informasi",
    semester: "6",
    domisili: "Surabaya, Jawa Timur",
    city: "Surabaya",
    latitude: -7.2824,
    longitude: 112.7949,
    bio: "Senang mengulik dasar logika pemrograman, HTML, CSS, hingga web modern secara bertahap dan santai.",
    fotoProfil: "",
    role: "Mentor",
    statusMentor: "APPROVED",
    totalPoin: 20,
    modeSesi: "Fleksibel",
    skills: [
      { id: 20, skill: { id: 20, namaSkill: "Programming", kategori: "Pemrograman Web" } },
      { id: 21, skill: { id: 21, namaSkill: "Web Development", kategori: "Pemrograman Web" } },
    ],
  },
  {
    id: 901,
    namaLengkap: "Rangga Pratama",
    namaPanggilan: "Rangga",
    universitas: "Universitas Telkom",
    prodi: "Teknik Informatika",
    semester: "6",
    domisili: "Bandung, Jawa Barat",
    city: "Bandung",
    latitude: -6.9685,
    longitude: 107.6342,
    bio: "Fokus ke struktur data, algoritma, dan persiapan technical interview untuk magang pertama kamu.",
    fotoProfil: "",
    role: "Mentor",
    statusMentor: "APPROVED",
    totalPoin: 41,
    modeSesi: "Fleksibel",
    skills: [
      { id: 101, skill: { id: 1, namaSkill: "Programming", kategori: "Teknologi" } },
      { id: 102, skill: { id: 2, namaSkill: "Data Analysis", kategori: "Data" } },
    ],
  },
  {
    id: 902,
    namaLengkap: "Alya Syahrani",
    namaPanggilan: "Alya",
    universitas: "Universitas Telkom",
    prodi: "Desain Komunikasi Visual",
    semester: "4",
    domisili: "Bandung, Jawa Barat",
    city: "Bandung",
    latitude: -6.9792,
    longitude: 107.6261,
    bio: "Membantu menyusun case study portofolio UI/UX dari riset kecil sampai prototipe yang rapi di Figma.",
    fotoProfil: "",
    role: "Mentor",
    statusMentor: "APPROVED",
    totalPoin: 33,
    modeSesi: "Fleksibel",
    skills: [
      { id: 103, skill: { id: 3, namaSkill: "UI/UX Design", kategori: "Desain" } },
      { id: 106, skill: { id: 17, namaSkill: "Figma", kategori: "Desain" } },
    ],
  },
  {
    id: 903,
    namaLengkap: "Bima Saputra",
    namaPanggilan: "Bima",
    universitas: "Institut Teknologi Sepuluh Nopember",
    prodi: "Teknik Informatika",
    semester: "5",
    domisili: "Surabaya, Jawa Timur",
    city: "Surabaya",
    latitude: -7.2756,
    longitude: 112.7892,
    bio: "Ngulik React, API, dan deployment. Senang menemani teman yang baru pertama kali membangun aplikasi web utuh.",
    fotoProfil: "",
    role: "Mentor",
    statusMentor: "APPROVED",
    totalPoin: 18,
    modeSesi: "Online",
    skills: [
      { id: 104, skill: { id: 4, namaSkill: "Web Development", kategori: "Teknologi" } },
      { id: 105, skill: { id: 1, namaSkill: "Programming", kategori: "Teknologi" } },
    ],
  },
  {
    id: 904,
    namaLengkap: "Dinda Maharani",
    namaPanggilan: "Dinda",
    universitas: "Universitas Indonesia",
    prodi: "Statistika",
    semester: "6",
    domisili: "Jakarta Selatan",
    city: "Jakarta",
    latitude: -6.2297,
    longitude: 106.8295,
    bio: "Mengolah data skripsi dengan Python dan SPSS, serta membantu membuat visualisasi data yang mudah dipahami.",
    fotoProfil: "",
    role: "Mentor",
    statusMentor: "APPROVED",
    totalPoin: 52,
    modeSesi: "Fleksibel",
    skills: [
      { id: 107, skill: { id: 5, namaSkill: "Data Analysis", kategori: "Data" } },
      { id: 108, skill: { id: 1, namaSkill: "Programming", kategori: "Teknologi" } },
    ],
  },
];

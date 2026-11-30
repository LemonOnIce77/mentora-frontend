export interface CommunityMentor {
  id: number;
  namaLengkap: string;
  namaPanggilan: string;
  email?: string;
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

export interface IndonesiaCityOption {
  city: string;
  province: string;
  lat: number;
  lng: number;
  areas: Array<{ name: string; lat: number; lng: number }>;
}

export const INDONESIA_LOCATIONS: IndonesiaCityOption[] = [
  {
    city: "Bandung",
    province: "Jawa Barat",
    lat: -6.9733,
    lng: 107.6303,
    areas: [
      { name: "Bojongsoang (Telkom University)", lat: -6.9733, lng: 107.6303 },
      { name: "Coblong / Dago (ITB & UNPAD)", lat: -6.8915, lng: 107.6107 },
      { name: "Sukasari / Setiabudi (UPI)", lat: -6.8611, lng: 107.5943 },
      { name: "Buahbatu / Lengkong", lat: -6.9474, lng: 107.6388 },
    ],
  },
  {
    city: "Malang",
    province: "Jawa Timur",
    lat: -7.9525,
    lng: 112.6139,
    areas: [
      { name: "Lowokwaru (UB, UM & Polinema)", lat: -7.9525, lng: 112.6139 },
      { name: "Klojen / Pusat Kota Malang", lat: -7.9778, lng: 112.6341 },
      { name: "Blimbing / Soekarno Hatta", lat: -7.9436, lng: 112.6423 },
      { name: "Sukun / Dieng", lat: -7.9889, lng: 112.6152 },
    ],
  },
  {
    city: "Surabaya",
    province: "Jawa Timur",
    lat: -7.2824,
    lng: 112.7949,
    areas: [
      { name: "Sukolilo / Keputih (ITS)", lat: -7.2824, lng: 112.7949 },
      { name: "Gubeng / Dharmawangsa (UNAIR)", lat: -7.2719, lng: 112.7586 },
      { name: "Rungkut / UPN Veteran Jatim", lat: -7.3333, lng: 112.7885 },
      { name: "Wonokromo / Ketintang (UNESA)", lat: -7.3132, lng: 112.7286 },
    ],
  },
  {
    city: "Depok",
    province: "Jawa Barat",
    lat: -6.3646,
    lng: 106.8287,
    areas: [
      { name: "Beji / Margonda (UI & Gunadarma)", lat: -6.3646, lng: 106.8287 },
      { name: "Kukusan / Pondok Cina", lat: -6.3688, lng: 106.8194 },
      { name: "Cimanggis / Kelapa Dua", lat: -6.3547, lng: 106.8435 },
    ],
  },
  {
    city: "Jakarta",
    province: "DKI Jakarta",
    lat: -6.2088,
    lng: 106.8456,
    areas: [
      { name: "Jakarta Selatan (Setiabudi / Tebet)", lat: -6.2297, lng: 106.8295 },
      { name: "Jakarta Barat (Kemanggisan / Grogol)", lat: -6.2016, lng: 106.7824 },
      { name: "Jakarta Pusat (Salemba / Menteng)", lat: -6.1931, lng: 106.8491 },
      { name: "Jakarta Timur (Rawamangun / UNJ)", lat: -6.1944, lng: 106.8794 },
    ],
  },
  {
    city: "Yogyakarta",
    province: "DI Yogyakarta",
    lat: -7.7713,
    lng: 110.3775,
    areas: [
      { name: "Bulaksumur / Sleman (UGM & UNY)", lat: -7.7713, lng: 110.3775 },
      { name: "Depok / Gejayan / Seturan", lat: -7.7689, lng: 110.4087 },
      { name: "Umbulharjo / Gondokusuman", lat: -7.7956, lng: 110.3881 },
    ],
  },
  {
    city: "Semarang",
    province: "Jawa Tengah",
    lat: -7.0507,
    lng: 110.4381,
    areas: [
      { name: "Tembalang (UNDIP)", lat: -7.0507, lng: 110.4381 },
      { name: "Sekaran / Gunungpati (UNNES)", lat: -7.0503, lng: 110.3924 },
      { name: "Banyumanik / Simpang Lima", lat: -7.0156, lng: 110.4196 },
    ],
  },
  {
    city: "Surakarta",
    province: "Jawa Tengah",
    lat: -7.5588,
    lng: 110.8565,
    areas: [
      { name: "Jebres / Kentingan (UNS)", lat: -7.5588, lng: 110.8565 },
      { name: "Kartasura / Pabelan (UMS)", lat: -7.5572, lng: 110.7706 },
    ],
  },
  {
    city: "Tangerang Selatan",
    province: "Banten",
    lat: -6.3019,
    lng: 106.6647,
    areas: [
      { name: "BSD City / Serpong", lat: -6.3019, lng: 106.6647 },
      { name: "Ciputat / UIN Jakarta", lat: -6.3065, lng: 106.7563 },
    ],
  },
  {
    city: "Bogor",
    province: "Jawa Barat",
    lat: -6.5569,
    lng: 106.726,
    areas: [
      { name: "Dramaga (IPB University)", lat: -6.5569, lng: 106.726 },
      { name: "Bogor Tengah / Baranangsiang", lat: -6.6018, lng: 106.8058 },
    ],
  },
  {
    city: "Medan",
    province: "Sumatera Utara",
    lat: 3.5621,
    lng: 98.6565,
    areas: [
      { name: "Padang Bulan (USU)", lat: 3.5621, lng: 98.6565 },
      { name: "Medan Baru / Pusat Kota", lat: 3.5852, lng: 98.6756 },
    ],
  },
  {
    city: "Denpasar",
    province: "Bali",
    lat: -8.6705,
    lng: 115.2126,
    areas: [
      { name: "Jimbaran / Bukit (UNUD)", lat: -8.7984, lng: 115.1725 },
      { name: "Denpasar Barat / Renon", lat: -8.6705, lng: 115.2126 },
    ],
  },
  {
    city: "Makassar",
    province: "Sulawesi Selatan",
    lat: -5.1322,
    lng: 119.4882,
    areas: [
      { name: "Tamalanrea (UNHAS)", lat: -5.1322, lng: 119.4882 },
      { name: "Panakkukang / Pusat Kota", lat: -5.1477, lng: 119.4327 },
    ],
  },
];

export const CITY_COORDINATES: Record<string, { lat: number; lng: number; label: string }> = {
  bandung: { lat: -6.9733, lng: 107.6303, label: "Bandung" },
  depok: { lat: -6.3646, lng: 106.8287, label: "Depok" },
  jakarta: { lat: -6.2088, lng: 106.8456, label: "Jakarta" },
  surabaya: { lat: -7.2824, lng: 112.7949, label: "Surabaya" },
  yogyakarta: { lat: -7.7713, lng: 110.3775, label: "Yogyakarta" },
  jogja: { lat: -7.7713, lng: 110.3775, label: "Yogyakarta" },
  malang: { lat: -7.9525, lng: 112.6139, label: "Malang" },
  semarang: { lat: -7.0507, lng: 110.4381, label: "Semarang" },
  surakarta: { lat: -7.5588, lng: 110.8565, label: "Surakarta" },
  solo: { lat: -7.5588, lng: 110.8565, label: "Surakarta" },
  tangerang: { lat: -6.3019, lng: 106.6647, label: "Tangerang Selatan" },
  bogor: { lat: -6.5569, lng: 106.726, label: "Bogor" },
  medan: { lat: 3.5621, lng: 98.6565, label: "Medan" },
  denpasar: { lat: -8.6705, lng: 115.2126, label: "Denpasar" },
  makassar: { lat: -5.1322, lng: 119.4882, label: "Makassar" },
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
    email: "sulthoni@telkomuniversity.ac.id",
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
    email: "aulia@mentora.com",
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
    email: "nara@its.ac.id",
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
    email: "rangga.pratama@student.telkomuniversity.ac.id",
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
    email: "alya.syahrani@student.telkomuniversity.ac.id",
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
    email: "bima.saputra@its.ac.id",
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
    email: "dinda.maharani@ui.ac.id",
    universitas: "Universitas Indonesia",
    prodi: "Statistika",
    semester: "6",
    domisili: "Jakarta Selatan, DKI Jakarta",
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
  {
    id: 907,
    namaLengkap: "Farhan Hakim",
    namaPanggilan: "Farhan",
    email: "farhan.hakim@student.ub.ac.id",
    universitas: "Universitas Brawijaya",
    prodi: "Teknik Informatika",
    semester: "6",
    domisili: "Lowokwaru, Malang, Jawa Timur",
    city: "Malang",
    latitude: -7.9525,
    longitude: 112.6139,
    bio: "Aktif membimbing pengembangan aplikasi web modern dan pengolahan data di sekitar kampus UB dan Soekarno Hatta Malang.",
    fotoProfil: "",
    role: "Mentor",
    statusMentor: "APPROVED",
    totalPoin: 38,
    modeSesi: "Fleksibel",
    skills: [
      { id: 109, skill: { id: 3, namaSkill: "Web Development", kategori: "Teknologi" } },
      { id: 110, skill: { id: 4, namaSkill: "Programming", kategori: "Teknologi" } },
      { id: 111, skill: { id: 5, namaSkill: "Data Analysis", kategori: "Data" } },
    ],
  },
  {
    id: 908,
    namaLengkap: "Keisha Nabila",
    namaPanggilan: "Keisha",
    email: "keisha.nabila@students.um.ac.id",
    universitas: "Universitas Negeri Malang",
    prodi: "Desain Komunikasi Visual",
    semester: "5",
    domisili: "Klojen, Malang, Jawa Timur",
    city: "Malang",
    latitude: -7.9614,
    longitude: 112.6175,
    bio: "Berbagi seputar UI/UX Design, riset pengguna, Figma, dan presentasi karya di area Lowokwaru dan Klojen Malang.",
    fotoProfil: "",
    role: "Mentor",
    statusMentor: "APPROVED",
    totalPoin: 29,
    modeSesi: "Fleksibel",
    skills: [
      { id: 112, skill: { id: 1, namaSkill: "UI/UX Design", kategori: "Desain" } },
      { id: 113, skill: { id: 2, namaSkill: "Figma", kategori: "Desain" } },
      { id: 114, skill: { id: 6, namaSkill: "Public Speaking", kategori: "Komunikasi" } },
    ],
  },
  {
    id: 909,
    namaLengkap: "Raka Mahendra",
    namaPanggilan: "Raka",
    email: "raka.mahendra@mail.ugm.ac.id",
    universitas: "Universitas Gadjah Mada",
    prodi: "Ilmu Komputer",
    semester: "7",
    domisili: "Sleman, Yogyakarta, DI Yogyakarta",
    city: "Yogyakarta",
    latitude: -7.7713,
    longitude: 110.3775,
    bio: "Membantu pembelajaran machine learning, data analysis, dan persiapan lomba karya tulis ilmiah di area kampus Jogja.",
    fotoProfil: "",
    role: "Mentor",
    statusMentor: "APPROVED",
    totalPoin: 47,
    modeSesi: "Fleksibel",
    skills: [
      { id: 115, skill: { id: 5, namaSkill: "Data Analysis", kategori: "Data" } },
      { id: 116, skill: { id: 11, namaSkill: "Machine Learning", kategori: "Teknologi" } },
      { id: 117, skill: { id: 4, namaSkill: "Programming", kategori: "Teknologi" } },
    ],
  },
  {
    id: 910,
    namaLengkap: "Naufal Rizky",
    namaPanggilan: "Naufal",
    email: "naufal.rizky@students.undip.ac.id",
    universitas: "Universitas Diponegoro",
    prodi: "Teknik Komputer",
    semester: "6",
    domisili: "Tembalang, Semarang, Jawa Tengah",
    city: "Semarang",
    latitude: -7.0507,
    longitude: 110.4381,
    bio: "Siap diskusi mengenai jaringan komputer, backend web, dan persiapan presentasi bahasa Inggris di kawasan Tembalang.",
    fotoProfil: "",
    role: "Mentor",
    statusMentor: "APPROVED",
    totalPoin: 26,
    modeSesi: "Fleksibel",
    skills: [
      { id: 118, skill: { id: 3, namaSkill: "Web Development", kategori: "Teknologi" } },
      { id: 119, skill: { id: 7, namaSkill: "English", kategori: "Bahasa" } },
    ],
  },
];

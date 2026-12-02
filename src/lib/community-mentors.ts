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

export const DEFAULT_COMMUNITY_MENTORS: CommunityMentor[] = [];

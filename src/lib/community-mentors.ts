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
  // Aceh
  {
    city: "Banda Aceh",
    province: "Aceh",
    lat: 5.5483,
    lng: 95.3238,
    areas: [
      { name: "Kopelma Darussalam (USK & UIN Ar-Raniry)", lat: 5.5715, lng: 95.3676 },
      { name: "Baiturrahman / Pusat Kota Banda Aceh", lat: 5.5536, lng: 95.3173 },
    ],
  },
  {
    city: "Lhokseumawe",
    province: "Aceh",
    lat: 5.1801,
    lng: 97.1507,
    areas: [
      { name: "Muara Satu / Bukit Indah (UNIMAL)", lat: 5.2031, lng: 97.0642 },
      { name: "Banda Sakti / Pusat Kota", lat: 5.1801, lng: 97.1507 },
    ],
  },
  // Sumatera Utara
  {
    city: "Medan",
    province: "Sumatera Utara",
    lat: 3.5621,
    lng: 98.6565,
    areas: [
      { name: "Padang Bulan (USU)", lat: 3.5621, lng: 98.6565 },
      { name: "Medan Tembung / Pancing (UNIMED & UIN SU)", lat: 3.6067, lng: 98.7176 },
      { name: "Medan Baru / Pusat Kota", lat: 3.5852, lng: 98.6756 },
    ],
  },
  {
    city: "Pematangsiantar",
    province: "Sumatera Utara",
    lat: 2.9595,
    lng: 99.0687,
    areas: [{ name: "Siantar Barat / Pusat Kota", lat: 2.9595, lng: 99.0687 }],
  },
  // Sumatera Barat
  {
    city: "Padang",
    province: "Sumatera Barat",
    lat: -0.9471,
    lng: 100.4172,
    areas: [
      { name: "Limau Manis (UNAND)", lat: -0.9145, lng: 100.4606 },
      { name: "Air Tawar (UNP)", lat: -0.8975, lng: 100.3508 },
      { name: "Padang Barat / Pusat Kota", lat: -0.9471, lng: 100.4172 },
    ],
  },
  {
    city: "Bukittinggi",
    province: "Sumatera Barat",
    lat: -0.3056,
    lng: 100.3692,
    areas: [{ name: "Guguk Panjang / Jam Gadang", lat: -0.3056, lng: 100.3692 }],
  },
  // Riau
  {
    city: "Pekanbaru",
    province: "Riau",
    lat: 0.4789,
    lng: 101.3806,
    areas: [
      { name: "Panam / Tampan (UNRI & UIN Suska)", lat: 0.4789, lng: 101.3806 },
      { name: "Marpoyan Damai (UIR)", lat: 0.4487, lng: 101.4525 },
      { name: "Sukajadi / Pusat Kota Pekanbaru", lat: 0.5262, lng: 101.4478 },
    ],
  },
  // Kepulauan Riau
  {
    city: "Batam",
    province: "Kepulauan Riau",
    lat: 1.0456,
    lng: 104.0305,
    areas: [
      { name: "Batam Center (Polibatam)", lat: 1.1187, lng: 104.0484 },
      { name: "Nagoya / Lubuk Baja", lat: 1.1422, lng: 104.0114 },
    ],
  },
  {
    city: "Tanjungpinang",
    province: "Kepulauan Riau",
    lat: 0.9186,
    lng: 104.4556,
    areas: [{ name: "Senggarang / Dompak (UMRAH)", lat: 0.9186, lng: 104.4556 }],
  },
  // Jambi
  {
    city: "Jambi",
    province: "Jambi",
    lat: -1.6101,
    lng: 103.6131,
    areas: [
      { name: "Mendalo Darat (UNJA)", lat: -1.6122, lng: 103.5194 },
      { name: "Telanaipura / Pusat Kota Jambi", lat: -1.6101, lng: 103.6131 },
    ],
  },
  // Bengkulu
  {
    city: "Bengkulu",
    province: "Bengkulu",
    lat: -3.7586,
    lng: 102.2736,
    areas: [
      { name: "Kandang Limun (UNIB)", lat: -3.7586, lng: 102.2736 },
      { name: "Ratu Samban / Pusat Kota", lat: -3.7928, lng: 102.2608 },
    ],
  },
  // Sumatera Selatan
  {
    city: "Palembang",
    province: "Sumatera Selatan",
    lat: -2.9761,
    lng: 104.7754,
    areas: [
      { name: "Bukit Besar / Ilir Barat (UNSRI Palembang)", lat: -2.9844, lng: 104.7322 },
      { name: "Indralaya (UNSRI Kampus Induk)", lat: -3.2197, lng: 104.6476 },
      { name: "Kemuning / Pusat Kota", lat: -2.9562, lng: 104.7493 },
    ],
  },
  // Kepulauan Bangka Belitung
  {
    city: "Pangkalpinang",
    province: "Kepulauan Bangka Belitung",
    lat: -2.1316,
    lng: 106.1169,
    areas: [
      { name: "Balun Ijuk (UBB)", lat: -2.0751, lng: 106.0774 },
      { name: "Bukit Intan / Pusat Kota", lat: -2.1316, lng: 106.1169 },
    ],
  },
  // Lampung
  {
    city: "Bandar Lampung",
    province: "Lampung",
    lat: -5.3645,
    lng: 105.2435,
    areas: [
      { name: "Gedong Meneng / Rajabasa (UNILA)", lat: -5.3645, lng: 105.2435 },
      { name: "Way Halim / Sukarame (ITERA & UIN Raden Intan)", lat: -5.3582, lng: 105.3148 },
      { name: "Tanjung Karang / Pusat Kota", lat: -5.4292, lng: 105.261 },
    ],
  },
  // Banten
  {
    city: "Tangerang Selatan",
    province: "Banten",
    lat: -6.3019,
    lng: 106.6647,
    areas: [
      { name: "BSD City / Serpong", lat: -6.3019, lng: 106.6647 },
      { name: "Ciputat (UIN Jakarta)", lat: -6.3065, lng: 106.7563 },
      { name: "Bintaro / Pondok Aren", lat: -6.2768, lng: 106.7235 },
    ],
  },
  {
    city: "Tangerang",
    province: "Banten",
    lat: -6.1783,
    lng: 106.6319,
    areas: [
      { name: "Kelapa Dua / Gading Serpong (UMN)", lat: -6.2564, lng: 106.6184 },
      { name: "Karawaci / Cikokol (UPH & UMT)", lat: -6.2244, lng: 106.6105 },
    ],
  },
  {
    city: "Serang",
    province: "Banten",
    lat: -6.12,
    lng: 106.1503,
    areas: [
      { name: "Pakupatan / Sindangsari (UNTIRTA)", lat: -6.1205, lng: 106.1952 },
      { name: "Pusat Kota Serang", lat: -6.12, lng: 106.1503 },
    ],
  },
  // DKI Jakarta
  {
    city: "Jakarta",
    province: "DKI Jakarta",
    lat: -6.2088,
    lng: 106.8456,
    areas: [
      { name: "Jakarta Selatan (Setiabudi / Tebet / Kebayoran)", lat: -6.2297, lng: 106.8295 },
      { name: "Jakarta Barat (Kemanggisan / Grogol - BINUS & Untar)", lat: -6.2016, lng: 106.7824 },
      { name: "Jakarta Pusat (Salemba / Menteng)", lat: -6.1931, lng: 106.8491 },
      { name: "Jakarta Timur (Rawamangun / UNJ)", lat: -6.1944, lng: 106.8794 },
      { name: "Jakarta Utara (Kelapa Gading / Sunter)", lat: -6.1574, lng: 106.9061 },
    ],
  },
  // Jawa Barat
  {
    city: "Bandung",
    province: "Jawa Barat",
    lat: -6.9733,
    lng: 107.6303,
    areas: [
      { name: "Bojongsoang / Dayeuhkolot (Telkom University)", lat: -6.9733, lng: 107.6303 },
      { name: "Coblong / Dago (ITB & UNPAD)", lat: -6.8915, lng: 107.6107 },
      { name: "Sukasari / Setiabudi (UPI)", lat: -6.8611, lng: 107.5943 },
      { name: "Buahbatu / Lengkong", lat: -6.9474, lng: 107.6388 },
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
    city: "Bekasi",
    province: "Jawa Barat",
    lat: -6.2383,
    lng: 106.9756,
    areas: [
      { name: "Bekasi Selatan / Summarecon", lat: -6.2244, lng: 107.001 },
      { name: "Bekasi Barat / Kalimalang", lat: -6.2474, lng: 106.9718 },
      { name: "Cikarang / Jababeka (President University)", lat: -6.2849, lng: 107.1707 },
    ],
  },
  {
    city: "Sumedang",
    province: "Jawa Barat",
    lat: -6.9261,
    lng: 107.7726,
    areas: [{ name: "Jatinangor (UNPAD, ITB & IPDN)", lat: -6.9261, lng: 107.7726 }],
  },
  {
    city: "Cirebon",
    province: "Jawa Barat",
    lat: -6.732,
    lng: 108.5523,
    areas: [{ name: "Kesambi / Kejaksan", lat: -6.732, lng: 108.5523 }],
  },
  {
    city: "Tasikmalaya",
    province: "Jawa Barat",
    lat: -7.3274,
    lng: 108.2207,
    areas: [{ name: "Tawang / Kahuripan (UNSIL)", lat: -7.3497, lng: 108.2236 }],
  },
  // Jawa Tengah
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
    city: "Purwokerto",
    province: "Jawa Tengah",
    lat: -7.4161,
    lng: 109.2544,
    areas: [
      { name: "Grendeng (UNSOED)", lat: -7.4095, lng: 109.2535 },
      { name: "Purwokerto Selatan (Telkom University Purwokerto)", lat: -7.4352, lng: 109.2491 },
    ],
  },
  {
    city: "Salatiga",
    province: "Jawa Tengah",
    lat: -7.3305,
    lng: 110.5084,
    areas: [{ name: "Sidorejo (UKSW)", lat: -7.3211, lng: 110.4981 }],
  },
  // DI Yogyakarta
  {
    city: "Yogyakarta",
    province: "DI Yogyakarta",
    lat: -7.7713,
    lng: 110.3775,
    areas: [
      { name: "Bulaksumur / Sleman (UGM & UNY)", lat: -7.7713, lng: 110.3775 },
      { name: "Depok / Gejayan / Seturan (UPN & Atma Jaya)", lat: -7.7689, lng: 110.4087 },
      { name: "Kasihan / Tamantirto (UMY)", lat: -7.8112, lng: 110.3219 },
      { name: "Umbulharjo / Gondokusuman", lat: -7.7956, lng: 110.3881 },
    ],
  },
  // Jawa Timur
  {
    city: "Surabaya",
    province: "Jawa Timur",
    lat: -7.2824,
    lng: 112.7949,
    areas: [
      { name: "Sukolilo / Keputih (ITS)", lat: -7.2824, lng: 112.7949 },
      { name: "Gubeng / Dharmawangsa (UNAIR)", lat: -7.2719, lng: 112.7586 },
      { name: "Rungkut / Gunung Anyar (UPN Veteran Jatim)", lat: -7.3333, lng: 112.7885 },
      { name: "Wonokromo / Ketintang (Telkom University Surabaya & UNESA)", lat: -7.3132, lng: 112.7286 },
    ],
  },
  {
    city: "Malang",
    province: "Jawa Timur",
    lat: -7.9525,
    lng: 112.6139,
    areas: [
      { name: "Lowokwaru (UB, UM & Polinema)", lat: -7.9525, lng: 112.6139 },
      { name: "Tlogomas / Dau (UMM)", lat: -7.9214, lng: 112.5993 },
      { name: "Klojen / Pusat Kota Malang", lat: -7.9778, lng: 112.6341 },
      { name: "Blimbing / Soekarno Hatta", lat: -7.9436, lng: 112.6423 },
    ],
  },
  {
    city: "Sidoarjo",
    province: "Jawa Timur",
    lat: -7.4478,
    lng: 112.7183,
    areas: [{ name: "Waru / Pusat Sidoarjo", lat: -7.4478, lng: 112.7183 }],
  },
  {
    city: "Jember",
    province: "Jawa Timur",
    lat: -8.1659,
    lng: 113.7169,
    areas: [{ name: "Sumbersari / Tegalboto (UNEJ)", lat: -8.1659, lng: 113.7169 }],
  },
  {
    city: "Kediri",
    province: "Jawa Timur",
    lat: -7.848,
    lng: 112.0178,
    areas: [{ name: "Mojoroto / Pusat Kota Kediri", lat: -7.848, lng: 112.0178 }],
  },
  // Bali
  {
    city: "Denpasar",
    province: "Bali",
    lat: -8.6705,
    lng: 115.2126,
    areas: [
      { name: "Jimbaran / Bukit (UNUD)", lat: -8.7984, lng: 115.1725 },
      { name: "Denpasar Barat / Renon (UNUD Sudirman)", lat: -8.6705, lng: 115.2126 },
    ],
  },
  {
    city: "Singaraja",
    province: "Bali",
    lat: -8.112,
    lng: 115.0882,
    areas: [{ name: "Buleleng (UNDIKSHA)", lat: -8.1159, lng: 115.0875 }],
  },
  // Nusa Tenggara Barat
  {
    city: "Mataram",
    province: "Nusa Tenggara Barat",
    lat: -8.5865,
    lng: 116.0922,
    areas: [
      { name: "Gomong / Selaparang (UNRAM)", lat: -8.5865, lng: 116.0922 },
      { name: "Cakranegara / Pusat Kota Mataram", lat: -8.5833, lng: 116.1167 },
    ],
  },
  // Nusa Tenggara Timur
  {
    city: "Kupang",
    province: "Nusa Tenggara Timur",
    lat: -10.1574,
    lng: 123.6664,
    areas: [
      { name: "Penfui (UNDANA)", lat: -10.1574, lng: 123.6664 },
      { name: "Oebobo / Pusat Kota Kupang", lat: -10.1772, lng: 123.607 },
    ],
  },
  // Kalimantan Barat
  {
    city: "Pontianak",
    province: "Kalimantan Barat",
    lat: -0.0558,
    lng: 109.3484,
    areas: [
      { name: "Bansir Laut / Pontianak Tenggara (UNTAN)", lat: -0.0558, lng: 109.3484 },
      { name: "Pontianak Kota / Pusat Kota", lat: -0.0263, lng: 109.3425 },
    ],
  },
  // Kalimantan Tengah
  {
    city: "Palangka Raya",
    province: "Kalimantan Tengah",
    lat: -2.2161,
    lng: 113.8973,
    areas: [
      { name: "Tanjung Nyaho / Jekan Raya (UPR)", lat: -2.2161, lng: 113.8973 },
      { name: "Pahandut / Pusat Kota", lat: -2.2136, lng: 113.9108 },
    ],
  },
  // Kalimantan Selatan
  {
    city: "Banjarmasin",
    province: "Kalimantan Selatan",
    lat: -3.2974,
    lng: 114.5881,
    areas: [
      { name: "Kayutangi / Banjarmasin Utara (ULM)", lat: -3.2974, lng: 114.5881 },
      { name: "Banjarbaru Selatan (ULM Banjarbaru)", lat: -3.4437, lng: 114.8442 },
    ],
  },
  // Kalimantan Timur
  {
    city: "Samarinda",
    province: "Kalimantan Timur",
    lat: -0.4682,
    lng: 117.1561,
    areas: [
      { name: "Gunung Kelua (UNMUL)", lat: -0.4682, lng: 117.1561 },
      { name: "Samarinda Ulu / Pusat Kota", lat: -0.5022, lng: 117.1536 },
    ],
  },
  {
    city: "Balikpapan",
    province: "Kalimantan Timur",
    lat: -1.1489,
    lng: 116.8619,
    areas: [
      { name: "Karang Joang (ITK)", lat: -1.1489, lng: 116.8619 },
      { name: "Balikpapan Kota / Tengah", lat: -1.2379, lng: 116.8529 },
    ],
  },
  // Kalimantan Utara
  {
    city: "Tarakan",
    province: "Kalimantan Utara",
    lat: 3.327,
    lng: 117.5784,
    areas: [{ name: "Amal / Tarakan Timur (UBT)", lat: 3.3019, lng: 117.6303 }],
  },
  // Sulawesi Utara
  {
    city: "Manado",
    province: "Sulawesi Utara",
    lat: 1.4545,
    lng: 124.8284,
    areas: [
      { name: "Bahu / Kleak (UNSRAT)", lat: 1.4545, lng: 124.8284 },
      { name: "Tondano (UNIMA)", lat: 1.2699, lng: 124.8819 },
    ],
  },
  // Gorontalo
  {
    city: "Gorontalo",
    province: "Gorontalo",
    lat: 0.5562,
    lng: 123.0616,
    areas: [{ name: "Kota Tengah / Dulalowo (UNG)", lat: 0.5562, lng: 123.0616 }],
  },
  // Sulawesi Tengah
  {
    city: "Palu",
    province: "Sulawesi Tengah",
    lat: -0.8388,
    lng: 119.8939,
    areas: [
      { name: "Tondo (UNTAD)", lat: -0.8388, lng: 119.8939 },
      { name: "Palu Barat / Pusat Kota", lat: -0.8917, lng: 119.8707 },
    ],
  },
  // Sulawesi Barat
  {
    city: "Majene & Mamuju",
    province: "Sulawesi Barat",
    lat: -3.5403,
    lng: 118.9707,
    areas: [
      { name: "Majene (UNSULBAR)", lat: -3.5403, lng: 118.9707 },
      { name: "Mamuju / Pusat Provinsi", lat: -2.677, lng: 118.8878 },
    ],
  },
  // Sulawesi Selatan
  {
    city: "Makassar",
    province: "Sulawesi Selatan",
    lat: -5.1322,
    lng: 119.4882,
    areas: [
      { name: "Tamalanrea (UNHAS)", lat: -5.1322, lng: 119.4882 },
      { name: "Gunungsari / Rappocini (UNM)", lat: -5.1823, lng: 119.4316 },
      { name: "Panakkukang / Pusat Kota", lat: -5.1477, lng: 119.4327 },
    ],
  },
  // Sulawesi Tenggara
  {
    city: "Kendari",
    province: "Sulawesi Tenggara",
    lat: -4.0065,
    lng: 122.5227,
    areas: [
      { name: "Anduonohu / Kambu (UHO)", lat: -4.0065, lng: 122.5227 },
      { name: "Mandonga / Pusat Kota Kendari", lat: -3.9722, lng: 122.515 },
    ],
  },
  // Maluku
  {
    city: "Ambon",
    province: "Maluku",
    lat: -3.6579,
    lng: 128.1984,
    areas: [
      { name: "Poka (UNPATTI)", lat: -3.6579, lng: 128.1984 },
      { name: "Sirimau / Pusat Kota Ambon", lat: -3.6954, lng: 128.1814 },
    ],
  },
  // Maluku Utara
  {
    city: "Ternate",
    province: "Maluku Utara",
    lat: 0.7714,
    lng: 127.3422,
    areas: [{ name: "Gambesi / Ternate Selatan (UNKHAIR)", lat: 0.7714, lng: 127.3422 }],
  },
  // Papua Barat
  {
    city: "Manokwari",
    province: "Papua Barat",
    lat: -0.8384,
    lng: 134.0806,
    areas: [{ name: "Amban (UNIPA)", lat: -0.8384, lng: 134.0806 }],
  },
  // Papua Barat Daya
  {
    city: "Sorong",
    province: "Papua Barat Daya",
    lat: -0.8762,
    lng: 131.2558,
    areas: [{ name: "Sorong Timur / Pusat Kota Sorong", lat: -0.8762, lng: 131.2558 }],
  },
  // Papua
  {
    city: "Jayapura",
    province: "Papua",
    lat: -2.5916,
    lng: 140.669,
    areas: [
      { name: "Waena / Abepura (UNCEN)", lat: -2.5916, lng: 140.669 },
      { name: "Jayapura Utara / Pusat Kota", lat: -2.5337, lng: 140.7181 },
    ],
  },
  // Papua Selatan
  {
    city: "Merauke",
    province: "Papua Selatan",
    lat: -8.4932,
    lng: 140.4018,
    areas: [{ name: "Kamundu / Merauke (UNMUS)", lat: -8.4932, lng: 140.4018 }],
  },
  // Papua Tengah
  {
    city: "Nabire & Mimika",
    province: "Papua Tengah",
    lat: -3.368,
    lng: 135.4963,
    areas: [
      { name: "Nabire / Pusat Provinsi", lat: -3.368, lng: 135.4963 },
      { name: "Timika / Mimika", lat: -4.5468, lng: 136.8874 },
    ],
  },
  // Papua Pegunungan
  {
    city: "Wamena / Jayawijaya",
    province: "Papua Pegunungan",
    lat: -4.0837,
    lng: 138.9522,
    areas: [{ name: "Wamena / Pusat Kota", lat: -4.0837, lng: 138.9522 }],
  },
];

export const CITY_COORDINATES: Record<string, { lat: number; lng: number; label: string }> = {
  ...Object.fromEntries(
    INDONESIA_LOCATIONS.map((loc) => [
      loc.city.toLowerCase(),
      { lat: loc.lat, lng: loc.lng, label: loc.city },
    ]),
  ),
  jogja: { lat: -7.7713, lng: 110.3775, label: "Yogyakarta" },
  solo: { lat: -7.5588, lng: 110.8565, label: "Surakarta" },
  tangsel: { lat: -6.3019, lng: 106.6647, label: "Tangerang Selatan" },
  palangkaraya: { lat: -2.2161, lng: 113.8973, label: "Palangka Raya" },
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

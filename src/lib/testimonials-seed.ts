export interface TestimonialItem {
  id: string;
  nama: string;
  peran: 'Mentee' | 'Mentor';
  kampus: string;
  prodi: string;
  namaMentor?: string;
  keahlian: string;
  rating: number;
  ulasan: string;
  hasil: string;
  tanggal: string;
  sesiTerverifikasi: boolean;
}

export const SEED_TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'seed-1',
    tanggal: '2026-06-18',
    sesiTerverifikasi: true,
    nama: 'Fajar Nugraha',
    peran: 'Mentee',
    kampus: 'Telkom University Surabaya',
    prodi: 'Sistem Informasi',
    keahlian: 'Next.js & REST API',
    rating: 5,
    ulasan:
      'Sempat bingung waktu ngerjain tugas besar Integrasi Sistem. Ketemu mentor sebaya di Mentora yang jelasin cara konsumsi Sanctum API dengan santai tanpa ribet. Proyek selesai tepat waktu!',
    hasil: 'Mendapat nilai A pada Tugas Besar Pemrograman Web',
  },
  {
    id: 'seed-2',
    tanggal: '2026-06-15',
    sesiTerverifikasi: true,
    nama: 'Siti Rahmawati',
    peran: 'Mentor',
    kampus: 'Universitas Indonesia',
    prodi: 'Ilmu Komputer',
    keahlian: 'UI/UX & Design System',
    rating: 5,
    ulasan:
      'Menjadi mentor di Mentora bikin portofolio kepemimpinan dan kemampuan mentoring saya diakui saat daftar magang. Mahasiswa yang saya bimbing juga sangat antusias belajar.',
    hasil: 'Membimbing 14 mentee & lolos UI/UX Designer Intern',
  },
  {
    id: 'seed-3',
    tanggal: '2026-06-12',
    sesiTerverifikasi: true,
    nama: 'Kevin Ananda',
    peran: 'Mentee',
    kampus: 'Institut Teknologi Sepuluh Nopember',
    prodi: 'Teknik Informatika',
    keahlian: 'Data Science & Python',
    rating: 4,
    ulasan:
      'Materi eksplorasi data dan machine learning-nya sangat daging. Sesi 1-on-1 terasa padat dan solutif, cuma perlu sedikit penyesuaian di jadwal sesi agar tidak bentrok dengan praktikum kampus.',
    hasil: 'Finalis Lomba Data Mining Mahasiswa 2026',
  },
  {
    id: 'seed-4',
    tanggal: '2026-06-09',
    sesiTerverifikasi: true,
    nama: 'Alya Sabrina',
    peran: 'Mentee',
    kampus: 'Telkom University Bandung',
    prodi: 'Sistem Informasi',
    keahlian: 'Business Analysis & UML',
    rating: 5,
    ulasan:
      'Belajar analisis proses bisnis bareng mentor yang seangkatan jauh lebih terbuka untuk tanya hal-hal dasar tanpa takut dihakimi. Penjelasannya to-the-point dan aplikatif.',
    hasil: 'Sukses presentasi Capstone Project tingkat 3',
  },
  {
    id: 'seed-5',
    tanggal: '2026-06-05',
    sesiTerverifikasi: true,
    nama: 'Rian Hidayat',
    peran: 'Mentor',
    kampus: 'Universitas Brawijaya',
    prodi: 'Teknologi Informasi',
    keahlian: 'Laravel & Database Relasional',
    rating: 4,
    ulasan:
      'Ekosistem belajarnya interaktif dan menteenya aktif berdiskusi tugas query SQL. Ke depannya bakal makin mantap kalau ada fitur whiteboard interaktif langsung di dalam ruang sesi.',
    hasil: 'Mentor Terverifikasi dengan total rating 4.80',
  },
  {
    id: 'seed-6',
    tanggal: '2026-06-02',
    sesiTerverifikasi: true,
    nama: 'Dina Kusuma',
    peran: 'Mentee',
    kampus: 'UPN Veteran Jawa Timur',
    prodi: 'Sistem Informasi',
    keahlian: 'Cloud Computing & Docker',
    rating: 5,
    ulasan:
      'Sangat terbantu memahami deployment pipeline Docker dan CI/CD. Mentornya langsung praktek live code lewat sesi 1-on-1.',
    hasil: 'Berhasil deploy tugas cloud ke server staging',
  },
];

# Mentora Frontend (`mentora-frontend`)

**Mentora** adalah platform *peer-to-peer skill exchange* dan mentoring sebaya antarmahasiswa untuk saling berbagi keahlian, menjadwalkan sesi belajar 1-on-1 (daring maupun tatap muka), berkomunikasi melalui ruang diskusi, serta mengumpulkan **EduPoints** yang dapat ditukarkan menjadi **E-Certificate** resmi.

- **Production URL:** [https://mentora.my.id](https://mentora.my.id)
- **Panduan Desain & Token UI:** [DESIGN.md](./DESIGN.md)
- **Dokumen Produk:** [PRODUCT.md](./PRODUCT.md)

---

## Tech Stack

| Kategori | Teknologi |
| :--- | :--- |
| **Framework** | Next.js 14 (App Router), React 18, TypeScript |
| **Styling & UI** | Tailwind CSS 3, Lucide React, Motion, `clsx`, `tailwind-merge` |
| **Database & ORM** | Prisma Client (`@prisma/client`) + MySQL |
| **Autentikasi** | JWT (`jsonwebtoken`), `bcryptjs`, Google OAuth 2.0 (`/api/auth/google`) |
| **Peta & Lokasi** | MapLibre GL (`maplibre-gl`) + Haversine Distance Calculation |
| **Deployment** | Vercel Production |

---

## Fitur Utama

### 1. Autentikasi & Onboarding
- **Masuk & Daftar dengan Email** (`/auth`) beserta proteksi sesi JWT cookie (`mentora_token`).
- **Google OAuth 2.0 Asli** (`/api/auth/google` & `/api/auth/google/callback`) dengan proteksi `state` CSRF dan sinkronisasi otomatis profil pengguna (nama, email, foto profil).
- **Onboarding 2 Langkah** (`/onboarding`): pengisian profil kampus dan pemilihan keahlian yang ingin dipelajari (*Mentee*) maupun dikuasai.
- **Pemisahan Beranda & Dashboard**: halaman Beranda (`/`) tetap dapat diakses oleh pengguna yang sudah login, terpisah dari Dashboard (`/dashboard`).

### 2. Dashboard Mahasiswa & Nearby Peer-Finder (`/dashboard`)
- **Daftar Mentor & Nearby Peer-Finder (FR-09)**:
  - Pencarian mentor berdasarkan nama, kampus, prodi, atau daerah.
  - Filter berdasarkan **Keahlian (Skill)** dan **Daerah/Kota** (`Bandung`, `Depok`, `Jakarta`, `Surabaya`, dll.).
  - **Nearby Peer-Finder (GPS)** dengan perhitungan jarak Haversine, filter radius (`≤ 5 km` hingga `≤ 150 km`), pengurutan jarak terdekat, serta **Peta Sebaran Mentor** interaktif (MapLibre GL).
  - Pencegahan otomatis agar mentor tidak melihat atau memesan profilnya sendiri.
- **Pencocokan Skill (`/matching`, FR-08)**:
  - Rekomendasi partner belajar dua arah & satu arah berdasarkan skor kecocokan dan lokasi terdekat.
- **Sesi Belajar & Pengaturan Jadwal (`/dashboard?tab=sessions`, FR-11)**:
  - Modal pemesanan sesi (`BookingModal`) menampilkan **slot jadwal kosong mentor** (`Tersedia`, `Sudah Dipesan`, `Bentrok Jadwalmu`) dengan validasi anti-bentrok.
  - **Dropdown pilihan platform online** (*Google Meet, Zoom, Microsoft Teams, Discord*) dan **lokasi tatap muka** (*Open Library, TULT, GKU, Student Center, Kafe Area Kampus*).
  - Alur persetujuan sesi: status awal `PENDING` (*Menunggu Persetujuan Mentor*), dengan aksi **Terima** / **Tolak** bagi mentor.
  - **Jadwal Ketersediaan (CRUD + Anti-Tumpang Tindih)** untuk menambah, mengubah, dan menghapus slot kosong.
- **Keahlian Saya (`/dashboard?tab=skills` & `/skills`)** dan **Status Mentor & Pengajuan E-Certificate (`/dashboard?tab=apply`)**.

### 3. Ruang Diskusi Real-time & Bot FAQ (`/chat`, FR-10)
- **Mode Bantuan Bot (FAQ Otomatis)**: tombol pertanyaan cepat (*jadwal kosong mentor, persiapan sesi, biaya/EduPoints, reschedule, info lokasi/link*) serta balasan otomatis berbasis kata kunci.
- **Mode Tanya Langsung ke Mentor (Real-time)**: komunikasi langsung ke mentor dengan sinkronisasi `/api/chat` + `BroadcastChannel`, penyimpanan riwayat percakapan, serta proteksi akses khusus dua peserta ruang chat.

### 4. Konsol Administrator Mandiri (`/admin`)
UI terisolasi khusus Administrator dengan `AdminNavbar` ramping dan 7 modul terintegrasi:
1. **Ringkasan & Metrik** — statistik pengajuan, aktivitas verifikasi 7 hari, dan pintasan cepat.
2. **Akun & Koin** — daftar seluruh akun terdaftar, status login/aktif, peran (*Admin / Mentor / Mentee*), serta pengelolaan saldo **EduPoints (Koin)**.
3. **Verifikasi Mentor** — tinjauan berkas kredensial calon mentor (pratinjau dokumen, persetujuan, dan penolakan dengan catatan).
4. **Direktori Mentor** — daftar mentor aktif terverifikasi beserta keahlian dan EduPoints.
5. **Jadwal Mentor** — pemantauan slot ketersediaan mentor dan sesi mentoring terjadwal.
6. **Kelola Skill** — katalog master skill terdaftar lengkap dengan CRUD (*Tambah, Edit, Hapus*).
7. **Sertifikat** — tinjauan pengajuan penukaran EduPoints ke **E-Certificate** (*Setujui & Terbitkan* nomor sertifikat resmi atau *Tolak*).

---

## Struktur Direktori

```text
mentora-frontend/
├── prisma/
│   ├── schema.prisma          # Skema database MySQL (users, skills, mentor_applications, dll.)
│   └── seed.js                # Seeder data awal
├── public/                    # Aset statis (Mentora.svg, gambar)
├── src/
│   ├── app/
│   │   ├── admin/             # Konsol Admin mandiri & 7 tab komponen
│   │   ├── api/               # Route Handlers (auth, google oauth, mentor, matching, schedules, chat, admin)
│   │   ├── auth/              # Halaman Masuk & Daftar
│   │   ├── chat/              # Ruang Diskusi Real-time & Asisten Bot FAQ
│   │   ├── dashboard/         # Dashboard Mahasiswa, MentorCard, StudyAgenda, AvailabilityManager
│   │   ├── matching/          # Halaman Skill Matching & Peta Partner
│   │   ├── mentors/           # Direktori & Detail Profil Mentor (/mentors/[id])
│   │   ├── onboarding/        # Onboarding 2 langkah pengguna baru
│   │   ├── profile/           # Pengaturan Profil & Koordinat Lokasi
│   │   ├── skills/            # Pengelolaan Keahlian Pengguna
│   │   └── page.tsx           # Halaman Beranda (Landing Page)
│   ├── components/            # Navbar, Footer, BookingModal, PartnerMap, UI primitives
│   └── lib/                   # Auth JWT, Prisma client, community-mentors, mentor-schedules
├── .env.example               # Template environment variables
├── DESIGN.md                  # Pedoman Design System & Token Tailwind
├── PRODUCT.md                 # Spesifikasi produk Mentora
└── package.json
```

---

## Konfigurasi Environment Variables

Salin `.env.example` menjadi `.env` lalu isi nilainya:

```env
DATABASE_URL="mysql://user:password@localhost:3306/mentora_db"
JWT_SECRET="ganti-dengan-kunci-rahasia-panjang"
NEXT_PUBLIC_APP_NAME="Mentora"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Google OAuth 2.0 (Google Cloud Console -> APIs & Services -> Credentials)
# Authorized redirect URI:
#   - http://localhost:3000/api/auth/google/callback
#   - https://mentora.my.id/api/auth/google/callback
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
```

---

## Menjalankan Secara Lokal

```bash
# 1. Install dependensi
npm install

# 2. Generate Prisma Client (dan sinkronkan skema jika database lokal aktif)
npm run prisma:generate
npm run prisma:push

# 3. Jalankan server pengembangan
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

### Perintah Penting

```bash
npm run dev              # Mode development
npx tsc --noEmit         # Cek validitas TypeScript
npm run build            # Build produksi Next.js
npm run start            # Jalankan hasil build produksi
npm run lint             # Cek ESLint
```

---

## Deployment (Vercel)

1. Pastikan seluruh variabel pada `.env.example` sudah dipasang di **Vercel → Project Settings → Environment Variables** (`NEXT_PUBLIC_APP_URL=https://mentora.my.id`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`).
2. Deploy ke produksi melalui Vercel CLI:

```bash
npx vercel deploy --prod --yes
```

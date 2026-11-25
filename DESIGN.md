# Mentora Design System & Architecture Guide (`DESIGN.md`)

Dokumen ini adalah acuan resmi desain dan antarmuka (UI/UX) **Mentora**. Panduan ini dirancang agar setiap kontributor, pengembang, dan desainer memiliki pemahaman yang selaras mengenai filosofi visual, sistem token Tailwind, hierarki komponen, isolasi antarmuka Admin, alur pengguna, serta status implementasi fitur terkini.

---

## 1. Filosofi & Konsep Visual Mentora

Mentora mengusung estetika **"Minimalist Calm & Academic Elegance"** (terinspirasi dari kombinasi Google Material You, Jiro Minimal UI, dan Blocks.so):
- **Tenang & Bersih (Calm Canvas):** Latar belakang tidak menggunakan putih tajam (`#ffffff`), melainkan canvas netral yang lembut (`#f8f9fa`) untuk mengurangi ketegangan mata saat belajar.
- **Kartu Bertekstur Lembut (Soft Surface Cards):** Kontainer kartu menggunakan warna putih solid dengan radius sudut lengkung yang ramah (`rounded-2xl` atau `rounded-3xl`), border hairline halus (`#DADCE0`), dan bayangan awan melayang (*cloud shadow*).
- **Aksen Akademik Terarah:** Warna aksen utama adalah biru akademik (*Google Blue Deep* `#1967d2` & `#1a73e8`), dipadukan dengan chip status hijau pastel (*approved/tersedia*), kuning emas (*EduPoints/menunggu persetujuan*), dan merah lembut (*ditolak/keluar*). **Tanpa warna pelangi atau gradasi neon.**
- **Tipografi Modern & Humanis:**
  - Font Utama: **Plus Jakarta Sans** (bersih, proporsional, dan mudah dibaca pada semua ukuran layar).
  - Font Aksen Kaligrafi: **Caveat** (sentuhan humanis komunitas mahasiswa sebaya pada halaman publik).

---

## 2. Design Tokens & Warna Resmi (Tailwind CSS)

Definisi token warna tersentralisasi pada `tailwind.config.cjs` dan variabel CSS di `src/app/globals.css`:

| Token Name | Hex Code | Utility Class | Penggunaan & Konvensi |
| :--- | :--- | :--- | :--- |
| **Canvas** | `#f8f9fa` | `bg-canvas` | Latar belakang seluruh halaman (*default body*) |
| **Surface** | `#ffffff` | `bg-surface`, `bg-white` | Latar kartu (*card*), modal, navigasi bar, popover |
| **Primary Default** | `#1967d2` | `bg-primary`, `text-primary` | Tombol utama, tab aktif, status terpilih |
| **Primary Accent** | `#1a73e8` | `bg-primary-accent`, `text-primary-accent` | Aksen hover, fokus border, highlight interaktif |
| **Primary Soft** | `#e8f0fe` | `bg-primary-soft`, `text-primary` | Background chip/badge aktif, avatar tenang, badge notifikasi |
| **Ink (Charcoal)** | `#202124` | `text-ink` | Teks judul utama (*h1*, *h2*, *h3*), label tebal |
| **Ink Secondary** | `#3C4043` | `text-ink-secondary` | Paragraf penjelas, deskripsi, sub-heading |
| **Ink Muted (Slate)** | `#5f6368` | `text-ink-muted` | Teks pendukung kecil, waktu, metadata, ikon non-aktif |
| **Line / Mist** | `#DADCE0` | `border-line` | Border pembatas kartu, input border, garis partisi |
| **EduPoints Gold** | `#E37400` / `#FBBC04` | `bg-warning-tint`, `text-warning-accent` | Badge EduPoints, status *Menunggu Persetujuan*, reward sertifikat |
| **Success Emerald** | `#137333` / `#E6F4EA` | `bg-success-soft`, `text-success` | Indikator verifikasi mentor, slot tersedia, status sesi terkonfirmasi |
| **Danger Rose** | `#A50E0E` / `#FEF4F3` | `bg-danger-tint`, `text-danger` | Tombol keluar, penolakan, slot sudah dipesan, pesan error |

### Efek Bayangan (*Elevation Shadows*)
- `shadow-2xs`: Bayangan minimal untuk tombol chip, badge, dan filter kecil.
- `shadow-soft-card`: `0 1px 2px rgba(196,198,199,0.33), 0 4px 16px rgba(196,198,199,0.15)` (dipakai pada semua kartu modul & mentor).
- `shadow-cloud`: `0 2px 4px rgba(196,198,199,0.4), 0 6px 20px rgba(196,198,199,0.25)` (dipakai pada dropdown akun, modal dialog, & popover).

---

## 3. Arsitektur Komponen & Pola UI

### A. Navigasi & Isolasi Peran
1. **Global Navbar (`src/components/Navbar.tsx`):**
   - **Tamu (Belum Login):** `Beranda`, `Tentang`, `Testimoni`, `FAQ`, tombol `Masuk` & `Daftar`.
   - **Mahasiswa / Mentor (Login):** `Beranda` (`/`), `Dashboard` (`/dashboard`), `Tentang`, `Testimoni`, `FAQ`, serta dropdown akun (*Profil Saya*, *Dashboard*, *Pesan & Diskusi*, *Keluar*). Beranda dan Dashboard dipisahkan secara tegas.
   - **Admin:** Tidak menggunakan navbar/footer mahasiswa di halaman admin.
2. **Dashboard Sub-Header Dock (`src/app/dashboard/DashboardNavigation.tsx`):**
   - Dock pill terpadu (`rounded-2xl border border-line bg-canvas p-1`), item aktif `bg-primary text-white shadow-sm`.
   - Sisi kanan menampilkan chip universitas dan badge `EduPoints`.
   - **Tanpa Double Header:** Setiap tab memiliki satu judul utama di header atas dan toolbar ringkas di dalam konten.
3. **Standalone Admin Console (`src/app/admin/`):**
   - **`AdminNavbar.tsx`:** Topbar ramping satu baris (`h-14`, `whitespace-nowrap`) berisi logo Mentora + badge `Admin Console`, tombol refresh, indikator `Super Admin`, dan dropdown keluar. Tanpa duplikasi tab dan tanpa tautan publik mahasiswa.
   - **`AdminTabs.tsx`:** Dock tab sticky (`top-14`) berisi 7 modul: `Ringkasan`, `Akun & Koin`, `Verifikasi Mentor`, `Direktori Mentor`, `Jadwal Mentor`, `Kelola Skill`, dan `Sertifikat`.
   - **Footer Khusus Admin:** Footer minimalis `Mentora Administrator Workspace` (tanpa footer marketing mahasiswa).

### B. Komponen Fitur Utama
- **Kartu Mentor (`src/app/dashboard/MentorCard.tsx`):** Avatar tenang (`bg-primary-soft text-primary`), badge terverifikasi, informasi kampus & kota, badge jarak GPS (`km`), chip keahlian, serta tombol `Lihat profil`, ikon `Chat`, dan `Pesan sesi`.
- **Nearby Peer-Finder & Peta (`src/components/PartnerMap.tsx`):** Filter daerah/kota, aktivasi GPS, filter radius (`≤ 5 km` – `≤ 150 km`), pengurutan jarak terdekat, serta peta klaster kota interaktif berbasis MapLibre GL (menjaga privasi titik GPS pasti).
- **Modal Reservasi Sesi (`src/components/BookingModal.tsx`):** Menampilkan **slot jadwal kosong mentor** (`Tersedia`, `Sudah Dipesan`, `Bentrok Jadwalmu`), validasi anti-bentrok untuk mentor dan mentee, serta **dropdown pilihan platform online** (*Google Meet, Zoom, Teams, Discord*) dan **lokasi tatap muka** (*Open Library, TULT, GKU, Student Center, Kafe*).
- **Manajer Jadwal Ketersediaan (`src/app/dashboard/AvailabilityManager.tsx`):** Form CRUD slot waktu kosong mentor dengan validasi anti-tumpang tindih (*anti-overlap*).
- **Ruang Diskusi (`src/app/chat/page.tsx`):** Dual mode switcher (**Bantuan Bot FAQ Otomatis** dengan quick chips + balasan otomatis vs **Tanya Langsung ke Mentor Real-time** dengan tombol teruskan 1-klik).
- **Tombol Kembali Terstandar:** Semua halaman sekunder (`/onboarding`, `/skills`, `/mentor/apply`, `/profile`, `/chat`, `/mentors/[id]`) menggunakan tombol pill kontras (`rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-bold text-ink shadow-2xs`) dengan ikon panah `text-primary`.
- **Primitives (`src/components/dashboard-ui/primitives.tsx`):** `Frame`, `FramePanel`, `Badge`, `InlineDot`, `FileDropzone`, dan `MiniCalendarStrip`.

---

## 4. Peta Halaman & Alur Pengguna (User Journey)

```mermaid
flowchart TD
    Landing["Beranda (/)"] --> Auth["Autentikasi & Google OAuth (/auth)"]
    Auth -->|Pengguna Baru| Onboarding["Onboarding 2 Langkah (/onboarding)"]
    Auth -->|Mahasiswa / Mentor| Dashboard["Dasbor Mentora (/dashboard)"]
    Auth -->|Administrator| AdminConsole["Konsol Admin Mandiri (/admin)"]
    Onboarding --> Dashboard

    subgraph Dasbor Mahasiswa
        Dashboard --> TabMentors["Tab 1: Daftar Mentor + Nearby Peer-Finder"]
        Dashboard --> TabSessions["Tab 2: Sesi Belajar, Kalender & Jadwal Ketersediaan"]
        Dashboard --> TabSkills["Tab 3: Keahlian Saya"]
        Dashboard --> TabApply["Tab 4: Status Mentor & Ajukan E-Certificate"]
    end

    subgraph Modul Terhubung
        Dashboard --> ChatRoom["Chat Room: Bot FAQ + Real-time (/chat)"]
        Dashboard --> Matchmaking["Smart Matchmaking (/matching)"]
        Dashboard --> MentorDetail["Detail Profil Mentor (/mentors/:id)"]
        Dashboard --> ProfilePage["Manajemen Profil (/profile)"]
    end

    subgraph Konsol Administrator
        AdminConsole --> AdmOverview["Ringkasan & Metrik"]
        AdminConsole --> AdmAccounts["Akun Login & Koin"]
        AdminConsole --> AdmVerify["Verifikasi Mentor"]
        AdminConsole --> AdmMentors["Direktori Mentor"]
        AdminConsole --> AdmSchedules["Jadwal Mentor"]
        AdminConsole --> AdmSkills["Kelola Master Skill"]
        AdminConsole --> AdmCerts["Pengajuan E-Certificate"]
    end
```

---

## 5. Standar Responsivitas & Aksesibilitas (Responsive & A11y)

1. **Mobile-First & Tablet Breakpoints:**
   - **Ponsel (`< 640px`):**
     - Navigasi utama berpindah ke drawer hamburger dengan target tap minimal 44px (`min-h-11`).
     - Sub-header dock tab dasbor & `AdminTabs` bersifat *scrollable* horizontal tanpa scrollbar (`[scrollbar-width:none] [&::-webkit-scrollbar]:hidden`).
     - Filter keahlian dan quick FAQ chips dapat digeser menyamping dengan nyaman.
     - Kalender belajar (*Study Agenda*) merampingkan sel tanggal (`h-8 text-xs`) dan menyusun panel jadwal vertikal di bawah kalender.
     - Kartu mentor menggunakan layout 1 kolom dengan tombol aksi yang mudah dijangkau.
   - **Tablet (`640px - 1024px`):**
     - Grid kartu beralih ke 2 kolom seimbang (`sm:grid-cols-2`).
   - **Desktop (`> 1024px`):**
     - Grid 3 kolom (`lg:grid-cols-3`), split view kalender horizontal (`xl:grid-cols-[1.25fr_1fr]`), dan kontainer maksimum terpusat `max-w-7xl mx-auto`.
2. **Keterbacaan & Bahasa (Humanizer Indonesia):**
   - Seluruh teks label, instruksi, dan pesan error menggunakan Bahasa Indonesia yang santun, ramah mahasiswa, ringkas, dan bebas terjemahan kaku.

---

## 6. Checklist Status Implementasi

| Halaman / Fitur | Lokasi Berkas | Status | Keterangan |
| :--- | :--- | :--- | :--- |
| **Beranda (Landing Page)** | `src/app/page.tsx` | Selesai | Hero, Cara Kerja, CTA adaptif untuk tamu & pengguna login |
| **Autentikasi & Google OAuth** | `src/app/auth/page.tsx`, `src/app/api/auth/google/*` | Selesai | Login/Daftar email + Google OAuth 2.0 asli (*In production*) |
| **Onboarding 2 Langkah** | `src/app/onboarding/page.tsx` | Selesai | Data diri + minat/skill + tombol kembali kontras |
| **Dasbor Mahasiswa & Nearby** | `src/app/dashboard/page.tsx`, `MentorCard.tsx` | Selesai | Filter daerah, GPS radius, urut jarak, peta MapLibre GL |
| **Booking & Jadwal Ketersediaan** | `BookingModal.tsx`, `AvailabilityManager.tsx` | Selesai | Slot kosong anti-bentrok, dropdown lokasi/platform, CRUD jadwal |
| **Chat Room (Bot + Real-time)** | `src/app/chat/page.tsx`, `src/app/api/chat/route.ts` | Selesai | Asisten Bot FAQ otomatis + chat langsung real-time ke mentor |
| **Smart Matchmaking** | `src/app/matching/page.tsx` | Selesai | Pencocokan skill 1-arah & 2-arah + peta partner |
| **Konsol Admin Mandiri (7 Tab)** | `src/app/admin/page.tsx`, `src/app/admin/components/*` | Selesai | `AdminNavbar` ramping, Akun & Koin, Verifikasi, Direktori, Jadwal, Skill CRUD, Sertifikat |

---

## 7. Aturan Kontribusi untuk Rekan Tim

1. **Gunakan Token Tema Tailwind Resmi:** Hindari warna *arbitrary hex* acak (seperti `bg-[#7C3AED]`) atau gradasi neon. Selalu gunakan `bg-canvas`, `bg-surface`, `bg-primary`, `bg-primary-soft`, `border-line`, `text-ink`, `text-ink-secondary`, `text-ink-muted`, `success`, `warning`, dan `danger`.
2. **Jaga Konsistensi Radius Sudut:** Gunakan `rounded-xl` untuk tombol/input, `rounded-2xl` untuk kartu modul, dan `rounded-full` untuk badge/chip indikator.
3. **Jaga Isolasi UI Admin:** Jangan menambahkan navigasi atau footer mahasiswa ke dalam `/admin`.
4. **Verifikasi Sebelum Push:** Selalu jalankan `npx tsc --noEmit` dan `npm run build` sebelum melakukan commit ke repository.

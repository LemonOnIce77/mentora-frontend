const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Mentora Railway MySQL database...');
  const now = new Date();

  const defaultSkills = [
    { nama_skill: 'UI/UX Design', kategori: 'Design', deskripsi: 'Mendesain antarmuka dan pengalaman pengguna untuk aplikasi dan web.' },
    { nama_skill: 'Figma', kategori: 'Design', deskripsi: 'Prototyping, wireframing, dan visual design menggunakan Figma.' },
    { nama_skill: 'Programming', kategori: 'Tech', deskripsi: 'Pemrograman web, algoritma dasar, JavaScript, TypeScript, dan Python.' },
    { nama_skill: 'Data Analysis', kategori: 'Tech', deskripsi: 'Analisis data statistik, SQL, Excel, dan visualisasi data.' },
    { nama_skill: 'Public Speaking', kategori: 'Communication', deskripsi: 'Teknik presentasi, komunikasi percaya diri di depan publik.' },
    { nama_skill: 'English', kategori: 'Language', deskripsi: 'Conversation, academic writing, and TOEFL/IELTS preparation.' },
    { nama_skill: 'Marketing', kategori: 'Business', deskripsi: 'Digital marketing, social media strategy, content marketing.' },
    { nama_skill: 'Design Thinking', kategori: 'Design', deskripsi: 'Metode pemecahan masalah kreatif berpusat pada pengguna.' },
    { nama_skill: 'Web Development', kategori: 'Tech', deskripsi: 'Pengembangan frontend dan backend modern dengan React & Node.' },
    { nama_skill: 'Business Management', kategori: 'Business', deskripsi: 'Dasar manajemen bisnis, pitch deck, dan model bisnis kanvas.' },
    { nama_skill: 'Machine Learning', kategori: 'Tech', deskripsi: 'Pemodelan prediktif, pengolahan data, dan dasar kecerdasan buatan.' },
    { nama_skill: 'Graphic Design', kategori: 'Design', deskripsi: 'Desain grafis, layout editorial, dan branding visual.' },
  ];

  const skillMap = new Map();
  for (const s of defaultSkills) {
    const row = await prisma.skills.upsert({
      where: { nama_skill: s.nama_skill },
      update: { kategori: s.kategori, deskripsi: s.deskripsi, updated_at: now },
      create: { ...s, created_at: now, updated_at: now },
    });
    skillMap.set(s.nama_skill, row.id);
  }

  const demoPass = await bcrypt.hash('password123', 10);
  const adminAltPass = await bcrypt.hash('admin123', 10);

  // Admin accounts
  const adminMain = await prisma.users.upsert({
    where: { email: 'admin@mentora.my.id' },
    update: { role: 'Admin', status_mentor: 'NONE', onboarding_completed: true, updated_at: now },
    create: {
      id: BigInt(3),
      nama_lengkap: 'Admin Mentora',
      nama_panggilan: 'Admin',
      email: 'admin@mentora.my.id',
      password: demoPass,
      universitas: 'Universitas Mentora',
      prodi: 'Administrasi Sistem',
      semester: '8',
      domisili: 'Jakarta',
      tgl_lahir: '2000-01-01',
      bio: 'Pengelola dan verifikator komunitas Mentora.',
      role: 'Admin',
      status_mentor: 'NONE',
      onboarding_completed: true,
      total_poin: 100,
      mode_sesi: 'Online',
      created_at: now,
      updated_at: now,
    },
  });

  await prisma.users.deleteMany({
    where: { email: 'admin@mentora.com', id: BigInt(4) },
  });

  await prisma.users.upsert({
    where: { email: 'admin@mentora.com' },
    update: { role: 'Admin', onboarding_completed: true, updated_at: now },
    create: {
      id: BigInt(2),
      nama_lengkap: 'Administrator Mentora',
      nama_panggilan: 'Admin',
      email: 'admin@mentora.com',
      password: adminAltPass,
      universitas: 'Universitas Telkom',
      prodi: 'Sistem Informasi',
      semester: '8',
      domisili: 'Bandung',
      tgl_lahir: '2000-01-01',
      bio: 'Sistem Administrator dan Verifikator Kredensial Mentor.',
      role: 'Admin',
      status_mentor: 'NONE',
      onboarding_completed: true,
      total_poin: 100,
      mode_sesi: 'Online',
      created_at: now,
      updated_at: now,
    },
  });

  // Demo Mentee
  const mentee = await prisma.users.upsert({
    where: { email: 'mentee@mentora.my.id' },
    update: { updated_at: now },
    create: {
      id: BigInt(1),
      nama_lengkap: 'Budi Pratama',
      nama_panggilan: 'Budi',
      email: 'mentee@mentora.my.id',
      password: demoPass,
      universitas: 'Universitas Telkom',
      prodi: 'Teknik Informatika',
      semester: '4',
      domisili: 'Bandung, Jawa Barat',
      tgl_lahir: '2004-05-12',
      bio: 'Mahasiswa aktif yang antusias belajar teknologi web dan bertukar skill.',
      role: 'Mentee',
      status_mentor: 'NONE',
      onboarding_completed: true,
      total_poin: 30,
      mode_sesi: 'Online',
      latitude: -6.974,
      longitude: 107.6303,
      created_at: now,
      updated_at: now,
    },
  });

  const attachSkills = async (userId, teachNames = [], learnNames = []) => {
    for (const name of teachNames) {
      const skillId = skillMap.get(name);
      if (!skillId) continue;
      await prisma.user_skills.upsert({
        where: { user_id_skill_id_type: { user_id: userId, skill_id: skillId, type: 'teach' } },
        update: { level: 'mahir', updated_at: now },
        create: { user_id: userId, skill_id: skillId, type: 'teach', level: 'mahir', created_at: now, updated_at: now },
      });
    }
    for (const name of learnNames) {
      const skillId = skillMap.get(name);
      if (!skillId) continue;
      await prisma.user_skills.upsert({
        where: { user_id_skill_id_type: { user_id: userId, skill_id: skillId, type: 'learn' } },
        update: { level: 'pemula', updated_at: now },
        create: { user_id: userId, skill_id: skillId, type: 'learn', level: 'pemula', created_at: now, updated_at: now },
      });
    }
  };

  await attachSkills(mentee.id, ['Public Speaking', 'English'], ['Programming', 'UI/UX Design']);

  // Seed verified community mentors
  const mentors = [
    {
      id: 4,
      nama_lengkap: 'Sulthoni Prima Rafasya',
      nama_panggilan: 'Sulthoni',
      email: 'sulthoni@telkomuniversity.ac.id',
      universitas: 'Universitas Telkom',
      prodi: 'Informatika',
      semester: '6',
      domisili: 'Bandung, Jawa Barat',
      bio: 'Pengembang fullstack dan pegiat competitive programming. Senang berbagi logika pemrograman dan backend web.',
      foto_profil: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
      total_poin: 45,
      mode_sesi: 'Fleksibel',
      latitude: -6.9731,
      longitude: 107.6308,
      teach: ['Programming', 'Web Development'],
      learn: ['Public Speaking'],
    },
    {
      id: 5,
      nama_lengkap: 'Aulia Rahisa Putri',
      nama_panggilan: 'Aulia',
      email: 'aulia@mentora.com',
      universitas: 'Universitas Telkom',
      prodi: 'Desain Komunikasi Visual',
      semester: '4',
      domisili: 'Depok, Jawa Barat',
      bio: 'Mahasiswa DKV yang berfokus pada desain produk, visual branding, dan perancangan prototipe interaktif di Figma.',
      foto_profil: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&auto=format&fit=crop&q=80',
      total_poin: 30,
      mode_sesi: 'Online',
      latitude: -6.3646,
      longitude: 106.8287,
      teach: ['UI/UX Design', 'Figma', 'Design Thinking'],
      learn: ['Web Development'],
    },
    {
      id: 7,
      nama_lengkap: 'Nara Pratama',
      nama_panggilan: 'Nara',
      email: 'nara@its.ac.id',
      universitas: 'Institut Teknologi Sepuluh Nopember',
      prodi: 'Sistem Informasi',
      semester: '6',
      domisili: 'Surabaya, Jawa Timur',
      bio: 'Senang mengulik dasar logika pemrograman, HTML, CSS, hingga web modern secara bertahap dan santai.',
      foto_profil: '',
      total_poin: 20,
      mode_sesi: 'Fleksibel',
      latitude: -7.2824,
      longitude: 112.7949,
      teach: ['Programming', 'Web Development'],
      learn: [],
    },
    {
      id: 901,
      nama_lengkap: 'Rangga Pratama',
      nama_panggilan: 'Rangga',
      email: 'rangga.pratama@student.telkomuniversity.ac.id',
      universitas: 'Universitas Telkom',
      prodi: 'Teknik Informatika',
      semester: '6',
      domisili: 'Bandung, Jawa Barat',
      bio: 'Fokus ke struktur data, algoritma, dan persiapan technical interview untuk magang pertama kamu.',
      foto_profil: '',
      total_poin: 41,
      mode_sesi: 'Fleksibel',
      latitude: -6.9685,
      longitude: 107.6342,
      teach: ['Programming', 'Data Analysis'],
      learn: [],
    },
    {
      id: 902,
      nama_lengkap: 'Alya Syahrani',
      nama_panggilan: 'Alya',
      email: 'alya.syahrani@student.telkomuniversity.ac.id',
      universitas: 'Universitas Telkom',
      prodi: 'Desain Komunikasi Visual',
      semester: '4',
      domisili: 'Bandung, Jawa Barat',
      bio: 'Membantu menyusun case study portofolio UI/UX dari riset kecil sampai prototipe di Figma.',
      foto_profil: '',
      total_poin: 33,
      mode_sesi: 'Fleksibel',
      latitude: -6.9792,
      longitude: 107.6261,
      teach: ['UI/UX Design', 'Figma'],
      learn: [],
    },
    {
      id: 903,
      nama_lengkap: 'Bima Saputra',
      nama_panggilan: 'Bima',
      email: 'bima.saputra@its.ac.id',
      universitas: 'Institut Teknologi Sepuluh Nopember',
      prodi: 'Teknik Informatika',
      semester: '5',
      domisili: 'Surabaya, Jawa Timur',
      bio: 'Ngulik React, API, dan deployment. Senang menemani teman yang baru pertama kali membangun aplikasi web utuh.',
      foto_profil: '',
      total_poin: 18,
      mode_sesi: 'Online',
      latitude: -7.2756,
      longitude: 112.7892,
      teach: ['Web Development', 'Programming'],
      learn: [],
    },
    {
      id: 904,
      nama_lengkap: 'Dinda Maharani',
      nama_panggilan: 'Dinda',
      email: 'dinda.maharani@ui.ac.id',
      universitas: 'Universitas Indonesia',
      prodi: 'Statistika',
      semester: '6',
      domisili: 'Jakarta Selatan, DKI Jakarta',
      bio: 'Mengolah data skripsi dengan Python dan SPSS, serta membantu membuat visualisasi data yang mudah dipahami.',
      foto_profil: '',
      total_poin: 52,
      mode_sesi: 'Fleksibel',
      latitude: -6.2297,
      longitude: 106.8295,
      teach: ['Data Analysis', 'Programming'],
      learn: [],
    },
    {
      id: 907,
      nama_lengkap: 'Farhan Hakim',
      nama_panggilan: 'Farhan',
      email: 'farhan.hakim@student.ub.ac.id',
      universitas: 'Universitas Brawijaya',
      prodi: 'Teknik Informatika',
      semester: '6',
      domisili: 'Lowokwaru, Malang, Jawa Timur',
      bio: 'Aktif membimbing pengembangan aplikasi web modern dan pengolahan data di sekitar kampus UB dan Soekarno Hatta Malang.',
      foto_profil: '',
      total_poin: 38,
      mode_sesi: 'Fleksibel',
      latitude: -7.9525,
      longitude: 112.6139,
      teach: ['Web Development', 'Programming', 'Data Analysis'],
      learn: [],
    },
    {
      id: 908,
      nama_lengkap: 'Keisha Nabila',
      nama_panggilan: 'Keisha',
      email: 'keisha.nabila@students.um.ac.id',
      universitas: 'Universitas Negeri Malang',
      prodi: 'Desain Komunikasi Visual',
      semester: '5',
      domisili: 'Klojen, Malang, Jawa Timur',
      bio: 'Berbagi seputar UI/UX Design, riset pengguna, Figma, dan presentasi karya di area Lowokwaru dan Klojen Malang.',
      foto_profil: '',
      total_poin: 29,
      mode_sesi: 'Fleksibel',
      latitude: -7.9614,
      longitude: 112.6175,
      teach: ['UI/UX Design', 'Figma', 'Public Speaking'],
      learn: [],
    },
    {
      id: 909,
      nama_lengkap: 'Raka Mahendra',
      nama_panggilan: 'Raka',
      email: 'raka.mahendra@mail.ugm.ac.id',
      universitas: 'Universitas Gadjah Mada',
      prodi: 'Ilmu Komputer',
      semester: '7',
      domisili: 'Sleman, Yogyakarta, DI Yogyakarta',
      bio: 'Membantu pembelajaran machine learning, data analysis, dan persiapan lomba karya tulis ilmiah di area kampus Jogja.',
      foto_profil: '',
      total_poin: 47,
      mode_sesi: 'Fleksibel',
      latitude: -7.7713,
      longitude: 110.3775,
      teach: ['Data Analysis', 'Machine Learning', 'Programming'],
      learn: [],
    },
    {
      id: 910,
      nama_lengkap: 'Naufal Rizky',
      nama_panggilan: 'Naufal',
      email: 'naufal.rizky@students.undip.ac.id',
      universitas: 'Universitas Diponegoro',
      prodi: 'Teknik Komputer',
      semester: '6',
      domisili: 'Tembalang, Semarang, Jawa Tengah',
      bio: 'Siap diskusi mengenai jaringan komputer, backend web, dan persiapan presentasi bahasa Inggris di kawasan Tembalang.',
      foto_profil: '',
      total_poin: 26,
      mode_sesi: 'Fleksibel',
      latitude: -7.0507,
      longitude: 110.4381,
      teach: ['Web Development', 'English'],
      learn: [],
    },
  ];

  for (const m of mentors) {
    const userRow = await prisma.users.upsert({
      where: { email: m.email },
      update: {
        role: 'Mentor',
        status_mentor: 'APPROVED',
        onboarding_completed: true,
        updated_at: now,
      },
      create: {
        id: BigInt(m.id),
        nama_lengkap: m.nama_lengkap,
        nama_panggilan: m.nama_panggilan,
        email: m.email,
        password: demoPass,
        universitas: m.universitas,
        prodi: m.prodi,
        semester: m.semester,
        domisili: m.domisili,
        tgl_lahir: '2003-08-14',
        bio: m.bio,
        foto_profil: m.foto_profil || null,
        role: 'Mentor',
        status_mentor: 'APPROVED',
        onboarding_completed: true,
        total_poin: m.total_poin,
        mode_sesi: m.mode_sesi,
        latitude: m.latitude,
        longitude: m.longitude,
        created_at: now,
        updated_at: now,
      },
    });

    await attachSkills(userRow.id, m.teach, m.learn);

    const existingApprovedApp = await prisma.mentor_applications.findFirst({
      where: { user_id: userRow.id, status: 'APPROVED' },
    });
    if (!existingApprovedApp) {
      await prisma.mentor_applications.create({
        data: {
          user_id: userRow.id,
          bidang_keahlian: m.teach.join(', '),
          alasan_mengajar: m.bio,
          status: 'APPROVED',
          reviewed_by: adminMain.id,
          reviewed_at: now,
          created_at: now,
          updated_at: now,
        },
      });
    }
  }

  // Seed initial certificate requests
  const initialCerts = [
    {
      id: 'CERT-REQ-301',
      user_id: BigInt(4),
      user_name: 'Sulthoni Prima Rafasya',
      user_email: 'sulthoni@telkomuniversity.ac.id',
      university: 'Universitas Telkom',
      role: 'Mentor',
      certificate_title: 'E-Certificate Peer Mentor Aktif: Pemrograman Web',
      skill_focus: 'Programming & Web Development',
      points_redeemed: 40,
      total_sessions_completed: 8,
      status: 'PENDING',
    },
    {
      id: 'CERT-REQ-302',
      user_id: BigInt(5),
      user_name: 'Aulia Rahisa Putri',
      user_email: 'aulia@mentora.com',
      university: 'Universitas Telkom',
      role: 'Mentor',
      certificate_title: 'E-Certificate Kontributor Desain UI/UX',
      skill_focus: 'UI/UX Design & Figma',
      points_redeemed: 30,
      total_sessions_completed: 6,
      status: 'PENDING',
    },
    {
      id: 'CERT-REQ-303',
      user_id: BigInt(904),
      user_name: 'Dinda Maharani',
      user_email: 'dinda.maharani@ui.ac.id',
      university: 'Universitas Indonesia',
      role: 'Mentor',
      certificate_title: 'E-Certificate Mentor Teladan: Data Analysis',
      skill_focus: 'Data Analysis & Python',
      points_redeemed: 50,
      total_sessions_completed: 11,
      status: 'APPROVED',
      certificate_number: 'MTR-CERT-2026-0094',
      admin_note: 'Memenuhi syarat minimal sesi dan penilaian mentee sangat baik.',
      reviewed_at: now,
    },
  ];

  for (const cert of initialCerts) {
    await prisma.certificate_requests.upsert({
      where: { id: cert.id },
      update: {},
      create: cert,
    });
  }

  // Ensure AUTO_INCREMENT starts above demo IDs (>= 1000) so new users never collide with 901..910
  await prisma.$executeRawUnsafe('ALTER TABLE users AUTO_INCREMENT = 1000');

  const counts = {
    skills: await prisma.skills.count(),
    users: await prisma.users.count(),
    applications: await prisma.mentor_applications.count(),
    certificates: await prisma.certificate_requests.count(),
  };
  console.log('Seed completed cleanly:', counts);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

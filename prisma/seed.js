const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Mentora core skills and admin account...');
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

  for (const s of defaultSkills) {
    await prisma.skills.upsert({
      where: { nama_skill: s.nama_skill },
      update: { kategori: s.kategori, deskripsi: s.deskripsi, updated_at: now },
      create: { ...s, created_at: now, updated_at: now },
    });
  }

  const adminPass = await bcrypt.hash('password123', 10);
  await prisma.users.upsert({
    where: { email: 'admin@mentora.my.id' },
    update: { role: 'Admin', status_mentor: 'NONE', onboarding_completed: true, updated_at: now },
    create: {
      id: BigInt(3),
      nama_lengkap: 'Admin Mentora',
      nama_panggilan: 'Admin',
      email: 'admin@mentora.my.id',
      password: adminPass,
      universitas: 'Mentora Platform',
      prodi: 'Administrasi Sistem',
      semester: '-',
      domisili: 'Indonesia',
      tgl_lahir: '2000-01-01',
      bio: 'Pengelola dan verifikator resmi platform Mentora.',
      role: 'Admin',
      status_mentor: 'NONE',
      onboarding_completed: true,
      total_poin: 0,
      mode_sesi: 'Online',
      created_at: now,
      updated_at: now,
    },
  });

  await prisma.$executeRawUnsafe('ALTER TABLE users AUTO_INCREMENT = 1000');

  const counts = {
    skills: await prisma.skills.count(),
    users: await prisma.users.count(),
  };
  console.log('Core seed completed cleanly:', counts);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

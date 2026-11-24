import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export interface ManagedSkill {
  id: number;
  namaSkill: string;
  kategori: string;
  deskripsi: string;
  usageCount: number;
}

const initialFallbackSkills: ManagedSkill[] = [
  { id: 1, namaSkill: "UI/UX Design", kategori: "Design", deskripsi: "Mendesain antarmuka dan pengalaman pengguna untuk aplikasi dan web.", usageCount: 14 },
  { id: 2, namaSkill: "Figma", kategori: "Design", deskripsi: "Prototyping, wireframing, dan visual design menggunakan Figma.", usageCount: 18 },
  { id: 3, namaSkill: "Web Development", kategori: "Tech", deskripsi: "Pengembangan web modern dengan React, Next.js, Laravel, dan Node.js.", usageCount: 22 },
  { id: 4, namaSkill: "Programming", kategori: "Tech", deskripsi: "Dasar algoritma, struktur data, Python, JavaScript, dan TypeScript.", usageCount: 25 },
  { id: 5, namaSkill: "Data Analysis", kategori: "Data", deskripsi: "Analisis statistik data, SQL, Python Pandas, SPSS, dan visualisasi data.", usageCount: 11 },
  { id: 6, namaSkill: "Public Speaking", kategori: "Communication", deskripsi: "Teknik presentasi, debat akademik, dan komunikasi percaya diri.", usageCount: 9 },
  { id: 7, namaSkill: "English & IELTS", kategori: "Language", deskripsi: "Academic writing, conversation class, dan persiapan TOEFL/IELTS.", usageCount: 12 },
  { id: 8, namaSkill: "Design Thinking", kategori: "Design", deskripsi: "Metode inovasi dan riset produk berpusat pada kebutuhan pengguna.", usageCount: 8 },
  { id: 9, namaSkill: "Basis Data & SQL", kategori: "Tech", deskripsi: "Perancangan ERD, normalisasi, dan optimasi query basis data relasional.", usageCount: 10 },
  { id: 10, namaSkill: "Akuntansi Keuangan", kategori: "Business", deskripsi: "Penyusunan laporan keuangan, analisis rasio, dan Excel lanjutan.", usageCount: 6 },
];

let fallbackSkillsStore: ManagedSkill[] = [...initialFallbackSkills];

async function requireAdmin(req: NextRequest) {
  const admin = await getAuthUser(req);
  if (!admin || (admin.role || "").toUpperCase() !== "ADMIN") return null;
  return admin;
}

export async function GET(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin) {
    return NextResponse.json({ message: "Hanya admin yang dapat mengelola skill." }, { status: 403 });
  }

  try {
    const dbSkills = await prisma.skills.findMany({
      orderBy: { nama_skill: "asc" },
      include: { _count: { select: { user_skills: true } } },
    });

    if (dbSkills && dbSkills.length > 0) {
      const skills: ManagedSkill[] = dbSkills.map((s) => ({
        id: Number(s.id),
        namaSkill: s.nama_skill,
        kategori: s.kategori,
        deskripsi: s.deskripsi || "",
        usageCount: s._count.user_skills,
      }));
      return NextResponse.json({ skills });
    }
  } catch (dbErr) {
    console.warn("DB offline saat memuat admin skills, memakai fallback:", dbErr);
  }

  return NextResponse.json({ skills: fallbackSkillsStore });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin) {
    return NextResponse.json({ message: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const namaSkill = String(body.namaSkill || "").trim();
    const kategori = String(body.kategori || "General").trim();
    const deskripsi = String(body.deskripsi || `Keahlian ${namaSkill}`).trim();

    if (!namaSkill) {
      return NextResponse.json({ message: "Nama skill wajib diisi." }, { status: 400 });
    }

    try {
      const created = await prisma.skills.upsert({
        where: { nama_skill: namaSkill },
        update: { kategori, deskripsi },
        create: { nama_skill: namaSkill, kategori, deskripsi },
        include: { _count: { select: { user_skills: true } } },
      });

      return NextResponse.json(
        {
          skill: {
            id: Number(created.id),
            namaSkill: created.nama_skill,
            kategori: created.kategori,
            deskripsi: created.deskripsi || "",
            usageCount: created._count.user_skills,
          },
        },
        { status: 201 },
      );
    } catch (dbErr) {
      console.warn("DB offline saat menambah skill admin, simpan di memori:", dbErr);
      const exists = fallbackSkillsStore.find(
        (s) => s.namaSkill.toLowerCase() === namaSkill.toLowerCase(),
      );
      if (exists) {
        exists.kategori = kategori;
        exists.deskripsi = deskripsi;
        return NextResponse.json({ skill: exists }, { status: 200 });
      }
      const newSkill: ManagedSkill = {
        id: Math.floor(Date.now() / 1000),
        namaSkill,
        kategori,
        deskripsi,
        usageCount: 0,
      };
      fallbackSkillsStore = [newSkill, ...fallbackSkillsStore];
      return NextResponse.json({ skill: newSkill }, { status: 201 });
    }
  } catch {
    return NextResponse.json({ message: "Gagal menambahkan skill." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin) {
    return NextResponse.json({ message: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = Number(body.id);
    const namaSkill = String(body.namaSkill || "").trim();
    const kategori = String(body.kategori || "General").trim();
    const deskripsi = String(body.deskripsi || "").trim();

    if (!id || !namaSkill) {
      return NextResponse.json({ message: "ID dan nama skill wajib diisi." }, { status: 400 });
    }

    try {
      const updated = await prisma.skills.update({
        where: { id: BigInt(id) },
        data: { nama_skill: namaSkill, kategori, deskripsi },
        include: { _count: { select: { user_skills: true } } },
      });
      return NextResponse.json({
        skill: {
          id: Number(updated.id),
          namaSkill: updated.nama_skill,
          kategori: updated.kategori,
          deskripsi: updated.deskripsi || "",
          usageCount: updated._count.user_skills,
        },
      });
    } catch {
      fallbackSkillsStore = fallbackSkillsStore.map((s) =>
        s.id === id ? { ...s, namaSkill, kategori, deskripsi } : s,
      );
      const item = fallbackSkillsStore.find((s) => s.id === id);
      return NextResponse.json({ skill: item });
    }
  } catch {
    return NextResponse.json({ message: "Gagal mengubah skill." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin) {
    return NextResponse.json({ message: "Akses ditolak." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ message: "ID skill wajib disertakan." }, { status: 400 });
  }

  try {
    await prisma.skills.delete({ where: { id: BigInt(id) } });
  } catch {
    // fallback in-memory
  }

  fallbackSkillsStore = fallbackSkillsStore.filter((s) => s.id !== id);
  return NextResponse.json({ success: true, id });
}

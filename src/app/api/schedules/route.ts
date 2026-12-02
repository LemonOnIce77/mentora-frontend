import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  type AvailabilitySlot,
  generateDefaultAvailabilitySlots,
  hasTimeOverlap,
} from "@/lib/mentor-schedules";

export const dynamic = "force-dynamic";

let scheduleStore: AvailabilitySlot[] = generateDefaultAvailabilitySlots();

function mapDbSlot(row: {
  id: string;
  mentor_id: bigint;
  mentor_name: string;
  tanggal: string;
  jam_mulai: string;
  jam_selesai: string;
  metode: string;
  lokasi_default: string;
  catatan: string | null;
}): AvailabilitySlot {
  return {
    id: row.id,
    mentorId: Number(row.mentor_id),
    mentorName: row.mentor_name,
    tanggal: row.tanggal,
    jamMulai: row.jam_mulai,
    jamSelesai: row.jam_selesai,
    metode: (row.metode === "Offline" || row.metode === "Fleksibel" ? row.metode : "Online"),
    lokasiDefault: row.lokasi_default,
    catatan: row.catatan || "",
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mentorIdParam = searchParams.get("mentorId");

  try {
    if (mentorIdParam && /^\d+$/.test(mentorIdParam)) {
      const mentorId = Number(mentorIdParam);
      const rows = await prisma.mentor_schedules.findMany({
        where: { mentor_id: BigInt(mentorId) },
        orderBy: [{ tanggal: "asc" }, { jam_mulai: "asc" }],
      });
      if (rows.length > 0) {
        return NextResponse.json(
          { slots: rows.map(mapDbSlot) },
          { headers: { "Cache-Control": "no-store" } },
        );
      }
      return NextResponse.json(
        { slots: generateDefaultAvailabilitySlots(mentorId) },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    const rows = await prisma.mentor_schedules.findMany({
      orderBy: [{ tanggal: "asc" }, { jam_mulai: "asc" }],
    });
    return NextResponse.json(
      { slots: rows.map(mapDbSlot) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (dbErr) {
    console.warn("GET /api/schedules DB fallback:", dbErr);
  }

  if (mentorIdParam) {
    const mentorId = Number(mentorIdParam);
    const filtered = scheduleStore
      .filter((s) => Number(s.mentorId) === mentorId)
      .sort((a, b) => `${a.tanggal} ${a.jamMulai}`.localeCompare(`${b.tanggal} ${b.jamMulai}`));

    if (filtered.length > 0) {
      return NextResponse.json({ slots: filtered }, { headers: { "Cache-Control": "no-store" } });
    }
    return NextResponse.json(
      { slots: generateDefaultAvailabilitySlots(mentorId) },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const sorted = [...scheduleStore].sort((a, b) =>
    `${a.tanggal} ${a.jamMulai}`.localeCompare(`${b.tanggal} ${b.jamMulai}`),
  );
  return NextResponse.json({ slots: sorted }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: "Autentikasi diperlukan." }, { status: 401 });
  }
  if ((user.role || "").toUpperCase() === "ADMIN") {
    return NextResponse.json(
      { message: "Akun administrator tidak dapat membuat jadwal mengajar." },
      { status: 403 },
    );
  }

  try {
    const body = await req.json();
    const {
      tanggal,
      jamMulai,
      jamSelesai,
      metode = "Online",
      lokasiDefault = "Google Meet",
      catatan = "",
    } = body;

    if (!tanggal || !jamMulai || !jamSelesai) {
      return NextResponse.json(
        { message: "Tanggal, jam mulai, dan jam selesai wajib diisi." },
        { status: 400 },
      );
    }
    if (jamMulai >= jamSelesai) {
      return NextResponse.json(
        { message: "Jam selesai harus lebih akhir dari jam mulai." },
        { status: 400 },
      );
    }

    const mentorId = Number(user.id);
    const mentorName = user.namaLengkap || user.namaPanggilan || "Mentor";
    const slotId = `slot-${mentorId}-${Date.now()}`;

    try {
      const existingSlots = await prisma.mentor_schedules.findMany({
        where: { mentor_id: BigInt(mentorId), tanggal },
      });
      const conflict = existingSlots.find((s) =>
        hasTimeOverlap(s.tanggal, s.jam_mulai, s.jam_selesai, tanggal, jamMulai, jamSelesai),
      );
      if (conflict) {
        return NextResponse.json(
          {
            message: `Jadwal bentrok dengan slot lain pada ${conflict.tanggal} (${conflict.jam_mulai}–${conflict.jam_selesai} WIB).`,
          },
          { status: 409 },
        );
      }

      const created = await prisma.mentor_schedules.create({
        data: {
          id: slotId,
          mentor_id: BigInt(mentorId),
          mentor_name: mentorName,
          tanggal,
          jam_mulai: jamMulai,
          jam_selesai: jamSelesai,
          metode,
          lokasi_default: lokasiDefault,
          catatan: catatan || null,
        },
      });
      const mapped = mapDbSlot(created);
      scheduleStore = [mapped, ...scheduleStore.filter((s) => s.id !== mapped.id)];
      return NextResponse.json({ success: true, slot: mapped }, { status: 201 });
    } catch (dbErr) {
      console.warn("POST /api/schedules DB fallback:", dbErr);
    }

    const conflict = scheduleStore.find(
      (s) =>
        Number(s.mentorId) === mentorId &&
        hasTimeOverlap(s.tanggal, s.jamMulai, s.jamSelesai, tanggal, jamMulai, jamSelesai),
    );
    if (conflict) {
      return NextResponse.json(
        {
          message: `Jadwal bentrok dengan slot lain pada ${conflict.tanggal} (${conflict.jamMulai}–${conflict.jamSelesai} WIB).`,
        },
        { status: 409 },
      );
    }

    const newSlot: AvailabilitySlot = {
      id: slotId,
      mentorId,
      mentorName,
      tanggal,
      jamMulai,
      jamSelesai,
      metode,
      lokasiDefault,
      catatan,
    };
    scheduleStore = [newSlot, ...scheduleStore];
    return NextResponse.json({ success: true, slot: newSlot }, { status: 201 });
  } catch {
    return NextResponse.json({ message: "Gagal menambahkan jadwal." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: "Autentikasi diperlukan." }, { status: 401 });
  }
  if ((user.role || "").toUpperCase() === "ADMIN") {
    return NextResponse.json(
      { message: "Akun administrator tidak dapat mengubah jadwal mengajar pribadi." },
      { status: 403 },
    );
  }

  try {
    const body = await req.json();
    const { id, tanggal, jamMulai, jamSelesai, metode, lokasiDefault, catatan } = body;
    if (!id || !tanggal || !jamMulai || !jamSelesai) {
      return NextResponse.json({ message: "Data jadwal tidak lengkap." }, { status: 400 });
    }
    if (jamMulai >= jamSelesai) {
      return NextResponse.json(
        { message: "Jam selesai harus lebih akhir dari jam mulai." },
        { status: 400 },
      );
    }

    const mentorId = Number(user.id);
    const mentorName = user.namaLengkap || user.namaPanggilan || "Mentor";

    try {
      const existingSlots = await prisma.mentor_schedules.findMany({
        where: { mentor_id: BigInt(mentorId), tanggal },
      });
      const conflict = existingSlots.find(
        (s) =>
          s.id !== id &&
          hasTimeOverlap(s.tanggal, s.jam_mulai, s.jam_selesai, tanggal, jamMulai, jamSelesai),
      );
      if (conflict) {
        return NextResponse.json(
          {
            message: `Jadwal tumpang tindih dengan slot ${conflict.tanggal} (${conflict.jam_mulai}–${conflict.jam_selesai} WIB).`,
          },
          { status: 409 },
        );
      }

      const upserted = await prisma.mentor_schedules.upsert({
        where: { id },
        update: {
          tanggal,
          jam_mulai: jamMulai,
          jam_selesai: jamSelesai,
          metode: metode || "Online",
          lokasi_default: lokasiDefault || "Google Meet",
          catatan: catatan ?? null,
        },
        create: {
          id,
          mentor_id: BigInt(mentorId),
          mentor_name: mentorName,
          tanggal,
          jam_mulai: jamMulai,
          jam_selesai: jamSelesai,
          metode: metode || "Online",
          lokasi_default: lokasiDefault || "Google Meet",
          catatan: catatan || null,
        },
      });
      const mapped = mapDbSlot(upserted);
      scheduleStore = [mapped, ...scheduleStore.filter((s) => s.id !== mapped.id)];
      return NextResponse.json({ success: true, slot: mapped });
    } catch (dbErr) {
      console.warn("PATCH /api/schedules DB fallback:", dbErr);
    }

    const idx = scheduleStore.findIndex((s) => s.id === id);
    if (idx === -1) {
      const created: AvailabilitySlot = {
        id,
        mentorId,
        mentorName,
        tanggal,
        jamMulai,
        jamSelesai,
        metode: metode || "Online",
        lokasiDefault: lokasiDefault || "Google Meet",
        catatan: catatan || "",
      };
      scheduleStore.push(created);
      return NextResponse.json({ success: true, slot: created });
    }

    scheduleStore[idx] = {
      ...scheduleStore[idx],
      tanggal,
      jamMulai,
      jamSelesai,
      metode: metode ?? scheduleStore[idx].metode,
      lokasiDefault: lokasiDefault ?? scheduleStore[idx].lokasiDefault,
      catatan: catatan ?? scheduleStore[idx].catatan,
    };

    return NextResponse.json({ success: true, slot: scheduleStore[idx] });
  } catch {
    return NextResponse.json({ message: "Gagal memperbarui jadwal." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: "Autentikasi diperlukan." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ message: "ID jadwal wajib disertakan." }, { status: 400 });
  }

  try {
    await prisma.mentor_schedules.deleteMany({
      where: {
        id,
        ...((user.role || "").toUpperCase() === "ADMIN" ? {} : { mentor_id: BigInt(user.id) }),
      },
    });
  } catch (dbErr) {
    console.warn("DELETE /api/schedules DB fallback:", dbErr);
  }

  scheduleStore = scheduleStore.filter((s) => s.id !== id);
  return NextResponse.json({ success: true, id });
}

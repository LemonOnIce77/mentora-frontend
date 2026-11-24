import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import {
  AvailabilitySlot,
  generateDefaultAvailabilitySlots,
  hasTimeOverlap,
} from "@/lib/mentor-schedules";

export const dynamic = "force-dynamic";

// Server-side in-memory store seeded with default availability slots (synced with client localStorage)
let scheduleStore: AvailabilitySlot[] = generateDefaultAvailabilitySlots();

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mentorIdParam = searchParams.get("mentorId");

  if (mentorIdParam) {
    const mentorId = Number(mentorIdParam);
    const filtered = scheduleStore
      .filter((s) => Number(s.mentorId) === mentorId)
      .sort((a, b) => `${a.tanggal} ${a.jamMulai}`.localeCompare(`${b.tanggal} ${b.jamMulai}`));

    if (filtered.length > 0) {
      return NextResponse.json({ slots: filtered });
    }
    return NextResponse.json({ slots: generateDefaultAvailabilitySlots(mentorId) });
  }

  const sorted = [...scheduleStore].sort((a, b) =>
    `${a.tanggal} ${a.jamMulai}`.localeCompare(`${b.tanggal} ${b.jamMulai}`),
  );
  return NextResponse.json({ slots: sorted });
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: "Autentikasi diperlukan." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { tanggal, jamMulai, jamSelesai, metode = "Online", lokasiDefault = "Google Meet", catatan = "" } = body;

    if (!tanggal || !jamMulai || !jamSelesai) {
      return NextResponse.json({ message: "Tanggal, jam mulai, dan jam selesai wajib diisi." }, { status: 400 });
    }
    if (jamMulai >= jamSelesai) {
      return NextResponse.json({ message: "Jam selesai harus lebih akhir dari jam mulai." }, { status: 400 });
    }

    const mentorId = Number(user.id);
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
      id: `slot-${mentorId}-${Date.now()}`,
      mentorId,
      mentorName: user.namaLengkap || user.namaPanggilan || "Mentor",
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

  try {
    const body = await req.json();
    const { id, tanggal, jamMulai, jamSelesai, metode, lokasiDefault, catatan } = body;
    if (!id || !tanggal || !jamMulai || !jamSelesai) {
      return NextResponse.json({ message: "Data jadwal tidak lengkap." }, { status: 400 });
    }
    if (jamMulai >= jamSelesai) {
      return NextResponse.json({ message: "Jam selesai harus lebih akhir dari jam mulai." }, { status: 400 });
    }

    const mentorId = Number(user.id);
    const conflict = scheduleStore.find(
      (s) =>
        s.id !== id &&
        Number(s.mentorId) === mentorId &&
        hasTimeOverlap(s.tanggal, s.jamMulai, s.jamSelesai, tanggal, jamMulai, jamSelesai),
    );
    if (conflict) {
      return NextResponse.json(
        {
          message: `Jadwal tumpang tindih dengan slot ${conflict.tanggal} (${conflict.jamMulai}–${conflict.jamSelesai} WIB).`,
        },
        { status: 409 },
      );
    }

    const idx = scheduleStore.findIndex((s) => s.id === id);
    if (idx === -1) {
      const created: AvailabilitySlot = {
        id,
        mentorId,
        mentorName: user.namaLengkap || "Mentor",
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

  scheduleStore = scheduleStore.filter((s) => s.id !== id);
  return NextResponse.json({ success: true, id });
}

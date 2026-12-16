import { dayInWib, shiftDay } from "./session-date";
import { DEFAULT_COMMUNITY_MENTORS } from "./community-mentors";

export interface AvailabilitySlot {
  id: string;
  mentorId: number;
  mentorName: string;
  tanggal: string; // YYYY-MM-DD
  jamMulai: string; // HH:mm
  jamSelesai: string; // HH:mm
  metode: "Online" | "Offline" | "Fleksibel";
  lokasiDefault: string;
  catatan?: string;
}

export interface BookedSessionRecord {
  id: string;
  mentorId: number | string;
  mentorName: string;
  mentorEmail?: string;
  mentorPhoto?: string;
  menteeId?: number | string;
  menteeName?: string;
  menteeEmail?: string;
  skill: string;
  tanggalSesi: string;
  jamMulai: string;
  jamSelesai: string;
  metode: "Online" | "Offline" | string;
  lokasi: string;
  topik?: string;
  status: "PENDING" | "CONFIRMED" | "REJECTED" | "BOOKED" | "COMPLETED" | string;
  createdAt: string;
  review?: {
    rating: number;
    comment: string;
    createdAt: string;
  } | null;
}

export const AVAILABILITY_STORAGE_KEY = "mentora_mentor_availability_slots";
export const BOOKINGS_STORAGE_KEY = "mentora_booked_sessions";

export const ONLINE_PLATFORM_OPTIONS = [
  { value: "Google Meet", label: "Google Meet" },
  { value: "Zoom Meeting", label: "Zoom Meeting" },
  { value: "Microsoft Teams", label: "Microsoft Teams" },
  { value: "Discord Voice / Stage", label: "Discord Voice / Stage" },
  { value: "__custom__", label: "Tautan Lainnya (Isi Sendiri)" },
] as const;

export const OFFLINE_LOCATION_OPTIONS = [
  { value: "Perpustakaan Kampus (Open Library)", label: "Perpustakaan Kampus (Open Library)" },
  { value: "Telkom University Landmark Tower (TULT)", label: "Telkom University Landmark Tower (TULT)" },
  { value: "Ruang Diskusi Gedung Kuliah Umum (GKU)", label: "Ruang Diskusi Gedung Kuliah Umum (GKU)" },
  { value: "Co-Working Space / Student Center", label: "Co-Working Space / Student Center" },
  { value: "Kafe Area Kampus", label: "Kafe Area Kampus" },
  { value: "__custom__", label: "Lokasi Lainnya (Isi Sendiri)" },
] as const;

export function formatFlexibleLocations(onlineLoc: string, offlineLoc: string): string {
  const cleanOnline = onlineLoc.trim() || ONLINE_PLATFORM_OPTIONS[0].value;
  const cleanOffline = offlineLoc.trim() || OFFLINE_LOCATION_OPTIONS[0].value;
  return `Online: ${cleanOnline} | Offline: ${cleanOffline}`;
}

export function parseFlexibleLocations(lokasiDefault?: string | null): {
  online: string;
  offline: string;
} {
  const defaultOnline = ONLINE_PLATFORM_OPTIONS[0].value;
  const defaultOffline = OFFLINE_LOCATION_OPTIONS[0].value;
  const raw = String(lokasiDefault || "").trim();
  if (!raw) {
    return { online: defaultOnline, offline: defaultOffline };
  }

  const structured = /^Online:\s*(.*?)\s*\|\s*Offline:\s*(.*)$/i.exec(raw);
  if (structured) {
    return {
      online: structured[1].trim() || defaultOnline,
      offline: structured[2].trim() || defaultOffline,
    };
  }

  const isKnownOffline = OFFLINE_LOCATION_OPTIONS.some(
    (o) => o.value !== "__custom__" && o.value.toLowerCase() === raw.toLowerCase(),
  );
  if (isKnownOffline) {
    return { online: defaultOnline, offline: raw };
  }

  return { online: raw, offline: defaultOffline };
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

/**
 * Mengembalikan true jika dua rentang jam [startA, endA) dan [startB, endB) pada tanggal yang sama saling tumpang tindih.
 */
export function hasTimeOverlap(
  dateA: string,
  startA: string,
  endA: string,
  dateB: string,
  startB: string,
  endB: string,
): boolean {
  if (!dateA || !dateB || dateA !== dateB) return false;
  const sA = toMinutes(startA);
  const eA = toMinutes(endA);
  const sB = toMinutes(startB);
  const eB = toMinutes(endB);
  return sA < eB && sB < eA;
}

/**
 * Menghasilkan slot ketersediaan bawaan yang selalu relevan mulai besok hingga 5 hari ke depan (WIB)
 * untuk seluruh mentor komunitas, agar mentee selalu melihat jadwal kosong mentor.
 */
export function generateDefaultAvailabilitySlots(mentorId?: number, mentorName?: string): AvailabilitySlot[] {
  const today = dayInWib();
  const d1 = shiftDay(today, 1);
  const d2 = shiftDay(today, 2);
  const d3 = shiftDay(today, 3);
  const d4 = shiftDay(today, 4);

  const templates = [
    { day: d1, start: "09:30", end: "11:00", metode: "Online" as const, lokasi: "Google Meet" },
    {
      day: d1,
      start: "14:00",
      end: "15:30",
      metode: "Fleksibel" as const,
      lokasi: formatFlexibleLocations("Google Meet", "Perpustakaan Kampus (Open Library)"),
    },
    { day: d2, start: "10:00", end: "11:30", metode: "Online" as const, lokasi: "Zoom Meeting" },
    { day: d2, start: "16:00", end: "17:30", metode: "Offline" as const, lokasi: "Perpustakaan Kampus (Open Library)" },
    {
      day: d3,
      start: "13:30",
      end: "15:00",
      metode: "Fleksibel" as const,
      lokasi: formatFlexibleLocations("Google Meet", "Perpustakaan Kampus (Open Library)"),
    },
    { day: d4, start: "19:00", end: "20:30", metode: "Online" as const, lokasi: "Google Meet" },
  ];

  const targetMentors = mentorId
    ? [
        DEFAULT_COMMUNITY_MENTORS.find((m) => m.id === mentorId) || {
          id: mentorId,
          namaLengkap: mentorName || `Mentor #${mentorId}`,
          modeSesi: "Fleksibel",
        },
      ]
    : DEFAULT_COMMUNITY_MENTORS;

  const slots: AvailabilitySlot[] = [];
  targetMentors.forEach((m, idx) => {
    // Variasikan 4 slot per mentor agar jadwal antar mentor terlihat realistis dan beragam
    const picked = templates.filter((_, tIdx) => (tIdx + idx) % 6 < 4);
    picked.forEach((t, slotIdx) => {
      const resolvedMethod =
        m.modeSesi === "Online" ? "Online" : t.metode;
      slots.push({
        id: `default-slot-${m.id}-${t.day}-${slotIdx}`,
        mentorId: m.id,
        mentorName: m.namaLengkap,
        tanggal: t.day,
        jamMulai: t.start,
        jamSelesai: t.end,
        metode: resolvedMethod,
        lokasiDefault:
          resolvedMethod === "Offline"
            ? "Perpustakaan Kampus (Open Library)"
            : t.lokasi,
        catatan: "Slot terbuka untuk diskusi materi & konsultasi 1-on-1",
      });
    });
  });

  return slots;
}

export function loadStoredAvailabilitySlots(): AvailabilitySlot[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(AVAILABILITY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStoredAvailabilitySlots(slots: AvailabilitySlot[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(AVAILABILITY_STORAGE_KEY, JSON.stringify(slots));
}

export function getMentorAvailabilitySlots(mentorId: number): AvailabilitySlot[] {
  const customAll = loadStoredAvailabilitySlots();
  const customForMentor = customAll.filter((s) => Number(s.mentorId) === Number(mentorId));
  return customForMentor.sort((a, b) =>
    `${a.tanggal} ${a.jamMulai}`.localeCompare(`${b.tanggal} ${b.jamMulai}`),
  );
}

export function loadStoredBookedSessions(): BookedSessionRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function isActiveBooking(status?: string): boolean {
  const s = (status || "").toUpperCase();
  return s === "PENDING" || s === "CONFIRMED" || s === "BOOKED";
}

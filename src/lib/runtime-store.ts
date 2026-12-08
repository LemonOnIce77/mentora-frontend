import crypto from "crypto";
import type { BookedSessionRecord } from "@/lib/mentor-schedules";
import {
  buildFormattedSkills,
  extractSkillNames,
  type FormattedSkillItem,
  type VaultMentorApplication,
} from "@/lib/profile-vault";

export interface RuntimeUserRecord {
  id: number;
  email: string;
  namaLengkap: string;
  namaPanggilan: string;
  universitas: string;
  prodi: string;
  semester: string;
  domisili: string;
  tglLahir?: string;
  bio: string;
  fotoProfil: string;
  role: string;
  statusMentor: string;
  onboardingCompleted: boolean;
  dokumenKredensial: string;
  totalPoin: number;
  modeSesi: string;
  latitude?: number | null;
  longitude?: number | null;
  skills: FormattedSkillItem[];
  passwordHash?: string;
  isDemo?: boolean;
  isLoggedIn: boolean;
  lastActiveAt: number;
  provider?: "email" | "google";
}

export interface ServerChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderRole?: "user" | "bot";
  mode?: "bot" | "direct";
  content: string;
  isRead?: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface ServerChatParticipant {
  id: string;
  name: string;
  photo?: string;
}

export interface ServerChatRoom {
  roomId: string;
  participantIds: string[];
  participants: Record<string, ServerChatParticipant>;
  messages: ServerChatMessage[];
  updatedAt: string;
}

interface MentoraRuntimeStore {
  users: Map<string, RuntimeUserRecord>;
  applications: VaultMentorApplication[];
  sessions: BookedSessionRecord[];
  chatRooms: Map<string, ServerChatRoom>;
  coinOverrides: Map<number, number>;
}

const globalForStore = globalThis as unknown as {
  __mentoraRuntimeStore?: MentoraRuntimeStore;
};

export function deterministicUserId(email: string): number {
  const hash = crypto
    .createHash("sha256")
    .update(email.toLowerCase().trim())
    .digest();
  return 10000 + (hash.readUInt32BE(0) % 89000);
}

function buildInitialUsers(): Map<string, RuntimeUserRecord> {
  const now = Date.now();
  const list: RuntimeUserRecord[] = [
    {
      id: 3,
      namaLengkap: "Admin Mentora",
      namaPanggilan: "Admin",
      email: "admin@mentora.my.id",
      universitas: "Mentora Platform",
      prodi: "Administrasi Sistem",
      semester: "-",
      domisili: "Indonesia",
      bio: "Pengelola dan verifikator resmi komunitas Mentora.",
      fotoProfil: "",
      role: "Admin",
      statusMentor: "NONE",
      onboardingCompleted: true,
      dokumenKredensial: "",
      totalPoin: 0,
      modeSesi: "Online",
      skills: [],
      isDemo: true,
      isLoggedIn: false,
      lastActiveAt: now,
    },
  ];

  const map = new Map<string, RuntimeUserRecord>();
  for (const user of list) {
    map.set(user.email.toLowerCase(), user);
  }
  return map;
}

const DEMO_EMAIL_ALIASES: Record<string, string> = {
  "admin@mentora.my.id": "admin@mentora.my.id",
  "admin@mentora.com": "admin@mentora.my.id",
};

function buildInitialApplications(): VaultMentorApplication[] {
  return [];
}

export function getRuntimeStore(): MentoraRuntimeStore {
  if (!globalForStore.__mentoraRuntimeStore) {
    globalForStore.__mentoraRuntimeStore = {
      users: buildInitialUsers(),
      applications: buildInitialApplications(),
      sessions: [],
      chatRooms: new Map<string, ServerChatRoom>(),
      coinOverrides: new Map<number, number>(),
    };
  }
  return globalForStore.__mentoraRuntimeStore;
}

export function resolveRuntimeUserByEmail(
  emailInput: string,
): RuntimeUserRecord | null {
  const normalized = emailInput.toLowerCase().trim();
  const store = getRuntimeStore();
  if (store.users.has(normalized)) {
    return store.users.get(normalized)!;
  }
  const alias = DEMO_EMAIL_ALIASES[normalized];
  if (alias && store.users.has(alias)) {
    return store.users.get(alias)!;
  }
  return null;
}

export function resolveRuntimeUserById(userId: number): RuntimeUserRecord | null {
  const store = getRuntimeStore();
  for (const user of store.users.values()) {
    if (Number(user.id) === Number(userId)) {
      return user;
    }
  }
  return null;
}

export function upsertRuntimeUser(
  partial: Partial<RuntimeUserRecord> & { email: string },
): RuntimeUserRecord {
  const store = getRuntimeStore();
  const key = partial.email.toLowerCase().trim();
  const existing = store.users.get(key);

  let nextSkills = existing?.skills || [];
  if (partial.skills !== undefined) {
    const { learn, teach } = extractSkillNames(partial.skills);
    nextSkills = buildFormattedSkills(learn, teach);
  }

  const record: RuntimeUserRecord = {
    id: Number(partial.id ?? existing?.id ?? deterministicUserId(key)),
    email: key,
    namaLengkap:
      partial.namaLengkap !== undefined
        ? partial.namaLengkap
        : existing?.namaLengkap || "",
    namaPanggilan:
      partial.namaPanggilan !== undefined
        ? partial.namaPanggilan
        : existing?.namaPanggilan || "",
    universitas:
      partial.universitas !== undefined
        ? partial.universitas
        : existing?.universitas || "",
    prodi: partial.prodi !== undefined ? partial.prodi : existing?.prodi || "",
    semester:
      partial.semester !== undefined
        ? partial.semester
        : existing?.semester || "",
    domisili:
      partial.domisili !== undefined
        ? partial.domisili
        : existing?.domisili || "",
    tglLahir:
      partial.tglLahir !== undefined
        ? partial.tglLahir
        : existing?.tglLahir || "",
    bio: partial.bio !== undefined ? partial.bio : existing?.bio || "",
    fotoProfil:
      partial.fotoProfil !== undefined
        ? partial.fotoProfil
        : existing?.fotoProfil || "",
    role: partial.role !== undefined ? partial.role : existing?.role || "Mentee",
    statusMentor:
      partial.statusMentor !== undefined
        ? partial.statusMentor
        : existing?.statusMentor || "NONE",
    onboardingCompleted:
      partial.onboardingCompleted !== undefined
        ? Boolean(partial.onboardingCompleted)
        : Boolean(existing?.onboardingCompleted),
    dokumenKredensial:
      partial.dokumenKredensial !== undefined
        ? partial.dokumenKredensial
        : existing?.dokumenKredensial || "",
    totalPoin:
      partial.totalPoin !== undefined
        ? Number(partial.totalPoin)
        : Number(existing?.totalPoin ?? 0),
    modeSesi:
      partial.modeSesi !== undefined
        ? partial.modeSesi
        : existing?.modeSesi || "Fleksibel",
    latitude:
      partial.latitude !== undefined
        ? partial.latitude
        : (existing?.latitude ?? null),
    longitude:
      partial.longitude !== undefined
        ? partial.longitude
        : (existing?.longitude ?? null),
    skills: nextSkills,
    passwordHash: partial.passwordHash ?? existing?.passwordHash,
    isDemo: partial.isDemo ?? existing?.isDemo ?? false,
    isLoggedIn:
      partial.isLoggedIn !== undefined
        ? partial.isLoggedIn
        : (existing?.isLoggedIn ?? true),
    lastActiveAt: partial.lastActiveAt ?? Date.now(),
    provider: partial.provider ?? existing?.provider,
  };

  store.users.set(key, record);
  return record;
}

export function formatRelativeActive(
  lastActiveAt: number,
  isLoggedIn: boolean,
  isSelf = false,
): string {
  if (isSelf) return "Sedang aktif (Anda)";
  const diffMin = Math.max(0, Math.floor((Date.now() - lastActiveAt) / 60_000));
  if (isLoggedIn) {
    if (diffMin < 2) return "Sedang aktif";
    if (diffMin < 60) return `Aktif ${diffMin} menit lalu`;
    return `Aktif ${Math.floor(diffMin / 60)} jam lalu`;
  }
  if (diffMin < 60) return `${Math.max(1, diffMin)} menit lalu`;
  if (diffMin < 1440) return `${Math.floor(diffMin / 60)} jam lalu`;
  return `${Math.floor(diffMin / 1440)} hari lalu`;
}

export function toPublicAuthUser(rec: RuntimeUserRecord) {
  return {
    id: Number(rec.id),
    namaLengkap: rec.namaLengkap,
    namaPanggilan: rec.namaPanggilan,
    email: rec.email,
    universitas: rec.universitas,
    prodi: rec.prodi,
    semester: rec.semester,
    domisili: rec.domisili,
    tglLahir: rec.tglLahir || "",
    bio: rec.bio,
    fotoProfil: rec.fotoProfil,
    role: rec.role,
    statusMentor: rec.statusMentor,
    onboardingCompleted: rec.onboardingCompleted,
    dokumenKredensial: rec.dokumenKredensial,
    totalPoin: rec.totalPoin,
    modeSesi: rec.modeSesi,
    latitude: rec.latitude ?? null,
    longitude: rec.longitude ?? null,
    skills: rec.skills,
  };
}

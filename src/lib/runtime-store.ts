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
      universitas: "Universitas Mentora",
      prodi: "Administrasi Sistem",
      semester: "8",
      domisili: "Jakarta",
      bio: "Pengelola dan verifikator komunitas Mentora.",
      fotoProfil: "",
      role: "Admin",
      statusMentor: "NONE",
      onboardingCompleted: true,
      dokumenKredensial: "",
      totalPoin: 100,
      modeSesi: "Online",
      skills: [],
      isDemo: true,
      isLoggedIn: true,
      lastActiveAt: now,
    },
    {
      id: 4,
      namaLengkap: "Sulthoni Prima Rafasya",
      namaPanggilan: "Sulthoni",
      email: "sulthoni@telkomuniversity.ac.id",
      universitas: "Universitas Telkom",
      prodi: "Informatika",
      semester: "6",
      domisili: "Bandung, Jawa Barat",
      bio: "Pengembang fullstack dan pegiat competitive programming. Senang berbagi logika pemrograman dan backend web.",
      fotoProfil:
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80",
      role: "Mentor",
      statusMentor: "APPROVED",
      onboardingCompleted: true,
      dokumenKredensial: "",
      totalPoin: 45,
      modeSesi: "Fleksibel",
      latitude: -6.9731,
      longitude: 107.6308,
      skills: buildFormattedSkills(["Public Speaking"], ["Programming", "Web Development"]),
      isDemo: true,
      isLoggedIn: true,
      lastActiveAt: now - 5 * 60_000,
    },
    {
      id: 5,
      namaLengkap: "Aulia Rahisa Putri",
      namaPanggilan: "Aulia",
      email: "aulia@mentora.com",
      universitas: "Universitas Telkom",
      prodi: "Desain Komunikasi Visual",
      semester: "4",
      domisili: "Depok, Jawa Barat",
      bio: "Mahasiswa DKV yang berfokus pada desain produk, visual branding, dan perancangan prototipe interaktif di Figma.",
      fotoProfil:
        "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&auto=format&fit=crop&q=80",
      role: "Mentor",
      statusMentor: "APPROVED",
      onboardingCompleted: true,
      dokumenKredensial: "",
      totalPoin: 30,
      modeSesi: "Online",
      latitude: -6.3646,
      longitude: 106.8287,
      skills: buildFormattedSkills(
        ["Web Development"],
        ["UI/UX Design", "Figma", "Design Thinking"],
      ),
      isDemo: true,
      isLoggedIn: true,
      lastActiveAt: now - 12 * 60_000,
    },
    {
      id: 1,
      namaLengkap: "Budi Pratama",
      namaPanggilan: "Budi",
      email: "mentee@mentora.my.id",
      universitas: "Universitas Telkom",
      prodi: "Teknik Informatika",
      semester: "4",
      domisili: "Bandung, Jawa Barat",
      bio: "Mahasiswa aktif yang antusias belajar teknologi web dan bertukar skill.",
      fotoProfil: "",
      role: "Mentee",
      statusMentor: "NONE",
      onboardingCompleted: true,
      dokumenKredensial: "",
      totalPoin: 30,
      modeSesi: "Online",
      latitude: -6.974,
      longitude: 107.6303,
      skills: buildFormattedSkills(["Programming", "UI/UX Design"], ["Public Speaking", "English"]),
      isDemo: true,
      isLoggedIn: true,
      lastActiveAt: now - 20 * 60_000,
    },
    {
      id: 7,
      namaLengkap: "Nara Pratama",
      namaPanggilan: "Nara",
      email: "nara@its.ac.id",
      universitas: "Institut Teknologi Sepuluh Nopember",
      prodi: "Sistem Informasi",
      semester: "6",
      domisili: "Surabaya, Jawa Timur",
      bio: "Senang mengulik dasar logika pemrograman, HTML, CSS, hingga web modern secara bertahap dan santai.",
      fotoProfil: "",
      role: "Mentor",
      statusMentor: "APPROVED",
      onboardingCompleted: true,
      dokumenKredensial: "",
      totalPoin: 20,
      modeSesi: "Fleksibel",
      latitude: -7.2824,
      longitude: 112.7949,
      skills: buildFormattedSkills([], ["Programming", "Web Development"]),
      isDemo: true,
      isLoggedIn: false,
      lastActiveAt: now - 120 * 60_000,
    },
    {
      id: 901,
      namaLengkap: "Rangga Pratama",
      namaPanggilan: "Rangga",
      email: "rangga.pratama@student.telkomuniversity.ac.id",
      universitas: "Universitas Telkom",
      prodi: "Teknik Informatika",
      semester: "6",
      domisili: "Bandung, Jawa Barat",
      bio: "Fokus ke struktur data, algoritma, dan persiapan technical interview.",
      fotoProfil: "",
      role: "Mentor",
      statusMentor: "APPROVED",
      onboardingCompleted: true,
      dokumenKredensial: "",
      totalPoin: 41,
      modeSesi: "Fleksibel",
      latitude: -6.9685,
      longitude: 107.6342,
      skills: buildFormattedSkills([], ["Programming", "Data Analysis"]),
      isDemo: true,
      isLoggedIn: false,
      lastActiveAt: now - 180 * 60_000,
    },
    {
      id: 902,
      namaLengkap: "Alya Syahrani",
      namaPanggilan: "Alya",
      email: "alya.syahrani@student.telkomuniversity.ac.id",
      universitas: "Universitas Telkom",
      prodi: "Desain Komunikasi Visual",
      semester: "4",
      domisili: "Bandung, Jawa Barat",
      bio: "Membantu menyusun case study portofolio UI/UX dari riset kecil sampai prototipe di Figma.",
      fotoProfil: "",
      role: "Mentor",
      statusMentor: "APPROVED",
      onboardingCompleted: true,
      dokumenKredensial: "",
      totalPoin: 33,
      modeSesi: "Fleksibel",
      latitude: -6.9792,
      longitude: 107.6261,
      skills: buildFormattedSkills([], ["UI/UX Design", "Figma"]),
      isDemo: true,
      isLoggedIn: true,
      lastActiveAt: now - 8 * 60_000,
    },
    {
      id: 904,
      namaLengkap: "Dinda Maharani",
      namaPanggilan: "Dinda",
      email: "dinda.maharani@ui.ac.id",
      universitas: "Universitas Indonesia",
      prodi: "Statistika",
      semester: "6",
      domisili: "Jakarta Selatan",
      bio: "Mengolah data skripsi dengan Python dan SPSS serta visualisasi data.",
      fotoProfil: "",
      role: "Mentor",
      statusMentor: "APPROVED",
      onboardingCompleted: true,
      dokumenKredensial: "",
      totalPoin: 52,
      modeSesi: "Fleksibel",
      latitude: -6.2297,
      longitude: 106.8295,
      skills: buildFormattedSkills([], ["Data Analysis", "Programming"]),
      isDemo: true,
      isLoggedIn: false,
      lastActiveAt: now - 24 * 60 * 60_000,
    },
    {
      id: 907,
      namaLengkap: "Farhan Hakim",
      namaPanggilan: "Farhan",
      email: "farhan.hakim@student.ub.ac.id",
      universitas: "Universitas Brawijaya",
      prodi: "Teknik Informatika",
      semester: "6",
      domisili: "Malang, Jawa Timur",
      bio: "Aktif membimbing pengembangan aplikasi web modern dan pengolahan data di sekitar kampus UB Malang.",
      fotoProfil: "",
      role: "Mentor",
      statusMentor: "APPROVED",
      onboardingCompleted: true,
      dokumenKredensial: "",
      totalPoin: 38,
      modeSesi: "Fleksibel",
      latitude: -7.9525,
      longitude: 112.6139,
      skills: buildFormattedSkills([], ["Web Development", "Programming", "Data Analysis"]),
      isDemo: true,
      isLoggedIn: true,
      lastActiveAt: now - 15 * 60_000,
    },
    {
      id: 908,
      namaLengkap: "Keisha Nabila",
      namaPanggilan: "Keisha",
      email: "keisha.nabila@students.um.ac.id",
      universitas: "Universitas Negeri Malang",
      prodi: "Desain Komunikasi Visual",
      semester: "5",
      domisili: "Malang, Jawa Timur",
      bio: "Berbagi seputar UI/UX Design, riset pengguna, dan presentasi karya di area Lowokwaru, Malang.",
      fotoProfil: "",
      role: "Mentor",
      statusMentor: "APPROVED",
      onboardingCompleted: true,
      dokumenKredensial: "",
      totalPoin: 29,
      modeSesi: "Fleksibel",
      latitude: -7.9614,
      longitude: 112.6175,
      skills: buildFormattedSkills([], ["UI/UX Design", "Figma", "Public Speaking"]),
      isDemo: true,
      isLoggedIn: true,
      lastActiveAt: now - 25 * 60_000,
    },
    {
      id: 909,
      namaLengkap: "Raka Mahendra",
      namaPanggilan: "Raka",
      email: "raka.mahendra@mail.ugm.ac.id",
      universitas: "Universitas Gadjah Mada",
      prodi: "Ilmu Komputer",
      semester: "7",
      domisili: "Yogyakarta, DI Yogyakarta",
      bio: "Membantu pembelajaran machine learning, data analysis, dan persiapan lomba karya tulis ilmiah di Jogja.",
      fotoProfil: "",
      role: "Mentor",
      statusMentor: "APPROVED",
      onboardingCompleted: true,
      dokumenKredensial: "",
      totalPoin: 47,
      modeSesi: "Fleksibel",
      latitude: -7.7713,
      longitude: 110.3775,
      skills: buildFormattedSkills([], ["Data Analysis", "Machine Learning", "Programming"]),
      isDemo: true,
      isLoggedIn: false,
      lastActiveAt: now - 90 * 60_000,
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
  "admin@mentora.test": "admin@mentora.my.id",
  "admin@mentora.id": "admin@mentora.my.id",
  admin: "admin@mentora.my.id",

  "mentee@mentora.my.id": "mentee@mentora.my.id",
  "mentee@mentora.com": "mentee@mentora.my.id",
  "mentee@mentora.test": "mentee@mentora.my.id",
  "mentee.pribadi@mentora.test": "mentee@mentora.my.id",
  "budi@mentora.com": "mentee@mentora.my.id",
  "budi@gmail.com": "mentee@mentora.my.id",

  "sulthoni@telkomuniversity.ac.id": "sulthoni@telkomuniversity.ac.id",
  "sulthoni@mentora.com": "sulthoni@telkomuniversity.ac.id",
  "mentor@mentora.my.id": "sulthoni@telkomuniversity.ac.id",
  "mentor@mentora.com": "sulthoni@telkomuniversity.ac.id",
  "mentor.pribadi@mentora.test": "sulthoni@telkomuniversity.ac.id",
  "aulia@mentora.com": "aulia@mentora.com",
};

function buildInitialApplications(): VaultMentorApplication[] {
  return [
    {
      id: 1,
      userId: 905,
      skillsOffered: "Data Analysis, Python, SQL",
      pengalamanMengajar: "Asisten praktikum mata kuliah Basis Data semester 4.",
      dokumenUrl: "/uploads/Transkrip_Nadia_DataAnalysis.pdf",
      dokumenNama: "Transkrip_Nadia_DataAnalysis.pdf",
      status: "PENDING",
      createdAt: new Date(Date.now() - 3600_000 * 4).toISOString(),
      user: {
        id: 905,
        namaLengkap: "Nadia Pramesti",
        email: "nadia.pramesti@student.untar.ac.id",
        universitas: "Universitas Tarumanagara",
        prodi: "Sistem Informasi",
        semester: "5",
        domisili: "Jakarta Barat",
        statusMentor: "PENDING",
      },
    },
  ];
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

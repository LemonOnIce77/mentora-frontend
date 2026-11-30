import { NextRequest, NextResponse } from "next/server";

export const PROFILE_VAULT_COOKIE = "mentora_profile_vault";
export const APP_VAULT_COOKIE = "mentora_app_vault";

export interface FormattedSkillItem {
  id: number;
  tipe: "LEARN" | "TEACH";
  level: string;
  skill: {
    id: number;
    namaSkill: string;
    kategori: string;
  };
}

export interface VaultProfileRecord {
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
  totalPoin: number;
  modeSesi: string;
  latitude?: number | null;
  longitude?: number | null;
  learn: string[];
  teach: string[];
  passwordHash?: string;
  provider?: "email" | "google";
  updatedAt: number;
}

export interface VaultMentorApplication {
  id: number;
  userId: number;
  skillsOffered: string;
  pengalamanMengajar: string;
  dokumenNama: string;
  dokumenUrl: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  catatanAdmin?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
  reviewedBy?: string | null;
  user: {
    id: number;
    namaLengkap: string;
    email: string;
    universitas: string;
    prodi: string;
    semester: string;
    domisili: string;
    statusMentor: string;
  };
}

const MAX_VAULT_ENTRIES = 4;

export function sanitizePhotoForCookie(photo?: string | null): string {
  if (!photo) return "";
  const trimmed = String(photo).trim();
  if (!trimmed || trimmed.startsWith("data:") || trimmed.length > 260) {
    return "";
  }
  return trimmed;
}

export function extractSkillNames(skills: any[] | undefined): {
  learn: string[];
  teach: string[];
} {
  const learnSet = new Set<string>();
  const teachSet = new Set<string>();

  if (!Array.isArray(skills)) {
    return { learn: [], teach: [] };
  }

  for (const item of skills) {
    if (!item) continue;
    const rawName =
      item.skill?.namaSkill ||
      item.skills?.nama_skill ||
      item.namaSkill ||
      item.nama_skill ||
      (typeof item === "string" ? item : "");
    const name = String(rawName || "").trim();
    if (!name) continue;
    const rawType = String(item.tipe || item.type || "LEARN").toUpperCase();
    if (rawType === "TEACH") {
      teachSet.add(name);
    } else {
      learnSet.add(name);
    }
  }

  return {
    learn: Array.from(learnSet),
    teach: Array.from(teachSet),
  };
}

export function buildFormattedSkills(
  learn: string[] = [],
  teach: string[] = [],
): FormattedSkillItem[] {
  const cleanLearn = Array.from(
    new Set(learn.map((s) => String(s || "").trim()).filter(Boolean)),
  );
  const cleanTeach = Array.from(
    new Set(teach.map((s) => String(s || "").trim()).filter(Boolean)),
  );

  return [
    ...cleanLearn.map((name, idx) => ({
      id: 100 + idx,
      tipe: "LEARN" as const,
      level: "Dasar",
      skill: { id: 100 + idx, namaSkill: name, kategori: "Umum" },
    })),
    ...cleanTeach.map((name, idx) => ({
      id: 200 + idx,
      tipe: "TEACH" as const,
      level: "Mahir",
      skill: { id: 200 + idx, namaSkill: name, kategori: "Umum" },
    })),
  ];
}

export function vaultRecordToSessionUser(rec: VaultProfileRecord) {
  return {
    id: Number(rec.id),
    namaLengkap: rec.namaLengkap || "",
    namaPanggilan: rec.namaPanggilan || "",
    email: rec.email,
    universitas: rec.universitas || "",
    prodi: rec.prodi || "",
    semester: rec.semester || "",
    domisili: rec.domisili || "",
    tglLahir: rec.tglLahir || "",
    bio: rec.bio || "",
    fotoProfil: rec.fotoProfil || "",
    role: rec.role || "Mentee",
    statusMentor: rec.statusMentor || "NONE",
    onboardingCompleted: Boolean(rec.onboardingCompleted),
    dokumenKredensial: "",
    totalPoin: Number(rec.totalPoin || 0),
    modeSesi: rec.modeSesi || "Fleksibel",
    latitude: rec.latitude ?? null,
    longitude: rec.longitude ?? null,
    skills: buildFormattedSkills(rec.learn, rec.teach),
  };
}

export function sanitizeSessionUserForCookie(user: any) {
  return {
    ...user,
    id: Number(user.id),
    fotoProfil: sanitizePhotoForCookie(user.fotoProfil),
    bio: String(user.bio || "").slice(0, 260),
  };
}

export function setSessionCookie(response: NextResponse, user: any) {
  const safe = sanitizeSessionUserForCookie(user);
  try {
    response.cookies.set(
      "mentora_session",
      encodeURIComponent(JSON.stringify(safe)),
      {
        httpOnly: false,
        path: "/",
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 7,
      },
    );
  } catch (err) {
    console.warn("Gagal menyimpan mentora_session cookie:", err);
  }
}

export function readProfileVault(
  req: NextRequest,
): Record<string, VaultProfileRecord> {
  const raw = req.cookies.get(PROFILE_VAULT_COOKIE)?.value;
  if (!raw) return {};
  try {
    const parsed = JSON.parse(Buffer.from(raw, "base64url").toString("utf-8"));
    if (parsed && typeof parsed === "object") {
      return parsed as Record<string, VaultProfileRecord>;
    }
  } catch {
    try {
      const parsed = JSON.parse(decodeURIComponent(raw));
      if (parsed && typeof parsed === "object") {
        return parsed as Record<string, VaultProfileRecord>;
      }
    } catch {
      return {};
    }
  }
  return {};
}

export function getVaultProfile(
  req: NextRequest,
  email: string,
): VaultProfileRecord | null {
  const key = email.toLowerCase().trim();
  if (!key) return null;
  const vault = readProfileVault(req);
  return vault[key] || null;
}

export function saveVaultProfileToResponse(
  req: NextRequest,
  response: NextResponse,
  user: any,
  extra?: { passwordHash?: string; provider?: "email" | "google" },
): VaultProfileRecord {
  const email = String(user.email || "").toLowerCase().trim();
  const vault = readProfileVault(req);
  const existing = vault[email];

  const extracted =
    user.skills !== undefined
      ? extractSkillNames(user.skills)
      : {
          learn: Array.isArray(user.learn)
            ? user.learn
            : existing?.learn || [],
          teach: Array.isArray(user.teach)
            ? user.teach
            : existing?.teach || [],
        };

  const record: VaultProfileRecord = {
    id: Number(user.id ?? existing?.id ?? Date.now()),
    email,
    namaLengkap:
      user.namaLengkap !== undefined
        ? String(user.namaLengkap || "")
        : existing?.namaLengkap || "",
    namaPanggilan:
      user.namaPanggilan !== undefined
        ? String(user.namaPanggilan || "")
        : existing?.namaPanggilan || "",
    universitas:
      user.universitas !== undefined
        ? String(user.universitas || "")
        : existing?.universitas || "",
    prodi:
      user.prodi !== undefined
        ? String(user.prodi || "")
        : existing?.prodi || "",
    semester:
      user.semester !== undefined
        ? String(user.semester || "")
        : existing?.semester || "",
    domisili:
      user.domisili !== undefined
        ? String(user.domisili || "")
        : existing?.domisili || "",
    tglLahir:
      user.tglLahir !== undefined
        ? String(user.tglLahir || "")
        : existing?.tglLahir || "",
    bio:
      user.bio !== undefined
        ? String(user.bio || "").slice(0, 220)
        : existing?.bio || "",
    fotoProfil:
      user.fotoProfil !== undefined
        ? sanitizePhotoForCookie(user.fotoProfil) || existing?.fotoProfil || ""
        : existing?.fotoProfil || "",
    role:
      user.role !== undefined ? String(user.role) : existing?.role || "Mentee",
    statusMentor:
      user.statusMentor !== undefined
        ? String(user.statusMentor)
        : existing?.statusMentor || "NONE",
    onboardingCompleted:
      user.onboardingCompleted !== undefined
        ? Boolean(user.onboardingCompleted)
        : Boolean(existing?.onboardingCompleted),
    totalPoin:
      user.totalPoin !== undefined
        ? Number(user.totalPoin)
        : Number(existing?.totalPoin ?? 0),
    modeSesi:
      user.modeSesi !== undefined
        ? String(user.modeSesi)
        : existing?.modeSesi || "Fleksibel",
    latitude:
      user.latitude !== undefined
        ? user.latitude
        : (existing?.latitude ?? null),
    longitude:
      user.longitude !== undefined
        ? user.longitude
        : (existing?.longitude ?? null),
    learn: extracted.learn,
    teach: extracted.teach,
    passwordHash: extra?.passwordHash ?? existing?.passwordHash,
    provider: extra?.provider ?? existing?.provider,
    updatedAt: Date.now(),
  };

  vault[email] = record;

  // Jaga ukuran cookie tetap aman di bawah batas 4KB browser (maks 4 akun terbaru & batas 3400 byte)
  let entries = Object.entries(vault)
    .sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0))
    .slice(0, MAX_VAULT_ENTRIES);

  let encoded = Buffer.from(
    JSON.stringify(Object.fromEntries(entries)),
    "utf-8",
  ).toString("base64url");

  while (encoded.length > 3400 && entries.length > 1) {
    entries = entries.slice(0, entries.length - 1);
    encoded = Buffer.from(
      JSON.stringify(Object.fromEntries(entries)),
      "utf-8",
    ).toString("base64url");
  }

  if (encoded.length > 3400 && entries.length === 1) {
    const [onlyKey, onlyVal] = entries[0];
    encoded = Buffer.from(
      JSON.stringify({
        [onlyKey]: { ...onlyVal, bio: "", fotoProfil: "" },
      }),
      "utf-8",
    ).toString("base64url");
  }

  try {
    response.cookies.set(PROFILE_VAULT_COOKIE, encoded, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 hari — tidak dihapus saat logout
    });
  } catch (err) {
    console.warn("Gagal menyimpan mentora_profile_vault cookie:", err);
  }

  return record;
}

export function readAppVault(req: NextRequest): VaultMentorApplication[] {
  const raw = req.cookies.get(APP_VAULT_COOKIE)?.value;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(Buffer.from(raw, "base64url").toString("utf-8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAppVaultToResponse(
  req: NextRequest,
  response: NextResponse,
  app: VaultMentorApplication,
) {
  const existing = readAppVault(req).filter((a) => Number(a.id) !== Number(app.id));
  const next = [app, ...existing].slice(0, 5);
  const encoded = Buffer.from(JSON.stringify(next), "utf-8").toString("base64url");
  try {
    response.cookies.set(APP_VAULT_COOKIE, encoded, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  } catch (err) {
    console.warn("Gagal menyimpan mentora_app_vault cookie:", err);
  }
}

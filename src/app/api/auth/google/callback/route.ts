import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { approvalCount, mentorIdentity } from "@/lib/mentor-eligibility";
import { getUserSkills, hashPassword, signToken } from "@/lib/auth";
import { accountHome } from "@/lib/account-home";
import {
  getVaultProfile,
  saveVaultProfileToResponse,
  setSessionCookie,
  vaultRecordToSessionUser,
} from "@/lib/profile-vault";
import {
  deterministicUserId,
  resolveRuntimeUserByEmail,
  toPublicAuthUser,
  upsertRuntimeUser,
} from "@/lib/runtime-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || url.origin;
  const authErrorRedirect = (
    reason: string,
    extraParams?: Record<string, string>,
  ) => {
    const errUrl = new URL("/auth", origin);
    errUrl.searchParams.set("google_error", reason);
    if (extraParams) {
      for (const [k, v] of Object.entries(extraParams)) {
        errUrl.searchParams.set(k, v);
      }
    }
    const res = NextResponse.redirect(errUrl);
    res.cookies.delete("mentora_oauth_state");
    return res;
  };

  try {
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const error = url.searchParams.get("error");

    if (error) {
      return authErrorRedirect(error === "access_denied" ? "cancelled" : "oauth_failed");
    }

    if (!code || !state) {
      return authErrorRedirect("missing_code");
    }

    const storedState = req.cookies.get("mentora_oauth_state")?.value;
    if (!storedState || storedState !== state) {
      return authErrorRedirect("invalid_state");
    }

    let tujuan = "";
    let mode: "masuk" | "daftar" = "masuk";
    try {
      const parsed = JSON.parse(Buffer.from(state, "base64url").toString("utf-8"));
      tujuan = parsed?.tujuan || "";
      mode = parsed?.mode === "daftar" ? "daftar" : "masuk";
    } catch {
      tujuan = "";
      mode = "masuk";
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      return authErrorRedirect("not_configured");
    }

    const redirectUri = `${origin}/api/auth/google/callback`;

    // 1. Tukar authorization code dengan access token dari Google
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      console.error("Google token exchange failed:", await tokenRes.text());
      return authErrorRedirect("token_exchange_failed");
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;
    if (!accessToken) {
      return authErrorRedirect("token_missing");
    }

    // 2. Ambil profil asli pengguna dari Google UserInfo API
    const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!userInfoRes.ok) {
      return authErrorRedirect("userinfo_failed");
    }

    const googleProfile = await userInfoRes.json();
    const email = String(googleProfile.email || "").toLowerCase().trim();
    const fullName = String(googleProfile.name || email.split("@")[0] || "Pengguna Google").trim();
    const givenName = String(googleProfile.given_name || fullName.split(" ")[0] || "Mahasiswa").trim();
    const picture = String(googleProfile.picture || "");

    if (!email) {
      return authErrorRedirect("no_email");
    }

    // 3. Cek apakah akun sudah terdaftar (Database -> Runtime Store -> Profile Vault)
    const runtimeExisting = resolveRuntimeUserByEmail(email);
    const vaultExisting = getVaultProfile(req, email);

    let safeUser: any = null;
    let dbAvailable = true;
    let dbUser: any = null;

    try {
      dbUser = await prisma.users.findUnique({
        where: { email },
        include: { _count: approvalCount },
      });
    } catch (dbErr) {
      dbAvailable = false;
      console.warn("DB unavailable during Google OAuth lookup, checking runtime & vault:", dbErr);
    }

    const alreadyExists = Boolean(dbUser || runtimeExisting || vaultExisting);

    // Jika user klik "Masuk dengan Google" namun akun BELUM pernah terdaftar -> beri notifikasi jelas!
    if (mode === "masuk" && !alreadyExists) {
      return authErrorRedirect("not_registered", {
        tab: "daftar",
        email,
      });
    }

    if (dbAvailable && dbUser) {
      if (!dbUser.foto_profil && picture) {
        try {
          dbUser = await prisma.users.update({
            where: { id: dbUser.id },
            data: {
              foto_profil: picture,
              email_verified_at: dbUser.email_verified_at ?? new Date(),
            },
            include: { _count: approvalCount },
          });
        } catch {
          // Abaikan jika gagal update foto
        }
      }

      const { role: roleNormalized, statusMentor } = mentorIdentity(dbUser);
      const skills = await getUserSkills(dbUser.id).catch(() => []);

      safeUser = {
        id: Number(dbUser.id),
        namaLengkap: dbUser.nama_lengkap || fullName,
        namaPanggilan: dbUser.nama_panggilan || givenName,
        email: dbUser.email,
        universitas: dbUser.universitas || "",
        prodi: dbUser.prodi || "",
        semester: dbUser.semester || "",
        domisili: dbUser.domisili || "",
        tglLahir: dbUser.tgl_lahir || "",
        bio: dbUser.bio || "",
        fotoProfil: dbUser.foto_profil || picture,
        role: roleNormalized,
        statusMentor,
        onboardingCompleted: Boolean(dbUser.onboarding_completed),
        dokumenKredensial: dbUser.dokumen_kredensial || "",
        totalPoin: dbUser.total_poin || 0,
        modeSesi: dbUser.mode_sesi || "Fleksibel",
        latitude: dbUser.latitude ?? null,
        longitude: dbUser.longitude ?? null,
        skills,
      };
    } else if (alreadyExists) {
      // Akun sudah terdaftar di runtime store atau profile vault -> PULIHKAN profil & skill lengkap (TIDAK ulang onboarding!)
      const fromVault = vaultExisting ? vaultRecordToSessionUser(vaultExisting) : null;
      const fromRuntime = runtimeExisting ? toPublicAuthUser(runtimeExisting) : null;

      // Utamakan sumber yang terakhir diperbarui, tetapi tetap hormati update role/poin dari runtime
      const preferVault =
        Boolean(vaultExisting) &&
        (!runtimeExisting || (vaultExisting!.updatedAt || 0) >= (runtimeExisting.lastActiveAt || 0));

      const merged = preferVault
        ? { ...(fromRuntime || {}), ...(fromVault || {}) }
        : { ...(fromVault || {}), ...(fromRuntime || {}) };

      if (runtimeExisting && runtimeExisting.role === "Mentor" && runtimeExisting.statusMentor === "APPROVED") {
        merged.role = "Mentor";
        merged.statusMentor = "APPROVED";
      }

      safeUser = {
        id: Number(merged.id || deterministicUserId(email)),
        namaLengkap: merged.namaLengkap || fullName,
        namaPanggilan: merged.namaPanggilan || givenName,
        email,
        universitas: merged.universitas || "",
        prodi: merged.prodi || "",
        semester: merged.semester || "",
        domisili: merged.domisili || "",
        tglLahir: merged.tglLahir || "",
        bio: merged.bio || "",
        fotoProfil: merged.fotoProfil || picture,
        role: merged.role || "Mentee",
        statusMentor: merged.statusMentor || "NONE",
        onboardingCompleted: Boolean(merged.onboardingCompleted),
        dokumenKredensial: merged.dokumenKredensial || "",
        totalPoin: Number(merged.totalPoin || 0),
        modeSesi: merged.modeSesi || "Fleksibel",
        latitude: merged.latitude ?? null,
        longitude: merged.longitude ?? null,
        skills: Array.isArray(merged.skills) ? merged.skills : [],
      };

      // Jika DB tersedia namun akun ini berasal dari cookie pra-DB, migrasikan ke MySQL agar sinkron lintas perangkat
      if (dbAvailable && !dbUser) {
        try {
          const randomPassword = await hashPassword(crypto.randomBytes(24).toString("hex"));
          const synced = await prisma.users.upsert({
            where: { email },
            update: {},
            create: {
              nama_lengkap: safeUser.namaLengkap,
              nama_panggilan: safeUser.namaPanggilan || null,
              email,
              email_verified_at: new Date(),
              password: randomPassword,
              universitas: safeUser.universitas || null,
              prodi: safeUser.prodi || null,
              semester: safeUser.semester || null,
              domisili: safeUser.domisili || null,
              tgl_lahir: safeUser.tglLahir || null,
              bio: safeUser.bio || null,
              foto_profil: safeUser.fotoProfil || null,
              role: safeUser.role || "Mentee",
              status_mentor: safeUser.statusMentor || "NONE",
              onboarding_completed: Boolean(safeUser.onboardingCompleted),
              total_poin: Number(safeUser.totalPoin || 0),
              mode_sesi: safeUser.modeSesi || "Fleksibel",
              latitude: safeUser.latitude ?? null,
              longitude: safeUser.longitude ?? null,
              created_at: new Date(),
              updated_at: new Date(),
            },
          });
          safeUser.id = Number(synced.id);
        } catch (syncErr) {
          console.warn("Gagal migrasi akun Google dari cookie ke DB:", syncErr);
        }
      }
    } else {
      // Pendaftaran akun baru melalui tab Daftar dengan Google
      if (dbAvailable) {
        try {
          const randomPassword = await hashPassword(crypto.randomBytes(24).toString("hex"));
          const created = await prisma.users.create({
            data: {
              nama_lengkap: fullName,
              nama_panggilan: givenName,
              email,
              email_verified_at: new Date(),
              password: randomPassword,
              foto_profil: picture || null,
              role: "Mentee",
              status_mentor: "NONE",
              onboarding_completed: false,
              total_poin: 0,
              mode_sesi: "Fleksibel",
            },
            include: { _count: approvalCount },
          });
          safeUser = {
            id: Number(created.id),
            namaLengkap: created.nama_lengkap || fullName,
            namaPanggilan: created.nama_panggilan || givenName,
            email: created.email,
            universitas: "",
            prodi: "",
            semester: "",
            domisili: "",
            tglLahir: "",
            bio: "",
            fotoProfil: created.foto_profil || picture,
            role: "Mentee",
            statusMentor: "NONE",
            onboardingCompleted: false,
            dokumenKredensial: "",
            totalPoin: 0,
            modeSesi: "Fleksibel",
            latitude: null,
            longitude: null,
            skills: [],
          };
        } catch (createErr) {
          console.warn("DB create failed during Google register, using runtime fallback:", createErr);
        }
      }

      if (!safeUser) {
        safeUser = {
          id: deterministicUserId(email),
          namaLengkap: fullName,
          namaPanggilan: givenName,
          email,
          universitas: "",
          prodi: "",
          semester: "",
          domisili: "",
          tglLahir: "",
          bio: "",
          fotoProfil: picture,
          role: "Mentee",
          statusMentor: "NONE",
          onboardingCompleted: false,
          dokumenKredensial: "",
          totalPoin: 0,
          modeSesi: "Fleksibel",
          latitude: null,
          longitude: null,
          skills: [],
        };
      }
    }

    // Sinkronkan ke Runtime Store agar langsung muncul di Admin & sesi server
    upsertRuntimeUser({
      ...safeUser,
      isLoggedIn: true,
      lastActiveAt: Date.now(),
      provider: "google",
    });

    const token = signToken({
      userId: Number(safeUser.id),
      email: safeUser.email,
      role: safeUser.role,
    });

    const destination = accountHome(safeUser);
    const finalPath =
      destination === "/dashboard" && tujuan === "sekitar"
        ? "/matching?sekitar=1"
        : destination;

    const response = NextResponse.redirect(new URL(finalPath, origin));

    response.cookies.delete("mentora_oauth_state");
    response.cookies.set("mentora_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    setSessionCookie(response, safeUser);
    saveVaultProfileToResponse(req, response, safeUser, { provider: "google" });

    return response;
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return authErrorRedirect("unexpected");
  }
}

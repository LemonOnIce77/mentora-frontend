import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { approvalCount, mentorIdentity } from "@/lib/mentor-eligibility";
import { getUserSkills, hashPassword, signToken } from "@/lib/auth";
import { accountHome } from "@/lib/account-home";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || url.origin;
  const authErrorRedirect = (reason: string) => {
    const errUrl = new URL("/auth", origin);
    errUrl.searchParams.set("google_error", reason);
    return NextResponse.redirect(errUrl);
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
    try {
      const parsed = JSON.parse(Buffer.from(state, "base64url").toString("utf-8"));
      tujuan = parsed?.tujuan || "";
    } catch {
      tujuan = "";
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

    // 3. Sinkronisasi dengan database (cari atau buat akun asli sesuai email Google)
    let safeUser: any = null;
    try {
      let dbUser = await prisma.users.findUnique({
        where: { email },
        include: { _count: approvalCount },
      });

      if (!dbUser) {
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
        dbUser = created;
      } else if (!dbUser.foto_profil && picture) {
        dbUser = await prisma.users.update({
          where: { id: dbUser.id },
          data: {
            foto_profil: picture,
            email_verified_at: dbUser.email_verified_at ?? new Date(),
          },
          include: { _count: approvalCount },
        });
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
        bio: dbUser.bio || "",
        fotoProfil: dbUser.foto_profil || picture,
        role: roleNormalized,
        statusMentor,
        onboardingCompleted: dbUser.onboarding_completed || false,
        dokumenKredensial: dbUser.dokumen_kredensial || "",
        totalPoin: dbUser.total_poin || 0,
        modeSesi: dbUser.mode_sesi || "Fleksibel",
        skills,
      };
    } catch (dbErr) {
      // Fallback serverless dengan identitas ASLI dari akun Google pengguna (bukan dummy!)
      console.warn("DB unavailable during Google OAuth callback, using real Google profile session:", dbErr);
      const deterministicId =
        10000 +
        (crypto.createHash("sha256").update(email).digest().readUInt32BE(0) % 89000);
      safeUser = {
        id: deterministicId,
        namaLengkap: fullName,
        namaPanggilan: givenName,
        email,
        universitas: "",
        prodi: "",
        semester: "",
        domisili: "",
        bio: "",
        fotoProfil: picture,
        role: "Mentee",
        statusMentor: "NONE",
        onboardingCompleted: false,
        dokumenKredensial: "",
        totalPoin: 0,
        modeSesi: "Fleksibel",
        skills: [],
      };
    }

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
    response.cookies.set("mentora_session", encodeURIComponent(JSON.stringify(safeUser)), {
      httpOnly: false,
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return authErrorRedirect("unexpected");
  }
}

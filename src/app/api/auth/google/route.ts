import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  const url = new URL(req.url);
  const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || url.origin;
  const tujuan = url.searchParams.get("tujuan") || "";
  const rawMode = (url.searchParams.get("mode") || "masuk").toLowerCase();
  const mode: "masuk" | "daftar" = rawMode === "daftar" ? "daftar" : "masuk";

  if (!clientId || !clientSecret) {
    const fallbackUrl = new URL("/auth", origin);
    fallbackUrl.searchParams.set("google_error", "not_configured");
    return NextResponse.redirect(fallbackUrl);
  }

  const statePayload = JSON.stringify({
    nonce: crypto.randomBytes(16).toString("hex"),
    tujuan,
    mode,
  });
  const state = Buffer.from(statePayload).toString("base64url");
  const redirectUri = `${origin}/api/auth/google/callback`;

  const googleAuthUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  googleAuthUrl.searchParams.set("client_id", clientId);
  googleAuthUrl.searchParams.set("redirect_uri", redirectUri);
  googleAuthUrl.searchParams.set("response_type", "code");
  googleAuthUrl.searchParams.set("scope", "openid email profile");
  googleAuthUrl.searchParams.set("prompt", "select_account");
  googleAuthUrl.searchParams.set("access_type", "online");
  googleAuthUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(googleAuthUrl.toString());
  response.cookies.set("mentora_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10, // 10 menit
  });

  return response;
}

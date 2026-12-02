import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mentorIdParam = searchParams.get("mentorId");
  if (!mentorIdParam || !/^\d+$/.test(mentorIdParam)) {
    return NextResponse.json({ message: "mentorId tidak valid." }, { status: 400 });
  }

  try {
    const rows = await prisma.mentor_reviews.findMany({
      where: { mentor_id: BigInt(mentorIdParam) },
      orderBy: { created_at: "desc" },
    });

    const reviews = rows.map((r) => ({
      id: Number(r.id),
      sessionId: r.session_id,
      mentorId: Number(r.mentor_id),
      menteeId: Number(r.mentee_id),
      menteeName: r.mentee_name,
      skill: r.skill,
      rating: r.rating,
      comment: r.comment || "",
      createdAt: r.created_at.toISOString(),
    }));

    const reviewCount = reviews.length;
    const averageRating =
      reviewCount > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1))
        : 0;

    return NextResponse.json(
      { success: true, reviews, averageRating, reviewCount },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("GET /api/sessions/review error:", error);
    return NextResponse.json(
      { success: true, reviews: [], averageRating: 0, reviewCount: 0 },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: "Autentikasi diperlukan." }, { status: 401 });
  }
  if ((user.role || "").toUpperCase() === "ADMIN") {
    return NextResponse.json(
      { message: "Akun administrator tidak dapat memberikan rating sesi." },
      { status: 403 },
    );
  }

  try {
    const body = await req.json();
    const sessionId = String(body.sessionId || "").trim();
    const rating = Number(body.rating);
    const comment = String(body.comment || "").trim().slice(0, 500);

    if (!sessionId || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { message: "Pilih rating bintang antara 1 sampai 5." },
        { status: 400 },
      );
    }

    const session = await prisma.mentoring_sessions.findUnique({
      where: { id: sessionId },
    });
    if (!session) {
      return NextResponse.json(
        { message: "Sesi belajar tidak ditemukan." },
        { status: 404 },
      );
    }

    const userEmail = (user.email || "").toLowerCase().trim();
    const isSessionMentee =
      Number(session.mentee_id) === Number(user.id) ||
      Boolean(userEmail && session.mentee_email && session.mentee_email.toLowerCase().trim() === userEmail);

    if (!isSessionMentee) {
      return NextResponse.json(
        { message: "Hanya mentee peserta sesi ini yang dapat memberikan rating untuk mentor." },
        { status: 403 },
      );
    }

    if (String(session.status).toUpperCase() !== "COMPLETED") {
      return NextResponse.json(
        { message: "Rating hanya dapat diberikan setelah sesi ditandai selesai." },
        { status: 400 },
      );
    }

    const existingReview = await prisma.mentor_reviews.findUnique({
      where: { session_id: sessionId },
    });
    if (existingReview) {
      return NextResponse.json(
        { message: "Kamu sudah memberikan rating untuk sesi belajar ini." },
        { status: 409 },
      );
    }

    const created = await prisma.mentor_reviews.create({
      data: {
        session_id: sessionId,
        mentor_id: session.mentor_id,
        mentee_id: BigInt(user.id),
        mentee_name: user.namaLengkap || user.namaPanggilan || session.mentee_name || "Mentee",
        skill: session.skill,
        rating,
        comment: comment || null,
      },
    });

    return NextResponse.json(
      {
        success: true,
        review: {
          id: Number(created.id),
          sessionId: created.session_id,
          mentorId: Number(created.mentor_id),
          menteeId: Number(created.mentee_id),
          menteeName: created.mentee_name,
          skill: created.skill,
          rating: created.rating,
          comment: created.comment || "",
          createdAt: created.created_at.toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/sessions/review error:", error);
    return NextResponse.json(
      { message: "Gagal menyimpan rating mentor." },
      { status: 500 },
    );
  }
}

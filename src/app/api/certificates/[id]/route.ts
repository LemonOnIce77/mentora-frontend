import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const key = decodeURIComponent(String(params.id || "")).trim();
  if (!key) {
    return NextResponse.json({ message: "ID sertifikat tidak valid." }, { status: 400 });
  }

  try {
    const cert = await prisma.certificate_requests.findFirst({
      where: {
        OR: [{ id: key }, { certificate_number: key }],
      },
    });

    if (!cert) {
      return NextResponse.json({ message: "Sertifikat tidak ditemukan." }, { status: 404 });
    }

    if (cert.status !== "APPROVED") {
      const requester = await getAuthUser(req).catch(() => null);
      const isOwner = requester && Number(requester.id) === Number(cert.user_id);
      const isAdmin = requester && (requester.role || "").toUpperCase() === "ADMIN";
      if (!isOwner && !isAdmin) {
        return NextResponse.json(
          { message: "Sertifikat ini belum diterbitkan secara resmi." },
          { status: 403 },
        );
      }
    }

    const [userRow, reviews, completedSessions] = await Promise.all([
      prisma.users.findUnique({
        where: { id: cert.user_id },
        select: { prodi: true, universitas: true, total_poin: true },
      }),
      prisma.mentor_reviews.findMany({
        where: { mentor_id: cert.user_id },
        select: { skill: true, rating: true },
      }),
      prisma.mentoring_sessions.findMany({
        where: { mentor_id: cert.user_id, status: "COMPLETED" },
        select: { skill: true },
      }),
    ]);

    const skillLower = String(cert.skill_focus || "").trim().toLowerCase();
    const skillSessionsCount = completedSessions.filter(
      (s) => String(s.skill || "").trim().toLowerCase() === skillLower,
    ).length;
    const skillReviews = reviews.filter(
      (r) => String(r.skill || "").trim().toLowerCase() === skillLower,
    );
    const activeReviews = skillReviews.length > 0 ? skillReviews : reviews;
    const reviewCount = activeReviews.length;
    const averageRating =
      reviewCount > 0
        ? Number((activeReviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1))
        : 0;

    return NextResponse.json(
      {
        success: true,
        certificate: {
          id: cert.id,
          userId: Number(cert.user_id),
          userName: cert.user_name,
          userEmail: cert.user_email,
          university: userRow?.universitas || cert.university || "Universitas Mitra Mentora",
          prodi: userRow?.prodi || "",
          role: cert.role,
          certificateTitle: cert.certificate_title,
          skillFocus: cert.skill_focus,
          pointsRedeemed: cert.points_redeemed,
          totalSessionsCompleted: Math.max(cert.total_sessions_completed, skillSessionsCount),
          averageRating,
          reviewCount,
          status: cert.status,
          certificateNumber: cert.certificate_number || "",
          adminNote: cert.admin_note || "",
          requestedAt: cert.requested_at.toISOString(),
          reviewedAt: cert.reviewed_at ? cert.reviewed_at.toISOString() : null,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("GET /api/certificates/[id] error:", error);
    return NextResponse.json(
      { message: "Gagal memuat data sertifikat." },
      { status: 500 },
    );
  }
}

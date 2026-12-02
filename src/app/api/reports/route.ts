import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin, requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const reports = await prisma.report.findMany({
      include: {
        reporter: { select: { id: true, fullName: true, email: true } },
        reportedUser: { select: { id: true, fullName: true, email: true } },
        reportedRequestRoom: { select: { id: true, title: true, status: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ reports });
  } catch (error: any) {
    const status = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const { reportedUserId, reportedRequestRoomId, reason } = await req.json();

    if (!reason || String(reason).trim().length < 5) {
      return NextResponse.json(
        { error: "Please provide a clear reason (at least 5 characters)." },
        { status: 400 }
      );
    }

    const report = await prisma.report.create({
      data: {
        reporterId: user.id,
        reportedUserId: reportedUserId || null,
        reportedRequestRoomId: reportedRequestRoomId || null,
        reason: String(reason).trim(),
      },
    });

    return NextResponse.json({ report }, { status: 201 });
  } catch (error: any) {
    const status = error.message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const { reportId, status } = await req.json();
    if (!reportId || !["PENDING", "RESOLVED", "DISMISSED"].includes(status)) {
      return NextResponse.json({ error: "Invalid parameters" }, { status: 400 });
    }

    const report = await prisma.report.update({
      where: { id: reportId },
      data: { status },
    });
    return NextResponse.json({ report });
  } catch (error: any) {
    const statusCode = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json({ error: error.message }, { status: statusCode });
  }
}

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() || "";

    const where: any = {};
    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        {
          clientProfile: {
            user: { fullName: { contains: search, mode: "insensitive" } },
          },
        },
      ];
    }

    const requests = await prisma.requestRoom.findMany({
      where,
      include: {
        category: { select: { name: true } },
        subcategory: { select: { name: true } },
        clientProfile: {
          select: {
            organizationName: true,
            user: { select: { fullName: true, email: true } },
          },
        },
        _count: { select: { proposals: true, invites: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      requests: requests.map((r) => ({ ...r, maxBudget: Number(r.maxBudget) })),
    });
  } catch (error: any) {
    const status = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const { requestRoomId, status } = await req.json();

    if (!requestRoomId || !["OPEN", "CLOSED", "CANCELLED"].includes(status)) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const updated = await prisma.requestRoom.update({
      where: { id: requestRoomId },
      data: { status },
    });

    return NextResponse.json({
      requestRoom: { ...updated, maxBudget: Number(updated.maxBudget) },
    });
  } catch (error: any) {
    const statusCode = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json({ error: error.message }, { status: statusCode });
  }
}

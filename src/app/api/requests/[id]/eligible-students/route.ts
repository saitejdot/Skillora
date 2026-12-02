import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireClient } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await requireClient();
    const { id } = await params;

    const room = await prisma.requestRoom.findUnique({
      where: { id },
      include: { invites: { select: { studentProfileId: true } } },
    });

    if (!room) {
      return NextResponse.json({ error: "Request Room not found" }, { status: 404 });
    }
    if (room.clientProfileId !== authUser.clientProfileId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const invitedSet = new Set(room.invites.map((i) => i.studentProfileId));

    const students = await prisma.studentProfile.findMany({
      where: {
        isPublic: true,
        user: { isActive: true, role: "STUDENT" },
        services: {
          some: {
            subcategoryId: room.subcategoryId,
            isActive: true,
          },
        },
      },
      select: {
        id: true,
        university: true,
        degree: true,
        bio: true,
        profileImageUrl: true,
        portfolioUrl: true,
        user: {
          select: { id: true, fullName: true, avatar: true, isVerified: true },
        },
        skills: { include: { skill: { select: { id: true, name: true } } } },
        services: {
          where: { subcategoryId: room.subcategoryId, isActive: true },
          select: { title: true, startingPrice: true },
        },
      },
    });

    return NextResponse.json({
      students: students.map((s) => ({
        ...s,
        isSelected: invitedSet.has(s.id),
        services: s.services.map((svc) => ({
          ...svc,
          startingPrice: svc.startingPrice ? Number(svc.startingPrice) : null,
        })),
      })),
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

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireClient } from "@/lib/auth";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await requireClient();
    const { id } = await params;
    const { studentProfileIds } = await req.json();

    if (!Array.isArray(studentProfileIds) || studentProfileIds.length === 0) {
      return NextResponse.json(
        { error: "Please select at least one student." },
        { status: 400 }
      );
    }

    const room = await prisma.requestRoom.findUnique({
      where: { id },
      include: { invites: true },
    });

    if (!room) {
      return NextResponse.json({ error: "Request Room not found" }, { status: 404 });
    }
    if (room.clientProfileId !== authUser.clientProfileId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (room.status !== "OPEN") {
      return NextResponse.json(
        { error: "Cannot change selected students after room closes." },
        { status: 400 }
      );
    }
    if (room.participationMode !== "DYNAMIC_SELECTION") {
      return NextResponse.json(
        { error: "Room must be in DYNAMIC_SELECTION mode." },
        { status: 400 }
      );
    }

    const validStudents = await prisma.studentProfile.findMany({
      where: {
        id: { in: studentProfileIds },
        isPublic: true,
        user: { isActive: true, role: "STUDENT" },
      },
      select: { id: true, userId: true },
    });

    if (validStudents.length === 0) {
      return NextResponse.json(
        { error: "No valid active student profiles selected." },
        { status: 400 }
      );
    }

    const existingInviteIds = new Set(
      room.invites.map((inv) => inv.studentProfileId)
    );

    await prisma.$transaction(async (tx) => {
      await tx.requestInvite.deleteMany({
        where: { requestRoomId: room.id },
      });

      await tx.requestInvite.createMany({
        data: validStudents.map((st) => ({
          requestRoomId: room.id,
          studentProfileId: st.id,
        })),
      });

      const newlyInvited = validStudents.filter(
        (st) => !existingInviteIds.has(st.id)
      );
      if (newlyInvited.length > 0) {
        await tx.notification.createMany({
          data: newlyInvited.map((st) => ({
            userId: st.userId,
            type: "REQUEST_INVITE",
            title: "Invited to Request Room",
            message: `${authUser.fullName} selected you to submit a proposal for "${room.title}".`,
            link: `/dashboard/student/requests/${room.id}`,
          })),
        });
      }
    });

    return NextResponse.json({
      message: `Updated selected students (${validStudents.length} invited).`,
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

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const authUser = await requireAuth();
    const { userId: targetUserId } = await params;

    // Self-lookup is always permitted
    if (authUser.id === targetUserId) {
      const self = await prisma.user.findUnique({
        where: { id: targetUserId },
        select: { id: true, fullName: true, email: true, phone: true, role: true },
      });
      return NextResponse.json({ contact: self });
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        studentProfile: { select: { id: true } },
        clientProfile: { select: { id: true } },
      },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Verify mutual Acceptance record
    let acceptedMatch = null;

    if (
      authUser.role === "CLIENT" &&
      authUser.clientProfileId &&
      targetUser.studentProfile?.id
    ) {
      acceptedMatch = await prisma.acceptance.findFirst({
        where: {
          clientProfileId: authUser.clientProfileId,
          studentProfileId: targetUser.studentProfile.id,
        },
        select: { id: true, requestRoomId: true, acceptedAt: true },
      });
    } else if (
      authUser.role === "STUDENT" &&
      authUser.studentProfileId &&
      targetUser.clientProfile?.id
    ) {
      acceptedMatch = await prisma.acceptance.findFirst({
        where: {
          studentProfileId: authUser.studentProfileId,
          clientProfileId: targetUser.clientProfile.id,
        },
        select: { id: true, requestRoomId: true, acceptedAt: true },
      });
    }

    if (!acceptedMatch) {
      return NextResponse.json(
        {
          error:
            "Forbidden: Contact details remain private until a proposal is accepted between you and this user.",
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      contact: {
        userId: targetUser.id,
        fullName: targetUser.fullName,
        email: targetUser.email,
        phone: targetUser.phone || "Not provided",
        acceptedAt: acceptedMatch.acceptedAt,
        requestRoomId: acceptedMatch.requestRoomId,
      },
    });
  } catch (error: any) {
    const status = error.message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

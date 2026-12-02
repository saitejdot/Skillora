import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireClient } from "@/lib/auth";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await requireClient();
    const { id: proposalId } = await params;

    const proposal = await prisma.proposal.findUnique({
      where: { id: proposalId },
      include: {
        requestRoom: true,
        studentProfile: {
          select: { id: true, userId: true, user: { select: { fullName: true } } },
        },
      },
    });

    if (!proposal) {
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }

    const room = proposal.requestRoom;
    if (room.clientProfileId !== authUser.clientProfileId) {
      return NextResponse.json(
        { error: "Forbidden: Only the Request Room owner can accept a proposal." },
        { status: 403 }
      );
    }

    if (room.status !== "OPEN") {
      return NextResponse.json(
        { error: "This Request Room already has an accepted proposal or is closed." },
        { status: 409 }
      );
    }

    if (proposal.status !== "SUBMITTED") {
      return NextResponse.json(
        { error: `Cannot accept proposal with status ${proposal.status}` },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      // Atomic conditional update prevents concurrent double-acceptance race conditions
      const lockedRoom = await tx.requestRoom.updateMany({
        where: { id: room.id, status: "OPEN" },
        data: { status: "ACCEPTED" },
      });

      if (lockedRoom.count === 0) {
        throw new Error("CONFLICT: This Request Room was already accepted or closed.");
      }

      const acceptance = await tx.acceptance.create({
        data: {
          requestRoomId: room.id,
          proposalId: proposal.id,
          clientProfileId: room.clientProfileId,
          studentProfileId: proposal.studentProfileId,
        },
      });

      const acceptedProposal = await tx.proposal.update({
        where: { id: proposal.id },
        data: { status: "ACCEPTED" },
      });

      // Find competing proposals to notify and mark REJECTED
      const competing = await tx.proposal.findMany({
        where: {
          requestRoomId: room.id,
          id: { not: proposal.id },
        },
        include: {
          studentProfile: { select: { userId: true } },
        },
      });

      if (competing.length > 0) {
        await tx.proposal.updateMany({
          where: {
            requestRoomId: room.id,
            id: { not: proposal.id },
          },
          data: { status: "REJECTED" },
        });

        await tx.notification.createMany({
          data: competing.map((comp) => ({
            userId: comp.studentProfile.userId,
            type: "PROPOSAL_REJECTED",
            title: "Proposal Not Selected",
            message: `Another provider was selected for "${room.title}". Keep exploring new Request Rooms!`,
            link: `/dashboard/student/proposals`,
          })),
        });
      }

      // Notify selected student about acceptance and contact unlock
      await tx.notification.create({
        data: {
          userId: proposal.studentProfile.userId,
          type: "PROPOSAL_ACCEPTED",
          title: "Proposal Accepted & Contact Unlocked!",
          message: `${authUser.fullName} accepted your proposal for "${room.title}". Client email and mobile number are now unlocked.`,
          link: `/dashboard/student/proposals`,
          data: {
            requestRoomId: room.id,
            proposalId: proposal.id,
            clientUserId: authUser.id,
          },
        },
      });

      return { acceptance, acceptedProposal };
    });

    return NextResponse.json({
      message: "Proposal accepted! Contact details are now unlocked for both parties.",
      acceptance: result.acceptance,
    });
  } catch (error: any) {
    if (error.message?.startsWith("CONFLICT:") || error.code === "P2002") {
      return NextResponse.json(
        { error: "This Request Room has already accepted a proposal." },
        { status: 409 }
      );
    }
    const status = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json(
      { error: error.message || "Failed to accept proposal" },
      { status }
    );
  }
}

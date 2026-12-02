import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireClient, requireStudent } from "@/lib/auth";
import { proposalSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

// STRICT PRIVACY: Only the Client who owns this Request Room can list proposals!
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await requireClient();
    const { id } = await params;

    const room = await prisma.requestRoom.findUnique({
      where: { id },
      select: { id: true, clientProfileId: true },
    });

    if (!room) {
      return NextResponse.json({ error: "Request Room not found" }, { status: 404 });
    }

    if (room.clientProfileId !== authUser.clientProfileId) {
      return NextResponse.json(
        { error: "Forbidden: Only the Request Room owner can view submitted proposals." },
        { status: 403 }
      );
    }

    const proposals = await prisma.proposal.findMany({
      where: { requestRoomId: room.id },
      include: {
        attachments: true,
        studentProfile: {
          select: {
            id: true,
            userId: true,
            university: true,
            degree: true,
            department: true,
            graduationYear: true,
            portfolioUrl: true,
            experience: true,
            githubUrl: true,
            linkedinUrl: true,
            user: {
              select: {
                id: true,
                fullName: true,
                avatar: true,
                isVerified: true,
              },
            },
            skills: { include: { skill: true } },
            portfolios: { take: 3, orderBy: { createdAt: "desc" } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      proposals: proposals.map((p) => ({
        ...p,
        quotation: Number(p.quotation),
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

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await requireStudent();
    if (!authUser.studentProfileId) {
      return NextResponse.json(
        { error: "Please complete your student profile before submitting proposals." },
        { status: 400 }
      );
    }

    const { id } = await params;
    const body = await req.json();
    const parsed = proposalSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const room = await prisma.requestRoom.findUnique({
      where: { id },
      include: {
        clientProfile: { select: { id: true, userId: true } },
      },
    });

    if (!room) {
      return NextResponse.json({ error: "Request Room not found" }, { status: 404 });
    }

    if (room.status !== "OPEN") {
      return NextResponse.json(
        { error: "Proposals are closed for this Request Room." },
        { status: 400 }
      );
    }

    if (new Date() > room.proposalDeadline) {
      return NextResponse.json(
        { error: "The proposal submission deadline has passed." },
        { status: 400 }
      );
    }

    // Participation mode enforcement
    if (room.participationMode === "ALL_PROVIDERS") {
      const offering = await prisma.studentService.findUnique({
        where: {
          studentProfileId_subcategoryId: {
            studentProfileId: authUser.studentProfileId,
            subcategoryId: room.subcategoryId,
          },
        },
      });

      if (!offering || !offering.isActive) {
        return NextResponse.json(
          {
            error:
              "Forbidden: You must have an active service offering in this Request Room's subcategory to submit a proposal.",
          },
          { status: 403 }
        );
      }
    } else if (room.participationMode === "DYNAMIC_SELECTION") {
      const invite = await prisma.requestInvite.findUnique({
        where: {
          requestRoomId_studentProfileId: {
            requestRoomId: room.id,
            studentProfileId: authUser.studentProfileId,
          },
        },
      });

      if (!invite) {
        return NextResponse.json(
          {
            error:
              "Forbidden: Only students specifically selected by the client can submit a proposal to this Request Room.",
          },
          { status: 403 }
        );
      }
    }

    const existing = await prisma.proposal.findUnique({
      where: {
        requestRoomId_studentProfileId: {
          requestRoomId: room.id,
          studentProfileId: authUser.studentProfileId,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "You have already submitted a proposal for this Request Room. You can edit it instead." },
        { status: 409 }
      );
    }

    const {
      proposedIdea,
      approach,
      quotation,
      estimatedDurationDays,
      portfolioLinks,
      attachments,
    } = parsed.data;

    const proposal = await prisma.$transaction(async (tx) => {
      const created = await tx.proposal.create({
        data: {
          requestRoomId: room.id,
          studentProfileId: authUser.studentProfileId!,
          proposedIdea: proposedIdea.trim(),
          approach: approach.trim(),
          quotation,
          currency: "INR",
          estimatedDurationDays,
          portfolioLinks,
          status: "SUBMITTED",
        },
      });

      if (attachments.length > 0) {
        await tx.proposalAttachment.createMany({
          data: attachments.map((att) => ({
            proposalId: created.id,
            fileName: att.fileName,
            storageKey: att.storageKey,
            mimeType: att.mimeType,
            sizeBytes: att.sizeBytes,
            type: att.type,
          })),
        });
      }

      await tx.notification.create({
        data: {
          userId: room.clientProfile.userId,
          type: "PROPOSAL_RECEIVED",
          title: "New Proposal Received",
          message: `${authUser.fullName} submitted a proposal of ₹${quotation.toLocaleString("en-IN")} for "${room.title}".`,
          link: `/dashboard/client/requests/${room.id}`,
        },
      });

      return created;
    });

    return NextResponse.json(
      {
        message: "Proposal submitted successfully!",
        proposal: { ...proposal, quotation: Number(proposal.quotation) },
      },
      { status: 201 }
    );
  } catch (error: any) {
    const status = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json(
      { error: error.message || "Failed to submit proposal" },
      { status }
    );
  }
}

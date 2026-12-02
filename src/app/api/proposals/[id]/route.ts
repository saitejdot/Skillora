import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth, requireStudent } from "@/lib/auth";
import { proposalSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await requireAuth();
    const { id } = await params;

    const proposal = await prisma.proposal.findUnique({
      where: { id },
      include: {
        attachments: true,
        requestRoom: {
          select: { id: true, clientProfileId: true, title: true, status: true },
        },
      },
    });

    if (!proposal) {
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }

    const isOwnerStudent =
      authUser.role === "STUDENT" &&
      authUser.studentProfileId === proposal.studentProfileId;
    const isOwnerClient =
      authUser.role === "CLIENT" &&
      authUser.clientProfileId === proposal.requestRoom.clientProfileId;

    if (!isOwnerStudent && !isOwnerClient && authUser.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: You cannot view another student's proposal." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      proposal: { ...proposal, quotation: Number(proposal.quotation) },
    });
  } catch (error: any) {
    const status = error.message === "Unauthorized" ? 401 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await requireStudent();
    const { id } = await params;

    const existing = await prisma.proposal.findUnique({
      where: { id },
      include: {
        requestRoom: {
          include: {
            clientProfile: { select: { userId: true } },
          },
        },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }

    if (existing.studentProfileId !== authUser.studentProfileId) {
      return NextResponse.json(
        { error: "Forbidden: You can only edit your own proposal." },
        { status: 403 }
      );
    }

    if (existing.status !== "SUBMITTED" || existing.requestRoom.status !== "OPEN") {
      return NextResponse.json(
        { error: "This proposal can no longer be edited because the Request Room is no longer open." },
        { status: 400 }
      );
    }

    if (new Date() > existing.requestRoom.proposalDeadline) {
      return NextResponse.json(
        { error: "Proposal editing is disabled after the proposal submission deadline." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const parsed = proposalSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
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

    const updated = await prisma.$transaction(async (tx) => {
      const prop = await tx.proposal.update({
        where: { id },
        data: {
          proposedIdea: proposedIdea.trim(),
          approach: approach.trim(),
          quotation,
          estimatedDurationDays,
          portfolioLinks,
        },
      });

      if (attachments && attachments.length > 0) {
        await tx.proposalAttachment.createMany({
          data: attachments.map((att) => ({
            proposalId: prop.id,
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
          userId: existing.requestRoom.clientProfile.userId,
          type: "PROPOSAL_UPDATED",
          title: "Proposal Updated",
          message: `${authUser.fullName} updated their proposal for "${existing.requestRoom.title}".`,
          link: `/dashboard/client/requests/${existing.requestRoom.id}`,
        },
      });

      return prop;
    });

    return NextResponse.json({
      message: "Proposal updated successfully!",
      proposal: { ...updated, quotation: Number(updated.quotation) },
    });
  } catch (error: any) {
    const status = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json(
      { error: error.message || "Failed to update proposal" },
      { status }
    );
  }
}

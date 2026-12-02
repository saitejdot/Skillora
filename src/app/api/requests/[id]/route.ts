import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth, requireClient } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await requireAuth();
    const { id } = await params;

    const room = await prisma.requestRoom.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        subcategory: { select: { id: true, name: true, slug: true } },
        skills: { include: { skill: { select: { id: true, name: true } } } },
        media: {
          select: {
            id: true,
            fileName: true,
            storageKey: true,
            mimeType: true,
            mediaType: true,
            sizeBytes: true,
            durationSeconds: true,
          },
        },
        // Strictly public client info here — private email/phone unlocked via /api/users/[userId]/contact ONLY!
        clientProfile: {
          select: {
            id: true,
            userId: true,
            organizationName: true,
            bio: true,
            website: true,
            user: {
              select: {
                id: true,
                fullName: true,
                avatar: true,
              },
            },
          },
        },
        invites: {
          select: {
            id: true,
            studentProfileId: true,
            studentProfile: {
              select: {
                id: true,
                university: true,
                degree: true,
                user: {
                  select: { id: true, fullName: true, avatar: true, isVerified: true },
                },
              },
            },
          },
        },
        acceptance: {
          select: {
            id: true,
            proposalId: true,
            clientProfileId: true,
            studentProfileId: true,
            acceptedAt: true,
          },
        },
      },
    });

    if (!room) {
      return NextResponse.json({ error: "Request Room not found" }, { status: 404 });
    }

    const isOwnerClient =
      authUser.role === "CLIENT" &&
      authUser.clientProfileId === room.clientProfileId;
    const isAdmin = authUser.role === "ADMIN";

    if (isOwnerClient || isAdmin) {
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
              user: {
                select: {
                  id: true,
                  fullName: true,
                  avatar: true,
                  isVerified: true,
                },
              },
              skills: { include: { skill: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      return NextResponse.json({
        requestRoom: {
          ...room,
          maxBudget: Number(room.maxBudget),
          skills: room.skills.map((s) => s.skill),
          proposals: proposals.map((p) => ({
            ...p,
            quotation: Number(p.quotation),
          })),
        },
      });
    }

    // Student authorization check
    if (authUser.role === "STUDENT" && authUser.studentProfileId) {
      const isInvited = room.invites.some(
        (inv) => inv.studentProfileId === authUser.studentProfileId
      );
      const ownProposal = await prisma.proposal.findUnique({
        where: {
          requestRoomId_studentProfileId: {
            requestRoomId: room.id,
            studentProfileId: authUser.studentProfileId,
          },
        },
        include: { attachments: true },
      });

      if (
        room.participationMode === "DYNAMIC_SELECTION" &&
        !isInvited &&
        !ownProposal
      ) {
        return NextResponse.json(
          { error: "Forbidden: You are not selected for this private Request Room." },
          { status: 403 }
        );
      }

      const activeSubService = await prisma.studentService.findUnique({
        where: {
          studentProfileId_subcategoryId: {
            studentProfileId: authUser.studentProfileId,
            subcategoryId: room.subcategoryId,
          },
        },
      });

      const isEligible =
        room.participationMode === "ALL_PROVIDERS"
          ? Boolean(activeSubService?.isActive)
          : isInvited;

      return NextResponse.json({
        requestRoom: {
          id: room.id,
          title: room.title,
          description: room.description,
          detailedRequirements: room.detailedRequirements,
          maxBudget: Number(room.maxBudget),
          currency: room.currency,
          workDeadline: room.workDeadline,
          proposalDeadline: room.proposalDeadline,
          participationMode: room.participationMode,
          status: room.status,
          referenceLinks: room.referenceLinks,
          createdAt: room.createdAt,
          category: room.category,
          subcategory: room.subcategory,
          skills: room.skills.map((s) => s.skill),
          media: room.media,
          clientProfile: room.clientProfile,
          isEligible,
          isInvited,
          ownProposal: ownProposal
            ? { ...ownProposal, quotation: Number(ownProposal.quotation) }
            : null,
          // NEVER expose invites list or other students' proposals to students!
          acceptance:
            room.acceptance &&
            ownProposal &&
            room.acceptance.proposalId === ownProposal.id
              ? room.acceptance
              : null,
        },
      });
    }

    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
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
    const authUser = await requireClient();
    const { id } = await params;

    const existing = await prisma.requestRoom.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Request Room not found" }, { status: 404 });
    }
    if (existing.clientProfileId !== authUser.clientProfileId) {
      return NextResponse.json(
        { error: "Forbidden: You do not own this Request Room." },
        { status: 403 }
      );
    }
    if (existing.status !== "OPEN") {
      return NextResponse.json(
        { error: "Only OPEN Request Rooms can be edited." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const updated = await prisma.requestRoom.update({
      where: { id },
      data: {
        ...(body.title ? { title: String(body.title).trim() } : {}),
        ...(body.description ? { description: String(body.description).trim() } : {}),
        ...(body.detailedRequirements
          ? { detailedRequirements: String(body.detailedRequirements).trim() }
          : {}),
        ...(body.maxBudget !== undefined
          ? { maxBudget: Number(body.maxBudget) }
          : {}),
        ...(body.proposalDeadline
          ? { proposalDeadline: new Date(body.proposalDeadline) }
          : {}),
        ...(body.workDeadline
          ? { workDeadline: new Date(body.workDeadline) }
          : {}),
      },
    });

    return NextResponse.json({
      message: "Request Room updated",
      requestRoom: { ...updated, maxBudget: Number(updated.maxBudget) },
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

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireStudent } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Returns ONLY the authenticated student's own proposals
export async function GET() {
  try {
    const authUser = await requireStudent();
    if (!authUser.studentProfileId) {
      return NextResponse.json({ proposals: [] });
    }

    const proposals = await prisma.proposal.findMany({
      where: { studentProfileId: authUser.studentProfileId },
      include: {
        attachments: true,
        acceptance: true,
        requestRoom: {
          select: {
            id: true,
            title: true,
            maxBudget: true,
            currency: true,
            workDeadline: true,
            proposalDeadline: true,
            participationMode: true,
            status: true,
            category: { select: { name: true, slug: true } },
            subcategory: { select: { name: true, slug: true } },
            clientProfile: {
              select: {
                id: true,
                userId: true,
                organizationName: true,
                user: { select: { id: true, fullName: true, avatar: true } },
              },
            },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json({
      proposals: proposals.map((p) => ({
        ...p,
        quotation: Number(p.quotation),
        requestRoom: {
          ...p.requestRoom,
          maxBudget: Number(p.requestRoom.maxBudget),
        },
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

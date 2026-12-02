import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireClient } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const authUser = await requireClient();
    if (!authUser.clientProfileId) {
      return NextResponse.json({ requests: [] });
    }

    const rooms = await prisma.requestRoom.findMany({
      where: { clientProfileId: authUser.clientProfileId },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        subcategory: { select: { id: true, name: true, slug: true } },
        skills: { include: { skill: { select: { id: true, name: true } } } },
        _count: {
          select: {
            proposals: true,
            invites: true,
            media: true,
          },
        },
        acceptance: {
          include: {
            proposal: {
              select: {
                id: true,
                quotation: true,
                estimatedDurationDays: true,
              },
            },
            studentProfile: {
              select: {
                id: true,
                userId: true,
                university: true,
                user: {
                  select: {
                    id: true,
                    fullName: true,
                    avatar: true,
                    isVerified: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      requests: rooms.map((r) => ({
        ...r,
        maxBudget: Number(r.maxBudget),
        skills: r.skills.map((s) => s.skill),
        acceptance: r.acceptance
          ? {
              ...r.acceptance,
              proposal: {
                ...r.acceptance.proposal,
                quotation: Number(r.acceptance.proposal.quotation),
              },
            }
          : null,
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

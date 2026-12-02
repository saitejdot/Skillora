import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    const [
      totalUsers,
      totalStudents,
      totalClients,
      totalCategories,
      totalSubcategories,
      totalRequestRooms,
      openRequestRooms,
      acceptedMatches,
      totalProposals,
      pendingVerifications,
      pendingReports,
      recentRooms,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: "STUDENT" } }),
      prisma.user.count({ where: { role: "CLIENT" } }),
      prisma.category.count({ where: { isActive: true } }),
      prisma.subcategory.count({ where: { isActive: true } }),
      prisma.requestRoom.count(),
      prisma.requestRoom.count({ where: { status: "OPEN" } }),
      prisma.acceptance.count(),
      prisma.proposal.count(),
      prisma.studentVerification.count({ where: { status: "PENDING" } }),
      prisma.report.count({ where: { status: "PENDING" } }),
      prisma.requestRoom.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          category: { select: { name: true } },
          subcategory: { select: { name: true } },
          clientProfile: {
            select: {
              organizationName: true,
              user: { select: { fullName: true } },
            },
          },
          _count: { select: { proposals: true } },
        },
      }),
    ]);

    const acceptedBudgetAgg = await prisma.proposal.aggregate({
      where: { status: "ACCEPTED" },
      _sum: { quotation: true },
    });

    return NextResponse.json({
      stats: {
        totalUsers,
        totalStudents,
        totalClients,
        totalCategories,
        totalSubcategories,
        totalRequestRooms,
        openRequestRooms,
        acceptedMatches,
        totalProposals,
        pendingVerifications,
        pendingReports,
        acceptedVolumeINR: Number(acceptedBudgetAgg._sum.quotation || 0),
      },
      recentRooms: recentRooms.map((r) => ({
        ...r,
        maxBudget: Number(r.maxBudget),
      })),
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch admin stats" },
      { status: 500 }
    );
  }
}

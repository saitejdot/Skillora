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

    const verifications = await prisma.studentVerification.findMany({
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            avatar: true,
            createdAt: true,
            studentProfile: { select: { id: true, university: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ verifications });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch verifications" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const admin = await getCurrentUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    const { verificationId, action, adminNote } = await req.json();

    const verification = await prisma.studentVerification.findUnique({
      where: { id: verificationId },
    });

    if (!verification) {
      return NextResponse.json(
        { error: "Verification request not found" },
        { status: 404 }
      );
    }

    const isApproved = action === "APPROVE";

    const result = await prisma.$transaction(async (tx) => {
      const ver = await tx.studentVerification.update({
        where: { id: verificationId },
        data: {
          status: isApproved ? "APPROVED" : "REJECTED",
          adminNote:
            adminNote ||
            (isApproved ? "Approved by Admin" : "Rejected by Admin"),
        },
      });

      await tx.user.update({
        where: { id: verification.userId },
        data: {
          isVerified: isApproved,
          verificationStatus: isApproved ? "APPROVED" : "REJECTED",
        },
      });

      await tx.notification.create({
        data: {
          userId: verification.userId,
          title: isApproved
            ? "Student Verification Approved!"
            : "Verification Update",
          message: isApproved
            ? "Congratulations! Your college student credentials are verified. Your public profile now displays the Verified Student badge."
            : `Your verification request was reviewed. Note: ${adminNote || "Please upload clearer student documentation."}`,
          type: "VERIFICATION_UPDATE",
          link: `/dashboard/student/profile`,
        },
      });

      return ver;
    });

    return NextResponse.json({
      message: `Verification ${isApproved ? "approved" : "rejected"} successfully`,
      verification: result,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to process verification" },
      { status: 500 }
    );
  }
}

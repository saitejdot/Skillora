import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireStudent } from "@/lib/auth";
import { verificationSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireStudent();
    const requests = await prisma.studentVerification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ requests });
  } catch (error: any) {
    const status = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireStudent();
    const body = await req.json();
    const result = verificationSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const { college, studentIdNumber, idCardStorageKey } = result.data;

    // The ID card must be a file this student uploaded through
    // /api/media/upload (scope "verifications"), which namespaces keys by owner.
    if (
      !idCardStorageKey.startsWith(`verifications/${user.id}/`) ||
      idCardStorageKey.includes("..")
    ) {
      return NextResponse.json(
        { error: "Please upload your college ID card file again." },
        { status: 400 }
      );
    }

    const existingPending = await prisma.studentVerification.findFirst({
      where: { userId: user.id, status: "PENDING" },
    });

    if (existingPending) {
      return NextResponse.json(
        { error: "You already have a pending verification request under review." },
        { status: 400 }
      );
    }

    const verification = await prisma.$transaction(async (tx) => {
      const ver = await tx.studentVerification.create({
        data: {
          userId: user.id,
          college: college.trim(),
          studentIdNumber: studentIdNumber.trim(),
          idCardStorageKey,
          status: "PENDING",
        },
      });

      await tx.user.update({
        where: { id: user.id },
        data: { verificationStatus: "PENDING" },
      });

      return ver;
    });

    return NextResponse.json(
      {
        message: "Verification request submitted for admin approval.",
        verification,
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
      { error: error.message || "Failed to submit verification request" },
      { status }
    );
  }
}

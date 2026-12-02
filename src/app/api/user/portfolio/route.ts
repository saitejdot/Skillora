import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireStudent } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const authUser = await requireStudent();
    if (!authUser.studentProfileId) {
      return NextResponse.json({ items: [] });
    }

    const items = await prisma.portfolio.findMany({
      where: { studentProfileId: authUser.studentProfileId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ items });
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
    const authUser = await requireStudent();

    let studentProfileId = authUser.studentProfileId;
    if (!studentProfileId) {
      const sp = await prisma.studentProfile.create({
        data: { userId: authUser.id, isPublic: true },
      });
      studentProfileId = sp.id;
    }

    const { title, description, imageUrl, projectUrl, sampleStorageKey } =
      await req.json();

    if (!title || title.trim().length < 2) {
      return NextResponse.json(
        { error: "Project title is required" },
        { status: 400 }
      );
    }

    const item = await prisma.portfolio.create({
      data: {
        studentProfileId,
        title: title.trim(),
        description: description?.trim() || null,
        imageUrl: imageUrl?.trim() || null,
        projectUrl: projectUrl?.trim() || null,
        sampleStorageKey: sampleStorageKey?.trim() || null,
      },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error: any) {
    const status = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function DELETE(req: Request) {
  try {
    const authUser = await requireStudent();
    const { id } = await req.json();
    if (!id || !authUser.studentProfileId) {
      return NextResponse.json({ error: "Portfolio ID required" }, { status: 400 });
    }

    const existing = await prisma.portfolio.findUnique({ where: { id } });
    if (!existing || existing.studentProfileId !== authUser.studentProfileId) {
      return NextResponse.json({ error: "Forbidden or not found" }, { status: 403 });
    }

    await prisma.portfolio.delete({ where: { id } });
    return NextResponse.json({ message: "Portfolio item deleted" });
  } catch (error: any) {
    const status = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

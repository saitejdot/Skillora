import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireStudent } from "@/lib/auth";
import { studentServiceSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const authUser = await requireStudent();
    if (!authUser.studentProfileId) {
      return NextResponse.json({ services: [] });
    }

    const services = await prisma.studentService.findMany({
      where: { studentProfileId: authUser.studentProfileId },
      include: {
        subcategory: {
          include: { category: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      services: services.map((s) => ({
        ...s,
        startingPrice: s.startingPrice ? Number(s.startingPrice) : null,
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

export async function POST(req: Request) {
  try {
    const authUser = await requireStudent();

    const body = await req.json();
    const parsed = studentServiceSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    let studentProfileId = authUser.studentProfileId;
    if (!studentProfileId) {
      const sp = await prisma.studentProfile.create({
        data: { userId: authUser.id, isPublic: true },
      });
      studentProfileId = sp.id;
    }

    const { subcategoryId, title, description, startingPrice, isActive } =
      parsed.data;

    const subcategory = await prisma.subcategory.findUnique({
      where: { id: subcategoryId },
      include: { category: true },
    });

    if (!subcategory || !subcategory.isActive || !subcategory.category.isActive) {
      return NextResponse.json(
        { error: "Selected subcategory is unavailable or inactive." },
        { status: 400 }
      );
    }

    const service = await prisma.studentService.upsert({
      where: {
        studentProfileId_subcategoryId: {
          studentProfileId,
          subcategoryId,
        },
      },
      create: {
        studentProfileId,
        subcategoryId,
        title: title?.trim() || subcategory.name,
        description: description.trim(),
        startingPrice: startingPrice ?? null,
        isActive: isActive ?? true,
      },
      update: {
        title: title?.trim() || subcategory.name,
        description: description.trim(),
        startingPrice: startingPrice ?? null,
        isActive: isActive ?? true,
      },
      include: {
        subcategory: { include: { category: true } },
      },
    });

    return NextResponse.json(
      {
        message: "Service offering saved successfully",
        service: {
          ...service,
          startingPrice: service.startingPrice
            ? Number(service.startingPrice)
            : null,
        },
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
      { error: error.message || "Failed to save service offering" },
      { status }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const authUser = await requireStudent();
    if (!authUser.studentProfileId) {
      return NextResponse.json({ error: "Student profile not found" }, { status: 404 });
    }

    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ error: "Service ID is required" }, { status: 400 });
    }

    const existing = await prisma.studentService.findUnique({ where: { id } });
    if (!existing || existing.studentProfileId !== authUser.studentProfileId) {
      return NextResponse.json(
        { error: "Forbidden or service not found" },
        { status: 403 }
      );
    }

    await prisma.studentService.delete({ where: { id } });

    return NextResponse.json({ message: "Service removed" });
  } catch (error: any) {
    const status = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { subcategorySchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = subcategorySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const category = await prisma.category.findUnique({
      where: { id: parsed.data.categoryId },
    });
    if (!category) {
      return NextResponse.json({ error: "Parent category not found" }, { status: 404 });
    }

    const subcategory = await prisma.subcategory.create({
      data: {
        categoryId: category.id,
        name: parsed.data.name.trim(),
        slug: slugify(`${category.slug}-${parsed.data.name}`),
        description: parsed.data.description?.trim() || null,
        isActive: parsed.data.isActive ?? true,
      },
    });

    return NextResponse.json({ subcategory }, { status: 201 });
  } catch (error: any) {
    const status = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const { id, name, description, isActive } = await req.json();
    if (!id) {
      return NextResponse.json({ error: "Subcategory ID required" }, { status: 400 });
    }

    const updateData: any = {};
    if (name !== undefined) updateData.name = String(name).trim();
    if (description !== undefined) updateData.description = description;
    if (typeof isActive === "boolean") updateData.isActive = isActive;

    const subcategory = await prisma.subcategory.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ subcategory });
  } catch (error: any) {
    const status = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _req,
  { params }
) {
  try {
    const { id } = await params;

    const category = await prisma.category.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
      },
      include: {
        subcategories: {
          where: { isActive: true },
          orderBy: { name: "asc" },
          include: {
            _count: {
              select: {
                studentServices: { where: { isActive: true } },
                requestRooms: { where: { status: "OPEN" } },
              },
            },
          },
        },
      },
    });

    if (!category) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    return NextResponse.json({ category, subcategories: category.subcategories });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch subcategories" },
      { status: 500 }
    );
  }
}

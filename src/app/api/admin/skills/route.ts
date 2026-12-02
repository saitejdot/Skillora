import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const skills = await prisma.skill.findMany({
      include: {
        _count: { select: { studentSkills: true, requestSkills: true } },
      },
      orderBy: { name: "asc" },
    });
    return NextResponse.json({ skills });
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
    await requireAdmin();
    const { name } = await req.json();
    if (!name || String(name).trim().length < 2) {
      return NextResponse.json({ error: "Skill name required" }, { status: 400 });
    }

    const clean = String(name).trim();
    const skill = await prisma.skill.upsert({
      where: { slug: slugify(clean) },
      create: { name: clean, slug: slugify(clean), isActive: true },
      update: { name: clean, isActive: true },
    });

    return NextResponse.json({ skill }, { status: 201 });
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
    const { id, isActive } = await req.json();
    if (!id) {
      return NextResponse.json({ error: "Skill ID required" }, { status: 400 });
    }

    const skill = await prisma.skill.update({
      where: { id },
      data: { isActive: Boolean(isActive) },
    });

    return NextResponse.json({ skill });
  } catch (error: any) {
    const status = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

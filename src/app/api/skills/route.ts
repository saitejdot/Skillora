import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const skills = await prisma.skill.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    });
    return NextResponse.json({ skills });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch skills" },
      { status: 500 }
    );
  }
}

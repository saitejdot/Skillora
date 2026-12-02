import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireClient } from "@/lib/auth";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await requireClient();
    const { id } = await params;

    const room = await prisma.requestRoom.findUnique({ where: { id } });
    if (!room) {
      return NextResponse.json({ error: "Request Room not found" }, { status: 404 });
    }
    if (room.clientProfileId !== authUser.clientProfileId) {
      return NextResponse.json(
        { error: "Forbidden: You do not own this Request Room." },
        { status: 403 }
      );
    }
    if (room.status !== "OPEN") {
      return NextResponse.json(
        { error: `Cannot cancel Request Room with status ${room.status}` },
        { status: 400 }
      );
    }

    const updated = await prisma.requestRoom.update({
      where: { id },
      data: { status: "CANCELLED" },
    });

    return NextResponse.json({
      message: "Request Room cancelled.",
      requestRoom: { ...updated, maxBudget: Number(updated.maxBudget) },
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

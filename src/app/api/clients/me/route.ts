import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireClient } from "@/lib/auth";
import { clientProfileSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const authUser = await requireClient();

    const user = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        avatar: true,
        clientProfile: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user });
  } catch (error: any) {
    const status = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function PUT(req: Request) {
  try {
    const authUser = await requireClient();
    const body = await req.json();
    const parsed = clientProfileSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const { fullName, phone, organizationName, bio, website, profileImageUrl } =
      parsed.data;

    const clientProfile = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: authUser.id },
        data: {
          fullName: fullName.trim(),
          ...(phone !== undefined ? { phone: phone?.trim() || null } : {}),
          ...(profileImageUrl ? { avatar: profileImageUrl } : {}),
        },
      });

      return tx.clientProfile.upsert({
        where: { userId: authUser.id },
        create: {
          userId: authUser.id,
          organizationName: organizationName?.trim() || null,
          bio: bio?.trim() || null,
          website: website?.trim() || null,
          profileImageUrl: profileImageUrl || authUser.avatar || null,
        },
        update: {
          organizationName: organizationName?.trim() || null,
          bio: bio?.trim() || null,
          website: website?.trim() || null,
          ...(profileImageUrl !== undefined
            ? { profileImageUrl: profileImageUrl || null }
            : {}),
        },
      });
    });

    return NextResponse.json({
      message: "Client profile updated successfully",
      clientProfile,
    });
  } catch (error: any) {
    const status = error.message?.includes("Forbidden")
      ? 403
      : error.message === "Unauthorized"
      ? 401
      : 500;
    return NextResponse.json(
      { error: error.message || "Failed to update client profile" },
      { status }
    );
  }
}

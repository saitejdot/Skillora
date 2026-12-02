import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { registerSchema } from "@/lib/validations";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = registerSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const { fullName, email, password, phone, role, university, organizationName } =
      result.data;
    const cleanEmail = email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email address already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const defaultAvatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(
      fullName
    )}`;

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          fullName: fullName.trim(),
          email: cleanEmail,
          passwordHash,
          phone: phone?.trim() || null,
          role,
          isActive: true,
          avatar: defaultAvatar,
        },
      });

      let studentProfileId: string | null = null;
      let clientProfileId: string | null = null;

      if (role === "STUDENT") {
        const sp = await tx.studentProfile.create({
          data: {
            userId: user.id,
            university: university?.trim() || null,
            profileImageUrl: defaultAvatar,
            isPublic: true,
          },
        });
        studentProfileId = sp.id;
      } else {
        const cp = await tx.clientProfile.create({
          data: {
            userId: user.id,
            organizationName: organizationName?.trim() || null,
            profileImageUrl: defaultAvatar,
          },
        });
        clientProfileId = cp.id;
      }

      return { user, studentProfileId, clientProfileId };
    });

    return NextResponse.json(
      {
        message: "Account created successfully",
        user: {
          id: created.user.id,
          fullName: created.user.fullName,
          email: created.user.email,
          role: created.user.role,
          studentProfileId: created.studentProfileId,
          clientProfileId: created.clientProfileId,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create account" },
      { status: 500 }
    );
  }
}

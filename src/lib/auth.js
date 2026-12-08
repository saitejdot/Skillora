import { getServerSession } from "next-auth/next";
import { authOptions } from "./auth-options";
import prisma from "./prisma";

export async function getCurrentUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      isActive: true,
      isVerified: true,
      avatar: true,
      studentProfile: { select: { id: true } },
      clientProfile: { select: { id: true } },
    },
  });

  if (!dbUser || !dbUser.isActive) return null;

  return {
    id: dbUser.id,
    email: dbUser.email,
    name: dbUser.fullName,
    fullName: dbUser.fullName,
    role: dbUser.role,
    isActive: dbUser.isActive,
    isVerified: dbUser.isVerified,
    avatar: dbUser.avatar,
    studentProfileId: dbUser.studentProfile?.id ?? null,
    clientProfileId: dbUser.clientProfile?.id ?? null,
  };
}

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  return user;
}

export async function requireStudent() {
  const user = await requireAuth();
  if (user.role !== "STUDENT") {
    throw new Error("Forbidden: Student access required");
  }
  return user;
}

export async function requireClient() {
  const user = await requireAuth();
  if (user.role !== "CLIENT") {
    throw new Error("Forbidden: Client access required");
  }
  return user;
}

export async function requireAdmin() {
  const user = await requireAuth();
  if (user.role !== "ADMIN") {
    throw new Error("Forbidden: Admin access required");
  }
  return user;
}

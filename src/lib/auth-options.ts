import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Please enter your email and password.");
        }

        try {
          const user = await prisma.user.findUnique({
            where: { email: credentials.email.toLowerCase().trim() },
            include: {
              studentProfile: { select: { id: true } },
              clientProfile: { select: { id: true } },
            },
          });

          if (!user) {
            throw new Error("No account found with this email address.");
          }

          if (!user.isActive) {
            throw new Error("This account has been deactivated. Please contact support.");
          }

          const isPasswordValid = await bcrypt.compare(
            credentials.password,
            user.passwordHash
          );
          if (!isPasswordValid) {
            throw new Error("Incorrect password. Please try again.");
          }

          return {
            id: user.id,
            email: user.email,
            name: user.fullName,
            fullName: user.fullName,
            role: user.role,
            isVerified: user.isVerified,
            isActive: user.isActive,
            avatar: user.avatar,
            studentProfileId: user.studentProfile?.id ?? null,
            clientProfileId: user.clientProfile?.id ?? null,
          };
        } catch (error: any) {
          throw new Error(error.message || "Authentication failed");
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.fullName = user.fullName;
        token.name = user.fullName;
        token.role = user.role;
        token.isVerified = user.isVerified;
        token.isActive = user.isActive;
        token.avatar = user.avatar;
        token.studentProfileId = user.studentProfileId;
        token.clientProfileId = user.clientProfileId;
      }

      if (trigger === "update" && session) {
        if (session.fullName || session.name) {
          const updatedName = session.fullName || session.name;
          token.fullName = updatedName;
          token.name = updatedName;
        }
        if (session.avatar !== undefined) token.avatar = session.avatar;
        if (session.isVerified !== undefined) token.isVerified = session.isVerified;
        if (session.studentProfileId !== undefined)
          token.studentProfileId = session.studentProfileId;
        if (session.clientProfileId !== undefined)
          token.clientProfileId = session.clientProfileId;
      }

      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id;
        session.user.name = token.fullName;
        session.user.fullName = token.fullName;
        session.user.role = token.role;
        session.user.isVerified = Boolean(token.isVerified);
        session.user.isActive = Boolean(token.isActive);
        session.user.avatar = token.avatar ?? null;
        session.user.studentProfileId = token.studentProfileId ?? null;
        session.user.clientProfileId = token.clientProfileId ?? null;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  secret: process.env.NEXTAUTH_SECRET,
};

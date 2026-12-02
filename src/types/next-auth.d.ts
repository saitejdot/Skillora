import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      fullName: string;
      role: "STUDENT" | "CLIENT" | "ADMIN";
      isVerified: boolean;
      isActive: boolean;
      avatar?: string | null;
      studentProfileId?: string | null;
      clientProfileId?: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    email: string;
    name: string;
    fullName: string;
    role: "STUDENT" | "CLIENT" | "ADMIN";
    isVerified: boolean;
    isActive: boolean;
    avatar?: string | null;
    studentProfileId?: string | null;
    clientProfileId?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    fullName: string;
    role: "STUDENT" | "CLIENT" | "ADMIN";
    isVerified: boolean;
    isActive: boolean;
    avatar?: string | null;
    studentProfileId?: string | null;
    clientProfileId?: string | null;
  }
}

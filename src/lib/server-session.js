import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";

/** The signed-in user's role for server components, or null for guests. */
export async function getViewerRole() {
  try {
    const session = await getServerSession(authOptions);
    return session?.user?.role ?? null;
  } catch {
    return null;
  }
}

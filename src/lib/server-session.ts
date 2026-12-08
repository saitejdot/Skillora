import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import type { AppRole } from "@/lib/roles";

/** The signed-in user's role for server components, or null for guests. */
export async function getViewerRole(): Promise<AppRole | null> {
  try {
    const session = await getServerSession(authOptions);
    return (session?.user?.role as AppRole | undefined) ?? null;
  } catch {
    return null;
  }
}

"use client";

import { useSession } from "next-auth/react";

/**
 * The signed-in user's role on the client.
 *
 * `serverRole` is the role the server read for this request (a role, null for
 * a guest, or undefined when the page was not rendered with it). It is used
 * while the client session is still loading so role-specific actions render
 * without flashing. `known` is false only while neither source has answered.
 */
export function useViewerRole(serverRole)

 {
  const { data: session, status } = useSession();

  if (status === "loading") {
    if (serverRole === undefined) return { role: null, known: false };
    return { role: serverRole, known: true };
  }

  return {
    role: session?.user?.role ?? null,
    known: true,
  };
}

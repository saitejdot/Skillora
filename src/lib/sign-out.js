"use client";

import { signOut } from "next-auth/react";

/**
 * Signs the user out and returns them to the home page of the site they are
 * actually on.
 *
 * `signOut({ callbackUrl })` lets NextAuth build the redirect URL from the
 * NEXTAUTH_URL environment variable. When that variable points somewhere else
 * (e.g. http://localhost:3000 while the app runs on Vercel or another port),
 * the browser is sent to a dead address. Clearing the session without a
 * server-side redirect and navigating with a relative path avoids that.
 */
export async function signOutToHome() {
  try {
    await signOut({ redirect: false });
  } finally {
    // A full page load (not router.push) so no signed-in UI or cached
    // server components survive the sign-out.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  }
}

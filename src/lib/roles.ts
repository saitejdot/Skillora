/**
 * Role-based navigation helpers shared by the UI.
 *
 * These mirror the server-side rules in src/lib/auth.ts (requireStudent,
 * requireClient, requireAdmin). They only decide what the UI shows and where
 * it navigates; the API routes remain the real access control.
 */

export type AppRole = "STUDENT" | "CLIENT" | "ADMIN";

/** Home dashboard for each role (the same targets as /dashboard's redirect). */
const DASHBOARD_HOME: Record<AppRole, string> = {
  STUDENT: "/dashboard/student",
  CLIENT: "/dashboard/client",
  ADMIN: "/admin",
};

/**
 * Where a user lands after signing in when no specific page was requested.
 * Students go straight to their dashboard; other roles keep the previous
 * behaviour (the home page).
 */
const POST_LOGIN_LANDING: Record<AppRole, string> = {
  STUDENT: DASHBOARD_HOME.STUDENT,
  CLIENT: "/",
  ADMIN: "/",
};

/**
 * Dashboard areas reserved for one role. Matches the API guards: client
 * routes call requireClient(), student routes call requireStudent().
 */
const ROLE_AREAS: { prefix: string; roles: AppRole[] }[] = [
  { prefix: "/dashboard/client", roles: ["CLIENT"] },
  { prefix: "/dashboard/student", roles: ["STUDENT"] },
  { prefix: "/admin", roles: ["ADMIN"] },
];

export function dashboardHomeFor(role?: AppRole | null): string {
  return role ? DASHBOARD_HOME[role] : "/login";
}

/** Only clients can open Request Rooms (POST /api/requests uses requireClient). */
export function canCreateRequestRoom(role?: AppRole | null): boolean {
  return role === "CLIENT";
}

function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** True when the path is not reserved for a different role. */
export function canAccessPath(role: AppRole | null | undefined, pathname: string): boolean {
  const area = ROLE_AREAS.find((a) => matchesPrefix(pathname, a.prefix));
  if (!area) return true;
  return !!role && area.roles.includes(role);
}

/** Accepts only same-site relative paths ("/x"), never "//host" or URLs. */
export function safeInternalPath(raw?: string | null): string | null {
  if (!raw) return null;
  const value = raw.trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return null;
  }
  return value;
}

/**
 * Destination after a successful sign-in: the requested page when it is a
 * safe internal path this role may open, otherwise the role's landing page.
 */
export function postLoginDestination(role: AppRole | null | undefined, requested?: string | null): string {
  const path = safeInternalPath(requested);
  if (!role) return path ?? "/";
  const landing = POST_LOGIN_LANDING[role];
  if (path && path !== "/" && canAccessPath(role, path.split("?")[0])) {
    return path;
  }
  return landing;
}

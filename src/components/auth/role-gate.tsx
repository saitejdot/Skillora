"use client";

import React from "react";
import type { AppRole } from "@/lib/roles";
import { useViewerRole } from "./use-viewer-role";

interface RoleGateProps {
  /** Signed-in roles that see the children. */
  roles: AppRole[];
  /** Whether signed-out visitors see the children. */
  guests?: boolean;
  serverRole?: AppRole | null;
  /** Rendered instead when the viewer is not allowed. */
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Shows a link or action only to the audiences it is meant for. This is a
 * navigation aid: the pages and API routes behind these links keep their own
 * role checks, so hiding a link never replaces access control.
 */
export function RoleGate({
  roles,
  guests = false,
  serverRole,
  fallback = null,
  children,
}: RoleGateProps) {
  const { role, known } = useViewerRole(serverRole);
  if (!known) return null;

  const allowed = role ? roles.includes(role) : guests;
  return <>{allowed ? children : fallback}</>;
}

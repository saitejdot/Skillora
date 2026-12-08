"use client";

import React from "react";

import { useViewerRole } from "./use-viewer-role";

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
}) {
  const { role, known } = useViewerRole(serverRole);
  if (!known) return null;

  const allowed = role ? roles.includes(role) : guests;
  return <>{allowed ? children : fallback}</>;
}

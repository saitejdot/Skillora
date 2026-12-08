"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {

  canCreateRequestRoom,
  dashboardHomeFor,
} from "@/lib/roles";
import { useViewerRole } from "./use-viewer-role";

/**
 * Renders Create / Invite / Request-quote actions that lead to the client's
 * Request Room form only for guests (who will be asked to sign in) and roles
 * allowed to create rooms. Students and admins never see them. The form page
 * and POST /api/requests still enforce the client role on their own.
 */
export function RequestRoomCta({
  children,
  serverRole,
  dashboardFallbackClassName,
}) {
  const { role, known } = useViewerRole(serverRole);
  if (!known) return null;

  if (!role || canCreateRequestRoom(role)) {
    return <>{children}</>;
  }

  if (!dashboardFallbackClassName) return null;

  return (
    <Link href={dashboardHomeFor(role)} className={dashboardFallbackClassName}>
      <span>Go to your dashboard</span>
      <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

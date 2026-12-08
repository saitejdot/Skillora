import * as React from "react";
import { cn } from "@/lib/utils";

interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  fallback?: string;
  size?: "sm" | "md" | "lg" | "xl";
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : parts[0][1] ?? "";
  return `${first}${last}`.toUpperCase();
}

/**
 * Profile badge that shows the user's initials. Skillora does not display
 * profile pictures or generated avatar images.
 */
export function Avatar({
  fallback = "U",
  size = "md",
  className,
  ...props
}: AvatarProps) {
  const sizeClasses = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-14 w-14 text-base",
    xl: "h-20 w-20 text-xl font-bold",
  };

  return (
    <div
      role="img"
      aria-label={fallback}
      className={cn(
        "relative flex shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-emerald-50 to-emerald-100 ring-1 ring-inset ring-emerald-600/15 items-center justify-center font-semibold tracking-tight text-emerald-800 select-none",
        sizeClasses[size],
        className
      )}
      {...props}
    >
      <span>{getInitials(fallback)}</span>
    </div>
  );
}

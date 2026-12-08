"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  LayoutDashboard,
  Compass,
  FileText,
  Briefcase,
  User,
  Settings,
  PlusCircle,
  ShieldCheck,
  Menu,
  X,
  Loader2,
  FolderGit2,
  Users,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { AppRole, canAccessPath, dashboardHomeFor } from "@/lib/roles";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Keep each role inside its own dashboard area (e.g. students cannot open
  // /dashboard/client/* such as the Create Request Room form). The API routes
  // enforce the same rules with requireClient / requireStudent.
  const viewerRole = (session?.user?.role as AppRole | undefined) ?? null;
  const wrongArea = status === "authenticated" && !canAccessPath(viewerRole, pathname);

  useEffect(() => {
    if (wrongArea) {
      router.replace(dashboardHomeFor(viewerRole));
    }
  }, [wrongArea, viewerRole, router]);

  if (status === "loading" || wrongArea) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
      </div>
    );
  }

  if (!session?.user) {
    if (typeof window !== "undefined") {
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
    }
    return null;
  }

  const role = session.user.role;
  const isStudent = role === "STUDENT";
  const isClient = role === "CLIENT";

  const studentNavItems = [
    { label: "Overview", href: "/dashboard/student", icon: LayoutDashboard },
    { label: "Discover Requests", href: "/dashboard/student/requests", icon: Compass },
    { label: "My Proposals", href: "/dashboard/student/proposals", icon: FileText },
    { label: "Services Offered", href: "/dashboard/student/services", icon: Briefcase },
    { label: "Portfolio", href: "/dashboard/portfolio", icon: FolderGit2 },
    { label: "Profile & Verification", href: "/dashboard/student/profile", icon: User },
    { label: "Settings", href: "/dashboard/settings", icon: Settings },
  ];

  const clientNavItems = [
    { label: "Overview", href: "/dashboard/client", icon: LayoutDashboard },
    { label: "My Request Rooms", href: "/dashboard/client/requests", icon: FileText },
    { label: "Create Request Room", href: "/dashboard/client/requests/new", icon: PlusCircle },
    { label: "Browse Students", href: "/explore", icon: Users },
    { label: "Client Profile", href: "/dashboard/client/profile", icon: User },
    { label: "Settings", href: "/dashboard/settings", icon: Settings },
  ];

  const adminNavItems = [
    { label: "Admin Console", href: "/admin", icon: ShieldCheck },
    { label: "Settings", href: "/dashboard/settings", icon: Settings },
  ];

  const currentNavItems = isStudent
    ? studentNavItems
    : isClient
    ? clientNavItems
    : adminNavItems;

  return (
    <div className="min-h-screen bg-surface flex flex-col md:flex-row">
      {/* Mobile Sidebar Header */}
      <div className="md:hidden bg-white border-b border-slate-200/70 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Avatar
            fallback={session.user.fullName || session.user.name || "U"}
            size="sm"
          />
          <div className="text-xs">
            <p className="font-semibold text-ink">
              {session.user.fullName || session.user.name}
            </p>
            <p className="text-[10px] text-slate-500">{role} Workspace</p>
          </div>
        </div>
        <button
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          aria-label={mobileSidebarOpen ? "Close dashboard menu" : "Open dashboard menu"}
          aria-expanded={mobileSidebarOpen}
          className="inline-flex h-9 w-9 items-center justify-center text-ink rounded-full bg-surface hover:bg-pill transition-colors"
        >
          {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          mobileSidebarOpen ? "block" : "hidden"
        } md:block w-full md:w-64 bg-white md:border-r border-b md:border-b-0 border-slate-200/70 shrink-0 md:min-h-[calc(100vh-4rem)] p-4 space-y-5`}
      >
        <div className="p-4 rounded-2xl bg-surface border border-slate-200/50 space-y-2">
          <div className="flex items-center gap-3">
            <Avatar
              fallback={session.user.fullName || session.user.name || "U"}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink truncate">
                {session.user.fullName || session.user.name}
              </p>
              <div className="flex items-center gap-1 mt-0.5">
                <span
                  className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full ${
                    isStudent
                      ? "bg-emerald-100 text-emerald-800"
                      : isClient
                      ? "bg-indigo-100 text-indigo-800"
                      : "bg-purple-100 text-purple-800"
                  }`}
                >
                  {role}
                </span>
                {isStudent && session.user.isVerified && (
                  <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-0.5">
                    <ShieldCheck className="w-3 h-3 text-emerald-700" />
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <nav className="space-y-1">
          {currentNavItems.map((item) => {
            const Icon = item.icon;
            // Highlight only the most specific item that matches the path, so
            // /requests/new marks "Create Request Room" but not "My Request Rooms".
            const matches = (href: string) =>
              pathname === href ||
              (href !== "/dashboard/student" &&
                href !== "/dashboard/client" &&
                pathname.startsWith(href + "/"));
            const isActive =
              matches(item.href) &&
              !currentNavItems.some(
                (other) => other.href.length > item.href.length && matches(other.href)
              );
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-full text-[13px] font-medium transition-colors ${
                  isActive
                    ? "bg-pill text-ink"
                    : "text-ink-muted hover:bg-surface hover:text-ink"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-emerald-700" : "text-slate-400"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-8 lg:p-10 max-w-6xl w-full mx-auto">
        {children}
      </main>
    </div>
  );
}

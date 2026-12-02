"use client";

import React, { useState } from "react";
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

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  if (status === "loading") {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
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
    <div className="min-h-screen bg-slate-50/60 flex flex-col md:flex-row">
      {/* Mobile Sidebar Header */}
      <div className="md:hidden bg-white border-b border-slate-200 p-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Avatar
            src={session.user.avatar}
            fallback={session.user.fullName || session.user.name || "U"}
            size="sm"
          />
          <div className="text-xs">
            <p className="font-bold text-slate-900">
              {session.user.fullName || session.user.name}
            </p>
            <p className="text-[10px] text-slate-500">{role} Workspace</p>
          </div>
        </div>
        <button
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          className="p-2 text-slate-600 rounded-lg hover:bg-slate-100"
        >
          {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          mobileSidebarOpen ? "block" : "hidden"
        } md:block w-full md:w-64 bg-white border-r border-slate-200 shrink-0 min-h-[calc(100vh-4rem)] p-4 space-y-6`}
      >
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center gap-3">
            <Avatar
              src={session.user.avatar}
              fallback={session.user.fullName || session.user.name || "U"}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900 truncate">
                {session.user.fullName || session.user.name}
              </p>
              <div className="flex items-center gap-1 mt-0.5">
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded ${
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
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <nav className="space-y-1">
          {currentNavItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard/student" &&
                item.href !== "/dashboard/client" &&
                pathname.startsWith(item.href + "/"));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-slate-400"}`} />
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

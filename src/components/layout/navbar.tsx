"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { signOutToHome } from "@/lib/sign-out";
import {
  Search,
  Menu,
  X,
  LayoutDashboard,
  ShieldCheck,
  User,
  LogOut,
  PlusCircle,
  Compass,
  FileText,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { NotificationBell } from "./notification-bell";
import { AppRole, canCreateRequestRoom, dashboardHomeFor } from "@/lib/roles";

const NAV_LINKS = [
  { label: "Browse Students", href: "/explore" },
  { label: "Categories", href: "/#categories" },
  { label: "How it works", href: "/#how-it-works" },
];

export function Navbar() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close the menus after navigating (including browser back/forward).
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMobileMenuOpen(false);
    setUserDropdownOpen(false);
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (searchQuery.trim()) {
      router.push(`/explore?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/explore");
    }
  };

  const role = (session?.user?.role as AppRole | undefined) ?? null;
  const isStudent = role === "STUDENT";
  const isClient = role === "CLIENT";
  const isAdmin = role === "ADMIN";
  const canCreateRoom = canCreateRequestRoom(role);
  const dashboardHome = dashboardHomeFor(role);

  const profileHref = isStudent
    ? "/dashboard/student/profile"
    : isClient
    ? "/dashboard/client/profile"
    : "/admin";

  const menuItemClass =
    "flex items-center gap-2.5 rounded-xl px-3 py-2 transition-colors hover:bg-surface hover:text-ink";
  const mobileLinkClass = "rounded-2xl px-3.5 py-2.5 transition-colors hover:bg-surface";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/60 bg-surface/85 backdrop-blur-md supports-[backdrop-filter]:bg-surface/75">
      <div className="page-container">
        <div className="flex h-[68px] items-center justify-between gap-4 lg:gap-6">
          {/* Brand */}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
          >
            <span className="brand-mark">S</span>
            <span className="flex flex-col leading-none">
              <span className="text-[17px] font-semibold tracking-[-0.03em] text-ink">
                Skillora
              </span>
              <span className="mt-1 hidden text-[10px] font-medium uppercase tracking-[0.14em] text-ink-muted xl:block">
                Student Freelance Marketplace
              </span>
            </span>
          </Link>

          {/* Primary links */}
          <nav aria-label="Primary" className="nav-pill hidden lg:flex">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`nav-pill-link ${pathname === link.href ? "nav-pill-link-active" : ""}`}
              >
                {link.label}
              </Link>
            ))}
            {!session?.user && status !== "loading" && (
              <Link
                href="/register?role=STUDENT"
                className={`nav-pill-link ${pathname === "/register" ? "nav-pill-link-active" : ""}`}
              >
                Offer Skills
              </Link>
            )}
          </nav>

          {/* Search */}
          <form
            onSubmit={handleSearch}
            role="search"
            className="relative hidden max-w-xs flex-1 items-center md:flex xl:max-w-sm"
          >
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              aria-label="Search students"
              placeholder="Search skills or universities"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-10 w-full rounded-full border border-slate-200/70 bg-white pl-10 pr-14 text-[13px] text-ink placeholder:text-slate-400 transition-colors focus:border-slate-400 focus:outline-none focus:ring-4 focus:ring-ink/5"
            />
            <button
              type="submit"
              aria-label="Search"
              className="absolute right-1 h-8 rounded-full bg-ink px-3 text-[11.5px] font-semibold text-white transition-colors hover:bg-ink-soft"
            >
              Go
            </button>
          </form>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            {status === "loading" ? (
              <div className="h-9 w-9 animate-pulse rounded-full bg-pill" />
            ) : session?.user ? (
              <>
                {canCreateRoom && (
                  <Link
                    href="/dashboard/client/requests/new"
                    className="btn btn-sm btn-primary hidden sm:inline-flex"
                  >
                    <PlusCircle className="h-4 w-4" />
                    <span>Create Request Room</span>
                  </Link>
                )}

                {isStudent && (
                  <Link
                    href="/dashboard/student/requests"
                    className="btn btn-sm btn-primary hidden sm:inline-flex"
                  >
                    <Compass className="h-4 w-4" />
                    <span>Discover Requests</span>
                  </Link>
                )}

                <NotificationBell />

                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    aria-label="Account menu"
                    aria-expanded={userDropdownOpen}
                    className="flex items-center rounded-full p-0.5 ring-1 ring-slate-200 transition-all hover:ring-2 hover:ring-ink/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
                  >
                    <Avatar
                      fallback={session.user.fullName || session.user.name || "U"}
                      size="sm"
                    />
                  </button>

                  {userDropdownOpen && (
                    <div className="absolute right-0 z-50 mt-2.5 w-64 overflow-hidden rounded-[22px] border border-slate-200/70 bg-white p-1.5 shadow-[0_18px_40px_-16px_rgba(23,23,23,0.28)] animate-in fade-in slide-in-from-top-2 duration-150">
                      <div className="rounded-2xl bg-surface px-3.5 py-3">
                        <p className="truncate text-sm font-semibold text-ink">
                          {session.user.fullName || session.user.name}
                        </p>
                        <p className="truncate text-xs text-ink-muted">{session.user.email}</p>
                        <div className="mt-2 flex items-center gap-1.5">
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink ring-1 ring-inset ring-slate-200/70">
                            {role}
                          </span>
                          {isStudent && session.user.isVerified && (
                            <span className="flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-700/15">
                              <ShieldCheck className="h-2.5 w-2.5" /> Verified
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pt-1.5 text-[13px] font-medium text-ink-muted">
                        <Link
                          href={dashboardHome}
                          onClick={() => setUserDropdownOpen(false)}
                          className={menuItemClass}
                        >
                          <LayoutDashboard className="h-4 w-4" />
                          Dashboard
                        </Link>

                        {isClient && (
                          <Link
                            href="/dashboard/client/requests"
                            onClick={() => setUserDropdownOpen(false)}
                            className={menuItemClass}
                          >
                            <FileText className="h-4 w-4" />
                            My Request Rooms
                          </Link>
                        )}

                        {isStudent && (
                          <Link
                            href="/dashboard/student/proposals"
                            onClick={() => setUserDropdownOpen(false)}
                            className={menuItemClass}
                          >
                            <FileText className="h-4 w-4" />
                            My Proposals
                          </Link>
                        )}

                        {!isAdmin && (
                          <Link
                            href={profileHref}
                            onClick={() => setUserDropdownOpen(false)}
                            className={menuItemClass}
                          >
                            <User className="h-4 w-4" />
                            Profile & Settings
                          </Link>
                        )}

                        {isAdmin && (
                          <Link
                            href="/admin"
                            onClick={() => setUserDropdownOpen(false)}
                            className={`${menuItemClass} text-emerald-800`}
                          >
                            <ShieldCheck className="h-4 w-4" />
                            Admin Console
                          </Link>
                        )}

                        <div className="my-1.5 border-t border-slate-100" />

                        <button
                          onClick={() => {
                            setUserDropdownOpen(false);
                            void signOutToHome();
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-red-600 transition-colors hover:bg-red-50"
                        >
                          <LogOut className="h-4 w-4" />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-1.5">
                <Link href="/login" className="btn btn-sm btn-ghost">
                  Log in
                </Link>
                <Link href="/register" className="btn btn-sm btn-primary">
                  Join
                </Link>
              </div>
            )}

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink ring-1 ring-inset ring-slate-200/70 transition-colors hover:bg-pill lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile and tablet menu */}
        {mobileMenuOpen && (
          <div className="space-y-3 border-t border-slate-200/60 pb-5 pt-4 animate-in fade-in slide-in-from-top-2 duration-150 lg:hidden">
            <form onSubmit={handleSearch} role="search" className="relative flex items-center md:hidden">
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                aria-label="Search students"
                placeholder="Search students or skills"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-11 w-full rounded-full border border-slate-200/70 bg-white pl-10 pr-16 text-sm text-ink placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-4 focus:ring-ink/5"
              />
              <button
                type="submit"
                aria-label="Search"
                className="absolute right-1.5 h-8 rounded-full bg-ink px-3.5 text-xs font-semibold text-white"
              >
                Go
              </button>
            </form>

            <nav
              aria-label="Mobile"
              className="flex flex-col gap-0.5 rounded-[22px] bg-white p-1.5 text-sm font-medium text-ink ring-1 ring-inset ring-slate-200/60"
            >
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={mobileLinkClass}
                >
                  {link.label}
                </Link>
              ))}
              {!session?.user && status !== "loading" && (
                <Link
                  href="/register?role=STUDENT"
                  onClick={() => setMobileMenuOpen(false)}
                  className={mobileLinkClass}
                >
                  Offer Skills
                </Link>
              )}
              {session?.user && (
                <Link
                  href={dashboardHome}
                  onClick={() => setMobileMenuOpen(false)}
                  className={mobileLinkClass}
                >
                  Dashboard
                </Link>
              )}
              {canCreateRoom && (
                <Link
                  href="/dashboard/client/requests/new"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-2xl bg-ink px-3.5 py-2.5 font-semibold text-white"
                >
                  + Create Request Room
                </Link>
              )}
              {isStudent && (
                <Link
                  href="/dashboard/student/requests"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-2xl bg-ink px-3.5 py-2.5 font-semibold text-white"
                >
                  Discover Request Rooms
                </Link>
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}

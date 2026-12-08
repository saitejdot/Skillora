"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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

export function Navbar() {
  const { data: session, status } = useSession();
  const router = useRouter();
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

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/explore?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/explore");
    }
  };

  const role = session?.user?.role;
  const isStudent = role === "STUDENT";
  const isClient = role === "CLIENT";
  const isAdmin = role === "ADMIN";

  const dashboardHome = isAdmin
    ? "/admin"
    : isStudent
    ? "/dashboard/student"
    : "/dashboard/client";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md supports-[backdrop-filter]:bg-white/80">
      <div className="page-container">
        <div className="flex items-center justify-between h-16 gap-4 lg:gap-8">
          {/* Logo & Explore */}
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="flex items-center gap-2.5 group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-base shadow-sm shadow-emerald-900/20 transition-colors group-hover:bg-emerald-700">
                S
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-semibold text-lg tracking-tight text-slate-900">
                  Skillora<span className="text-emerald-500">.</span>
                </span>
                <span className="text-[10px] mt-0.5 font-medium text-slate-400 hidden lg:block">
                  Student Freelance Marketplace
                </span>
              </div>
            </Link>

            <Link
              href="/explore"
              className="hidden lg:inline-flex text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
            >
              Browse Students
            </Link>
          </div>

          {/* Search bar */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 max-w-md relative items-center"
          >
            <input
              type="text"
              placeholder="Search skills, categories or universities"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-10 pr-12 text-sm bg-slate-100/80 border border-transparent rounded-full focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:bg-white hover:bg-slate-100 transition-all text-slate-900 placeholder:text-slate-400"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <button
              type="submit"
              aria-label="Search"
              className="absolute right-1 h-8 px-3 text-xs font-semibold bg-emerald-600 text-white rounded-full hover:bg-emerald-700 transition-colors"
            >
              Go
            </button>
          </form>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {status === "loading" ? (
              <div className="w-8 h-8 rounded-full bg-slate-100 animate-pulse" />
            ) : session?.user ? (
              <>
                {isClient && (
                  <Link
                    href="/dashboard/client/requests/new"
                    className="btn btn-sm btn-primary hidden sm:inline-flex"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Create Request Room</span>
                  </Link>
                )}

                {isStudent && (
                  <Link
                    href="/dashboard/student/requests"
                    className="btn btn-sm btn-primary hidden sm:inline-flex"
                  >
                    <Compass className="w-4 h-4" />
                    <span>Discover Requests</span>
                  </Link>
                )}

                <NotificationBell />

                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    aria-label="Account menu"
                    aria-expanded={userDropdownOpen}
                    className="flex items-center gap-2 p-0.5 rounded-full ring-1 ring-slate-200 hover:ring-2 hover:ring-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition-all"
                  >
                    <Avatar
                      fallback={session.user.fullName || session.user.name || "U"}
                      size="sm"
                    />
                  </button>

                  {userDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200/80 bg-white shadow-[0_16px_40px_-12px_rgba(15,23,42,0.25)] z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
                      <div className="px-4 py-3.5 border-b border-slate-100 bg-slate-50/70">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {session.user.fullName || session.user.name}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {session.user.email}
                        </p>
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                              isAdmin
                                ? "bg-purple-100 text-purple-800"
                                : isStudent
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-indigo-100 text-indigo-800"
                            }`}
                          >
                            {role}
                          </span>
                          {isStudent && session.user.isVerified && (
                            <span className="text-[10px] font-semibold bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                              <ShieldCheck className="w-2.5 h-2.5" /> Verified
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="py-1 text-sm text-slate-700">
                        <Link
                          href={dashboardHome}
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 hover:bg-slate-50 transition-colors"
                        >
                          <LayoutDashboard className="w-4 h-4 text-slate-400" />
                          Dashboard
                        </Link>

                        {isClient && (
                          <Link
                            href="/dashboard/client/requests"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 hover:bg-slate-50 transition-colors"
                          >
                            <FileText className="w-4 h-4 text-slate-400" />
                            My Request Rooms
                          </Link>
                        )}

                        {isStudent && (
                          <Link
                            href="/dashboard/student/proposals"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 hover:bg-slate-50 transition-colors"
                          >
                            <FileText className="w-4 h-4 text-slate-400" />
                            My Proposals
                          </Link>
                        )}

                        <Link
                          href={
                            isStudent
                              ? "/dashboard/student/profile"
                              : isClient
                              ? "/dashboard/client/profile"
                              : "/admin"
                          }
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 hover:bg-slate-50 transition-colors"
                        >
                          <User className="w-4 h-4 text-slate-400" />
                          Profile & Settings
                        </Link>

                        {isAdmin && (
                          <Link
                            href="/admin"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 hover:bg-emerald-50 text-emerald-700 font-semibold transition-colors border-t border-slate-100"
                          >
                            <ShieldCheck className="w-4 h-4 text-emerald-600" />
                            Admin Console
                          </Link>
                        )}

                        <div className="border-t border-slate-100 my-1" />

                        <button
                          onClick={() => {
                            setUserDropdownOpen(false);
                            void signOutToHome();
                          }}
                          className="w-full text-left flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-1 sm:gap-2">
                <Link
                  href="/register?role=STUDENT"
                  className="hidden md:inline-flex btn btn-sm btn-ghost"
                >
                  Offer Skills
                </Link>
                <Link href="/login" className="btn btn-sm btn-ghost">
                  Sign In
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
              className="md:hidden inline-flex h-9 w-9 items-center justify-center text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden pt-3 pb-5 border-t border-slate-100 space-y-4 animate-in fade-in slide-in-from-top-2 duration-150">
            <form onSubmit={handleSearch} className="relative flex items-center">
              <input
                type="text"
                placeholder="Search students or skills"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-11 pl-10 pr-14 text-sm bg-slate-100/80 border border-transparent rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:bg-white text-slate-900 placeholder:text-slate-400"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <button
                type="submit"
                aria-label="Search"
                className="absolute right-1.5 h-8 px-3 text-xs font-semibold bg-emerald-600 text-white rounded-lg"
              >
                Go
              </button>
            </form>

            <div className="flex flex-col gap-1 text-sm font-medium">
              <Link
                href="/explore"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-lg hover:bg-slate-50 text-slate-700"
              >
                Browse Student Talent
              </Link>
              {!session?.user && status !== "loading" && (
                <Link
                  href="/register?role=STUDENT"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-lg hover:bg-slate-50 text-slate-700"
                >
                  Offer Skills
                </Link>
              )}
              {isClient && (
                <Link
                  href="/dashboard/client/requests/new"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold"
                >
                  + Create Request Room
                </Link>
              )}
              {isStudent && (
                <Link
                  href="/dashboard/student/requests"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold"
                >
                  Discover Request Rooms
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

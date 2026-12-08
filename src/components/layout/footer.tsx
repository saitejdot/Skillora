import React from "react";
import Link from "next/link";
import { ShieldCheck, GraduationCap } from "lucide-react";

const linkClass =
  "text-sm text-slate-500 transition-colors hover:text-slate-900";

const headingClass = "text-sm font-semibold text-slate-900";

export function Footer() {
  return (
    <footer className="border-t border-slate-200/80 bg-slate-50 text-slate-600">
      <div className="page-container pt-14 pb-8 sm:pt-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Brand */}
          <div className="space-y-4 lg:col-span-4 lg:pr-8">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-base font-bold text-white">
                S
              </div>
              <span className="text-lg font-semibold tracking-tight text-slate-900">
                Skillora<span className="text-emerald-500">.</span>
              </span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-slate-500">
              Your skills. Your opportunities. Your marketplace. Connecting verified Indian college talent with clients through private Request Rooms.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/70 bg-white px-3 py-1 text-xs font-medium text-emerald-700">
              <GraduationCap className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>Indian University Talent</span>
            </div>
          </div>

          {/* Link columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
            <div>
              <h4 className={headingClass}>Popular Categories</h4>
              <ul className="mt-4 space-y-3">
                <li>
                  <Link href="/categories/graphics-design" className={linkClass}>
                    Graphics & Design
                  </Link>
                </li>
                <li>
                  <Link href="/categories/video-animation" className={linkClass}>
                    Video & Animation
                  </Link>
                </li>
                <li>
                  <Link href="/categories/programming-tech" className={linkClass}>
                    Programming & Tech
                  </Link>
                </li>
                <li>
                  <Link href="/categories/ai-services" className={linkClass}>
                    AI Services
                  </Link>
                </li>
                <li>
                  <Link href="/categories/digital-marketing" className={linkClass}>
                    Digital Marketing
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className={headingClass}>Request Rooms</h4>
              <ul className="mt-4 space-y-3">
                <li>
                  <Link href="/explore" className={linkClass}>
                    Browse Student Talent
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard/client/requests/new" className={linkClass}>
                    Create a Request Room
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard/student/requests" className={linkClass}>
                    Discover Open Requests
                  </Link>
                </li>
                <li>
                  <Link href="/register?role=STUDENT" className={linkClass}>
                    Register as Student
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h4 className={headingClass}>Privacy & Verification</h4>
              <p className="mt-4 text-sm leading-relaxed text-slate-500">
                Competing student proposals and quotations stay private. Email and mobile numbers unlock only after a client accepts a proposal.
              </p>
              <div className="mt-4 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>Admin-Verified Student Profiles</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} Skillora India. All rights reserved.</p>
          <p>Pricing & quotations in Indian Rupees (₹ INR).</p>
        </div>
      </div>
    </footer>
  );
}

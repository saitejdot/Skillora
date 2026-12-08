import React from "react";
import Link from "next/link";
import { ShieldCheck, GraduationCap } from "lucide-react";
import { RequestRoomCta } from "@/components/auth/request-room-cta";
import { RoleGate } from "@/components/auth/role-gate";

const linkClass =
  "text-[13.5px] text-ink-muted transition-colors hover:text-ink";

const headingClass = "eyebrow";

const CATEGORY_LINKS = [
  { label: "Graphics & Design", href: "/categories/graphics-design" },
  { label: "Video & Animation", href: "/categories/video-animation" },
  { label: "Programming & Tech", href: "/categories/programming-tech" },
  { label: "AI Services", href: "/categories/ai-services" },
  { label: "Digital Marketing", href: "/categories/digital-marketing" },
];

export function Footer() {
  return (
    <footer className="bg-surface-band px-0 pb-4 pt-4 sm:pb-6 sm:pt-6">
      <div className="page-container">
        <div className="rounded-[26px] border border-slate-200/60 bg-white px-6 pb-8 pt-10 sm:px-10 sm:pt-12 lg:px-14">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
            {/* Brand */}
            <div className="space-y-5 lg:col-span-4 lg:pr-8">
              <Link href="/" className="inline-flex items-center gap-2.5">
                <span className="brand-mark">S</span>
                <span className="text-[17px] font-semibold tracking-[-0.03em] text-ink">
                  Skillora
                </span>
              </Link>
              <p className="max-w-sm text-[13.5px] leading-relaxed text-ink-muted">
                Your skills. Your opportunities. Your marketplace. Connecting verified Indian college talent with clients through private Request Rooms.
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-ink ring-1 ring-inset ring-slate-200/60">
                <GraduationCap className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                <span>Indian University Talent</span>
              </span>
            </div>

            {/* Link columns */}
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
              <div>
                <h4 className={headingClass}>Popular Categories</h4>
                <ul className="mt-5 space-y-3">
                  {CATEGORY_LINKS.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className={linkClass}>
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className={headingClass}>Request Rooms</h4>
                <ul className="mt-5 space-y-3">
                  <li>
                    <Link href="/explore" className={linkClass}>
                      Browse Student Talent
                    </Link>
                  </li>
                  <RequestRoomCta>
                    <li>
                      <Link href="/dashboard/client/requests/new" className={linkClass}>
                        Create a Request Room
                      </Link>
                    </li>
                  </RequestRoomCta>
                  <RoleGate roles={["STUDENT"]} guests>
                    <li>
                      <Link href="/dashboard/student/requests" className={linkClass}>
                        Discover Open Requests
                      </Link>
                    </li>
                  </RoleGate>
                  <RoleGate roles={[]} guests>
                    <li>
                      <Link href="/register?role=STUDENT" className={linkClass}>
                        Register as Student
                      </Link>
                    </li>
                  </RoleGate>
                </ul>
              </div>

              <div className="col-span-2 sm:col-span-1">
                <h4 className={headingClass}>Privacy & Verification</h4>
                <p className="mt-5 text-[13.5px] leading-relaxed text-ink-muted">
                  Competing student proposals and quotations stay private. Email and mobile numbers unlock only after a client accepts a proposal.
                </p>
                <div className="mt-4 flex items-center gap-1.5 text-[13px] font-medium text-ink">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                  <span>Admin-Verified Student Profiles</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-ink-muted sm:flex-row">
            <p>© {new Date().getFullYear()} Skillora India. All rights reserved.</p>
            <p className="tag-mono text-[11px]">{"{ pricing in ₹ INR }"}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

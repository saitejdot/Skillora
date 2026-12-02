import React from "react";
import Link from "next/link";
import { ShieldCheck, GraduationCap } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-1 space-y-3">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-black text-base">
                S
              </div>
              <span className="font-extrabold text-xl text-slate-900 tracking-tight">
                Skillora<span className="text-emerald-500">.</span>
              </span>
            </Link>
            <p className="text-xs text-slate-500 leading-relaxed">
              Your skills. Your opportunities. Your marketplace. Connecting verified Indian college talent with clients through private Request Rooms.
            </p>
            <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium bg-emerald-50 px-2.5 py-1.5 rounded-md border border-emerald-100">
              <GraduationCap className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>Indian University Talent</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">
              Popular Categories
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/categories/graphics-design" className="hover:text-emerald-600 transition-colors">
                  Graphics & Design
                </Link>
              </li>
              <li>
                <Link href="/categories/video-animation" className="hover:text-emerald-600 transition-colors">
                  Video & Animation
                </Link>
              </li>
              <li>
                <Link href="/categories/programming-tech" className="hover:text-emerald-600 transition-colors">
                  Programming & Tech
                </Link>
              </li>
              <li>
                <Link href="/categories/ai-services" className="hover:text-emerald-600 transition-colors">
                  AI Services
                </Link>
              </li>
              <li>
                <Link href="/categories/digital-marketing" className="hover:text-emerald-600 transition-colors">
                  Digital Marketing
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">
              Request Rooms
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/explore" className="hover:text-emerald-600 transition-colors">
                  Browse Student Talent
                </Link>
              </li>
              <li>
                <Link href="/dashboard/client/requests/new" className="hover:text-emerald-600 transition-colors">
                  Create a Request Room
                </Link>
              </li>
              <li>
                <Link href="/dashboard/student/requests" className="hover:text-emerald-600 transition-colors">
                  Discover Open Requests
                </Link>
              </li>
              <li>
                <Link href="/register?role=STUDENT" className="hover:text-emerald-600 transition-colors">
                  Register as Student
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">
              Privacy & Verification
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed mb-3">
              Competing student proposals and quotations stay private. Email and mobile numbers unlock only after a client accepts a proposal.
            </p>
            <div className="flex items-center gap-1.5 text-xs text-slate-700">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Admin-Verified Student Profiles</span>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>© {new Date().getFullYear()} Skillora India. All rights reserved.</p>
          <p>Pricing & quotations in Indian Rupees (₹ INR).</p>
        </div>
      </div>
    </footer>
  );
}

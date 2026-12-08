import React from "react";
import Link from "next/link";
import { ArrowRight, GraduationCap, Check } from "lucide-react";

export function CtaBanner() {
  const points = [
    "List multiple service categories",
    "Send tailored ₹ INR proposals in private Request Rooms",
    "Connect directly with clients",
  ];

  return (
    <section className="section bg-white pt-0 sm:pt-0">
      <div className="page-container">
        <div className="relative overflow-hidden rounded-3xl bg-emerald-700 px-6 py-12 text-white sm:px-12 sm:py-14 lg:px-16">
          <div className="absolute inset-0 bg-grid-light opacity-70 pointer-events-none" aria-hidden />
          <div
            className="absolute -right-24 -top-32 h-80 w-80 rounded-full bg-emerald-400/30 blur-[100px] pointer-events-none"
            aria-hidden
          />

          <div className="relative grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-emerald-50 ring-1 ring-inset ring-white/20">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>For College Students Across India</span>
              </div>

              <h2 className="mt-5 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                Turn your college skills into real freelance opportunities.
              </h2>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-emerald-50/80 sm:text-base">
                Showcase your skills, list multiple service categories, send tailored ₹ INR proposals in private Request Rooms, and connect directly with clients.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/register?role=STUDENT" className="btn btn-lg btn-light text-emerald-900">
                  Register as Student Provider
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link href="/dashboard/client/requests/new" className="btn btn-lg btn-outline-light">
                  Post a Request Room
                </Link>
              </div>
            </div>

            <ul className="hidden space-y-3 lg:col-span-5 lg:block">
              {points.map((point) => (
                <li
                  key={point}
                  className="flex items-center gap-3 rounded-2xl bg-white/[0.07] px-5 py-4 text-sm text-emerald-50 ring-1 ring-inset ring-white/10"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-emerald-700">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

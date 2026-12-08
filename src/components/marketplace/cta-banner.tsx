"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { AppRole, canCreateRequestRoom, dashboardHomeFor } from "@/lib/roles";
import { useViewerRole } from "@/components/auth/use-viewer-role";

const POINTS = [
  "List multiple service categories",
  "Send tailored ₹ INR proposals",
  "Connect directly with clients",
];

const RINGS = [340, 540, 740, 940, 1140];

function CtaActions({ role }: { role: AppRole | null }) {
  if (!role) {
    return (
      <>
        <Link href="/register?role=STUDENT" className="btn btn-lg btn-primary">
          Register as Student Provider
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link href="/dashboard/client/requests/new" className="btn btn-lg btn-secondary">
          Post a Request Room
        </Link>
      </>
    );
  }

  if (canCreateRequestRoom(role)) {
    return (
      <>
        <Link href="/dashboard/client/requests/new" className="btn btn-lg btn-primary">
          Post a Request Room
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link href="/explore" className="btn btn-lg btn-secondary">
          Browse Students
        </Link>
      </>
    );
  }

  if (role === "STUDENT") {
    return (
      <>
        <Link href={dashboardHomeFor(role)} className="btn btn-lg btn-primary">
          Go to your dashboard
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link href="/dashboard/student/services" className="btn btn-lg btn-secondary">
          Manage your services
        </Link>
      </>
    );
  }

  return (
    <Link href={dashboardHomeFor(role)} className="btn btn-lg btn-primary">
      Go to your dashboard
      <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

export function CtaBanner({ serverRole }: { serverRole?: AppRole | null }) {
  const { role, known } = useViewerRole(serverRole);

  return (
    <section className="bg-white pb-16 sm:pb-24">
      <div className="page-container">
        <div className="relative isolate overflow-hidden rounded-[28px] bg-surface px-4 py-16 sm:px-8 sm:py-24">
          {/* Concentric rings */}
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            {RINGS.map((size) => (
              <span
                key={size}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-slate-300/45"
                style={{ width: size, height: size }}
              />
            ))}
          </div>

          <div className="mx-auto max-w-2xl rounded-[26px] border border-slate-200/60 bg-white px-6 py-10 text-center shadow-[0_24px_60px_-30px_rgba(23,23,23,0.25)] sm:px-12 sm:py-14">
            <span className="eyebrow eyebrow-star justify-center">For college students across India</span>

            <h2 className="mt-5 text-[1.9rem] font-medium leading-[1.08] tracking-[-0.04em] text-slate-900 sm:text-[2.6rem]">
              Turn your college skills into
              <br className="hidden sm:block" />{" "}
              <span className="display-accent">real freelance work.</span>
            </h2>

            <p className="mx-auto mt-4 max-w-md text-[14.5px] leading-relaxed text-ink-muted">
              Showcase your skills, send tailored proposals in private Request Rooms, and connect directly with clients.
            </p>

            <ul className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[13px] text-ink">
              {POINTS.map((point) => (
                <li key={point} className="flex items-center gap-1.5">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-700 text-white">
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                  {point}
                </li>
              ))}
            </ul>

            <div className="mt-9 flex min-h-12 flex-col justify-center gap-3 sm:flex-row">
              {known && <CtaActions role={role} />}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

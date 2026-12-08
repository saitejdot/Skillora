"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, Sparkles, ArrowRight, ShieldCheck, Lock, PlusCircle } from "lucide-react";
import type { AppRole } from "@/lib/roles";
import { RequestRoomCta } from "@/components/auth/request-room-cta";

interface HeroSearchProps {
  serverRole?: AppRole | null;
  stats?: {
    students: number;
    categories: number;
    services: number;
  };
}

const POPULAR_TAGS = [
  { label: "Video Editing", slug: "video-animation" },
  { label: "Next.js & Web Dev", slug: "programming-tech" },
  { label: "Logo & Brand Identity", slug: "graphics-design" },
  { label: "AI Chatbots", slug: "ai-services" },
  { label: "Campus Photography", slug: "photography" },
];

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    tag: "verified",
    title: "Verified Campus Talent",
    description: "Students verify with their college ID, reviewed by Skillora admins.",
  },
  {
    icon: Lock,
    tag: "private",
    title: "Private Competing Proposals",
    description: "Quotations stay hidden from other students. Only you compare them.",
  },
  {
    icon: Sparkles,
    tag: "direct",
    title: "Direct Contact Unlock on Match",
    description: "Email and mobile numbers are shared once you accept a proposal.",
  },
];

export function HeroSearch({ serverRole, stats }: HeroSearchProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/explore?search=${encodeURIComponent(query.trim())}`);
    } else {
      router.push("/explore");
    }
  };

  const statItems = stats
    ? [
        { value: stats.students, label: "Student providers" },
        { value: stats.categories, label: "Service categories" },
        { value: stats.services, label: "Services listed" },
      ]
    : [];

  return (
    <section className="bg-white pt-3 sm:pt-4">
      <div className="page-container">
        <div className="hero-shell">
          {/* Layered backdrop: soft brand light, faint grid */}
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-[radial-gradient(110%_80%_at_90%_-10%,rgba(16,185,129,0.24),transparent_55%),radial-gradient(80%_70%_at_-10%_110%,rgba(45,212,191,0.10),transparent_60%)]"
          />
          <div aria-hidden className="absolute inset-0 -z-10 bg-grid-light" />

          <div className="grid gap-12 px-6 pb-10 pt-12 sm:px-10 sm:pb-14 sm:pt-16 lg:grid-cols-12 lg:gap-10 lg:px-14 lg:pb-16 lg:pt-20">
            {/* Message, search and actions */}
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10.5px] font-medium uppercase tracking-[0.16em] text-white/80 backdrop-blur-md">
                <span className="text-emerald-300" aria-hidden>
                  ✦
                </span>
                India&apos;s college student freelance marketplace
              </span>

              <h1 className="mt-7 text-[2.65rem] font-medium leading-[1.02] tracking-[-0.045em] sm:text-6xl lg:text-[4.6rem]">
                Your skills deserve
                <br />
                <span className="display-accent text-emerald-300">an audience.</span>
              </h1>

              <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-white/70 sm:text-base">
                Browse verified Indian university students, open a private Request Room, compare proposals &amp; quotations in ₹ INR, and unlock direct contact with your chosen talent.
              </p>

              <form onSubmit={handleSearch} role="search" className="mt-8 max-w-xl">
                <div className="flex items-center gap-2 rounded-full bg-white p-1.5 pl-4 ring-1 ring-white/10 transition-shadow focus-within:ring-4 focus-within:ring-white/20">
                  <Search className="h-5 w-5 shrink-0 text-slate-400" aria-hidden />
                  <input
                    type="text"
                    aria-label="Search students"
                    placeholder="Search by skill, university or service"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="h-10 w-full min-w-0 bg-transparent px-1 text-sm text-ink placeholder:text-slate-400 focus:outline-none sm:text-[15px]"
                  />
                  <button type="submit" className="btn btn-primary">
                    Search
                  </button>
                </div>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="mr-1 text-[11px] font-medium uppercase tracking-[0.14em] text-white/50">
                  Popular
                </span>
                {POPULAR_TAGS.map((tag) => (
                  <Link
                    key={tag.label}
                    href={`/categories/${tag.slug}`}
                    className="rounded-full border border-white/15 bg-white/[0.08] px-3.5 py-1.5 text-[12px] font-medium text-white/85 backdrop-blur-md transition-colors hover:bg-white/20 hover:text-white"
                  >
                    {tag.label}
                  </Link>
                ))}
              </div>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <RequestRoomCta
                  serverRole={serverRole}
                  dashboardFallbackClassName="btn btn-lg btn-light"
                >
                  <Link href="/dashboard/client/requests/new" className="btn btn-lg btn-light">
                    <PlusCircle className="h-4 w-4" />
                    <span>Create a Request Room</span>
                  </Link>
                </RequestRoomCta>
                <Link href="/explore" className="btn btn-lg btn-glass">
                  <span>Browse Students</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* How Skillora protects both sides */}
            <div className="lg:col-span-5 lg:self-end">
              <ul className="space-y-2 rounded-[22px] border border-white/10 bg-white/[0.05] p-2 backdrop-blur-md">
                {HIGHLIGHTS.map(({ icon: Icon, tag, title, description }) => (
                  <li key={title} className="flex items-start gap-4 rounded-2xl bg-navy-900/70 p-5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-emerald-300 ring-1 ring-inset ring-white/15">
                      <Icon className="h-[18px] w-[18px]" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-white/45">{`{ ${tag} }`}</p>
                      <p className="mt-1 text-[15px] font-medium tracking-[-0.01em] text-white">{title}</p>
                      <p className="mt-1 text-[13px] leading-relaxed text-white/60">{description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {statItems.length > 0 && (
            <dl className="grid grid-cols-3 border-t border-white/10">
              {statItems.map((item, i) => (
                <div
                  key={item.label}
                  className={`flex flex-col-reverse px-4 py-5 sm:px-10 lg:px-14 ${i > 0 ? "border-l border-white/10" : ""}`}
                >
                  <dt className="mt-1 text-[11px] font-medium uppercase tracking-[0.12em] text-white/50 sm:text-xs">
                    {item.label}
                  </dt>
                  <dd className="text-2xl font-medium tracking-[-0.04em] text-white sm:text-[2rem]">
                    {item.value.toLocaleString("en-IN")}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}

"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, Sparkles, ArrowRight, ShieldCheck, Lock, PlusCircle } from "lucide-react";

export function HeroSearch() {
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

  const popularTags = [
    { label: "Video Editing", slug: "video-animation" },
    { label: "Next.js & Web Dev", slug: "programming-tech" },
    { label: "Logo & Brand Identity", slug: "graphics-design" },
    { label: "AI Chatbots", slug: "ai-services" },
    { label: "Campus Photography", slug: "photography" },
  ];

  const highlights = [
    {
      icon: ShieldCheck,
      title: "Verified Campus Talent",
      description: "Students verify with their college ID, reviewed by Skillora admins.",
    },
    {
      icon: Lock,
      title: "Private Competing Proposals",
      description: "Quotations stay hidden from other students. Only you compare them.",
    },
    {
      icon: Sparkles,
      title: "Direct Contact Unlock on Match",
      description: "Email and mobile numbers are shared once you accept a proposal.",
    },
  ];

  return (
    <section className="relative overflow-hidden bg-navy-950 text-white">
      {/* Subtle depth: faint grid and a single soft brand glow */}
      <div className="absolute inset-0 bg-grid-light pointer-events-none" aria-hidden />
      <div
        className="absolute -top-40 left-1/2 h-[28rem] w-[56rem] -translate-x-1/2 rounded-full bg-emerald-500/15 blur-[120px] pointer-events-none"
        aria-hidden
      />

      <div className="relative page-container py-16 sm:py-20 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left: message, search and actions */}
          <div className="lg:col-span-7 animate-in fade-in slide-in-from-bottom-3 duration-700">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden />
              <span>India&apos;s College Student Freelance Marketplace</span>
            </div>

            <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.6rem]">
              Your skills deserve <span className="text-emerald-400">an audience.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Browse verified Indian university students, open a private Request Room, compare proposals &amp; quotations in ₹ INR, and unlock direct contact with your chosen talent.
            </p>

            <form onSubmit={handleSearch} className="mt-8 max-w-xl">
              <div className="flex items-center gap-2 rounded-2xl bg-white p-1.5 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)] ring-1 ring-white/10 focus-within:ring-4 focus-within:ring-emerald-500/30 transition-shadow">
                <Search className="ml-3 h-5 w-5 shrink-0 text-slate-400" aria-hidden />
                <input
                  type="text"
                  aria-label="Search students"
                  placeholder="Search by skill, university or service"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="h-11 w-full min-w-0 bg-transparent px-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-base"
                />
                <button type="submit" className="btn btn-primary">
                  Search
                </button>
              </div>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
              <span className="mr-1 font-medium text-slate-400">Popular:</span>
              {popularTags.map((tag) => (
                <button
                  key={tag.label}
                  onClick={() => router.push(`/categories/${tag.slug}`)}
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-slate-200 transition-colors hover:border-emerald-400/40 hover:bg-emerald-400/10 hover:text-white"
                >
                  {tag.label}
                </button>
              ))}
            </div>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/dashboard/client/requests/new" className="btn btn-lg btn-primary">
                <PlusCircle className="h-4 w-4" />
                <span>Create a Request Room</span>
              </Link>
              <Link href="/explore" className="btn btn-lg btn-outline-light">
                <span>Browse Students</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Right: how Skillora protects both sides */}
          <div className="lg:col-span-5 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-2 backdrop-blur-sm">
              <ul className="divide-y divide-white/[0.06] rounded-[1.25rem] bg-navy-900/80">
                {highlights.map(({ icon: Icon, title, description }) => (
                  <li key={title} className="flex items-start gap-4 p-5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-400 ring-1 ring-inset ring-emerald-400/20">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{title}</p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-400">{description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

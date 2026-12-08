"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Palette,
  Video,
  Code,
  Share2,
  PenTool,
  Sparkles,
  Music,
  Briefcase,
  IndianRupee,
  Camera,
  LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  Palette,
  Video,
  Code,
  Share2,
  PenTool,
  Sparkles,
  Music,
  Briefcase,
  IndianRupee,
  Camera,
};

interface CategoryNavItem {
  id: string;
  name: string;
  slug: string;
  icon?: string | null;
}

export function CategoryNav() {
  const pathname = usePathname();
  const [categories, setCategories] = useState<CategoryNavItem[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/categories")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.categories) {
          setCategories(data.categories);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Dashboards have their own sidebar navigation.
  if (pathname?.startsWith("/dashboard") || pathname?.startsWith("/admin")) {
    return null;
  }

  const pillClass = (active: boolean) =>
    `flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[12.5px] font-medium transition-colors ${
      active
        ? "bg-ink text-white"
        : "bg-white text-ink-muted ring-1 ring-inset ring-slate-200/70 hover:text-ink hover:ring-slate-300"
    }`;

  return (
    <div className="border-b border-slate-200/60 bg-surface">
      <div className="page-container">
        <nav
          aria-label="Categories"
          className="flex items-center gap-2 overflow-x-auto py-2.5 scrollbar-none"
        >
          <Link href="/explore" className={pillClass(pathname === "/explore")}>
            All Students
          </Link>
          {categories.map((cat) => {
            const isActive = pathname === `/categories/${cat.slug}`;
            const Icon = (cat.icon && ICON_MAP[cat.icon]) || Sparkles;
            return (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className={pillClass(isActive)}
              >
                <Icon className={`h-3.5 w-3.5 ${isActive ? "text-emerald-300" : "text-emerald-700"}`} />
                <span>{cat.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

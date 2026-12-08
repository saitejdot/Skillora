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

  return (
    <div className="border-b border-slate-200/80 bg-white hidden md:block">
      <div className="page-container">
        <nav className="flex gap-6 overflow-x-auto scrollbar-none items-center text-[13px] font-medium text-slate-500">
          <Link
            href="/explore"
            className={`whitespace-nowrap transition-colors hover:text-slate-900 py-3 border-b-2 -mb-px ${
              pathname === "/explore"
                ? "border-emerald-600 text-emerald-700"
                : "border-transparent"
            }`}
          >
            All Students
          </Link>
          {categories.map((cat) => {
            const isActive = pathname === `/categories/${cat.slug}`;
            const Icon = (cat.icon && ICON_MAP[cat.icon]) || Sparkles;
            return (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className={`flex items-center gap-1.5 whitespace-nowrap transition-colors hover:text-slate-900 py-3 border-b-2 -mb-px ${
                  isActive
                    ? "border-emerald-600 text-emerald-700"
                    : "border-transparent"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? "text-emerald-600" : "text-slate-400"}`} />
                <span>{cat.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

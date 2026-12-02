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
    <div className="border-b border-slate-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] hidden md:block">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav className="flex space-x-6 overflow-x-auto py-2.5 scrollbar-none items-center text-sm font-medium text-slate-600">
          <Link
            href="/explore"
            className={`whitespace-nowrap transition-colors hover:text-emerald-600 py-1 border-b-2 ${
              pathname === "/explore"
                ? "border-emerald-600 text-emerald-600 font-semibold"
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
                className={`flex items-center gap-1.5 whitespace-nowrap transition-colors hover:text-emerald-600 py-1 border-b-2 ${
                  isActive
                    ? "border-emerald-600 text-emerald-600 font-semibold"
                    : "border-transparent"
                }`}
              >
                <Icon className="w-3.5 h-3.5 opacity-70" />
                <span>{cat.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

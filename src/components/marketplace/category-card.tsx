import React from "react";
import Link from "next/link";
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
  ArrowUpRight,
  LucideIcon,
} from "lucide-react";

interface CategoryCardProps {
  name: string;
  slug: string;
  description?: string | null;
  count?: number;
  icon?: string | null;
  unitLabel?: string;
}

const iconByName: Record<string, LucideIcon> = {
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

const iconBySlug: Record<string, LucideIcon> = {
  "graphics-design": Palette,
  "video-animation": Video,
  "programming-tech": Code,
  "digital-marketing": Share2,
  "writing-translation": PenTool,
  "ai-services": Sparkles,
  "music-audio": Music,
  business: Briefcase,
  finance: IndianRupee,
  photography: Camera,
};

export function CategoryCard({
  name,
  slug,
  description,
  count = 0,
  icon,
  unitLabel = "subcategories",
}: CategoryCardProps) {
  const Icon = (icon && iconByName[icon]) || iconBySlug[slug] || Sparkles;

  return (
    <Link
      href={`/categories/${slug}`}
      className="group surface-card card-interactive flex h-full flex-col p-4 sm:p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
    >
      <div className="flex items-start justify-between">
        <div className="icon-tile transition-colors duration-200 group-hover:bg-emerald-600 group-hover:text-white group-hover:ring-emerald-600">
          <Icon className="h-5 w-5" />
        </div>
        <ArrowUpRight
          className="h-4 w-4 text-slate-300 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-emerald-600"
          aria-hidden
        />
      </div>

      <h3 className="mt-4 text-[15px] font-semibold leading-snug text-slate-900">
        {name}
      </h3>

      <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-slate-500">
        {description || `Discover top Indian student providers in ${name}.`}
      </p>

      <span className="mt-auto pt-4 text-xs font-medium text-slate-400 transition-colors group-hover:text-emerald-700">
        {count} {unitLabel}
      </span>
    </Link>
  );
}

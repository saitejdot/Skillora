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
  /** Position in a list; shown as a { 01 } tag. */
  index?: number;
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
  index,
}: CategoryCardProps) {
  const Icon = (icon && iconByName[icon]) || iconBySlug[slug] || Sparkles;
  const tag =
    typeof index === "number" ? String(index + 1).padStart(2, "0") : `${count} ${unitLabel}`;

  return (
    <Link
      href={`/categories/${slug}`}
      className="group surface-card card-interactive flex h-full flex-col p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
    >
      <div className="flex items-center justify-between px-3 pt-3">
        <span className="tag-mono">{`{ ${tag} }`}</span>
        <span className="arrow-chip" aria-hidden>
          <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px" />
        </span>
      </div>

      <div className="mt-6 flex flex-1 flex-col rounded-2xl bg-white p-4 ring-1 ring-inset ring-slate-200/50 sm:p-5">
        <div className="icon-tile bg-surface transition-colors duration-300 group-hover:bg-emerald-700 group-hover:text-white group-hover:ring-emerald-700">
          <Icon className="h-5 w-5" />
        </div>

        <h3 className="mt-4 text-[15.5px] font-medium leading-snug tracking-[-0.02em] text-slate-900">
          {name}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-ink-muted">
          {description || `Discover top Indian student providers in ${name}.`}
        </p>

        <span className="mt-auto pt-4 text-xs font-medium text-ink-muted transition-colors group-hover:text-emerald-700">
          {count} {unitLabel}
        </span>
      </div>
    </Link>
  );
}

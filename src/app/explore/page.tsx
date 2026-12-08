"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { StudentCard } from "@/components/marketplace/student-card";
import { RequestRoomCta } from "@/components/auth/request-room-cta";
import {
  Search,
  SlidersHorizontal,
  X,
  Loader2,
  GraduationCap,
  PlusCircle,
  ShieldCheck,
} from "lucide-react";

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramsKey = searchParams.toString();

  const [categories, setCategories] = useState<any[]>([]);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get("category") || ""
  );
  const [selectedSubcategory, setSelectedSubcategory] = useState(
    searchParams.get("subcategory") || ""
  );
  const [skillFilter, setSkillFilter] = useState(searchParams.get("skill") || "");
  const [university, setUniversity] = useState(
    searchParams.get("university") || ""
  );
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  // Bumped to re-run the search with the current filter values.
  const [refreshKey, setRefreshKey] = useState(0);
  const requestId = useRef(0);
  const lastParamsKey = useRef(paramsKey);

  useEffect(() => {
    fetch("/api/categories")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.categories) setCategories(data.categories);
      })
      .catch(() => {});
  }, []);

  // The navbar search pushes a new ?search= onto this same page: follow it.
  useEffect(() => {
    if (lastParamsKey.current === paramsKey) return;
    lastParamsKey.current = paramsKey;
    setSearch(searchParams.get("search") || "");
    setSelectedCategory(searchParams.get("category") || "");
    setSelectedSubcategory(searchParams.get("subcategory") || "");
    setSkillFilter(searchParams.get("skill") || "");
    setUniversity(searchParams.get("university") || "");
    setRefreshKey((k) => k + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsKey]);

  const fetchStudents = async () => {
    const id = ++requestId.current;
    setLoading(true);
    setLoadError(false);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (selectedCategory) params.set("category", selectedCategory);
      if (selectedSubcategory) params.set("subcategory", selectedSubcategory);
      if (skillFilter) params.set("skill", skillFilter);
      if (university) params.set("university", university);
      if (verifiedOnly) params.set("verifiedOnly", "true");

      const res = await fetch(`/api/students?${params.toString()}`);
      if (id !== requestId.current) return; // a newer search has started
      if (res.ok) {
        const data = await res.json();
        setStudents(data.students || []);
      } else {
        setLoadError(true);
      }
    } catch (err) {
      console.error(err);
      if (id === requestId.current) setLoadError(true);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, selectedSubcategory, verifiedOnly, refreshKey]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchStudents();
  };

  const handleClearFilters = () => {
    setSearch("");
    setSelectedCategory("");
    setSelectedSubcategory("");
    setSkillFilter("");
    setUniversity("");
    setVerifiedOnly(false);
    setRefreshKey((k) => k + 1);
    // Drop ?search= etc. so a refresh does not bring the old filters back.
    if (paramsKey) router.replace("/explore", { scroll: false });
  };

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);
  const subcategories = activeCategoryObj?.subcategories || [];

  const hasActiveFilters = Boolean(
    search ||
      selectedCategory ||
      selectedSubcategory ||
      skillFilter ||
      university ||
      verifiedOnly
  );

  const filterButtonClass = (active: boolean) =>
    `w-full rounded-full px-3 py-1.5 text-left text-[12.5px] font-medium transition-colors ${
      active ? "bg-ink text-white" : "text-ink-muted hover:bg-surface hover:text-ink"
    }`;

  const filterHeadingClass = "mb-2.5 text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted";

  return (
    <div className="page-container py-8 sm:py-12">
      {/* Header */}
      <div className="flex flex-col justify-between gap-6 border-b border-slate-200/70 pb-8 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <span className="eyebrow eyebrow-star">Student talent</span>
          <h1 className="mt-3 text-[2rem] font-medium leading-[1.05] tracking-[-0.045em] text-slate-900 sm:text-[2.6rem]">
            Browse student <span className="display-accent">service providers.</span>
          </h1>
          <p className="mt-3 text-[14.5px] leading-relaxed text-ink-muted">
            Discover verified college talent across India, or open a Request Room to receive proposals in ₹ INR.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <form onSubmit={handleSearchSubmit} role="search" className="relative flex w-full items-center sm:w-80">
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              aria-label="Search students"
              placeholder="Search skills, names, universities"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 w-full rounded-full border border-slate-200/70 bg-white pl-10 pr-16 text-sm text-ink placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-4 focus:ring-ink/5"
            />
            <button
              type="submit"
              className="absolute right-1.5 h-8 rounded-full bg-ink px-3.5 text-xs font-semibold text-white transition-colors hover:bg-ink-soft"
            >
              Find
            </button>
          </form>

          <RequestRoomCta>
            <Link
              href={`/dashboard/client/requests/new${
                selectedCategory ? `?category=${selectedCategory}` : ""
              }`}
              className="btn btn-primary"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Create a Request Room</span>
            </Link>
          </RequestRoomCta>
        </div>
      </div>

      {/* Main content */}
      <div className="mt-8 flex flex-col gap-6 lg:flex-row lg:gap-8">
        <button
          onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
          aria-expanded={mobileFilterOpen}
          className="btn btn-secondary w-full lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>{mobileFilterOpen ? "Hide filters" : "Show filters"}</span>
        </button>

        {/* Filters */}
        <aside
          className={`${mobileFilterOpen ? "block" : "hidden"} w-full shrink-0 lg:block lg:w-64`}
        >
          <div className="space-y-6 rounded-[22px] border border-slate-200/60 bg-white p-5 lg:sticky lg:top-24">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink">Filters</h3>
              {hasActiveFilters && (
                <button
                  onClick={handleClearFilters}
                  className="flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                >
                  <X className="h-3 w-3" /> Clear all
                </button>
              )}
            </div>

            {/* Category */}
            <div>
              <h4 className={filterHeadingClass}>Category</h4>
              <div className="space-y-0.5">
                <button
                  onClick={() => {
                    setSelectedCategory("");
                    setSelectedSubcategory("");
                  }}
                  className={filterButtonClass(selectedCategory === "")}
                >
                  All Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setSelectedCategory(cat.slug);
                      setSelectedSubcategory("");
                    }}
                    className={filterButtonClass(selectedCategory === cat.slug)}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Subcategory (when a category is chosen) */}
            {subcategories.length > 0 && (
              <div className="border-t border-slate-100 pt-5">
                <label htmlFor="explore-subcategory" className={filterHeadingClass + " block"}>
                  Subcategory
                </label>
                <select
                  id="explore-subcategory"
                  value={selectedSubcategory}
                  onChange={(e) => setSelectedSubcategory(e.target.value)}
                  className="field-input h-10 text-[13px]"
                >
                  <option value="">All Subcategories</option>
                  {subcategories.map((sub: any) => (
                    <option key={sub.id} value={sub.slug}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Skill and university */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchStudents();
              }}
              className="space-y-4 border-t border-slate-100 pt-5"
            >
              <div>
                <label htmlFor="explore-skill" className={filterHeadingClass + " block"}>
                  Skill keyword
                </label>
                <input
                  id="explore-skill"
                  type="text"
                  placeholder="e.g. Figma, Next.js"
                  value={skillFilter}
                  onChange={(e) => setSkillFilter(e.target.value)}
                  className="field-input h-10 text-[13px]"
                />
              </div>
              <div>
                <label htmlFor="explore-university" className={filterHeadingClass + " block"}>
                  University
                </label>
                <input
                  id="explore-university"
                  type="text"
                  placeholder="e.g. LPU, IIT, VIT"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  className="field-input h-10 text-[13px]"
                />
              </div>
              <button type="submit" className="btn btn-sm btn-primary w-full">
                Apply filters
              </button>
            </form>

            {/* Verified toggle */}
            <div className="border-t border-slate-100 pt-5">
              <label className="flex cursor-pointer items-center gap-2 text-[12.5px] font-medium text-ink">
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={(e) => setVerifiedOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-ink/10"
                />
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                <span>Verified campus students only</span>
              </label>
            </div>
          </div>
        </aside>

        {/* Results */}
        <div className="min-w-0 flex-1">
          <div className="mb-5 flex items-center justify-between">
            <span className="tag-mono">
              {loading
                ? "{ searching }"
                : `{ ${students.length} student ${students.length === 1 ? "provider" : "providers"} }`}
            </span>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-[22px] bg-white py-24 text-ink-muted">
              <Loader2 className="h-7 w-7 animate-spin text-emerald-700" />
              <span className="text-sm font-medium">Searching student profiles…</span>
            </div>
          ) : loadError ? (
            <div className="rounded-[22px] border border-red-200 bg-white px-6 py-16 text-center">
              <h3 className="text-base font-medium text-slate-900">Could not load student profiles</h3>
              <p className="mx-auto mt-1 max-w-md text-[13px] text-ink-muted">
                Please check your connection and try again.
              </p>
              <button onClick={fetchStudents} className="btn btn-primary mt-6">
                Try again
              </button>
            </div>
          ) : students.length === 0 ? (
            <div className="rounded-[22px] border border-dashed border-slate-300/70 bg-white px-6 py-16 text-center">
              <span className="icon-tile mx-auto bg-surface">
                <GraduationCap className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-medium text-slate-900">
                No student profiles matched those filters
              </h3>
              <p className="mx-auto mt-1 max-w-md text-[13px] text-ink-muted">
                Try clearing filters, or open a Request Room so qualified students can send proposals to you directly.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button onClick={handleClearFilters} className="btn btn-secondary">
                  Clear all filters
                </button>
                <RequestRoomCta>
                  <Link href="/dashboard/client/requests/new" className="btn btn-primary">
                    Create a Request Room
                  </Link>
                </RequestRoomCta>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
              {students.map((st) => (
                <StudentCard key={st.id} studentProfile={st} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-700" />
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}

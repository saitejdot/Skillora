"use client";

import React, { useState, useEffect } from "react";
import { Plus, Loader2 } from "lucide-react";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddingCat, setIsAddingCat] = useState(false);
  const [addingSubForCatId, setAddingSubForCatId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("11");

  const [subName, setSubName] = useState("");
  const [subDesc, setSubDesc] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchCategories = async () => {
    try {
      const res = await fetch("/api/categories?includeInactive=true");
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || undefined,
          sortOrder: parseInt(sortOrder, 10) || 0,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to create category");
      setIsAddingCat(false);
      setName("");
      setDescription("");
      fetchCategories();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCategory = async (id: string, isActive: boolean) => {
    await fetch("/api/admin/categories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isActive: !isActive }),
    });
    fetchCategories();
  };

  const handleCreateSubcategory = async (e: React.FormEvent, categoryId: string) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/subcategories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId,
          name: subName.trim(),
          description: subDesc.trim() || undefined,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to create subcategory");
      setAddingSubForCatId(null);
      setSubName("");
      setSubDesc("");
      fetchCategories();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSubcategory = async (id: string, isActive: boolean) => {
    await fetch("/api/admin/subcategories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isActive: !isActive }),
    });
    fetchCategories();
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
        <span className="text-xs">Loading categories &amp; subcategories...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            Categories &amp; Subcategories ({categories.length})
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Dynamically manage primary marketplace categories and subcategories stored in PostgreSQL.
          </p>
        </div>

        <button
          onClick={() => setIsAddingCat(!isAddingCat)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-ink hover:bg-ink-soft text-white font-semibold text-xs rounded-full self-start"
        >
          <Plus className="w-4 h-4" />
          <span>{isAddingCat ? "Close" : "Add Category"}</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
          {error}
        </div>
      )}

      {isAddingCat && (
        <form
          onSubmit={handleCreateCategory}
          className="p-6 rounded-3xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-4 max-w-xl"
        >
          <h3 className="font-semibold text-slate-900 text-sm">Create Category</h3>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Category name"
            className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
          />
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description..."
            className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
          />
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            placeholder="Sort order"
            className="w-32 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
          />
          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-ink text-white text-xs font-semibold rounded-full"
            >
              {saving ? "Saving..." : "Save Category"}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="p-5 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-slate-900 text-base">{cat.name}</h3>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase ${
                      cat.isActive
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {cat.isActive ? "Active" : "Inactive"}
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    Order #{cat.sortOrder}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{cat.description}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    setAddingSubForCatId(addingSubForCatId === cat.id ? null : cat.id)
                  }
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                >
                  + Subcategory
                </button>
                <button
                  onClick={() => handleToggleCategory(cat.id, cat.isActive)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    cat.isActive
                      ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                      : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  }`}
                >
                  {cat.isActive ? "Deactivate" : "Activate"}
                </button>
              </div>
            </div>

            {addingSubForCatId === cat.id && (
              <form
                onSubmit={(e) => handleCreateSubcategory(e, cat.id)}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap gap-2 items-center"
              >
                <input
                  type="text"
                  required
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                  placeholder="Subcategory name (e.g. Packaging Design)"
                  className="flex-1 min-w-[200px] px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900"
                />
                <input
                  type="text"
                  value={subDesc}
                  onChange={(e) => setSubDesc(e.target.value)}
                  placeholder="Optional description"
                  className="flex-1 min-w-[200px] px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 bg-ink text-white text-xs font-semibold rounded-full"
                >
                  Save
                </button>
              </form>
            )}

            {/* Subcategories List */}
            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
              {(cat.subcategories || []).map((sub: any) => (
                <button
                  key={sub.id}
                  onClick={() => handleToggleSubcategory(sub.id, sub.isActive)}
                  title="Click to toggle active/inactive"
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    sub.isActive
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                      : "bg-slate-100 text-slate-400 border-slate-200 line-through"
                  }`}
                >
                  {sub.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import React, { useState, useEffect } from "react";
import { Plus, Trash2, Loader2, Briefcase, CheckCircle2 } from "lucide-react";
import { formatPrice } from "@/lib/utils";

export default function StudentServicesOfferedPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startingPrice, setStartingPrice] = useState("");

  const loadAll = async () => {
    try {
      const [catRes, svcRes] = await Promise.all([
        fetch("/api/categories"),
        fetch("/api/students/me/services"),
      ]);
      if (catRes.ok) {
        const d = await catRes.json();
        const cats = d.categories || [];
        setCategories(cats);
        if (cats.length > 0 && !selectedCategoryId) {
          setSelectedCategoryId(cats[0].id);
          if (cats[0].subcategories?.length > 0) {
            setSubcategoryId(cats[0].subcategories[0].id);
          }
        }
      }
      if (svcRes.ok) {
        const d = await svcRes.json();
        setServices(d.services || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const currentCategory = categories.find((c) => c.id === selectedCategoryId);
  const subcategories = currentCategory?.subcategories || [];

  const handleCategoryChange = (catId: string) => {
    setSelectedCategoryId(catId);
    const found = categories.find((c) => c.id === catId);
    if (found?.subcategories?.length > 0) {
      setSubcategoryId(found.subcategories[0].id);
    } else {
      setSubcategoryId("");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const res = await fetch("/api/students/me/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subcategoryId,
          title: title.trim() || undefined,
          description: description.trim(),
          startingPrice: startingPrice ? parseFloat(startingPrice) : undefined,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save service");

      setTitle("");
      setDescription("");
      setStartingPrice("");
      setMessage("Service offering added! You now qualify for matching Request Rooms.");
      loadAll();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch("/api/students/me/services", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        setServices((prev) => prev.filter((s) => s.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
        <span className="text-xs">Loading service offerings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
          Services &amp; Subcategories Offered
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Select categories and subcategories you offer. Clients discover you here, and these determine which All-Providers Request Rooms you can submit proposals to.
        </p>
      </div>

      {/* Add Service Form */}
      <form
        onSubmit={handleSave}
        className="p-6 rounded-3xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] space-y-4"
      >
        <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
          <Plus className="w-4 h-4 text-emerald-700" />
          Add Service Subcategory
        </h3>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
            {error}
          </div>
        )}
        {message && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            <span>{message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Category *
            </label>
            <select
              value={selectedCategoryId}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Subcategory *
            </label>
            <select
              required
              value={subcategoryId}
              onChange={(e) => setSubcategoryId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            >
              {subcategories.map((sub: any) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Headline Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. High-Retention Reels & Shorts Editing"
              className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Typical Starting Budget (₹ INR)
            </label>
            <input
              type="number"
              min={100}
              max={500000}
              value={startingPrice}
              onChange={(e) => setStartingPrice(e.target.value)}
              placeholder="e.g. 1500"
              className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Capabilities &amp; Deliverables *
          </label>
          <textarea
            required
            minLength={20}
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what you deliver in this subcategory, tools used, and sample turnaround..."
            className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-ink/5 focus:border-slate-400 text-slate-900"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || !subcategoryId}
            className="px-5 py-2.5 bg-ink hover:bg-ink-soft text-white font-semibold text-xs rounded-full transition-colors flex items-center gap-2"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Save Service Offering</span>
          </button>
        </div>
      </form>

      {/* Active Offerings */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Your Active Services ({services.length})
        </h2>
        {services.length === 0 ? (
          <div className="py-12 text-center rounded-2xl bg-white border border-slate-200/70 p-8">
            <Briefcase className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-xs text-slate-500">
              Add at least one subcategory above to start appearing in client discovery and qualifying for Request Rooms.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {services.map((svc) => (
              <div
                key={svc.id}
                className="p-5 rounded-2xl bg-white border border-slate-200/70 shadow-[0_1px_3px_rgba(23,23,23,0.05)] flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                      {svc.subcategory.category.name} • {svc.subcategory.name}
                    </span>
                    <button
                      onClick={() => handleDelete(svc.id)}
                      className="p-1 text-slate-400 hover:text-red-600 rounded"
                      title="Remove service"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <h4 className="font-semibold text-slate-900 text-sm">
                    {svc.title || svc.subcategory.name}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {svc.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Typical Starting Price</span>
                  <span className="font-semibold text-slate-900">
                    {svc.startingPrice
                      ? formatPrice(svc.startingPrice)
                      : "Quote per Request"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

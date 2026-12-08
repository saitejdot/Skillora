"use client";

import React, { useState, useEffect } from "react";
import { Plus, Loader2, Sparkles } from "lucide-react";

export default function AdminSkillsPage() {
  const [skills, setSkills] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newSkill, setNewSkill] = useState("");
  const [saving, setSaving] = useState(false);

  const loadSkills = async () => {
    try {
      const res = await fetch("/api/admin/skills");
      if (res.ok) {
        const d = await res.json();
        setSkills(d.skills || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSkills();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newSkill.trim() }),
      });
      if (res.ok) {
        setNewSkill("");
        loadSkills();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id: string, isActive: boolean) => {
    await fetch("/api/admin/skills", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isActive: !isActive }),
    });
    loadSkills();
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
        <span className="text-xs">Loading skills...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
          Skills Taxonomy ({skills.length})
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Manage platform skills tagged by student providers and Request Rooms.
        </p>
      </div>

      <form onSubmit={handleAdd} className="flex gap-2 max-w-md">
        <input
          type="text"
          value={newSkill}
          onChange={(e) => setNewSkill(e.target.value)}
          placeholder="Add new skill (e.g. LangChain, Blender)..."
          className="flex-1 px-4 py-2 text-xs bg-white border border-slate-200/70 rounded-xl text-slate-900"
        />
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 bg-ink text-white text-xs font-semibold rounded-full flex items-center gap-1"
        >
          <Plus className="w-4 h-4" />
          <span>Add</span>
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200/70 p-6 flex flex-wrap gap-3">
        {skills.map((sk) => (
          <button
            key={sk.id}
            onClick={() => handleToggle(sk.id, sk.isActive)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
              sk.isActive
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-slate-100 text-slate-400 border-slate-200 line-through"
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>{sk.name}</span>
            <span className="text-[10px] opacity-70">
              ({sk._count?.studentSkills || 0})
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

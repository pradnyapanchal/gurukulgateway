"use client";

import { useEffect, useState } from "react";
import {
  Badge,
  btn,
  btnDanger,
  btnPrimary,
  Card,
  input,
  PageHeader,
} from "@/components/admin/ui";
import type { Article, SchoolType } from "@/components/home/types";
import {
  getStoredNews,
  saveStoredNews,
} from "@/lib/media-content-store";

const SCHOOL_TYPES: SchoolType[] = [
  "Boarding School",
  "Day School",
  "Play School",
];

export default function NewsDeskSuperAdminPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [filterType, setFilterType] = useState<SchoolType | "All">("All");
  const [msg, setMsg] = useState("");

  const refresh = () => {
    setArticles(getStoredNews());
  };

  useEffect(() => {
    refresh();
  }, []);

  const notify = (text: string) => {
    setMsg(text);
    setTimeout(() => setMsg(""), 3000);
  };

  const [newArt, setNewArt] = useState<Partial<Article>>({
    title: "",
    excerpt: "",
    tag: "Admissions",
    tone: "blue",
    schoolType: "Boarding School",
    city: "",
    href: "/news",
    isPopular: false,
    views: 12000,
  });

  const addArticle = () => {
    if (!newArt.title || !newArt.excerpt) {
      alert("Please provide title and excerpt");
      return;
    }
    const item: Article = {
      id: Date.now(),
      title: newArt.title,
      excerpt: newArt.excerpt,
      tag: newArt.tag || "Admissions",
      tone: newArt.tone || "blue",
      schoolType: (newArt.schoolType as SchoolType) || "Boarding School",
      city: newArt.city || undefined,
      href: newArt.href || "/news",
      fallbackColor: "#1d3fb0",
      isPopular: Boolean(newArt.isPopular),
      views: Number(newArt.views) || 10000,
    };
    const updated = [item, ...articles];
    setArticles(updated);
    saveStoredNews(updated);
    setNewArt({
      title: "",
      excerpt: "",
      tag: "Admissions",
      tone: "blue",
      schoolType: "Boarding School",
      city: "",
      href: "/news",
      isPopular: false,
      views: 12000,
    });
    notify("Article added to education desk!");
  };

  const togglePopular = (idx: number) => {
    const target = articles[idx];
    if (!target) return;
    const updated = [...articles];
    updated[idx] = { ...target, isPopular: !target.isPopular };
    setArticles(updated);
    saveStoredNews(updated);
    notify("Toggled article popular badge");
  };

  const deleteArticle = (id: number | string) => {
    if (!confirm("Are you sure you want to remove this article?")) return;
    const updated = articles.filter((a) => a.id !== id);
    setArticles(updated);
    saveStoredNews(updated);
    notify("Article removed");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Latest from Education Desk (News & Blogs) Manager"
        subtitle="Publish and manage articles, guides, and news for Boarding, Day, and Play schools."
      />

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800">
          ✓ {msg}
        </div>
      )}

      {/* Add Article Form */}
      <Card>
        <h3 className="font-bold text-[#0e1f4d] text-base mb-3">
          Publish New Article / Guide
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Article Title
            </label>
            <input
              className={input}
              placeholder="e.g. Boarding vs Day: Key Factors for 2027 Admissions"
              value={newArt.title}
              onChange={(e) => setNewArt({ ...newArt, title: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Category / Tag
            </label>
            <input
              className={input}
              placeholder="e.g. Admissions / Guides / Curriculum"
              value={newArt.tag}
              onChange={(e) => setNewArt({ ...newArt, tag: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Target School Type
            </label>
            <select
              className={input}
              value={newArt.schoolType}
              onChange={(e) =>
                setNewArt({
                  ...newArt,
                  schoolType: e.target.value as SchoolType,
                })
              }
            >
              {SCHOOL_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              City (Optional)
            </label>
            <input
              className={input}
              placeholder="Leave blank for National"
              value={newArt.city}
              onChange={(e) => setNewArt({ ...newArt, city: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Article Link
            </label>
            <input
              className={input}
              placeholder="/news or external URL"
              value={newArt.href}
              onChange={(e) => setNewArt({ ...newArt, href: e.target.value })}
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Excerpt / Brief Description
            </label>
            <textarea
              className={`${input} h-20 resize-none`}
              placeholder="Brief summary shown on the homepage card..."
              value={newArt.excerpt}
              onChange={(e) =>
                setNewArt({ ...newArt, excerpt: e.target.value })
              }
            />
          </div>
          <div className="md:col-span-3 flex items-center justify-between pt-2">
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={newArt.isPopular}
                onChange={(e) =>
                  setNewArt({ ...newArt, isPopular: e.target.checked })
                }
                className="h-4 w-4 rounded accent-[#3441d6]"
              />
              Mark as Popular / Trending on Homepage
            </label>
            <button
              type="button"
              onClick={addArticle}
              className={btnPrimary}
            >
              Publish Article
            </button>
          </div>
        </div>
      </Card>

      {/* Articles List */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-[#0e1f4d] text-base">
            Education Desk Articles ({articles.length})
          </h3>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Filter type:</span>
            {(["All", ...SCHOOL_TYPES] as (SchoolType | "All")[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  filterType === t ?
                    "bg-[#0e1f4d] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                <th className="pb-3">Title & Excerpt</th>
                <th className="pb-3">Tag</th>
                <th className="pb-3">Type</th>
                <th className="pb-3">City</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {articles
                .filter(
                  (a) =>
                    filterType === "All" || a.schoolType === filterType,
                )
                .map((a, i) => (
                  <tr key={`${a.id}-${i}`} className="hover:bg-slate-50/60">
                    <td className="py-3 max-w-sm">
                      <p className="font-bold text-[#0e1f4d]">{a.title}</p>
                      <p className="text-xs text-slate-500 line-clamp-1">
                        {a.excerpt}
                      </p>
                    </td>
                    <td className="py-3">
                      <Badge value={a.tag} />
                    </td>
                    <td className="py-3">
                      <span className="text-xs font-semibold text-slate-700">
                        {a.schoolType || "General"}
                      </span>
                    </td>
                    <td className="py-3 text-xs text-slate-600">
                      {a.city || "National"}
                    </td>
                    <td className="py-3">
                      <button
                        type="button"
                        onClick={() => togglePopular(i)}
                        className={`rounded px-2 py-0.5 text-xs font-bold cursor-pointer ${
                          a.isPopular ?
                            "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                        }`}
                      >
                        {a.isPopular ? "★ Popular" : "Normal"}
                      </button>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteArticle(a.id)}
                        className={btnDanger}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={() => {
              if (confirm("Reset news articles to system defaults?")) {
                localStorage.removeItem("gg_media_news_v1");
                refresh();
                notify("Reset to default articles!");
              }
            }}
            className={btn}
          >
            Reset to Default Articles
          </button>
        </div>
      </Card>
    </div>
  );
}

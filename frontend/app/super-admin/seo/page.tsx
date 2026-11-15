"use client";
import { useCallback, useEffect, useState } from "react";
import DefaultTemplateCard from "@/components/admin/seo/DefaultTemplateCard";
import SchoolsPanel from "@/components/admin/seo/SchoolsPanel";
import TopListsPanel from "@/components/admin/seo/TopListsPanel";
import { PageHeader, State } from "@/components/admin/ui";
import {
  errMessage,
  seoApi,
  type Revalidated,
  type SeoMeta,
} from "@/lib/seo-admin";

/** SEO management: default title/description templates, per-school custom values, bulk edits. Data comes from /api/admin/seo/*. */
export default function SeoAdminPage() {
  const [activeTab, setActiveTab] = useState<'schools' | 'top-lists'>('schools');
  const [meta, setMeta] = useState<SeoMeta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [toast, setToast] = useState<{ text: string; rv: Revalidated } | null>(
    null,
  );

  const loadMeta = useCallback(() => {
    seoApi
      .meta()
      .then((r) => {
        setMeta(r.data);
        setError(null);
      })
      .catch((e: unknown) => setError(errMessage(e)));
  }, []);
  useEffect(loadMeta, [loadMeta]);
  useEffect(() => {
    if (!toast) return undefined;
    const t = window.setTimeout(() => setToast(null), 8000);
    return () => window.clearTimeout(t);
  }, [toast]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="SEO titles, descriptions & rankings"
        subtitle="Manage per-school metadata templates and curated Top 20 / Top 10 editorial ranking lists for maximum search visibility."
      />

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('schools')}
          className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 cursor-pointer ${
            activeTab === 'schools'
              ? 'border-[#3441d6] text-[#3441d6]'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          School Metadata &amp; Templates
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('top-lists')}
          className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 cursor-pointer ${
            activeTab === 'top-lists'
              ? 'border-[#3441d6] text-[#3441d6]'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Top 20 / Top 10 Ranking Lists
        </button>
      </div>

      {toast && (
        <p
          role="status"
          className={`rounded-lg p-3 text-sm ${toast.rv === false ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800"}`}
        >
          {toast.text}
          {toast.rv === true && " The live site cache was refreshed."}
          {toast.rv === false &&
            " The live site could not be told to refresh; it will pick the change up within a minute."}
        </p>
      )}
      {activeTab === 'top-lists' ? (
        <TopListsPanel />
      ) : (
        <State loading={!meta && !error} error={error}>
          {meta && (
            <>
              <DefaultTemplateCard
                meta={meta}
                reloadMeta={loadMeta}
                onSaved={() => {
                  setRefreshKey((k) => k + 1);
                  loadMeta();
                }}
              />
              <SchoolsPanel
                meta={meta}
                refreshKey={refreshKey}
                onToast={(text, rv) => setToast({ text, rv })}
              />
            </>
          )}
        </State>
      )}
    </div>
  );
}

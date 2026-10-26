"use client";
import { useCallback, useEffect, useState } from "react";
import DefaultTemplateCard from "@/components/admin/seo/DefaultTemplateCard";
import SchoolsPanel from "@/components/admin/seo/SchoolsPanel";
import { PageHeader, State } from "@/components/admin/ui";
import {
  errMessage,
  seoApi,
  type Revalidated,
  type SeoMeta,
} from "@/lib/seo-admin";

/** SEO management: default title/description templates, per-school custom values, bulk edits. Data comes from /api/admin/seo/*. */
export default function SeoAdminPage() {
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
        title="SEO titles and descriptions"
        subtitle="Templates fill each school's page title and meta description. Save, and the public page is refreshed straight away; no reload needed."
      />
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
    </div>
  );
}

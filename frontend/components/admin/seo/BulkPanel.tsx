"use client";
import { useEffect, useState } from "react";
import { btn, btnPrimary, input } from "@/components/admin/ui";
import { errList, seoApi, type BulkResult, type Revalidated, type SeoMeta } from "@/lib/seo-admin";
import { Problems } from "./parts";

export type Selection =
  | { mode: "ids"; ids: number[] }
  | { mode: "all"; filters: Record<string, string>; exclude: number[] };

const ACTIONS = [
  { id: "apply_template", label: "Apply a template", parts: true },
  { id: "restore_default", label: "Revert to the default template", parts: true },
  { id: "enable_override", label: "Turn custom text on", parts: true },
  { id: "disable_override", label: "Turn custom text off", parts: true },
  { id: "noindex_on", label: "Hide from Google (noindex)", parts: false },
  { id: "noindex_off", label: "Show to Google again", parts: false },
] as const;

/**
 * Bulk update of the selected schools. Always a two-step flow: "Preview" runs the backend in dry-run mode and reports exactly what
 * would change; "Apply" is only enabled for that same configuration, and needs a tick when custom text would be replaced.
 */
export default function BulkPanel({
  meta,
  selection,
  count,
  onDone,
  onClear,
}: Readonly<{
  meta: SeoMeta;
  selection: Selection;
  count: number;
  onDone: (message: string, revalidated: Revalidated) => void;
  onClear: () => void;
}>) {
  const [action, setAction] = useState<(typeof ACTIONS)[number]["id"]>("restore_default");
  const [parts, setParts] = useState<"both" | "title" | "description">("both");
  const [templateId, setTemplateId] = useState<number | "">(meta.templates[0]?.id ?? "");
  const [confirm, setConfirm] = useState(false);
  const [result, setResult] = useState<BulkResult | null>(null);
  const [busy, setBusy] = useState<"preview" | "apply" | null>(null);
  const [problems, setProblems] = useState<string[]>([]);

  const def = ACTIONS.find((a) => a.id === action);
  const config = JSON.stringify([action, parts, templateId, selection]);
  // Any change to what would be applied invalidates the preview.
  useEffect(() => {
    setResult(null);
    setConfirm(false);
    setProblems([]);
  }, [config]);

  const body = (dryRun: boolean, confirmReplace: boolean) => ({
    action,
    selection,
    options: { parts, ...(action === "apply_template" ? { template_id: templateId } : {}) },
    dryRun,
    confirmReplace,
  });
  const needsConfirm = !!result && (result.conflicts > 0 || result.mass_noindex);

  async function run(dryRun: boolean, confirmReplace = confirm) {
    setBusy(dryRun ? "preview" : "apply");
    setProblems([]);
    try {
      const res = await seoApi.bulk(body(dryRun, confirmReplace));
      if (dryRun) setResult(res.data);
      else {
        const r = res.data;
        onDone(`Updated ${r.updated} school${r.updated === 1 ? "" : "s"}${r.skipped ? `, skipped ${r.skipped}` : ""}${r.failed ? `, ${r.failed} failed` : ""}.`, res.revalidated ?? null);
        setResult(null);
      }
    } catch (e) {
      setProblems(errList(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="rounded-xl border border-(--ad-primary)/30 bg-(--ad-primary-soft) p-4" aria-label="Bulk update">
      <div className="flex flex-wrap items-end gap-3">
        <p className="mr-2 text-sm font-semibold text-(--ad-ink)">{count} selected</p>
        <label className="text-xs font-semibold text-(--ad-muted)">
          Action
          <select className={`${input} mt-1 w-56`} value={action} onChange={(e) => setAction(e.target.value as typeof action)}>
            {ACTIONS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
        </label>
        {def?.parts && (
          <label className="text-xs font-semibold text-(--ad-muted)">
            Applies to
            <select className={`${input} mt-1 w-40`} value={parts} onChange={(e) => setParts(e.target.value as typeof parts)}>
              <option value="both">Title + description</option>
              <option value="title">Title only</option>
              <option value="description">Description only</option>
            </select>
          </label>
        )}
        {action === "apply_template" && (
          <label className="text-xs font-semibold text-(--ad-muted)">
            Template
            <select className={`${input} mt-1 w-56`} value={templateId} onChange={(e) => setTemplateId(Number(e.target.value))}>
              {meta.templates.length === 0 && <option value="">No templates yet</option>}
              {meta.templates.map((t) => <option key={t.id} value={t.id}>{t.name}{t.isDefault ? " (default)" : ""}</option>)}
            </select>
          </label>
        )}
        <button type="button" className={btn} disabled={busy !== null || (action === "apply_template" && templateId === "")} onClick={() => run(true)}>
          {busy === "preview" ? "Checking…" : "Preview changes"}
        </button>
        <button type="button" className={btn} onClick={onClear}>Clear selection</button>
      </div>

      {problems.length > 0 && <Problems items={problems} />}

      {result && (
        <div className="mt-3 space-y-2 rounded-lg bg-white p-3 text-sm" role="status">
          <p>
            <strong>{result.will_update}</strong> will change · <strong>{result.skipped}</strong> skipped · <strong>{result.failed}</strong> would fail
            {result.duplicate_titles > 0 && ` · ${result.duplicate_titles} duplicate titles`}
          </p>
          {result.reasons.length > 0 && (
            <ul className="list-disc pl-5 text-xs text-(--ad-muted)">
              {result.reasons.map((r) => <li key={r.reason}>{r.count} × {r.reason}</li>)}
            </ul>
          )}
          {needsConfirm && (
            <label className="flex items-start gap-2 text-sm text-amber-800">
              <input type="checkbox" className="mt-1" checked={confirm} onChange={(e) => { setConfirm(e.target.checked); void run(true, e.target.checked) }} />
              {result.mass_noindex
                ? `I understand this hides ${result.total} schools from Google.`
                : `Replace the custom text on ${result.conflicts} school${result.conflicts === 1 ? "" : "s"} that have it.`}
            </label>
          )}
          <button type="button" className={btnPrimary} disabled={busy !== null || result.will_update === 0 || (needsConfirm && !confirm)} onClick={() => run(false)}>
            {busy === "apply" ? "Applying…" : `Apply to ${result.will_update} school${result.will_update === 1 ? "" : "s"}`}
          </button>
        </div>
      )}
    </section>
  );
}

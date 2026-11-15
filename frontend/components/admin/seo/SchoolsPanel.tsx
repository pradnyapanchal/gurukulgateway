"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { btn, Card, input, Pagination, State, Table } from "@/components/admin/ui";
import { errMessage, seoApi, type Revalidated, type SeoFilters, type SeoMeta, type SeoRow } from "@/lib/seo-admin";
import BulkPanel, { type Selection } from "./BulkPanel";
import { useDebounced } from "./parts";
import SchoolSeoEditor from "./SchoolSeoEditor";

const TYPE_TABS = [["", "All types"], ["Boarding School", "Boarding"], ["Day School", "Day"], ["Play School", "Play"]] as const;

/**
 * School list with filters, per-school editing and bulk selection.
 * Every request is numbered; an answer that arrives after a newer request was sent is dropped, so fast typing or filter
 * changes can never show stale rows. `refreshKey` changes when templates were saved, which re-reads the list.
 */
export default function SchoolsPanel({
  meta,
  refreshKey,
  onToast,
}: Readonly<{ meta: SeoMeta; refreshKey: number; onToast: (m: string, r: Revalidated) => void }>) {
  const [f, setF] = useState<SeoFilters>({ q: "", state: "", type: "", override: "", page: 1 });
  const dq = useDebounced(f.q, 300);
  const [rows, setRows] = useState<SeoRow[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<SeoRow | null>(null);
  // Selection: explicit ids, or "everything matching the filters" minus the ones unticked.
  const [ids, setIds] = useState<Set<number>>(new Set());
  const [allMatching, setAllMatching] = useState(false);
  const [excluded, setExcluded] = useState<Set<number>>(new Set());
  const seq = useRef(0);

  const load = useCallback(() => {
    const mine = ++seq.current;
    setLoading(true);
    seoApi
      .schools({ ...f, q: dq })
      .then((r) => {
        if (mine !== seq.current) return;
        setRows(r.data);
        setTotal(r.meta?.total ?? r.data.length);
        setPages(r.meta?.pages ?? 1);
        setError(null);
      })
      .catch((e: unknown) => {
        if (mine === seq.current) setError(errMessage(e));
      })
      .finally(() => {
        if (mine === seq.current) setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dq, f.state, f.type, f.override, f.page, refreshKey]);
  useEffect(load, [load]);

  const clearSelection = () => {
    setIds(new Set());
    setAllMatching(false);
    setExcluded(new Set());
  };
  const change = (patch: Partial<SeoFilters>) => {
    setF((p) => ({ ...p, ...patch, page: patch.page ?? 1 }));
    if (!("page" in patch)) clearSelection(); // a different filter = a different list, so the old selection no longer applies
  };

  const isSelected = (id: number) => (allMatching ? !excluded.has(id) : ids.has(id));
  const toggle = (id: number) => {
    if (allMatching) setExcluded((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
    else setIds((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  };
  const pageAll = rows.length > 0 && rows.every((r) => isSelected(r.id));
  const togglePage = () => rows.forEach((r) => { if (isSelected(r.id) === pageAll) toggle(r.id); });
  const count = allMatching ? Math.max(0, total - excluded.size) : ids.size;
  const selection: Selection = allMatching
    ? { mode: "all", filters: { q: dq, state: f.state, type: f.type, override: f.override }, exclude: [...excluded] }
    : { mode: "ids", ids: [...ids] };

  const onSaved = (row: SeoRow, rv: Revalidated) => {
    setRows((rs) => rs.map((r) => (r.id === row.id ? row : r)));
    setEditing(row);
    onToast(`SEO saved for ${row.name}.`, rv);
  };

  return (
    <Card title="Schools">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by school type">
        {TYPE_TABS.map(([value, label]) => (
          <button
            key={label}
            type="button"
            aria-pressed={f.type === value}
            onClick={() => change({ type: value })}
            className={`h-9 rounded-full border px-4 text-[0.8125rem] font-semibold transition ${
              f.type === value ? "border-(--ad-primary) bg-(--ad-primary) text-white" : "border-(--ad-line-strong) bg-white text-(--ad-ink) hover:border-(--ad-primary)"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <input className={input} placeholder="Search name, branch, city or slug" aria-label="Search schools" value={f.q} onChange={(e) => change({ q: e.target.value })} />
        <select className={input} aria-label="Filter by state" value={f.state} onChange={(e) => change({ state: e.target.value })}>
          <option value="">All states</option>
          {(meta?.states ?? []).map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className={input} aria-label="Filter by custom text" value={f.override} onChange={(e) => change({ override: e.target.value })}>
          <option value="">Template or custom</option>
          <option value="none">Template only</option>
          <option value="any">Has custom title or description</option>
          <option value="title">Custom title</option>
          <option value="description">Custom description</option>
        </select>
      </div>

      {count > 0 && (
        <div className="mt-4">
          <BulkPanel
            meta={meta}
            selection={selection}
            count={count}
            onClear={clearSelection}
            onDone={(m, rv) => { onToast(m, rv); clearSelection(); load(); }}
          />
        </div>
      )}

      <div className="mt-4">
        {!allMatching && pageAll && total > rows.length && (
          <p className="mb-2 text-sm text-(--ad-muted)">
            All {rows.length} on this page are selected.{" "}
            <button type="button" className="font-semibold text-(--ad-primary) underline" onClick={() => { setAllMatching(true); setExcluded(new Set()); }}>
              Select all {total.toLocaleString("en-IN")} matching schools
            </button>
          </p>
        )}
        <State loading={loading && rows.length === 0} error={error} empty={!loading && rows.length === 0}>
          <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"} aria-busy={loading}>
            <Table head={["Select", "School", "City / State", "Type", "Slug", "SEO title and description", "Source", "Action"]}>
              <tr>
                <td colSpan={8} className="!py-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-(--ad-muted)">
                    <input type="checkbox" checked={pageAll} onChange={togglePage} aria-label="Select all schools on this page" /> Select this page
                  </label>
                </td>
              </tr>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><input type="checkbox" checked={isSelected(r.id)} onChange={() => toggle(r.id)} aria-label={`Select ${r.name}`} /></td>
                  <td className="min-w-40 font-medium text-(--ad-ink)">{r.name}{r.branchName && <span className="block text-xs font-normal text-(--ad-muted)">{r.branchName}</span>}</td>
                  <td className="whitespace-nowrap">{[r.city, r.state].filter(Boolean).join(", ") || "—"}</td>
                  <td className="whitespace-nowrap">{r.type}</td>
                  <td className="max-w-44 truncate font-mono text-xs text-(--ad-muted)" title={r.slug}>{r.slug}</td>
                  <td className="min-w-72 max-w-md">
                    <p className="line-clamp-1 font-medium text-[#1a0dab]">{r.title}</p>
                    <p className="line-clamp-2 text-xs text-(--ad-muted)">{r.description}</p>
                  </td>
                  <td className="whitespace-nowrap text-xs">
                    <span className={`rounded-full px-2 py-0.5 font-semibold ${r.titleOverrideEnabled || r.descriptionOverrideEnabled ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                      {r.titleOverrideEnabled && r.descriptionOverrideEnabled ? "Custom" : r.titleOverrideEnabled ? "Custom title" : r.descriptionOverrideEnabled ? "Custom description" : "Template"}
                    </span>
                    {r.noindex && <span className="ml-1 rounded-full bg-rose-50 px-2 py-0.5 font-semibold text-rose-700">noindex</span>}
                  </td>
                  <td><button type="button" className={btn} onClick={() => setEditing(r)}>Edit</button></td>
                </tr>
              ))}
            </Table>
          </div>
          <Pagination page={f.page} pages={pages} total={total} noun="schools" onPage={(p) => change({ page: p })} />
        </State>
      </div>

      {editing && <SchoolSeoEditor key={editing.id} initial={editing} meta={meta} onClose={() => setEditing(null)} onSaved={onSaved} />}
    </Card>
  );
}

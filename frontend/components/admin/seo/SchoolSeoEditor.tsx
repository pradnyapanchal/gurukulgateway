"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { btn, btnDanger, btnPrimary, input, textarea } from "@/components/admin/ui";
import {
  errList,
  isConflict,
  renderTemplate,
  seoApi,
  validateOverride,
  type Revalidated,
  type SeoMeta,
  type SeoRow,
} from "@/lib/seo-admin";
import {
  CharCounter,
  Field,
  Problems,
  SaveStatus,
  SerpPreview,
  useUnsavedGuard,
  type SaveState,
} from "./parts";

/**
 * Side panel for one school: the template result (read-only) and the school's own custom title / description, kept separate.
 * Everything typed here previews instantly; nothing is called "saved" until the backend answers.
 */
export default function SchoolSeoEditor({
  initial,
  meta,
  onClose,
  onSaved,
}: Readonly<{
  initial: SeoRow;
  meta: SeoMeta;
  onClose: () => void;
  onSaved: (row: SeoRow, revalidated: Revalidated) => void;
}>) {
  const known = useMemo(() => meta.variables.map((v) => v.name), [meta.variables]);
  const { limits } = meta;
  const [row, setRow] = useState(initial); // the last version the backend confirmed
  const [tOn, setTOn] = useState(row.titleOverrideEnabled);
  const [tText, setTText] = useState(row.titleOverride);
  const [dOn, setDOn] = useState(row.descriptionOverrideEnabled);
  const [dText, setDText] = useState(row.descriptionOverride);
  const [noindex, setNoindex] = useState(row.noindex);
  const [state, setState] = useState<SaveState>("idle");
  const [problems, setProblems] = useState<string[]>([]);
  const [conflict, setConflict] = useState(false);
  const [revalidated, setRevalidated] = useState<Revalidated>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const dirty =
    tOn !== row.titleOverrideEnabled || tText !== row.titleOverride ||
    dOn !== row.descriptionOverrideEnabled || dText !== row.descriptionOverride || noindex !== row.noindex;
  useUnsavedGuard(dirty);

  const load = (r: SeoRow) => {
    setRow(r);
    setTOn(r.titleOverrideEnabled);
    setTText(r.titleOverride);
    setDOn(r.descriptionOverrideEnabled);
    setDText(r.descriptionOverride);
    setNoindex(r.noindex);
  };
  const requestClose = () => {
    if (dirty && !window.confirm("You have unsaved changes. Close without saving?")) return;
    onClose();
  };
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && requestClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty]);

  // ---- instant preview
  const tpl = {
    title: renderTemplate(row.titleTemplate, row.variables, meta.fallbacks, known),
    desc: renderTemplate(row.descriptionTemplate, row.variables, meta.fallbacks, known),
  };
  const title = tOn && tText.trim() ? tText.trim() : tpl.title.text;
  const description = dOn && dText.trim() ? dText.trim() : tpl.desc.text;
  const tErr = validateOverride("title", tOn, tText, limits.titleMax);
  const dErr = validateOverride("description", dOn, dText, limits.descMax);
  const lenErr = [
    ...(!title ? ["The title would be empty."] : title.length > limits.titleMax ? [`The title is ${title.length} characters (maximum ${limits.titleMax}).`] : []),
    ...(!description ? ["The description would be empty."] : description.length > limits.descMax ? [`The description is ${description.length} characters (maximum ${limits.descMax}).`] : []),
  ];
  const blocking = [...tErr, ...dErr, ...lenErr];
  const missing = [...new Set([...tpl.title.missing, ...tpl.desc.missing])];

  async function save() {
    setState("saving");
    setProblems([]);
    try {
      const res = await seoApi.saveSchool(row.id, {
        title_override_enabled: tOn, title_override: tText.trim(),
        description_override_enabled: dOn, description_override: dText.trim(),
        noindex, version: row.version,
      });
      load(res.data);
      setRevalidated(res.revalidated ?? null);
      setSavedAt(new Date());
      setState("saved");
      setConflict(false);
      onSaved(res.data, res.revalidated ?? null);
    } catch (e) {
      setProblems(errList(e));
      setConflict(isConflict(e));
      setState("error");
    }
  }
  async function reset() {
    if (!window.confirm("Switch this school back to the default templates? Its custom text stays stored but is turned off.")) return;
    setState("saving");
    setProblems([]);
    try {
      const res = await seoApi.resetSchool(row.id);
      load(res.data);
      setRevalidated(res.revalidated ?? null);
      setSavedAt(new Date());
      setState("saved");
      onSaved(res.data, res.revalidated ?? null);
    } catch (e) {
      setProblems(errList(e));
      setState("error");
    }
  }
  async function reloadLatest() {
    try {
      const res = await seoApi.schools({ q: row.slug, state: "", type: "", override: "", page: 1 }, 5);
      const fresh = res.data.find((r) => r.id === row.id);
      if (fresh) load(fresh);
      setConflict(false);
      setProblems([]);
      setState("idle");
    } catch (e) {
      setProblems(errList(e));
    }
  }

  const shown: SaveState = dirty && state !== "saving" ? "dirty" : state;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0f1b3d]/40" onMouseDown={(e) => e.target === e.currentTarget && requestClose()}>
      <aside role="dialog" aria-modal="true" aria-label={`SEO for ${row.name}`} className="flex h-full w-full max-w-2xl flex-col bg-(--ad-card) shadow-2xl">
        <header className="flex items-start justify-between gap-3 border-b border-(--ad-line) p-4 sm:p-5">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-(--ad-ink)">{row.name}{row.branchName ? ` (${row.branchName})` : ""}</h2>
            <p className="mt-0.5 text-xs text-(--ad-muted)">
              {[row.city, row.state].filter(Boolean).join(", ") || "No location"} · {row.type} · <span className="font-mono">/schools/{row.slug}</span>
            </p>
          </div>
          <button ref={closeRef} type="button" className={btn} onClick={requestClose} aria-label="Close">Close</button>
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-5">
          <SerpPreview title={title} url={row.url} description={description} titleLimit={limits.titleMax} descLimit={limits.descMax} />

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-(--ad-ink)">Title</h3>
            <div className="rounded-lg bg-slate-50 p-3 text-sm">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-(--ad-muted)">Template default</p>
              <p className="mt-1 text-(--ad-ink)">{tpl.title.text || "(empty)"}</p>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-(--ad-ink)">
              <input type="checkbox" checked={tOn} onChange={(e) => setTOn(e.target.checked)} /> Use a custom title for this school
            </label>
            <Field label="Custom SEO title" htmlFor="seo-school-title" right={<CharCounter value={title} warn={limits.titleWarn} max={limits.titleMax} label="Title" />} hint="Shown exactly as typed. Variables like {city} are not replaced here; use a template for that.">
              <input id="seo-school-title" className={input} value={tText} disabled={!tOn} onChange={(e) => setTText(e.target.value)} maxLength={limits.titleMax + 40} />
            </Field>
            <Problems items={tErr} />
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-(--ad-ink)">Meta description</h3>
            <div className="rounded-lg bg-slate-50 p-3 text-sm">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-(--ad-muted)">Template default</p>
              <p className="mt-1 leading-relaxed text-(--ad-ink)">{tpl.desc.text || "(empty)"}</p>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-(--ad-ink)">
              <input type="checkbox" checked={dOn} onChange={(e) => setDOn(e.target.checked)} /> Use a custom description for this school
            </label>
            <Field label="Custom SEO description" htmlFor="seo-school-desc" right={<CharCounter value={description} warn={limits.descWarn} max={limits.descMax} label="Description" />}>
              <textarea id="seo-school-desc" className={textarea} rows={4} value={dText} disabled={!dOn} onChange={(e) => setDText(e.target.value)} />
            </Field>
            <Problems items={dErr} />
            <div className="rounded-lg border border-(--ad-line) p-3">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-(--ad-muted)">Description that will be published in the page head</p>
              <p className="mt-1 text-sm leading-relaxed text-(--ad-ink)">{description || <span className="text-slate-400">(empty)</span>}</p>
            </div>
          </section>

          <section>
            <label className="flex items-center gap-2 text-sm font-medium text-(--ad-ink)">
              <input type="checkbox" checked={noindex} onChange={(e) => setNoindex(e.target.checked)} /> Hide this school page from Google (noindex, removed from the sitemap)
            </label>
          </section>

          {missing.length > 0 && (
            <Problems tone="warn" items={[`This school has no ${missing.map((m) => `{${m}}`).join(", ")}; those parts are left out of the template text.`]} />
          )}
          <Problems items={lenErr} />
          {problems.length > 0 && <Problems items={problems} />}
          {conflict && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              This school was changed elsewhere. <button type="button" className={btn} onClick={reloadLatest}>Load latest</button>
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center gap-2 border-t border-(--ad-line) p-4 sm:px-5">
          <button type="button" className={btnPrimary} disabled={!dirty || blocking.length > 0 || state === "saving"} onClick={save}>
            {state === "saving" ? "Saving…" : "Save"}
          </button>
          <button type="button" className={btn} disabled={!dirty || state === "saving"} onClick={() => { load(row); setProblems([]); setConflict(false); setState("idle"); }}>
            Cancel changes
          </button>
          <button type="button" className={btnDanger} disabled={state === "saving" || (!row.titleOverrideEnabled && !row.descriptionOverrideEnabled && !dirty)} onClick={reset}>
            Revert to template defaults
          </button>
          <span className="ml-auto"><SaveStatus state={shown} revalidated={revalidated} savedAt={savedAt} /></span>
        </footer>
      </aside>
    </div>
  );
}

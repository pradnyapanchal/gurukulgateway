"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { btn, btnPrimary, Card, input, textarea } from "@/components/admin/ui";
import {
  errList,
  isConflict,
  lengthLevel,
  renderTemplate,
  seoApi,
  validateTemplate,
  type DefaultTemplate,
  type PreviewResult,
  type Revalidated,
  type SeoMeta,
  type SeoRow,
} from "@/lib/seo-admin";
import {
  CharCounter,
  Field,
  insertAtCaret,
  Problems,
  SaveStatus,
  SerpPreview,
  useDebounced,
  useUnsavedGuard,
  VariableChips,
  type SaveState,
} from "./parts";

/** Searchable "preview with this school" picker. Requests are sequenced so a slow older answer can never replace a newer one. */
function SchoolPicker({
  value,
  onPick,
}: Readonly<{ value: SeoRow | null; onPick: (s: SeoRow) => void }>) {
  const [q, setQ] = useState("");
  const dq = useDebounced(q, 300);
  const [rows, setRows] = useState<SeoRow[]>([]);
  const seq = useRef(0);
  useEffect(() => {
    const mine = ++seq.current;
    seoApi
      .schools({ q: dq, state: "", type: "", override: "", page: 1 }, 15)
      .then((r) => {
        if (mine !== seq.current) return; // an older request finished late: ignore it
        setRows(r.data);
        if (!value && r.data[0]) onPick(r.data[0]);
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dq]);
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <input
        className={input}
        placeholder="Search a school to preview with"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Search schools for the preview"
      />
      <select
        className={input}
        aria-label="School used for the preview"
        value={value?.id ?? ""}
        onChange={(e) => {
          const s = rows.find((r) => String(r.id) === e.target.value);
          if (s) onPick(s);
        }}
      >
        {value && !rows.some((r) => r.id === value.id) && (
          <option value={value.id}>{value.name}</option>
        )}
        {rows.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
            {r.branchName ? ` (${r.branchName})` : ""} · {r.city || "no city"}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function DefaultTemplateCard({
  meta,
  onSaved,
  reloadMeta,
}: Readonly<{ meta: SeoMeta; onSaved: () => void; reloadMeta: () => void }>) {
  const known = useMemo(() => meta.variables.map((v) => v.name), [meta.variables]);
  const { limits } = meta;
  const [saved, setSaved] = useState<DefaultTemplate>(meta.defaultTemplate);
  const [title, setTitle] = useState(saved.titleTemplate);
  const [desc, setDesc] = useState(saved.descriptionTemplate);
  const [school, setSchool] = useState<SeoRow | null>(null);
  const [state, setState] = useState<SaveState>("idle");
  const [problems, setProblems] = useState<string[]>([]);
  const [conflict, setConflict] = useState(false);
  const [revalidated, setRevalidated] = useState<Revalidated>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const descRef = useRef<HTMLTextAreaElement>(null);
  const lastField = useRef<"title" | "desc">("title");

  const dirty = title !== saved.titleTemplate || desc !== saved.descriptionTemplate;
  useUnsavedGuard(dirty);
  // A newer saved version arrived from the server (after "Reload latest", or a save elsewhere): adopt it unless the admin is mid-edit.
  const forceReload = useRef(false);
  useEffect(() => {
    const incoming = meta.defaultTemplate;
    if (incoming.version === saved.version || (dirty && !forceReload.current)) return;
    forceReload.current = false;
    setSaved(incoming);
    setTitle(incoming.titleTemplate);
    setDesc(incoming.descriptionTemplate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta.defaultTemplate.version]);
  // Typing after a save/error flips the status back to "unsaved" (and clears when the text matches the saved version again).
  useEffect(() => {
    setState((s) => (s === "saving" ? s : dirty ? "dirty" : s === "dirty" ? "idle" : s));
  }, [dirty]);

  // ---- instant preview: rendered in the browser on every keystroke
  const titleErrs = validateTemplate(title, "Title template", known, limits.templateMax);
  const descErrs = validateTemplate(desc, "Description template", known, limits.templateMax);
  const vars = school?.variables ?? {};
  const t = titleErrs.length ? { text: "", missing: [] as string[] } : renderTemplate(title, vars, meta.fallbacks, known);
  const d = descErrs.length ? { text: "", missing: [] as string[] } : renderTemplate(desc, vars, meta.fallbacks, known);
  const lengthErrs = [
    ...(t.text.length > limits.titleMax ? [`The rendered title is ${t.text.length} characters (maximum ${limits.titleMax}).`] : []),
    ...(d.text.length > limits.descMax ? [`The rendered description is ${d.text.length} characters (maximum ${limits.descMax}).`] : []),
  ];
  const missing = [...new Set([...t.missing, ...d.missing])];
  const blocking = [...titleErrs, ...descErrs, ...lengthErrs];

  // ---- authoritative check by the backend (debounced; stale answers are ignored)
  const dTitle = useDebounced(title, 450);
  const dDesc = useDebounced(desc, 450);
  const [server, setServer] = useState<PreviewResult | null>(null);
  const seq = useRef(0);
  useEffect(() => {
    if (!school) return;
    const requestId = ++seq.current;
    seoApi
      .preview({ titleTemplate: dTitle, descriptionTemplate: dDesc, schoolId: school.id, requestId })
      .then((r) => {
        if (requestId === seq.current) setServer(r.data);
      })
      .catch(() => {
        if (requestId === seq.current) setServer(null);
      });
  }, [dTitle, dDesc, school]);
  const serverOnly = (server?.errors ?? []).filter((e) => !blocking.includes(e));

  async function save() {
    setState("saving");
    setProblems([]);
    try {
      const res = await seoApi.saveDefault({ titleTemplate: title.trim(), descriptionTemplate: desc.trim(), version: saved.version });
      // Only now, after the backend confirmed, do we show "Saved" and adopt the persisted values.
      setSaved(res.data);
      setTitle(res.data.titleTemplate);
      setDesc(res.data.descriptionTemplate);
      setRevalidated(res.revalidated ?? null);
      setSavedAt(new Date());
      setState("saved");
      setConflict(false);
      onSaved();
    } catch (e) {
      setProblems(errList(e));
      setConflict(isConflict(e));
      setState("error");
    }
  }
  function cancel() {
    setTitle(saved.titleTemplate);
    setDesc(saved.descriptionTemplate);
    setProblems([]);
    setConflict(false);
    setState("idle");
  }
  function insert(name: string) {
    if (lastField.current === "desc") insertAtCaret(descRef.current, desc, name, setDesc);
    else insertAtCaret(titleRef.current, title, name, setTitle);
  }

  return (
    <Card
      title="Default SEO templates"
      action={<SaveStatus state={dirty && state !== "saving" ? "dirty" : state} revalidated={revalidated} savedAt={savedAt} />}
    >
      <p className="mb-4 text-sm text-(--ad-muted)">
        Used for every school that has no custom title or description of its own. Variables are replaced with each school&apos;s data.
        {saved.isBuiltin && " (Nothing saved yet: the built-in wording is shown.)"}
      </p>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-4">
          <Field label="Variables" hint="Click to insert at the cursor of the field you last used.">
            <VariableChips variables={meta.variables} onInsert={insert} />
          </Field>
          <Field label="SEO title template" htmlFor="seo-default-title" right={<CharCounter value={t.text} warn={limits.titleWarn} max={limits.titleMax} label="Rendered title" />}>
            <input
              id="seo-default-title"
              ref={titleRef}
              className={input}
              value={title}
              onFocus={() => (lastField.current = "title")}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={limits.templateMax}
              aria-invalid={titleErrs.length > 0}
            />
            <Problems items={titleErrs} />
          </Field>
          <Field label="SEO meta description template" htmlFor="seo-default-desc" right={<CharCounter value={d.text} warn={limits.descWarn} max={limits.descMax} label="Rendered description" />}>
            <textarea
              id="seo-default-desc"
              ref={descRef}
              className={textarea}
              rows={4}
              value={desc}
              onFocus={() => (lastField.current = "desc")}
              onChange={(e) => setDesc(e.target.value)}
              maxLength={limits.templateMax}
              aria-invalid={descErrs.length > 0}
            />
            <Problems items={descErrs} />
          </Field>
        </div>

        <div className="space-y-4">
          <Field label="Preview with school">
            <SchoolPicker value={school} onPick={setSchool} />
          </Field>
          <SerpPreview title={t.text} url={school?.url ?? ""} description={d.text} titleLimit={limits.titleMax} descLimit={limits.descMax} />
          <div className="rounded-xl border border-(--ad-line) bg-slate-50 p-3">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-(--ad-muted)">SEO description (what Google reads)</p>
            <p className="mt-1 text-sm leading-relaxed text-(--ad-ink)" data-testid="rendered-description">
              {d.text || <span className="text-slate-400">The rendered description appears here.</span>}
            </p>
          </div>
          {missing.length > 0 && (
            <Problems tone="warn" items={[`${school?.name ?? "This school"} has no ${missing.map((m) => `{${m}}`).join(", ")}; those parts are left out of the text automatically.`]} />
          )}
          <Problems items={lengthErrs} />
          <Problems items={serverOnly} />
          {server && serverOnly.length === 0 && blocking.length === 0 && (
            <p className="text-xs text-emerald-700">Checked by the server: valid.</p>
          )}
          <Problems tone="warn" items={server?.warnings ?? []} />
        </div>
      </div>

      {problems.length > 0 && <Problems items={problems} />}
      {conflict && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Reload to get the latest saved version (your unsaved text will be replaced).
          <button
            type="button"
            className={btn}
            onClick={() => {
              forceReload.current = true;
              reloadMeta();
              setConflict(false);
              setState("idle");
            }}
          >
            Reload latest
          </button>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-(--ad-line) pt-4">
        <button
          type="button"
          className={btnPrimary}
          disabled={!dirty || blocking.length > 0 || serverOnly.length > 0 || state === "saving"}
          onClick={save}
        >
          {state === "saving" ? "Saving…" : "Save default templates"}
        </button>
        <button type="button" className={btn} disabled={!dirty || state === "saving"} onClick={cancel}>
          Cancel
        </button>
        <span className="text-xs text-(--ad-muted)">
          Rendered title {lengthLevel(t.text.length, limits.titleWarn, limits.titleMax) === "ok" ? "length is good" : "is long"} · saving updates every school that uses the default.
        </span>
      </div>
    </Card>
  );
}

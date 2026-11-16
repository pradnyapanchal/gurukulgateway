"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import WatermarkControls, {
  DEFAULT_WATERMARK,
  type WatermarkOptions,
} from "@/components/admin/WatermarkControls";
import {
  Badge,
  btn,
  btnPrimary,
  Card,
  PageHeader,
} from "@/components/admin/ui";
import { api } from "@/lib/admin-api";

type Summary = Record<string, unknown> & {
  index: number;
  name: string;
  city?: string;
  result?: string;
  error?: string;
  photos?: number;
  exists?: { id: number; slug: string; name: string } | null;
  warnings?: string[];
};
type Res = { data: Summary[]; skipped?: string[] };

const SAMPLE_CSV = `name,type,gender,city,state,area,classes,boards,feeMin,feeMax,phone,email,website,cover,logo,gallery,description
"Delhi Public School","Day School","Co-ed","Nashik","Maharashtra","Gangapur Road","Nursery - 12","CBSE",65000,120000,"9876543210","info@dpsnashik.example","https://dpsnashik.example","https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=1200","https://images.unsplash.com/photo-1599305445671-ac291c95aaa9?w=300","https://images.unsplash.com/photo-1509062522246-3755977927d7?w=1000;https://images.unsplash.com/photo-1577896851231-70ef18881754?w=1000","Premier CBSE school with modern campus and holistic education."
`;

/** Import schools from JSON, CSV, Excel, ZIP or photos with photo links support and watermark stamping. */
export default function Import() {
  const [files, setFiles] = useState<File[]>([]);
  const [rows, setRows] = useState<Summary[] | null>(null);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [pick, setPick] = useState<Set<number>>(new Set());
  const [status, setStatus] = useState("approved");
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<Summary[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  // Watermark options for uploaded photo files matching Mockup 4
  const [wm, setWm] = useState<WatermarkOptions>(DEFAULT_WATERMARK);

  useEffect(() => {
    let cancelled = false;
    api<{ data: WatermarkOptions }>("/watermark/config")
      .then((res) => {
        if (!cancelled && res?.data) {
          setWm((prev) => ({
            ...prev,
            ...res.data,
            enabled: prev.enabled,
          }));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  function downloadSampleCsv() {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "gurukul_school_import_template_with_photos.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const body = (mode: "preview" | "commit") => {
    const f = new FormData();
    files.forEach((x) => f.append("files", x));
    f.append("mode", mode);
    if (wm.enabled) {
      f.append("watermark", JSON.stringify(wm));
    }
    if (mode === "commit") {
      f.append("status", status);
      f.append("select", JSON.stringify([...pick]));
    }
    return f;
  };

  async function preview() {
    setBusy(true);
    setErr(null);
    setResults(null);
    try {
      const r = await api<Res>("/super-admin/import", "POST", body("preview"));
      setRows(r.data);
      setSkipped(r.skipped ?? []);
      setPick(new Set(r.data.map((x) => x.index)));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
      setRows(null);
    } finally {
      setBusy(false);
    }
  }

  async function commit() {
    if (pick.size === 0) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await api<Res>("/super-admin/import", "POST", body("commit"));
      setResults(r.data);
      setRows(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  const drop = (e: DragEvent) => {
    e.preventDefault();
    setFiles([...files, ...Array.from(e.dataTransfer.files)]);
    setRows(null);
    setResults(null);
  };

  const toggle = (i: number) => {
    const n = new Set(pick);
    if (n.has(i)) n.delete(i);
    else n.add(i);
    setPick(n);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="Import schools from file"
          subtitle="Upload one or many files: .json, .csv, .xlsx, .zip or photos. Nothing is saved until you press Import."
        />
        <button
          type="button"
          onClick={downloadSampleCsv}
          className={`${btn} shrink-0 bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200 font-medium`}
        >
          📥 Download Sample CSV (with Photo Links)
        </button>
      </div>

      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-900 space-y-1.5">
        <div className="font-semibold text-blue-950 flex items-center gap-1.5">
          <span>💡 Photo Links Supported in CSV / Excel / JSON:</span>
        </div>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>cover</strong>: Direct public URL for the school cover / hero banner image (e.g. <code>https://.../cover.jpg</code>).
          </li>
          <li>
            <strong>logo</strong>: Direct public URL for the school logo (e.g. <code>https://.../logo.png</code>).
          </li>
          <li>
            <strong>gallery</strong> or <strong>photos</strong>: Multiple photo URLs separated by semicolons <code>;</code> or commas (e.g. <code>https://.../photo1.jpg;https://.../photo2.jpg</code>).
          </li>
          <li>Image links are automatically validated, stored, and attached to the school gallery.</li>
        </ul>
      </div>

      <Card title="1. Choose files">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={drop}
          className="grid min-h-28 place-items-center rounded-xl border-2 border-dashed border-(--ad-line-strong) p-6 text-center text-sm text-(--ad-muted)"
        >
          <div>
            <p>Drop files here, or</p>
            <button
              className={`${btn} mt-2`}
              onClick={() => input.current?.click()}
            >
              Browse files
            </button>
            <input
              ref={input}
              type="file"
              multiple
              hidden
              accept=".json,.csv,.xlsx,.xls,.zip,.jpg,.jpeg,.png,.webp"
              onChange={(e) => {
                setFiles([...files, ...Array.from(e.target.files ?? [])]);
                setRows(null);
                setResults(null);
                e.target.value = "";
              }}
            />
          </div>
        </div>
        {files.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm">
            {files.map((f, i) => (
              <li
                key={`${f.name}-${i}`}
                className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5"
              >
                <span className="truncate">
                  {f.name}{" "}
                  <span className="text-(--ad-muted)">
                    {(f.size / 1024).toFixed(0)} KB
                  </span>
                </span>
                <button
                  className="text-rose-600"
                  onClick={() => setFiles(files.filter((_, j) => j !== i))}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* Watermark settings matching Mockup 4 */}
        <div className="mt-5 border-t border-slate-200 pt-4">
          <WatermarkControls value={wm} onChange={setWm} showCheckbox={true} />
          <p className="mt-2 text-xs text-slate-500">
            Photos added by link (URL) are not downloaded, so they are not stamped; use Schools &rarr; action &rarr; Add watermark to ALL photos for those.
          </p>
        </div>

        <div className="mt-5">
          <button
            className={btnPrimary}
            disabled={busy || files.length === 0}
            onClick={preview}
          >
            {busy && !rows ? "Reading files..." : "Preview"}
          </button>
          <span className="ml-3 text-xs text-slate-400">Max 60 MB in total.</span>
        </div>
      </Card>

      {err && (
        <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">
          {err}
        </p>
      )}

      {rows && (
        <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50/80 p-3.5 text-xs text-blue-900 flex items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm">ℹ️ Step 2:</span>
            <span>
              Previewing <strong>{rows.length}</strong> schools from your file. Click <strong>&quot;Save &amp; Import Schools&quot;</strong> on the right to commit them to the database.
            </span>
          </div>
          <button
            className={btnPrimary}
            disabled={busy || pick.size === 0}
            onClick={commit}
          >
            {busy ? "Saving..." : `✓ Commit & Save ${pick.size} Schools →`}
          </button>
        </div>
      )}

      {rows && (
        <Card
          title={`2. Preview: ${rows.length} school${rows.length === 1 ? "" : "s"} found`}
          action={
            <div className="flex items-center gap-2">
              <select
                className="h-9 rounded-lg border border-(--ad-line-strong) px-2 text-sm font-semibold bg-white"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="approved">Publish now (Approved &amp; Live on Website)</option>
                <option value="draft">Save as draft (Hidden from website)</option>
                <option value="pending">Save as waiting for approval</option>
              </select>
              <button
                className={btnPrimary}
                disabled={busy || pick.size === 0}
                onClick={commit}
              >
                {busy
                  ? "Saving..."
                  : `✓ Save & Import ${pick.size} School${pick.size === 1 ? "" : "s"}`}
              </button>
            </div>
          }
        >
          {skipped.length > 0 && (
            <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              Skipped: {skipped.join(", ")}
            </p>
          )}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-[0.8125rem]">
              <thead>
                <tr className="border-b border-(--ad-line) text-(--ad-muted)">
                  <th className="p-2">
                    <input
                      type="checkbox"
                      checked={pick.size === rows.length}
                      onChange={() =>
                        setPick(
                          pick.size === rows.length
                            ? new Set()
                            : new Set(rows.map((x) => x.index)),
                        )
                      }
                    />
                  </th>
                  <th className="p-2">Name</th>
                  <th className="p-2">City</th>
                  <th className="p-2">Photos</th>
                  <th className="p-2">Status</th>
                  <th className="p-2">Notice</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.index}
                    className="border-b border-(--ad-line) last:border-0 hover:bg-slate-50"
                  >
                    <td className="p-2">
                      <input
                        type="checkbox"
                        checked={pick.has(r.index)}
                        onChange={() => toggle(r.index)}
                      />
                    </td>
                    <td className="p-2 font-medium">{r.name}</td>
                    <td className="p-2 text-(--ad-muted)">{r.city ?? "-"}</td>
                    <td className="p-2">{r.photos ?? 0}</td>
                    <td className="p-2">
                      {r.exists ?
                        <span className="text-amber-600">
                          Exists (#{r.exists.id})
                        </span>
                      : <span className="text-emerald-600">New</span>}
                    </td>
                    <td className="p-2 text-(--ad-muted)">
                      {r.warnings && r.warnings.length > 0 ?
                        <span className="text-amber-700">
                          {r.warnings.join("; ")}
                        </span>
                      : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {results && (
        <Card title="3. Import results">
          <ul className="space-y-1 text-sm">
            {results.map((r) => (
              <li
                key={r.index}
                className="flex items-center justify-between rounded-lg bg-slate-50 p-2"
              >
                <span>{r.name}</span>
                <Badge
                  value={
                    r.result === "created"
                      ? "approved"
                      : r.result === "updated"
                        ? "info_requested"
                        : "rejected"
                  }
                />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

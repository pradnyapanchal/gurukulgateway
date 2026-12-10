"use client";

import { useEffect, useState } from "react";
import BulkWatermarkModal from "@/components/admin/BulkWatermarkModal";
import type { WatermarkOptions } from "@/components/admin/WatermarkControls";
import {
  btn,
  btnPrimary,
  Card,
  input,
  State,
  useLoad,
} from "@/components/admin/ui";
import { api, removeSchoolImages, thumb, type PhotoRec } from "@/lib/admin-api";

const PRESET_REASONS = [
  "Low quality or blurry image",
  "Wrong school or campus",
  "Stock or copied photo from web",
  "Inappropriate or offensive content",
  "Promotional text, prices, or watermarks",
  "Duplicate photo already exists",
  "Other / Needs clarification",
] as const;

/** Photo approval queue & watermark moderation: review owner uploads and manage watermark protections. */
export default function PhotoQueue() {
  const [status, setStatus] = useState("pending");
  const [schoolFilter, setSchoolFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [presetReason, setPresetReason] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [actionBusy, setActionBusy] = useState<number | null>(null);
  const [showBulkModal, setShowBulkModal] = useState(false);

  const { data, error, loading, reload } = useLoad(
    () => api<{ data: PhotoRec[] }>(`/admin/photos?status=${status}`),
    [status],
  );

  const allPhotos = data?.data ?? [];
  const schoolNames = Array.from(new Set(allPhotos.map((p: any) => p.school || p.schoolName || "").filter(Boolean))).sort() as string[];
  const photos = allPhotos.filter((p: any) => {
    const sName = p.school || p.schoolName || "";
    if (schoolFilter && sName !== schoolFilter) return false;
    if (searchQuery.trim() && !`${sName} ${p.caption || ""} ${p.id || ""}`.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  async function decide(p: PhotoRec, decision: "approved" | "rejected") {
    setMsg(null);
    setActionBusy(p.id);
    try {
      const chosenReason = presetReason[p.id] || "";
      const extraNote = notes[p.id] || "";
      const combinedNote = [chosenReason, extraNote].filter(Boolean).join(" — ");

      await api(`/admin/photos/${p.id}/review`, "POST", {
        decision,
        note: combinedNote,
      });
      setMsg(`Photo #${p.id} ${decision}. The owner was notified.`);
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setActionBusy(null);
    }
  }

  async function approveAllForSchool(schoolId: number, schoolName: string) {
    if (!window.confirm(`Approve all pending photos for "${schoolName}"?`))
      return;
    setMsg(null);
    const pendingForSchool = photos.filter(
      (p) => p.schoolId === schoolId && p.status === "pending",
    );
    if (pendingForSchool.length === 0) return;

    try {
      for (const p of pendingForSchool) {
        await api(`/admin/photos/${p.id}/review`, "POST", {
          decision: "approved",
          note: "Approved in bulk for school campus",
        });
      }
      setMsg(`Approved ${pendingForSchool.length} photos for "${schoolName}".`);
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Bulk approval failed");
    }
  }

  // Watermark handlers
  async function applyWatermark(p: PhotoRec, opts?: Partial<WatermarkOptions>) {
    setActionBusy(p.id);
    setMsg(null);
    try {
      await api(`/admin/photos/${p.id}/watermark`, "POST", {
        style: opts?.style || "diagonal",
        text: opts?.text || "GurukulGateway",
        opacity: opts?.opacity ?? 38,
        size: opts?.size ?? 70,
        color: opts?.color || "white",
      });
      setMsg(`Watermark applied to photo #${p.id}.`);
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed to apply watermark");
    } finally {
      setActionBusy(null);
    }
  }

  async function restoreWatermark(p: PhotoRec) {
    setActionBusy(p.id);
    setMsg(null);
    try {
      await api(`/admin/photos/${p.id}/restore-original`, "POST", {});
      setMsg(`Restored clean original image for photo #${p.id}.`);
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed to restore original");
    } finally {
      setActionBusy(null);
    }
  }

  async function deletePhoto(p: PhotoRec) {
    if (!window.confirm(`Delete photo #${p.id} from "${p.school?.name || "this school"}"? This cannot be undone.`))
      return;
    setActionBusy(p.id);
    setMsg(null);
    try {
      await api(`/admin/photos/${p.id}`, "DELETE");
      if (p.schoolId) {
        await removeSchoolImages(
          p.schoolId,
          p.role === "cover" ? "image" : p.role === "logo" ? "logo" : "gallery",
          p.url,
        );
      }
      setMsg(`Deleted photo #${p.id}.`);
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed to delete photo");
    } finally {
      setActionBusy(null);
    }
  }

  async function bulkWatermark(opts: WatermarkOptions) {
    const ids = photos.map((p) => p.id);
    if (ids.length === 0) return;
    setMsg(`Applying watermark to ${ids.length} photo(s)...`);
    try {
      const res = await api<{ count: number }>("/admin/photos/bulk-watermark", "POST", {
        photoIds: ids,
        style: opts.style,
        text: opts.text,
        opacity: opts.opacity,
        size: opts.size,
        color: opts.color,
      });
      setMsg(`✓ Successfully watermarked ${res.count} photo(s).`);
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed to apply bulk watermark");
    }
  }

  // Keyboard navigation: A to approve, R to reject, N to advance
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)
      ) {
        return;
      }

      if (e.key === "n" || e.key === "N" || e.key === "ArrowRight") {
        setFocusedIndex((prev) =>
          Math.min(prev + 1, Math.max(0, photos.length - 1)),
        );
      } else if (e.key === "p" || e.key === "P" || e.key === "ArrowLeft") {
        setFocusedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === "a" || e.key === "A") {
        const current = photos[focusedIndex];
        if (current && current.status === "pending") {
          decide(current, "approved");
        }
      } else if (e.key === "r" || e.key === "R") {
        const current = photos[focusedIndex];
        if (current && current.status === "pending") {
          decide(current, "rejected");
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [photos, focusedIndex]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-navy">Photo Queue & Watermark Moderation</h1>
          <p className="text-xs text-slate-500">
            Review uploaded school photos and apply or restore watermarks without losing originals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {photos.length > 0 && (
            <button
              type="button"
              onClick={() => setShowBulkModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 active:scale-[0.98] transition cursor-pointer"
            >
              <span>💧</span>
              <span>Bulk Watermark ({photos.length})</span>
            </button>
          )}

          <input
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setFocusedIndex(0); }}
            placeholder="Search school..."
            className={`${input} w-44 text-xs`}
          />
          <select
            className={`${input} w-48 text-xs font-semibold`}
            value={schoolFilter}
            onChange={(e) => { setSchoolFilter(e.target.value); setFocusedIndex(0); }}
          >
            <option value="">All Schools ({schoolNames.length})</option>
            {schoolNames.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <select
            className={`${input} w-auto text-xs font-semibold`}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setFocusedIndex(0);
            }}
          >
            <option value="pending">Pending Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="all">All Statuses</option>
          </select>
        </div>
      </div>

      {status === "pending" && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Keyboard shortcuts:</strong>{" "}
            <kbd className="rounded border bg-white px-1.5 py-0.5 font-mono text-[11px]">
              A
            </kbd>{" "}
            Approve &middot;{" "}
            <kbd className="rounded border bg-white px-1.5 py-0.5 font-mono text-[11px]">
              R
            </kbd>{" "}
            Reject &middot;{" "}
            <kbd className="rounded border bg-white px-1.5 py-0.5 font-mono text-[11px]">
              N
            </kbd>{" "}
            /{" "}
            <kbd className="rounded border bg-white px-1.5 py-0.5 font-mono text-[11px]">
              &rarr;
            </kbd>{" "}
            Next &middot;{" "}
            <kbd className="rounded border bg-white px-1.5 py-0.5 font-mono text-[11px]">
              P
            </kbd>{" "}
            /{" "}
            <kbd className="rounded border bg-white px-1.5 py-0.5 font-mono text-[11px]">
              &larr;
            </kbd>{" "}
            Previous
          </span>
          <span className="font-semibold text-navy">
            {photos.length} {status} photo{photos.length === 1 ? "" : "s"}
          </span>
        </div>
      )}

      {msg && (
        <div
          className="rounded-xl bg-blue-50 border border-blue-200 p-3 text-xs font-semibold text-blue-900"
          role="status"
        >
          {msg}
        </div>
      )}

      <State loading={loading && !data} error={error} empty={photos.length === 0}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((p, idx) => {
            const isOver48h =
              p.status === "pending" &&
              Date.now() - new Date(p.createdAt).getTime() > 48 * 3600 * 1000;
            const isFocused = idx === focusedIndex;
            const isActing = actionBusy === p.id;

            return (
              <div
                key={p.id}
                onClick={() => setFocusedIndex(idx)}
                className={`transition rounded-2xl ${
                  isFocused ? "ring-2 ring-brand ring-offset-2" : ""
                }`}
              >
                <Card>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <div className="relative">
                    <img
                      src={thumb(p.url, 600)}
                      alt={p.caption || p.role}
                      className="h-48 w-full rounded-xl object-cover bg-slate-100"
                    />
                    {isOver48h && (
                      <span className="absolute top-2 left-2 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-xs">
                        ⏳ Over 48h SLA
                      </span>
                    )}
                    <span className="absolute top-2 right-2 rounded-full bg-slate-900/80 px-2 py-0.5 text-[10px] font-bold text-white capitalize backdrop-blur-xs">
                      {p.role}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-sm font-bold text-navy truncate">
                        {p.school?.name}
                        {p.school?.branchName ? ` (${p.school.branchName})` : ""}
                      </p>
                      {p.category && (
                        <span className="text-[10px] uppercase font-semibold text-slate-500 shrink-0">
                          {p.category}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {p.school?.city} &middot;{" "}
                      {new Date(p.createdAt).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      {p.caption ? ` &middot; "${p.caption}"` : ""}
                    </p>

                    {/* Watermark status row */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
                      {p.isWatermarked ? (
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700 border border-emerald-200">
                            ✓ Watermarked
                          </span>
                          <button
                            type="button"
                            disabled={isActing}
                            onClick={() => applyWatermark(p)}
                            className="font-medium text-blue-600 hover:underline disabled:opacity-50"
                          >
                            Re-apply
                          </button>
                          &middot;
                          <button
                            type="button"
                            disabled={isActing}
                            onClick={() => restoreWatermark(p)}
                            className="font-medium text-slate-500 hover:underline disabled:opacity-50"
                          >
                            Remove watermark
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-600 font-medium">
                            Original (clean)
                          </span>
                          <button
                            type="button"
                            disabled={isActing}
                            onClick={() => applyWatermark(p)}
                            className="font-medium text-blue-600 hover:underline disabled:opacity-50"
                          >
                            + Watermark
                          </button>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        {p.originalUrl && (
                          <a
                            href={p.originalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-blue-600 hover:underline"
                          >
                            View original &rarr;
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={isActing}
                          onClick={() => deletePhoto(p)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer disabled:opacity-50"
                        >
                          🗑 Remove Image
                        </button>
                      </div>
                    </div>
                  </div>

                  {status === "pending" && (
                    <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                      <select
                        className={`${input} text-xs py-1.5`}
                        value={presetReason[p.id] || ""}
                        onChange={(e) =>
                          setPresetReason({
                            ...presetReason,
                            [p.id]: e.target.value,
                          })
                        }
                      >
                        <option value="">
                          Preset rejection reason (optional)...
                        </option>
                        {PRESET_REASONS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>

                      <input
                        className={`${input} text-xs py-1.5`}
                        placeholder="Additional note / feedback to school owner"
                        value={notes[p.id] ?? ""}
                        onChange={(e) =>
                          setNotes({ ...notes, [p.id]: e.target.value })
                        }
                      />

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={actionBusy === p.id}
                            className={`${btnPrimary} text-xs px-3 py-1.5`}
                            onClick={() => decide(p, "approved")}
                          >
                            ✓ Approve
                          </button>
                          <button
                            type="button"
                            disabled={actionBusy === p.id}
                            className={`${btn} text-xs px-3 py-1.5 text-rose-700 hover:bg-rose-50 border-rose-200`}
                            onClick={() => decide(p, "rejected")}
                          >
                            ✕ Reject
                          </button>
                        </div>

                        {p.schoolId && p.school?.name && (
                          <button
                            type="button"
                            onClick={() =>
                              approveAllForSchool(p.schoolId, p.school!.name)
                            }
                            className="text-[11px] font-semibold text-brand hover:underline shrink-0"
                            title="Approve all other pending photos for this school campus"
                          >
                            Approve all for school &rarr;
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </Card>
              </div>
            );
          })}
        </div>
      </State>

      {/* Screen 3 Bulk Watermark Modal */}
      <BulkWatermarkModal
        open={showBulkModal}
        count={photos.length}
        itemLabel="photos"
        onCancel={() => setShowBulkModal(false)}
        onApply={bulkWatermark}
      />
    </div>
  );
}

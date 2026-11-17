"use client";

import { useEffect, useRef, useState } from "react";
import { api, fileToDataUrl, removeSchoolImages, thumb, type PhotoRec } from "@/lib/admin-api";
import { Badge, btn, btnPrimary, input, useLoad } from "./ui";
import WatermarkControls, {
  DEFAULT_WATERMARK,
  type WatermarkOptions,
} from "./WatermarkControls";

const ROLES = [
  ["logo", "Logo"],
  ["cover", "Cover photo"],
  ["gallery", "Gallery photo"],
] as const;

/** Upload, list, watermark and delete a school's photos. Owner uploads wait for admin approval; admin uploads go live at once. */
export default function PhotoManager({
  schoolId,
  base,
  onChanged,
}: Readonly<{ schoolId: number; base: "/owner" | "/admin"; onChanged?: () => void }>) {
  const { data, error, reload } = useLoad(
    () => api<{ data: PhotoRec[] }>(`${base}/schools/${schoolId}/photos`),
    [schoolId, base],
  );

  const [role, setRole] = useState<"logo" | "cover" | "gallery">("gallery");
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionId, setActionId] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  // Watermark state (defaults matching mockup: Diagonal, GurukulGateway, 38% opacity, 70% size, white)
  const [wm, setWm] = useState<WatermarkOptions>(DEFAULT_WATERMARK);
  const [savingStandard, setSavingStandard] = useState(false);
  const [savedStandard, setSavedStandard] = useState(false);

  // Synchronize with Super Admin's platform watermark configuration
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

  const savePlatformStandard = async () => {
    setSavingStandard(true);
    setMsg(null);
    try {
      await api("/admin/watermark/config", "POST", wm);
      setSavedStandard(true);
      setTimeout(() => setSavedStandard(false), 3500);
      setMsg("Watermark design saved as platform standard for all schools & owners.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed to save platform standard");
    } finally {
      setSavingStandard(false);
    }
  };

  // Multi-selection state
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  const photos = data?.data ?? [];

  async function upload(f: File | undefined) {
    if (!f) return;
    setBusy(true);
    setMsg(null);
    try {
      const dataUrl = await fileToDataUrl(f);
      await api(`${base}/schools/${schoolId}/photos`, "POST", {
        role,
        fileName: f.name,
        data: dataUrl,
        ...(caption ? { caption } : {}),
        watermark: wm.enabled ? wm : false,
      });
      setMsg(
        base === "/owner"
          ? "Uploaded. The admin will review it before it goes live."
          : "Uploaded and live.",
      );
      setCaption("");
      reload();
      onChanged?.();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (file.current) file.current.value = "";
    }
  }

  const del = async (p: PhotoRec) => {
    if (!confirm("Delete this photo and its stored copies? This cannot be undone."))
      return;
    setActionId(p.id);
    setMsg(null);
    try {
      await api(`${base}/photos/${p.id}`, "DELETE");
      if (base === "/admin") {
        await removeSchoolImages(
          schoolId,
          p.role === "cover" ? "image" : p.role === "logo" ? "logo" : "gallery",
          p.url,
        );
      }
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(p.id);
        return next;
      });
      setMsg("Photo removed.");
      reload();
      onChanged?.();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed to delete photo");
    } finally {
      setActionId(null);
    }
  };

  const bulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!confirm(`Delete ${selectedIds.size} selected photo(s) permanently?`)) return;
    setBusy(true);
    setMsg(null);
    try {
      const ids = Array.from(selectedIds);
      for (const pid of ids) {
        const p = photos.find((x) => x.id === pid);
        await api(`${base}/photos/${pid}`, "DELETE").catch(() => null);
        if (base === "/admin" && p) {
          await removeSchoolImages(
            schoolId,
            p.role === "cover" ? "image" : p.role === "logo" ? "logo" : "gallery",
            p.url,
          );
        }
      }
      setSelectedIds(new Set());
      setMsg(`Deleted ${ids.length} selected photo(s).`);
      reload();
      onChanged?.();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Bulk delete failed");
    } finally {
      setBusy(false);
    }
  };

  const deleteAllForSchool = async () => {
    if (!confirm("Remove all photos and cover/logo images for this school? This cannot be undone."))
      return;
    setBusy(true);
    setMsg(null);
    try {
      if (base === "/admin") {
        await removeSchoolImages(schoolId, "all");
      } else {
        for (const p of photos) {
          await api(`${base}/photos/${p.id}`, "DELETE").catch(() => null);
        }
      }
      setSelectedIds(new Set());
      setMsg("Removed all school images and photos.");
      reload();
      onChanged?.();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed to remove all photos");
    } finally {
      setBusy(false);
    }
  };

  const applyWatermark = async (p: PhotoRec) => {
    setActionId(p.id);
    setMsg(null);
    try {
      await api(`${base}/photos/${p.id}/watermark`, "POST", {
        style: wm.style,
        text: wm.text,
        opacity: wm.opacity,
        size: wm.size,
        color: wm.color,
      });
      setMsg(`Watermark applied to photo #${p.id}.`);
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed to apply watermark");
    } finally {
      setActionId(null);
    }
  };

  const restoreOriginal = async (p: PhotoRec) => {
    setActionId(p.id);
    setMsg(null);
    try {
      await api(`${base}/photos/${p.id}/restore-original`, "POST", {});
      setMsg(`Restored original untouched photo for #${p.id}.`);
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed to restore original");
    } finally {
      setActionId(null);
    }
  };

  // Bulk actions
  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === photos.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(photos.map((p) => p.id)));
    }
  };

  const bulkApplyWatermark = async () => {
    if (selectedIds.size === 0) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await api<{ count: number }>(
        `${base}/photos/bulk-watermark`,
        "POST",
        {
          photoIds: Array.from(selectedIds),
          style: wm.style,
          text: wm.text,
          opacity: wm.opacity,
          size: wm.size,
          color: wm.color,
        },
      );
      setMsg(`Watermarked ${res.count} selected photo(s).`);
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Bulk watermark failed");
    } finally {
      setBusy(false);
    }
  };

  const bulkRestore = async () => {
    if (selectedIds.size === 0) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await api<{ count: number }>(
        `${base}/photos/bulk-restore-original`,
        "POST",
        {
          photoIds: Array.from(selectedIds),
        },
      );
      setMsg(`Restored original for ${res.count} photo(s).`);
      reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Bulk restore failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Watermark settings component matching mockups & synchronized across panels */}
      <WatermarkControls
        value={wm}
        onChange={setWm}
        showCheckbox={true}
        isOwner={base === "/owner"}
        canSaveStandard={base === "/admin"}
        onSaveStandard={savePlatformStandard}
        savingStandard={savingStandard}
        savedStandard={savedStandard}
      />

      {/* 2. Photo upload row */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
        <label className="text-sm font-medium text-slate-700">
          Type
          <select
            className={`${input} mt-1 w-auto bg-white`}
            value={role}
            onChange={(e) => setRole(e.target.value as typeof role)}
          >
            {ROLES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-48 flex-1 text-sm font-medium text-slate-700">
          Caption
          <input
            className={`${input} mt-1 bg-white`}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="e.g. Science Laboratory or Main Campus Building"
          />
        </label>
        <input
          ref={file}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => upload(e.target.files?.[0])}
        />
        <button
          className={`${btnPrimary} shrink-0`}
          disabled={busy}
          onClick={() => file.current?.click()}
        >
          {busy ? "Uploading…" : "Choose photo"}
        </button>
      </div>

      {msg && (
        <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800 border border-blue-200">
          {msg}
        </div>
      )}
      {error && (
        <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 border border-rose-200">
          {error}
        </div>
      )}

      {/* 3. Bulk actions bar matching mockup 5 */}
      {photos.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={selectedIds.size > 0 && selectedIds.size === photos.length}
              onChange={toggleSelectAll}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>Select all ({photos.length})</span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy || selectedIds.size === 0}
              onClick={bulkApplyWatermark}
              className={`${btn} bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50`}
            >
              Add watermark ({selectedIds.size || 0})
            </button>
            <button
              type="button"
              disabled={busy || selectedIds.size === 0}
              onClick={bulkRestore}
              className={`${btn} border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50`}
            >
              Remove watermark
            </button>
            <button
              type="button"
              disabled={busy || selectedIds.size === 0}
              onClick={bulkDelete}
              className={`${btn} border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold disabled:opacity-50`}
            >
              🗑 Delete selected ({selectedIds.size || 0})
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={deleteAllForSchool}
              className={`${btn} border-rose-600 bg-rose-600 text-white hover:bg-rose-700 font-semibold disabled:opacity-50`}
            >
              🗑 Remove All Photos
            </button>
          </div>
        </div>
      )}

      {photos.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          No photos uploaded yet. Add a logo, a cover photo and up to 12 gallery photos.
        </div>
      )}

      {/* 4. Photo grid matching mockup 5 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {photos.map((p) => {
          const isSelected = selectedIds.has(p.id);
          const isActing = actionId === p.id;
          return (
            <figure
              key={p.id}
              className={`relative flex flex-col justify-between overflow-hidden rounded-xl border bg-white p-2.5 transition shadow-xs ${
                isSelected
                  ? "border-blue-600 ring-2 ring-blue-500/20"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              {/* Thumbnail with selection checkbox in top-left */}
              <div className="relative aspect-16/10 w-full overflow-hidden rounded-lg bg-slate-100">
                <label className="absolute left-2 top-2 z-10 cursor-pointer rounded-md bg-white/90 p-1 shadow-xs backdrop-blur-xs transition hover:bg-white">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelect(p.id)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </label>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumb(p.url, 400)}
                  alt={p.caption || p.role}
                  className="h-full w-full object-cover transition duration-300 hover:scale-105"
                />
              </div>

              {/* Card metadata & actions matching mockup 5 */}
              <figcaption className="mt-2.5 flex-1 space-y-2 text-xs">
                <div className="flex items-center justify-between font-semibold">
                  <span className="capitalize text-slate-700">{p.role}</span>
                  <Badge value={p.status} />
                </div>

                {p.caption && (
                  <p className="line-clamp-1 text-slate-600 italic">
                    &ldquo;{p.caption}&rdquo;
                  </p>
                )}

                {p.reviewNote && (
                  <p className="rounded bg-amber-50 p-1.5 text-amber-800 border border-amber-200">
                    <strong>Admin note:</strong> {p.reviewNote}
                  </p>
                )}

                {/* Watermark Actions matching mockup */}
                <div className="border-t border-slate-100 pt-2 space-y-1.5">
                  {p.isWatermarked ? (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          disabled={isActing}
                          onClick={() => applyWatermark(p)}
                          className="font-medium text-blue-600 hover:text-blue-800 hover:underline disabled:opacity-50"
                        >
                          {isActing ? "Applying…" : "Re-apply watermark"}
                        </button>
                        <button
                          type="button"
                          disabled={isActing}
                          onClick={() => restoreOriginal(p)}
                          className="font-medium text-slate-500 hover:text-slate-800 hover:underline disabled:opacity-50"
                        >
                          Remove watermark
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-0.5">
                        {p.originalUrl ? (
                          <a
                            href={p.originalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[0.7rem] text-blue-600 hover:underline"
                          >
                            View original
                          </a>
                        ) : (
                          <span />
                        )}
                        <span className="font-bold text-emerald-600">
                          Watermarked
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        disabled={isActing}
                        onClick={() => applyWatermark(p)}
                        className="font-medium text-blue-600 hover:text-blue-800 hover:underline disabled:opacity-50"
                      >
                        {isActing ? "Applying…" : "Add watermark"}
                      </button>
                      <span className="text-[0.7rem] text-slate-400">
                        Original (clean)
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-end pt-1.5">
                    <button
                      type="button"
                      disabled={isActing}
                      className="w-full rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer disabled:opacity-50"
                      onClick={() => del(p)}
                    >
                      {isActing ? "Removing…" : "🗑 Remove Image"}
                    </button>
                  </div>
                </div>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}

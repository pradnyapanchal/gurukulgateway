"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/admin-api";
import WatermarkControls, {
  DEFAULT_WATERMARK,
  type WatermarkOptions,
} from "./WatermarkControls";
import { btn, btnPrimary } from "./ui";

interface Props {
  open: boolean;
  count: number;
  itemLabel?: string;
  onCancel: () => void;
  onApply: (options: WatermarkOptions) => Promise<void>;
}

export default function BulkWatermarkModal({
  open,
  count,
  itemLabel = "photo(s)",
  onCancel,
  onApply,
}: Props) {
  const [wm, setWm] = useState<WatermarkOptions>(DEFAULT_WATERMARK);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    api<{ data: WatermarkOptions }>("/watermark/config")
      .then((res) => {
        if (!cancelled && res?.data) {
          setWm((prev) => ({
            ...prev,
            ...res.data,
            enabled: true,
          }));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  async function handleApply() {
    setBusy(true);
    setErr(null);
    try {
      await onApply(wm);
      onCancel();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to apply watermark");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <h2 className="text-xl font-bold text-slate-900">Add watermark</h2>
        <p className="mt-1 text-sm text-slate-600">
          <strong>{count} {itemLabel}</strong> will get the watermark. The original files are kept and can be restored at any time.
        </p>

        {err && (
          <div className="mt-3 rounded-lg bg-rose-50 p-3 text-xs font-semibold text-rose-700 border border-rose-200">
            {err}
          </div>
        )}

        <div className="mt-4">
          <WatermarkControls value={wm} onChange={setWm} showCheckbox={false} />
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className={btn}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || count === 0}
            onClick={handleApply}
            className={`${btnPrimary} bg-blue-600 hover:bg-blue-700`}
          >
            {busy ? "Applying watermark…" : `Apply watermark to ${count} ${itemLabel}`}
          </button>
        </div>
      </div>
    </div>
  );
}

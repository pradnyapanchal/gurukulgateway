"use client";

export interface WatermarkOptions {
  enabled: boolean;
  style: "diagonal" | "center" | "bottom-right" | "tiled";
  text: string;
  opacity: number;
  size: number;
  color: "white" | "black" | "gold";
}

export const DEFAULT_WATERMARK: WatermarkOptions = {
  enabled: true,
  style: "diagonal",
  text: "GurukulGateway",
  opacity: 38,
  size: 70,
  color: "white",
};

interface Props {
  value: WatermarkOptions;
  onChange: (val: WatermarkOptions) => void;
  showCheckbox?: boolean;
  isOwner?: boolean;
  canSaveStandard?: boolean;
  onSaveStandard?: () => Promise<void> | void;
  savingStandard?: boolean;
  savedStandard?: boolean;
}

export default function WatermarkControls({
  value,
  onChange,
  showCheckbox = true,
  isOwner = false,
  canSaveStandard = false,
  onSaveStandard,
  savingStandard = false,
  savedStandard = false,
}: Props) {
  const update = (patch: Partial<WatermarkOptions>) => {
    onChange({ ...value, ...patch });
  };

  const getStylePreviewSvg = (
    style: "diagonal" | "center" | "bottom-right" | "tiled",
  ) => {
    const textColor =
      value.color === "black" ? "#181818"
      : value.color === "gold" ? "#f5c542"
      : "#ffffff";
    const op = (value.opacity ?? 38) / 100;
    const txt = value.text || "GurukulGateway";
    const szFactor = (value.size ?? 70) / 100;

    return (
      <svg
        viewBox="0 0 200 80"
        className="h-full w-full rounded-md object-cover"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient
            id={`bg-${style}`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#1e3a8a" />
            <stop offset="50%" stopColor="#4338ca" />
            <stop offset="100%" stopColor="#9333ea" />
          </linearGradient>
          <filter id={`shadow-${style}`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="1" dy="1" stdDeviation="1" floodColor="#000000" floodOpacity={op * 0.7} />
          </filter>
        </defs>
        <rect width="200" height="80" fill={`url(#bg-${style})`} />

        {style === "diagonal" && (
          <text
            x="100"
            y="44"
            fill={textColor}
            fillOpacity={op}
            fontSize={Math.max(10, 16 * szFactor)}
            fontWeight="bold"
            textAnchor="middle"
            transform="rotate(-18 100 44)"
            filter={`url(#shadow-${style})`}
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            {txt}
          </text>
        )}

        {style === "center" && (
          <text
            x="100"
            y="45"
            fill={textColor}
            fillOpacity={op}
            fontSize={Math.max(10, 16 * szFactor)}
            fontWeight="bold"
            textAnchor="middle"
            filter={`url(#shadow-${style})`}
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            {txt}
          </text>
        )}

        {style === "bottom-right" && (
          <text
            x="190"
            y="72"
            fill={textColor}
            fillOpacity={op}
            fontSize={Math.max(7, 10 * szFactor)}
            fontWeight="bold"
            textAnchor="end"
            filter={`url(#shadow-${style})`}
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            {txt}
          </text>
        )}

        {style === "tiled" && (
          <g filter={`url(#shadow-${style})`}>
            {[-30, 20, 70].map((y, rowIdx) =>
              [-20, 60, 140, 220].map((x, colIdx) => (
                <text
                  key={`${rowIdx}-${colIdx}`}
                  x={x + (rowIdx % 2 === 1 ? 35 : 0)}
                  y={y}
                  fill={textColor}
                  fillOpacity={op * 0.85}
                  fontSize={Math.max(7, 9 * szFactor)}
                  fontWeight="bold"
                  transform={`rotate(-20 ${x + (rowIdx % 2 === 1 ? 35 : 0)} ${y})`}
                  fontFamily="system-ui, -apple-system, sans-serif"
                >
                  {txt}
                </text>
              )),
            )}
          </g>
        )}
      </svg>
    );
  };

  const STYLES = [
    { id: "diagonal", label: "Diagonal", desc: "Diagonal across the middle" },
    { id: "center", label: "Center", desc: "Straight, centre" },
    { id: "bottom-right", label: "Bottom-right", desc: "Small, bottom-right corner" },
    { id: "tiled", label: "Tiled", desc: "Repeated over the whole photo" },
  ] as const;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      {/* Header with optional checkbox */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        {showCheckbox ? (
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-800">
            <input
              type="checkbox"
              checked={value.enabled}
              onChange={(e) => update({ enabled: e.target.checked })}
              className="h-4 w-4 rounded-sm border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Apply GurukulGateway watermark
          </label>
        ) : (
          <span className="text-sm font-semibold text-slate-800">
            Watermark Settings
          </span>
        )}

        {isOwner && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Synchronized with Super Admin Design
          </span>
        )}

        {!isOwner && canSaveStandard && onSaveStandard && (
          <button
            type="button"
            onClick={onSaveStandard}
            disabled={savingStandard}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 shadow-xs hover:bg-blue-100 disabled:opacity-50"
          >
            {savingStandard ? (
              "Saving Standard..."
            ) : savedStandard ? (
              <span className="text-emerald-700">✓ Standard Preserved</span>
            ) : (
              "Save as Platform Standard for Owners"
            )}
          </button>
        )}
      </div>

      {isOwner && (
        <div className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs text-slate-600">
          The watermark design below is established by Super Admin to guarantee consistent platform branding across all schools.
        </div>
      )}

      {/* 4 style cards matching mockup */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STYLES.map((st) => {
          const isSelected = value.style === st.id;
          return (
            <button
              key={st.id}
              type="button"
              disabled={isOwner}
              onClick={() => update({ style: st.id })}
              className={`group flex flex-col rounded-xl border p-2 text-left transition-all ${
                isSelected
                  ? "border-blue-600 bg-blue-50/40 ring-2 ring-blue-500/20"
                  : "border-slate-200 bg-white hover:border-slate-300"
              } ${isOwner ? "cursor-default" : "cursor-pointer"}`}
            >
              <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-slate-900 shadow-xs">
                {getStylePreviewSvg(st.id)}
              </div>
              <div className="mt-2">
                <span
                  className={`block text-xs font-semibold ${
                    isSelected ? "text-blue-900" : "text-slate-700"
                  }`}
                >
                  {st.label}
                </span>
                <span className="mt-0.5 block line-clamp-1 text-[11px] text-slate-500">
                  {st.desc}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Inputs row matching mockup */}
      <div className="mt-4 grid grid-cols-1 items-end gap-3 sm:grid-cols-4">
        <div>
          <label className="block text-xs font-medium text-slate-600">Text</label>
          <input
            type="text"
            disabled={isOwner}
            value={value.text}
            onChange={(e) => update({ text: e.target.value })}
            className={`mt-1 block w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm shadow-xs ${
              isOwner
                ? "bg-slate-100 text-slate-600 cursor-not-allowed"
                : "bg-white text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            }`}
            placeholder="GurukulGateway"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600">Colour</label>
          <select
            disabled={isOwner}
            value={value.color}
            onChange={(e) => update({ color: e.target.value as "white" | "black" | "gold" })}
            className={`mt-1 block w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm shadow-xs ${
              isOwner
                ? "bg-slate-100 text-slate-600 cursor-not-allowed"
                : "bg-white text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            }`}
          >
            <option value="white">White</option>
            <option value="black">Black</option>
            <option value="gold">Gold</option>
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>Opacity</span>
            <span className="font-semibold text-slate-800">{value.opacity}%</span>
          </div>
          <input
            type="range"
            disabled={isOwner}
            min="10"
            max="100"
            step="1"
            value={value.opacity}
            onChange={(e) => update({ opacity: Number(e.target.value) })}
            className={`mt-2 block w-full accent-blue-600 ${isOwner ? "cursor-not-allowed opacity-75" : ""}`}
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>Size</span>
            <span className="font-semibold text-slate-800">{value.size}%</span>
          </div>
          <input
            type="range"
            disabled={isOwner}
            min="20"
            max="100"
            step="1"
            value={value.size}
            onChange={(e) => update({ size: Number(e.target.value) })}
            className={`mt-2 block w-full accent-blue-600 ${isOwner ? "cursor-not-allowed opacity-75" : ""}`}
          />
        </div>
      </div>
    </div>
  );
}

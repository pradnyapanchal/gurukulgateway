"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Facets } from "@/lib/search";
import type { Scope } from "@/lib/scope";
import {
  FEE_BUCKETS,
  GROUPS,
  RATING_OPTIONS,
  type FilterState,
  type GroupDef,
} from "./filters";

const COLLAPSED_ROWS = 8;

interface Props {
  state: FilterState;
  /** Counts from the backend for the current search. null while they load. */
  facets: Facets | null;
  onToggleOption: (groupId: string, value: string) => void;
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
  /** Pre-selected scope (e.g. state, type, board) that is locked so the user cannot navigate away from this scope */
  lockedScope?: Scope | undefined;
}

function Accordion({
  title,
  open,
  onToggle,
  children,
}: Readonly<{
  title: ReactNode;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}>) {
  return (
    <section className="border-b border-slate-200 py-4 last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between text-left text-[0.874rem] font-semibold text-[#0e1f4d] cursor-pointer"
      >
        <span className="min-w-0">{title}</span>
        <span
          className="text-[1.032rem] font-normal leading-none text-slate-500 ml-2"
          aria-hidden="true"
        >
          {open ? "–" : "+"}
        </span>
      </button>
      {open && <div className="mt-3">{children}</div>}
    </section>
  );
}

function Count({ n }: Readonly<{ n: number | null }>) {
  return (
    <span className="ml-auto rounded-md bg-slate-100 px-2 py-0.5 text-[0.78rem] tabular-nums text-slate-500">
      {n === null ? "·" : n}
    </span>
  );
}

const BOX =
  "h-5 w-5 shrink-0 cursor-pointer rounded border-slate-300 accent-[#3441d6] disabled:cursor-not-allowed";

function CheckGroup({
  group,
  state,
  facets,
  onToggleOption,
  lockedValue,
}: Readonly<{
  group: GroupDef;
  state: FilterState;
  facets: Facets | null;
  onToggleOption: Props["onToggleOption"];
  lockedValue?: string | undefined;
}>) {
  const isGroupLocked = Boolean(lockedValue && lockedValue.trim().length > 0);
  const [open, setOpen] = useState(isGroupLocked ? true : group.open);
  const [all, setAll] = useState(false);
  const chosen = state.groups[group.id] ?? [];
  const base = facets?.groups[group.id] ?? [];

  // A ticked option stays visible (with 0) even if the other filters now leave no school for it.
  const rawOptions: [string, number][] = [
    ...base,
    ...chosen
      .filter((c) => !base.some(([v]) => v === c))
      .map((c): [string, number] => [c, 0]),
  ];

  // Remove "Application partner" from filter options per requirement
  const options: [string, number][] = rawOptions.filter(
    ([name]) => !name.toLowerCase().includes('application partner')
  );

  // If this group is locked, ensure the locked option is present in the list and placed right at the top
  if (isGroupLocked && lockedValue) {
    if (!options.some(([v]) => v.toLowerCase() === lockedValue.toLowerCase())) {
      options.unshift([lockedValue, 0]);
    } else {
      options.sort((a, b) => {
        const aLocked = a[0].toLowerCase() === lockedValue.toLowerCase();
        const bLocked = b[0].toLowerCase() === lockedValue.toLowerCase();
        if (aLocked) return -1;
        if (bLocked) return 1;
        return 0;
      });
    }
  }

  if (options.length === 0) return null;
  const shown = all ? options : options.slice(0, COLLAPSED_ROWS);
  const isRadio = group.id === "state" || group.id === "city";

  return (
    <Accordion
      title={
        isGroupLocked ? (
          <span className="flex items-center gap-2">
            <span>{group.title}</span>
            <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[0.68rem] font-bold text-amber-800 border border-amber-200">
              🔒 Locked
            </span>
          </span>
        ) : (
          group.title
        )
      }
      open={open}
      onToggle={() => setOpen((o) => !o)}
    >
      <ul className="space-y-3">
        {shown.map(([value, count]) => {
          const isThisLocked =
            isGroupLocked &&
            Boolean(lockedValue && value.toLowerCase() === lockedValue.toLowerCase());
          const isOtherLockedOut = isGroupLocked && !isThisLocked;
          const isSelected = chosen.includes(value);

          if (isThisLocked) {
            return (
              <li key={value}>
                <label className="flex items-center gap-3 text-[0.846rem] font-semibold text-[#0e1f4d] cursor-not-allowed">
                  <input
                    type={isRadio ? "radio" : "checkbox"}
                    name={isRadio ? `filter-${group.id}` : undefined}
                    className={`${BOX} accent-amber-600 cursor-not-allowed`}
                    checked={true}
                    disabled={true}
                    readOnly
                  />
                  <span className="min-w-0 flex items-center gap-1.5">
                    <span>{value}</span>
                    <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[0.68rem] font-bold text-amber-900 border border-amber-200">
                      🔒 Selected
                    </span>
                  </span>
                  <Count n={count} />
                </label>
              </li>
            );
          }

          if (isOtherLockedOut) {
            return (
              <li key={value} title={`Locked to ${lockedValue} on this page`}>
                <label className="flex items-center gap-3 text-[0.846rem] text-slate-400 cursor-not-allowed opacity-45">
                  <input
                    type={isRadio ? "radio" : "checkbox"}
                    name={isRadio ? `filter-${group.id}` : undefined}
                    className={`${BOX} cursor-not-allowed opacity-30`}
                    checked={false}
                    disabled={true}
                  />
                  <span className="min-w-0 flex-1 flex items-center justify-between">
                    <span>{value}</span>
                    <span className="text-[0.68rem] text-slate-400 italic">Locked</span>
                  </span>
                  <Count n={count} />
                </label>
              </li>
            );
          }

          return (
            <li key={value}>
              <label className="flex cursor-pointer items-center gap-3 text-[0.846rem] text-slate-700 hover:text-[#3441d6]">
                <input
                  type={isRadio ? "radio" : "checkbox"}
                  name={isRadio ? `filter-${group.id}` : undefined}
                  className={BOX}
                  checked={isSelected}
                  onChange={() => {
                    if (!isRadio || !isSelected) {
                      onToggleOption(group.id, value);
                    }
                  }}
                  onClick={() => {
                    if (isRadio && isSelected) {
                      onToggleOption(group.id, value);
                    }
                  }}
                />
                <span className="min-w-0">{value}</span>
                <Count n={count} />
              </label>
            </li>
          );
        })}
      </ul>
      {options.length > COLLAPSED_ROWS && (
        <button
          type="button"
          onClick={() => setAll((a) => !a)}
          className="mt-3 text-[0.81rem] font-semibold text-[#3441d6] hover:underline cursor-pointer"
        >
          {all ? "Show less" : `+ ${options.length - COLLAPSED_ROWS} more`}
        </button>
      )}
    </Accordion>
  );
}

/** Fee boxes wait until typing stops, so every digit does not trigger a new search. */
function FeeRange({
  from,
  to,
  onApply,
}: Readonly<{
  from: string;
  to: string;
  onApply: (from: string, to: string) => void;
}>) {
  const [a, setA] = useState(from);
  const [b, setB] = useState(to);
  const first = useRef(true);
  useEffect(() => {
    setA(from);
    setB(to);
  }, [from, to]);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return undefined;
    }
    if (a === from && b === to) return undefined;
    const t = window.setTimeout(() => onApply(a, b), 600);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a, b]);
  const cls =
    "h-11 w-full min-w-0 rounded-lg border border-slate-200 px-3 text-[0.828rem] outline-hidden focus:border-[#3441d6]";
  return (
    <div className="mt-4 flex items-center gap-2.5">
      <input
        inputMode="numeric"
        aria-label="Fee from"
        placeholder="From"
        value={a}
        onChange={(e) => setA(e.target.value.replace(/\D/g, ""))}
        className={cls}
      />
      <span className="text-slate-500 text-sm">to</span>
      <input
        inputMode="numeric"
        aria-label="Fee to"
        placeholder="To"
        value={b}
        onChange={(e) => setB(e.target.value.replace(/\D/g, ""))}
        className={cls}
      />
    </div>
  );
}

/** The filter panel. On large screens it sticks below the header and scrolls on its own. */
export default function FilterSidebar({
  state,
  facets,
  onToggleOption,
  onChange,
  onReset,
  lockedScope,
}: Readonly<Props>) {
  const [feeOpen, setFeeOpen] = useState(true);
  const [ratingOpen, setRatingOpen] = useState(false);
  const hasLockedScope = Boolean(
    lockedScope && Object.values(lockedScope).some((v) => Boolean(v)),
  );

  const flag = (
    key: "international" | "partner",
    label: string,
    count: number | null,
  ) => (
    <label className="flex cursor-pointer items-center gap-3 text-[0.846rem] text-slate-700 hover:text-[#3441d6]">
      <input
        type="checkbox"
        className={BOX}
        checked={state[key]}
        onChange={(e) => onChange({ [key]: e.target.checked })}
      />
      {label}
      <Count n={count} />
    </label>
  );

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_4px_18px_rgba(14,34,80,.04)] lg:p-6">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2">
          <h2 className="font-sans text-[0.946rem] font-bold text-[#0e1f4d]">
            Filters
          </h2>
          {hasLockedScope && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[0.68rem] font-bold text-amber-800 border border-amber-200">
              🔒 Scope locked
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onReset}
          className="text-[0.828rem] font-semibold text-[#3441d6] hover:underline cursor-pointer"
        >
          {hasLockedScope ? "Reset other" : "Reset all"}
        </button>
      </div>

      <div className="space-y-3 border-b border-slate-200 py-4">
        {flag(
          "international",
          "International Schools",
          facets?.flags.international ?? null,
        )}
      </div>

      {GROUPS.filter(
        (g) => g.id === "state" || g.id === "area" || g.id === "city",
      ).map((g) => (
        <CheckGroup
          key={g.id}
          group={g}
          state={state}
          facets={facets}
          onToggleOption={onToggleOption}
          lockedValue={lockedScope?.[g.id as keyof Scope]}
        />
      ))}

      <Accordion
        title="Monthly Fees"
        open={feeOpen}
        onToggle={() => setFeeOpen((o) => !o)}
      >
        <ul className="space-y-3">
          {FEE_BUCKETS.map((b) => {
            const n = facets ? (facets.fee[b.key] ?? 0) : null;
            const selected = state.feeBucket === b.key;
            return (
              <li key={b.key}>
                <label
                  className={`flex items-center gap-3 text-[0.846rem] ${n === 0 && !selected ? "text-slate-400" : "cursor-pointer text-slate-700 hover:text-[#3441d6]"}`}
                >
                  <input
                    type="radio"
                    name="fee"
                    className={BOX}
                    disabled={n === 0 && !selected}
                    checked={selected}
                    onChange={() =>
                      onChange({ feeBucket: b.key, feeFrom: "", feeTo: "" })
                    }
                  />
                  {b.label}
                  <Count n={n} />
                </label>
              </li>
            );
          })}
        </ul>
        <FeeRange
          from={state.feeFrom}
          to={state.feeTo}
          onApply={(feeFrom, feeTo) =>
            onChange({ feeFrom, feeTo, feeBucket: null })
          }
        />
      </Accordion>

      {GROUPS.filter((g) => !["state", "area", "city"].includes(g.id)).map(
        (g) => (
          <CheckGroup
            key={g.id}
            group={g}
            state={state}
            facets={facets}
            onToggleOption={onToggleOption}
            lockedValue={lockedScope?.[g.id as keyof Scope]}
          />
        ),
      )}

      <Accordion
        title="Rating"
        open={ratingOpen}
        onToggle={() => setRatingOpen((o) => !o)}
      >
        <ul className="space-y-3">
          {RATING_OPTIONS.map((r) => (
            <li key={r.value}>
              <label className="flex cursor-pointer items-center gap-3 text-[0.846rem] text-slate-700 hover:text-[#3441d6]">
                <input
                  type="radio"
                  name="rating"
                  className={BOX}
                  checked={state.minRating === r.value}
                  onChange={() => onChange({ minRating: r.value })}
                />
                {r.label}
                <Count n={facets ? facets.flags[r.flag] : null} />
              </label>
            </li>
          ))}
        </ul>
      </Accordion>
    </div>
  );
}

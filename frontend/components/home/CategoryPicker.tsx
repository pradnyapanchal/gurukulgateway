"use client";
import { buildScopedUrl } from "@/lib/scope";
import { inferStateFromSchool, isCityName, normalizeState } from "@/lib/india";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type SyntheticEvent,
} from "react";
import { useSchools } from "@/components/schools/SchoolsContext";
import type { ListedType } from "@/components/schools/types";

const SELECT =
  "mt-1 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-[0.9rem] text-[#0e1f4d] outline-hidden transition focus:border-[#3441d6] focus:ring-4 focus:ring-[#3441d6]/10 disabled:bg-slate-50 disabled:text-slate-400";
const byName = (a: string, b: string) => a.localeCompare(b);

/** Step before the listing page. Boarding: choose a state. Day and Play: choose a state, then a city (both required).
 *  Only states and cities that really have schools of that type are offered. */
export default function CategoryPicker({
  type,
  accent,
  onClose,
}: Readonly<{ type: ListedType; accent: string; onClose: () => void }>) {
  const router = useRouter();
  const schools = useSchools();
  const titleId = useId();
  const firstField = useRef<HTMLSelectElement>(null);
  const needsCity = type !== "Boarding School";
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [error, setError] = useState<string | null>(null);

  const cityToStateMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const s of schools) {
      const st = normalizeState(s.state);
      const ct = (s.city || "").trim().toLowerCase();
      if (st && ct && !m.has(ct)) m.set(ct, st);
    }
    return m;
  }, [schools]);

  const effectiveStateOf = useMemo(
    () => (s: (typeof schools)[number]) =>
      inferStateFromSchool(s.city, s.state, cityToStateMap),
    [cityToStateMap],
  );

  const ofType = useMemo(
    () => schools.filter((s) => s.type === type),
    [schools, type],
  );
  const states = useMemo(
    () =>
      [
        ...new Set(ofType.map((s) => effectiveStateOf(s)).filter(Boolean)),
      ].sort(byName),
    [ofType, effectiveStateOf],
  );
  const cities = useMemo(() => {
    const cleanCityList = (list: typeof schools) =>
      [
        ...new Set(
          list
            .filter((s) => {
              const raw = (s.city || "").trim();
              if (!raw) return false;
              if (/^delhi\s*ncr$/i.test(raw)) return false;
              return isCityName(raw);
            })
            .map((s) => s.city.trim()),
        ),
      ].sort(byName);

    const typeInState = cleanCityList(
      ofType.filter((s) => effectiveStateOf(s) === state),
    );
    if (typeInState.length > 0) return typeInState;

    // Fallback to all real cities in that state across all school types
    return cleanCityList(
      schools.filter((s) => effectiveStateOf(s) === state),
    );
  }, [ofType, schools, state, effectiveStateOf]);
  const hasCities = cities.length > 0;
  const countIn = (pred: (s: (typeof ofType)[number]) => boolean) =>
    ofType.filter(pred).length;

  useEffect(() => {
    const only = cities[0];
    if (needsCity && state && cities.length === 1 && only && !city) {
      setCity(only);
    }
  }, [needsCity, state, cities, city]);

  // Escape closes, the page behind does not scroll, and focus starts in the first field.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    firstField.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  function go(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!state) return setError("Please select a state to continue");
    if (needsCity && hasCities && !city)
      return setError("Please select a city to continue");
    router.push(
      buildScopedUrl({
        type,
        state,
        ...(needsCity && hasCities && city ? { city } : {}),
      }),
    );
  }

  return (
    <div
      className="fixed inset-0 z-70 grid place-items-center bg-[#050d26]/60 p-4"
      onClick={onClose}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        onSubmit={go}
        noValidate
        className="w-full max-w-md animate-dropdown rounded-3xl bg-white p-6 shadow-2xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p
              className="text-[0.72rem] font-bold uppercase tracking-[0.18em]"
              style={{ color: accent }}
            >
              Explore school type
            </p>
            <h2
              id={titleId}
              className="mt-1 text-[1.4rem] font-bold leading-tight text-[#0e1f4d]"
            >
              {type}s
            </h2>
            <p className="mt-1 text-[0.86rem] text-slate-500">
              {needsCity ?
                "Choose your state and city to see schools near you."
              : "Choose a state to see boarding schools there."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-9 shrink-0 place-items-center rounded-full text-xl text-slate-500 transition hover:bg-slate-100"
          >
            ×
          </button>
        </div>

        {states.length === 0 ?
          <p
            className="mt-5 rounded-xl bg-amber-50 p-3 text-sm text-amber-800"
            role="status"
          >
            No {type.toLowerCase()}s are listed yet. Please check back soon.
          </p>
        : <div className="mt-5 space-y-4">
            <label className="block text-sm font-medium text-slate-700">
              State{" "}
              <span className="text-rose-600" aria-hidden="true">
                *
              </span>
              <select
                ref={firstField}
                value={state}
                onChange={(e) => {
                  setState(e.target.value);
                  setCity("");
                  setError(null);
                }}
                className={SELECT}
                required
              >
                <option value="">Select state</option>
                {states.map((s) => (
                  <option key={s} value={s}>
                    {s} ({countIn((x) => effectiveStateOf(x) === s)})
                  </option>
                ))}
              </select>
            </label>
            {needsCity && (
              <label className="block text-sm font-medium text-slate-700">
                City{" "}
                {hasCities && (
                  <span className="text-rose-600" aria-hidden="true">
                    *
                  </span>
                )}
                <select
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setError(null);
                  }}
                  disabled={!state || !hasCities}
                  className={SELECT}
                  required={hasCities}
                >
                  <option value="">
                    {state ? "Select city" : "Select a state first"}
                  </option>
                  {cities.map((c) => {
                    const typedCnt = countIn(
                      (x) => effectiveStateOf(x) === state && x.city === c,
                    );
                    const totalCnt = schools.filter(
                      (x) => effectiveStateOf(x) === state && x.city === c,
                    ).length;
                    const shownCnt = typedCnt > 0 ? typedCnt : totalCnt;
                    return (
                      <option key={c} value={c}>
                        {c} ({shownCnt})
                      </option>
                    );
                  })}
                </select>
              </label>
            )}
          </div>
        }

        {error && (
          <p className="mt-3 text-sm text-rose-700" role="alert">
            {error}
          </p>
        )}
        <button
          disabled={states.length === 0}
          className="mt-5 w-full rounded-xl py-3 text-[0.92rem] font-semibold text-white shadow-md transition hover:-translate-y-0.5 disabled:opacity-50"
          style={{ backgroundColor: accent }}
        >
          Show schools →
        </button>
      </form>
    </div>
  );
}

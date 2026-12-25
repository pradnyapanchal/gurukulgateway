"use client";
import { buildScopedUrl } from "@/lib/scope";
import { cleanPlace, inferStateFromSchool, isCityName, normalizeState } from "@/lib/india";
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
  const [remoteStates, setRemoteStates] = useState<
    readonly { name: string; count: number; cities: readonly { name: string; count: number }[] }[] | null
  >(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/schools/location-facets?type=${encodeURIComponent(type)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const list = json?.data?.states;
        if (active && Array.isArray(list) && list.length > 0) {
          setRemoteStates(list);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [type]);

  const cityToStateMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const s of schools) {
      const st = normalizeState(s.state);
      const ct = (s.city || "").trim().toLowerCase();
      if (st && ct && !m.has(ct)) m.set(ct, st);
    }
    return m;
  }, [schools]);

  const normalizeCityLabel = (raw: string | null | undefined): string => {
    const c = cleanPlace(raw);
    if (!c) return "";
    if (/^(delhi\s*ncr|new\s*delhi)$/i.test(c)) return "Delhi";
    if (/^greater\s*noida\s*west$/i.test(c)) return "Greater Noida";
    return c;
  };

  const effectiveStateOf = useMemo(
    () => (s: (typeof schools)[number]) => {
      const resolved = inferStateFromSchool(s.city, s.state, cityToStateMap);
      if (resolved) return resolved;
      if ((s.state || "").trim().toLowerCase() === "india") return "All India";
      return "";
    },
    [cityToStateMap],
  );

  const ofType = useMemo(
    () =>
      schools.filter(
        (s) =>
          s.type === type ||
          (type === "Day School" && /day/i.test(s.boardingType || "")),
      ),
    [schools, type],
  );
  const states = useMemo(
    () => {
      if (remoteStates && remoteStates.length > 0) {
        return remoteStates.map((r) => r.name);
      }
      const list = [
        ...new Set(ofType.map((s) => effectiveStateOf(s)).filter(Boolean)),
      ];
      return list.sort((a, b) => {
        if (a === "All India") return 1;
        if (b === "All India") return -1;
        return a.localeCompare(b);
      });
    },
    [remoteStates, ofType, effectiveStateOf],
  );
  const cities = useMemo(() => {
    if (!state || state === "All India") return [];
    if (remoteStates && remoteStates.length > 0) {
      const found = remoteStates.find((r) => r.name === state);
      if (found) {
        return found.cities
          .map((c) => c.name)
          .filter((c) => c && isCityName(c))
          .sort(byName);
      }
    }
    const out = new Set<string>();
    for (const s of ofType) {
      if (effectiveStateOf(s) !== state) continue;
      const c = normalizeCityLabel(s.city);
      if (!c || c.toLowerCase() === "india") continue;
      if (isCityName(c)) out.add(c);
    }
    return [...out].sort(byName);
  }, [remoteStates, ofType, state, effectiveStateOf]);
  const hasCities = cities.length > 0;
  const countIn = (pred: (s: (typeof ofType)[number]) => boolean) =>
    ofType.filter(pred).length;
  const stateCountFor = (sName: string) => {
    if (remoteStates && remoteStates.length > 0) {
      const found = remoteStates.find((r) => r.name === sName);
      if (found) return found.count;
    }
    return countIn((x) => effectiveStateOf(x) === sName);
  };
  const cityCountFor = (sName: string, cName: string) => {
    if (remoteStates && remoteStates.length > 0) {
      const found = remoteStates.find((r) => r.name === sName);
      const cf = found?.cities.find((c) => c.name === cName);
      if (cf) return cf.count;
    }
    return countIn(
      (x) =>
        effectiveStateOf(x) === sName && normalizeCityLabel(x.city) === cName,
    );
  };

  useEffect(() => {
    if (!needsCity || !state) return;
    if (state === "All India" || cities.length === 0) {
      setCity("__ALL__");
    } else if (cities.length === 1 && cities[0] && !city) {
      setCity(cities[0]);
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
    const chosenState = state === "All India" ? undefined : state;
    const chosenCity =
      needsCity && city && city !== "__ALL__" ? city : undefined;
    router.push(
      buildScopedUrl({
        type,
        ...(chosenState ? { state: chosenState } : {}),
        ...(chosenCity ? { city: chosenCity } : {}),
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
                    {s} ({stateCountFor(s)})
                  </option>
                ))}
              </select>
            </label>
            {needsCity && (
              <label className="block text-sm font-medium text-slate-700">
                City{" "}
                <span className="text-rose-600" aria-hidden="true">
                  *
                </span>
                <select
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setError(null);
                  }}
                  disabled={!state}
                  className={SELECT}
                  required
                >
                  <option value="">
                    {state ? "Select city" : "Select a state first"}
                  </option>
                  {state && (
                    <option value="__ALL__">
                      All Cities in {state} (
                      {stateCountFor(state)})
                    </option>
                  )}
                  {cities.map((c) => {
                    const typedCnt = cityCountFor(state, c);
                    return (
                      <option key={c} value={c}>
                        {c} ({typedCnt})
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

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import SmartSearch, { type SearchPick } from "@/components/search/SmartSearch";
import Reveal from "./Reveal";

/** School-type choices for the dropdown. "All schools" searches every type. */
const TYPES = [
  { label: "All schools", value: "" },
  { label: "Boarding School", value: "Boarding School" },
  { label: "Day School", value: "Day School" },
  { label: "Play School", value: "Play School" },
] as const;

/**
 * Modern floating pill search bar matching reference design:
 * - Circular blue search icon button on the left
 * - Integrated live predictive search input
 * - Built-in "SCHOOL TYPE" dropdown
 * - Royal blue pill "Search →" button on the right
 * - "↗ Popular • Bengaluru • Dehradun • Pune • CBSE" tags below
 */
export default function SearchCard() {
  const router = useRouter();
  const [type, setType] = useState("");
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);
  const typeDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        typeDropdownRef.current &&
        !typeDropdownRef.current.contains(e.target as Node)
      ) {
        setShowTypeDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const onPick = (pick: SearchPick) => {
    if (pick.type === "school") {
      router.push(`/schools/${encodeURIComponent(pick.slug)}`);
    } else if (pick.type === "place") {
      const q = new URLSearchParams({
        ...(type ? { type } : {}),
        ...pick.params,
      }).toString();
      router.push(`/explore-schools?${q}`);
    } else {
      const params = new URLSearchParams();
      if (type) params.set("type", type);
      if (pick.q) params.set("q", pick.q);
      const qs = params.toString();
      router.push(`/explore-schools${qs ? `?${qs}` : ""}`);
    }
  };

  const schoolTypeSlot = (
    <div className="relative shrink-0 hidden sm:block" ref={typeDropdownRef}>
      <button
        type="button"
        onClick={() => setShowTypeDropdown((v) => !v)}
        className="flex items-center gap-2 px-2.5 py-1 rounded-xl hover:bg-slate-50 transition text-left cursor-pointer select-none"
        aria-expanded={showTypeDropdown}
      >
        <div className="grid h-7 w-7 sm:h-8 sm:w-8 place-items-center rounded-lg bg-[#e0edff] text-[#2563eb] shrink-0">
          <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
            <path d="M12 3L1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z" />
          </svg>
        </div>
        <div className="leading-tight">
          <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400">
            SCHOOL TYPE
          </span>
          <span className="block text-xs sm:text-[0.82rem] font-bold text-[#0e1f4d] flex items-center gap-1">
            {TYPES.find((t) => t.value === type)?.label ?? "All schools"}
            <svg
              className={`h-3 w-3 text-slate-400 transition-transform ${showTypeDropdown ? "rotate-180" : ""}`}
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </span>
        </div>
      </button>

      {/* School Type Dropdown */}
      {showTypeDropdown && (
        <div className="absolute right-0 top-full mt-2 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl z-50 animate-dropdown">
          {TYPES.map((t) => (
            <button
              key={t.label}
              type="button"
              onClick={() => {
                setType(t.value);
                setShowTypeDropdown(false);
              }}
              className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
                type === t.value
                  ? "bg-[#2563eb] text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <section id="search" className="relative z-20 -mt-[25px] sm:-mt-[33px] pb-12 sm:pb-16">
      <div className="container-x">
        <Reveal variant="up">
          <div className="mx-auto w-full max-w-4xl">
            {/* The All-in-One Pill Search Bar matching reference image */}
            <SmartSearch
              variant="pill"
              placeholder="Search schools, cities or states"
              onPick={onPick}
              allowEmptySubmit
              schoolTypeSlot={schoolTypeSlot}
            >
              {/* Popular tags below search bar */}
              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1 font-bold text-[#112c7a]">
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <path
                      d="M7 17l9.2-9.2M17 17V7H7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Popular
                </span>
                <span className="text-slate-300">•</span>
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      `/explore-schools?city=Bengaluru${type ? `&type=${encodeURIComponent(type)}` : ""}`,
                    )
                  }
                  className="hover:text-[#112c7a] hover:underline transition cursor-pointer"
                >
                  Bengaluru
                </button>
                <span className="text-slate-300">•</span>
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      `/explore-schools?city=Dehradun${type ? `&type=${encodeURIComponent(type)}` : ""}`,
                    )
                  }
                  className="hover:text-[#112c7a] hover:underline transition cursor-pointer"
                >
                  Dehradun
                </button>
                <span className="text-slate-300">•</span>
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      `/explore-schools?city=Pune${type ? `&type=${encodeURIComponent(type)}` : ""}`,
                    )
                  }
                  className="hover:text-[#112c7a] hover:underline transition cursor-pointer"
                >
                  Pune
                </button>
                <span className="text-slate-300">•</span>
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      `/explore-schools?board=CBSE${type ? `&type=${encodeURIComponent(type)}` : ""}`,
                    )
                  }
                  className="hover:text-[#112c7a] hover:underline transition cursor-pointer"
                >
                  CBSE
                </button>
              </div>
            </SmartSearch>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

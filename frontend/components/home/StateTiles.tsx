"use client";
import Link from "next/link";
import { useMemo } from "react";
import { useSchools } from "@/components/schools/SchoolsContext";
import { buildScopedUrl } from "@/lib/scope";
import SectionHeading from "./SectionHeading";

/** "Schools by state": one tile per state that has schools. Each tile opens /schools-in/<state> (locked scope, no filters). */
export default function StateTiles() {
  const schools = useSchools();
  const states = useMemo(() => {
    const by = new Map<string, { name: string; count: number }>();
    for (const s of schools) {
      const name = s.state?.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const hit = by.get(key);
      if (!hit) by.set(key, { name, count: 1 });
      else {
        hit.count += 1;
        if (/^[a-z]/.test(hit.name) && /^[A-Z]/.test(name)) hit.name = name; // prefer the properly cased spelling
      }
    }
    return [...by.values()]
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 12);
  }, [schools]);

  if (states.length === 0) return null;

  return (
    <section id="states" className="bg-white py-14 md:py-20">
      <div className="container-x">
        <SectionHeading eyebrow="Locations" title="Find schools by state" />
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {states.map((st) => (
            <li key={st.name}>
              <Link
                href={buildScopedUrl({ state: st.name })}
                className="block min-w-0 rounded-2xl border border-slate-200 bg-white p-4 transition-colors duration-200 hover:border-[#0e1f4d] hover:bg-[#f6f8fc]"
              >
                <span className="block truncate text-[0.95rem] font-bold text-[#0e1f4d]">
                  {st.name}
                </span>
                <span className="mt-1 block text-[0.78rem] text-slate-500">
                  {st.count} {st.count === 1 ? "school" : "schools"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

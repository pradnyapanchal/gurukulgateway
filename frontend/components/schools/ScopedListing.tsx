import { notFound } from "next/navigation";
import Link from "next/link";
import {
  buildScopedUrl,
  scopeCrumbs,
  scopeSeo,
  SCOPE_SORTS,
  type Scope,
  type ScopeSort,
} from "@/lib/scope";
import {
  loadScope,
  loadScopedSchools,
  type ScopeInfo,
} from "@/lib/scope.server";
import { SITE_URL } from "@/lib/seo";
import ScopedCard from "./ScopedCard";
import ScopedSort from "./ScopedSort";
import PaginationLink from "./PaginationLink";

/** Page window: 1 … 4 5 [6] 7 8 … 20 */
function pageWindow(page: number, pages: number): (number | "…")[] {
  const set = new Set(
    [1, pages, page, page - 1, page + 1, page - 2, page + 2].filter(
      (n) => n >= 1 && n <= pages,
    ),
  );
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  sorted.forEach((n, i) => {
    if (i && n - sorted[i - 1]! > 1) out.push("…");
    out.push(n);
  });
  return out;
}

/**
 * Scoped listing: locked filters, NO filter bar / chips / drawer / "Filters" button.
 * Server component: nothing in here renders filter UI, so it cannot appear in the DOM.
 */
export default async function ScopedListing({
  scope,
  page,
  sort,
  info: preloaded,
}: Readonly<{
  scope: Scope;
  page: number;
  sort: ScopeSort;
  info?: ScopeInfo | undefined;
}>) {
  const info = preloaded ?? (await loadScope(scope)); // notFound() when a value is unknown
  const locked = info.scope;
  const seo = scopeSeo(locked, info.total, SITE_URL);
  const crumbs = scopeCrumbs(locked);

  if (info.total === 0) {
    return (
      <main data-scoped-page className="container-x py-10 md:py-14">
        <Style />
        <Breadcrumb crumbs={crumbs} />
        <h1 className="mt-4 text-h2 font-bold text-[#0e1f4d]">
          No schools listed yet in {info.label}
        </h1>
        <p className="mt-2 text-slate-600">
          We have no verified schools for this selection yet.
        </p>
        <Link
          href="/counselling"
          className="mt-6 inline-block rounded-xl bg-[#0e1f4d] px-6 py-3 text-[0.9rem] font-semibold text-white"
        >
          Talk to a counsellor
        </Link>
        {info.nearest_scopes.length > 0 && (
          <section className="mt-10" aria-label="Nearby scopes">
            <h2 className="text-h4 font-bold text-[#0e1f4d]">
              Try these instead
            </h2>
            <ul className="mt-4 flex flex-wrap gap-3">
              {info.nearest_scopes.map((n) => (
                <li key={n.query}>
                  <Link
                    href={buildScopedUrl(n.scope)}
                    className="inline-block rounded-full border border-slate-300 bg-white px-4 py-2 text-[0.84rem] font-semibold text-[#0e1f4d] hover:border-[#0e1f4d]"
                  >
                    {n.label} ({n.total})
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <ViewAll />
      </main>
    );
  }

  const { schools, pages } = await loadScopedSchools(locked, page, sort);
  if (page > pages) notFound();
  const sortLabel = SCOPE_SORTS.find((s) => s.value === sort)?.label;

  return (
    <main data-scoped-page className="container-x py-10 md:py-14">
      <Style />
      <Breadcrumb crumbs={crumbs} />
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-h2 font-bold leading-tight text-[#0e1f4d]">
          {seo.h1}
        </h1>
        <ScopedSort scope={locked} sort={sort} />
      </div>
      <p className="mt-1 text-[0.8rem] text-slate-500">
        Page {page} of {pages} · sorted by {sortLabel}
      </p>

      <div
        key={page}
        className="sl-fade mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
      >
        {schools.map((s) => (
          <ScopedCard key={s.id} school={s} />
        ))}
      </div>

      {pages > 1 && (
        <nav
          aria-label="Pagination"
          className="mt-10 flex flex-wrap items-center justify-center gap-2"
        >
          {page > 1 && (
            <PaginationLink
              rel="prev"
              animate={false}
              href={buildScopedUrl(locked, { page: page - 1, sort })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-[0.84rem]"
            >
              ← Prev
            </PaginationLink>
          )}
          {pageWindow(page, pages).map((n, i) =>
            n === "…" ?
              <span key={`gap-${i}`} className="px-1 text-slate-400">
                …
              </span>
            : <PaginationLink
                key={n}
                href={buildScopedUrl(locked, { page: n, sort })}
                aria-current={n === page ? "page" : undefined}
                className={`min-w-10 rounded-lg border px-3 py-2 text-center text-[0.84rem] font-semibold ${n === page ? "border-[#0e1f4d] bg-[#0e1f4d] text-white" : "border-slate-300 text-[#0e1f4d]"}`}
              >
                {n}
              </PaginationLink>,
          )}
          {page < pages && (
            <PaginationLink
              rel="next"
              href={buildScopedUrl(locked, { page: page + 1, sort })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-[0.84rem]"
            >
              Next →
            </PaginationLink>
          )}
        </nav>
      )}

      <ViewAll />
      <Counselling />
    </main>
  );
}

function Breadcrumb({
  crumbs,
}: Readonly<{ crumbs: { name: string; href?: string }[] }>) {
  return (
    <nav aria-label="Breadcrumb" className="text-[0.8rem] text-slate-500">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {crumbs.map((c, i) => (
          <li key={c.name} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            {c.href ?
              <Link href={c.href} className="hover:underline">
                {c.name}
              </Link>
            : <span
                aria-current="page"
                className="font-semibold text-[#0e1f4d]"
              >
                {c.name}
              </span>
            }
          </li>
        ))}
      </ol>
    </nav>
  );
}

const ViewAll = () => (
  <p className="mt-8 text-center text-[0.84rem]">
    <Link
      href="/explore-schools"
      className="font-semibold text-[#2f3fc4] underline"
    >
      View all schools
    </Link>
  </p>
);

const Counselling = () => (
  <section className="mt-12 rounded-2xl bg-[#10275c] p-6 text-white md:p-10">
    <h2 className="text-h4 font-bold">
      Not sure which school fits your child?
    </h2>
    <p className="mt-2 max-w-xl text-white/85">
      Book a free counselling call. We shortlist schools by budget, board and
      location.
    </p>
    <Link
      href="/counselling"
      className="mt-5 inline-block rounded-xl bg-white px-6 py-3 text-[0.9rem] font-semibold text-[#0e1f4d]"
    >
      Book free counselling
    </Link>
  </section>
);

/** Fade only (no slide). Skipped after Prev (html[data-no-anim]) and for prefers-reduced-motion. */
const Style = () => (
  <style>{`
    [data-scoped-page]{overflow-x:clip}
    .sl-fade{animation:sl-fade .35s ease-out both}
    html[data-no-anim] .sl-fade{animation:none}
    @keyframes sl-fade{from{opacity:0}to{opacity:1}}
    @media (prefers-reduced-motion:reduce){.sl-fade{animation:none}}
  `}</style>
);

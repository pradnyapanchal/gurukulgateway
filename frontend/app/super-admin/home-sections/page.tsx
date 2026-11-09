"use client";
import { useState } from "react";
import {
  Badge,
  btn,
  btnDanger,
  btnPrimary,
  Card,
  input,
  PageHeader,
  State,
  useLoad,
} from "@/components/admin/ui";
import { api, getList, type AdminSchool } from "@/lib/admin-api";

type Item = { schoolId: number; name: string; city: string };
type Section = {
  id: number;
  key: string;
  title: string;
  isActive: boolean;
  sortOrder: number;
  startAt: string | null;
  endAt: string | null;
  live: boolean;
  items: Item[];
};
const PRESETS = [
  ["featured", "Featured schools", 10],
  ["recommended", "Recommended for you", 20],
  ["rankings", "Top ranked schools", 30],
  ["board-cbse", "CBSE schools", 40],
  ["board-icse", "ICSE schools", 50],
  ["budget-low", "Budget-friendly schools", 60],
] as const;
const local = (iso: string | null) =>
  iso ?
    new Date(
      new Date(iso).getTime() - new Date(iso).getTimezoneOffset() * 60000,
    )
      .toISOString()
      .slice(0, 16)
  : "";
const err = (e: unknown) => (e instanceof Error ? e.message : "Failed");

function Editor({
  sec,
  onSaved,
}: Readonly<{ sec: Section; onSaved: () => void }>) {
  const [f, setF] = useState({
    title: sec.title,
    isActive: sec.isActive,
    sortOrder: sec.sortOrder,
    startAt: local(sec.startAt),
    endAt: local(sec.endAt),
  });
  const [items, setItems] = useState<Item[]>(sec.items);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<AdminSchool[]>([]);
  const [m, setM] = useState<string | null>(null);
  async function search(v: string) {
    setQ(v);
    if (v.length < 2) {
      setFound([]);
      return;
    }
    try {
      setFound(
        (
          await getList<AdminSchool>(
            `/admin/schools?status=approved&limit=8&q=${encodeURIComponent(v)}`,
          )
        ).data,
      );
    } catch {
      setFound([]);
    }
  }
  // const move = (i: number, d: number) => {
  //   const n = [...items];
  //   const j = i + d;
  //   if (j < 0 || j >= n.length) return;
  //   [n[i], n[j]] = [n[j], n[i]];
  //   setItems(n);
  // };

  const move = (i: number, d: number) => {
    const n = [...items];
    const j = i + d;

    if (i < 0 || i >= n.length || j < 0 || j >= n.length) return;

    const current = n[i];
    const target = n[j];

    if (current === undefined || target === undefined) return;

    n[i] = target;
    n[j] = current;

    setItems(n);
  };

  async function save() {
    setM(null);
    try {
      await api(`/super-admin/home-sections/${sec.id}`, "PUT", {
        title: f.title,
        isActive: f.isActive,
        sortOrder: Number(f.sortOrder),
        startAt: f.startAt ? new Date(f.startAt).toISOString() : null,
        endAt: f.endAt ? new Date(f.endAt).toISOString() : null,
      });
      await api(`/super-admin/home-sections/${sec.id}/items`, "PUT", {
        schoolIds: items.map((i) => i.schoolId),
      });
      setM("Saved. The website picks it up after its cache refreshes.");
      onSaved();
    } catch (e) {
      setM(err(e));
    }
  }
  async function del() {
    if (
      !confirm(
        `Delete the section "${sec.title}"? The website goes back to its automatic rules for it.`,
      )
    )
      return;
    try {
      await api(`/super-admin/home-sections/${sec.id}`, "DELETE");
      onSaved();
    } catch (e) {
      setM(err(e));
    }
  }
  return (
    <Card
      title={`${sec.title}  ·  ${sec.key}`}
      action={<Badge value={sec.live ? "active" : "draft"} />}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <label className="text-sm">
          Title
          <input
            className={`${input} mt-1`}
            value={f.title}
            onChange={(e) => setF({ ...f, title: e.target.value })}
          />
        </label>
        <label className="text-sm">
          Order (lower = higher on the page)
          <input
            type="number"
            className={`${input} mt-1`}
            value={f.sortOrder}
            onChange={(e) => setF({ ...f, sortOrder: Number(e.target.value) })}
          />
        </label>
        <label className="text-sm">
          Show from (optional)
          <input
            type="datetime-local"
            className={`${input} mt-1`}
            value={f.startAt}
            onChange={(e) => setF({ ...f, startAt: e.target.value })}
          />
        </label>
        <label className="text-sm">
          Show until (optional)
          <input
            type="datetime-local"
            className={`${input} mt-1`}
            value={f.endAt}
            onChange={(e) => setF({ ...f, endAt: e.target.value })}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={f.isActive}
            onChange={(e) => setF({ ...f, isActive: e.target.checked })}
          />
          Active (empty or inactive = the automatic rules are used)
        </label>
      </div>
      <p className="mb-2 mt-5 text-sm font-semibold">
        Schools in this section ({items.length})
      </p>
      <ol className="space-y-1.5">
        {items.map((it, i) => (
          <li
            key={it.schoolId}
            className="flex items-center gap-2 rounded-lg border border-(--ad-line) px-3 py-2 text-sm"
          >
            <span className="w-6 text-(--ad-muted)">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate font-medium">
              {it.name}{" "}
              <span className="font-normal text-(--ad-muted)">{it.city}</span>
            </span>
            <button
              className={btn}
              onClick={() => move(i, -1)}
              aria-label="Move up"
            >
              ↑
            </button>
            <button
              className={btn}
              onClick={() => move(i, 1)}
              aria-label="Move down"
            >
              ↓
            </button>
            <button
              className={btnDanger}
              onClick={() =>
                setItems(items.filter((x) => x.schoolId !== it.schoolId))
              }
            >
              Remove
            </button>
          </li>
        ))}
        {items.length === 0 && (
          <li className="text-sm text-(--ad-muted)">
            No schools yet: the automatic rules apply.
          </li>
        )}
      </ol>
      <div className="mt-3 max-w-md">
        <input
          className={input}
          placeholder="Add a live school: type its name"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        {found.length > 0 && (
          <ul className="mt-1 rounded-lg border border-(--ad-line) bg-white">
            {found
              .filter((s) => !items.some((i) => i.schoolId === Number(s.id)))
              .map((s) => (
                <li key={s.id}>
                  <button
                    className="block w-full px-3 py-2 text-left text-sm hover:bg-slate-50"
                    onClick={() => {
                      setItems([
                        ...items,
                        { schoolId: Number(s.id), name: s.name, city: s.city },
                      ]);
                      setQ("");
                      setFound([]);
                    }}
                  >
                    {s.name} <span className="text-(--ad-muted)">{s.city}</span>
                  </button>
                </li>
              ))}
          </ul>
        )}
      </div>
      {m && (
        <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm" role="status">
          {m}
        </p>
      )}
      <div className="mt-4 flex gap-2">
        <button className={btnPrimary} onClick={save}>
          Save section
        </button>
        <button className={btnDanger} onClick={del}>
          Delete section
        </button>
      </div>
    </Card>
  );
}

export default function HomeSections() {
  const { data, error, loading, reload } = useLoad(
    () => api<{ data: Section[] }>("/super-admin/home-sections"),
    [],
  );
  const [m, setM] = useState<string | null>(null);
  async function create(key: string, title: string, sortOrder: number) {
    setM(null);
    try {
      await api("/super-admin/home-sections", "POST", {
        key,
        title,
        sortOrder,
        isActive: true,
      });
      reload();
    } catch (e) {
      setM(err(e));
    }
  }
  const have = new Set(data?.data.map((s) => s.key));
  return (
    <div className="space-y-5">
      <PageHeader
        title="Home sections"
        subtitle="Choose which live schools appear in each block of the home page, and in what order."
      />
      {m && (
        <p
          className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700"
          role="alert"
        >
          {m}
        </p>
      )}
      <State loading={loading && !data} error={error}>
        <Card title="Add a section">
          <div className="flex flex-wrap gap-2">
            {PRESETS.filter(([k]) => !have.has(k)).map(([k, t, o]) => (
              <button key={k} className={btn} onClick={() => create(k, t, o)}>
                + {t}
              </button>
            ))}
            {PRESETS.every(([k]) => have.has(k)) && (
              <span className="text-sm text-(--ad-muted)">
                All standard sections exist.
              </span>
            )}
          </div>
        </Card>
        {data?.data.map((s) => (
          <Editor
            key={`${s.id}-${s.items.length}-${s.title}`}
            sec={s}
            onSaved={reload}
          />
        ))}
      </State>
    </div>
  );
}

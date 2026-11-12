"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import PhotoManager from "@/components/admin/PhotoManager";
import { btn, btnPrimary, Card, input } from "@/components/admin/ui";
import { api, ApiFail, type AppUser, type OwnerSchool } from "@/lib/admin-api";

const STEPS = [
  "Type",
  "Basics",
  "Location",
  "Facilities",
  "Website",
  "Fees & about",
  "Photos",
  "Review",
] as const;
const BOARDS = [
  "CBSE",
  "ICSE",
  "ISC",
  "IB",
  "Cambridge (IGCSE)",
  "State Board",
  "NIOS",
];
const FALLBACK_FACILITIES: Record<string, string[]> = {
  Infrastructure: ["Library", "Smart classes", "Canteen", "Medical room"],
  Lab: ["Science labs", "Computer lab"],
  "Sports and Fitness": ["Sports ground", "Swimming pool"],
  "Safety and Security": ["CCTV"],
  Boarding: ["Hostel"],
  "Extra Curricular": ["Music and arts"],
  Other: ["Transport"],
};

// type F = Record<string, string>

type F = {
  type: string;
  parentId: string;
  branchName: string;
  name: string;
  classes: string;
  gender: string;
  medium: string;
  address: string;
  area: string;
  city: string;
  state: string;
  pin: string;
  lat: string;
  lng: string;
  website: string;
  udiseCode: string;
  email: string;
  phone: string;
  description: string;
  feeMin: string;
  feeMax: string;
  applicationFee: string;
  founded: string;
  highlights: string;
  languages: string;
};

const BLANK: F = {
  type: "Day School",
  parentId: "",
  branchName: "",
  name: "",
  classes: "Nursery - 12",
  gender: "Co-ed",
  medium: "English",
  address: "",
  area: "",
  city: "",
  state: "",
  pin: "",
  lat: "",
  lng: "",
  website: "",
  udiseCode: "",
  email: "",
  phone: "",
  description: "",
  feeMin: "",
  feeMax: "",
  applicationFee: "",
  founded: "",
  highlights: "",
  languages: "",
};

const Field = ({
  label,
  children,
  hint,
}: Readonly<{ label: string; children: ReactNode; hint?: string }>) => (
  <label className="block text-sm font-medium text-slate-700">
    {label}
    <div className="mt-1">{children}</div>
    {hint && (
      <span className="mt-1 block text-xs font-normal text-slate-500">
        {hint}
      </span>
    )}
  </label>
);
const list = (s: string) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

/** Add-school wizard. Every step saves a draft on the server, so the owner can leave and continue later (?id=<school id>). */
function Wizard() {
  const router = useRouter();
  const params = useSearchParams();
  const [owner, setOwner] = useState<AppUser | null>(null);
  const [step, setStep] = useState(0);
  const [id, setId] = useState<number | null>(
    params.get("id") ? Number(params.get("id")) : null,
  );
  const [f, setF] = useState<F>(BLANK);
  const [boards, setBoards] = useState<string[]>([]);
  const [hostel, setHostel] = useState(false);
  const [admissionsOpen, setAdmissionsOpen] = useState(true);
  const [picked, setPicked] = useState<Record<string, string[]>>({});
  const [catalog, setCatalog] =
    useState<Record<string, string[]>>(FALLBACK_FACILITIES);
  const [parents, setParents] = useState<OwnerSchool[]>([]);
  const [isBranch, setIsBranch] = useState(false);
  const [site, setSite] = useState<{ ok: boolean; text: string } | null>(null);
  const [verif, setVerif] = useState<{
    email: boolean;
    code: string;
    demo?: string;
    sent: boolean;
  }>({ email: false, code: "", sent: false });
  const [missing, setMissing] = useState<
    { field: string; message: string }[] | null
  >(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(
    null,
  );
  const dirty = useRef(false);

  const set =
    (k: string) =>
    (
      e: ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) => {
      dirty.current = true;
      setF((p) => ({ ...p, [k]: e.target.value }));
    };
  const err = (e: unknown) =>
    setMsg({
      tone: "err",
      text: e instanceof Error ? e.message : "Something went wrong",
    });
  const locked = useRef(false);

  useEffect(() => {
    api<{ data: AppUser | null }>("/auth/me")
      .then((r) =>
        r.data && r.data.role === "school_owner" ?
          setOwner(r.data)
        : router.replace("/owner/login"),
      )
      .catch(() => router.replace("/owner/login"));
  }, [router]);
  useEffect(() => {
    if (!owner) return;
    api<{ data: OwnerSchool[] }>("/owner/schools")
      .then((r) => setParents(r.data))
      .catch(() => null);
    api<{ data: Record<string, string[]> }>("/facility-catalog")
      .then((r) => {
        if (Object.keys(r.data).length) setCatalog(r.data);
      })
      .catch(() => null);
  }, [owner]);
  // Resume a draft: /owner/schools/new?id=12
  useEffect(() => {
    if (!owner || !id || f.name) return;
    api<{ data: OwnerSchool & Record<string, unknown> }>(`/owner/schools/${id}`)
      .then(({ data: s }) => {
        locked.current = !["draft", "rejected", "info_requested"].includes(
          s.status,
        );
        setF({
          ...BLANK,
          type: s.type,
          name: s.name,
          branchName: s.branchName ?? "",
          classes: s.classes,
          gender: s.gender ?? "Co-ed",
          medium: String(s.medium ?? "English"),
          address: s.address ?? "",
          area: s.area ?? "",
          city: s.city,
          state: s.state,
          website: s.website ?? "",
          udiseCode: s.verification?.udiseCode ?? "",
          email: s.email ?? "",
          phone: s.phone ?? "",
          description: s.description ?? "",
          feeMin: s.feeMin ? String(s.feeMin) : "",
          feeMax: s.feeMax ? String(s.feeMax) : "",
          applicationFee: s.applicationFee ? String(s.applicationFee) : "",
          founded: s.founded ? String(s.founded) : "",
          highlights: (s.highlights ?? []).join(", "),
          languages: (s.languages ?? []).join(", "),
        });
        setBoards(s.boards ?? []);
        setHostel(Boolean(s.hostel));
        setAdmissionsOpen(s.admissionsOpen !== false);
        setVerif((v) => ({
          ...v,
          email: Boolean(s.verification?.emailVerifiedAt),
        }));
        setIsBranch(s.isMainCampus === false);
        const names = new Set(s.facilities ?? []);
        const byGroup: Record<string, string[]> = {};
        for (const [g, items] of Object.entries(catalog)) {
          const on = items.filter((n) => names.has(n));
          if (on.length) byGroup[g] = on;
        }
        setPicked(byGroup);
      })
      .catch(err);
  }, [owner, id, f.name, catalog]);
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, []);

  const patchBody = useMemo(
    () => () => {
      const b: Record<string, unknown> = {
        classes: f.classes,
        gender: f.gender,
        medium: f.medium,
        address: [f.address, f.pin && `PIN ${f.pin}`]
          .filter(Boolean)
          .join(", "),
        area: f.area,
        website: f.website,
        email: f.email,
        phone: f.phone,
        description: f.description,
        hostel,
        admissionsOpen,
        boards,
        highlights: list(f.highlights),
        languages: list(f.languages),
      };
      for (const k of [
        "feeMin",
        "feeMax",
        "applicationFee",
        "founded",
      ] as const)
        if (f[k]) b[k] = Number(f[k]);
      for (const k of Object.keys(b)) if (b[k] === "") delete b[k];
      if (!locked.current)
        Object.assign(b, {
          name: f.name,
          type: f.type,
          city: f.city,
          state: f.state,
          ...(f.branchName ? { branchName: f.branchName } : {}),
          ...(f.udiseCode ? { udiseCode: f.udiseCode } : {}),
        });
      return b;
    },
    [f, hostel, admissionsOpen, boards],
  );

  /** Saves the draft. The school is created the first time enough fields exist (name, city, state). */
  async function save(): Promise<number | null> {
    if (id) {
      await api(`/owner/schools/${id}`, "PATCH", patchBody());
      dirty.current = false;
      return id;
    }
    if (!f.name || !f.city || !f.state) return null;
    if (isBranch && f.parentId) {
      const r = await api<{ data: OwnerSchool }>(
        `/owner/schools/${f.parentId}/branch`,
        "POST",
        {
          branchName: f.branchName || f.city,
          city: f.city,
          state: f.state,
          area: f.area,
          address: f.address,
        },
      );
      setId(r.data.id);
      await api(`/owner/schools/${r.data.id}`, "PATCH", patchBody());
      dirty.current = false;
      router.replace(`/owner/schools/new?id=${r.data.id}`);
      return r.data.id;
    }
    const r = await api<{ data: OwnerSchool }>(
      "/owner/schools",
      "POST",
      patchBody(),
    );
    setId(r.data.id);
    dirty.current = false;
    router.replace(`/owner/schools/new?id=${r.data.id}`);
    return r.data.id;
  }

  const go = async (to: number) => {
    setMsg(null);
    setBusy(true);
    try {
      if (step === 0 && to > 0 && isBranch && !f.parentId)
        throw new Error("Choose the school this is a branch of");
      if (step === 1 && to > 1 && (!f.name.trim() || !boards.length))
        throw new Error("Enter the school name and choose at least one board");
      if (
        step === 2 &&
        to > 2 &&
        (!f.city.trim() || !f.state.trim() || !f.address.trim())
      )
        throw new Error("Enter the address, city and state");
      // if (isBranch && step === 0 && to > 0) {
      //   setF((p) => ({
      //     ...p,
      //     name:
      //       parents.find((x) => String(x.id) === p.parentId)?.name ?? p.name,
      //   }));
      // }

      if (isBranch && step === 0 && to > 0) {
        setF((p) => ({
          ...p,
          name:
            parents.find((x) => String(x.id) === p.parentId)?.name ??
            p.name ??
            "",
        }));
      }

      if (step >= 2 || id) await save();
      if (step === 3 && id) await saveFacilities(id);
      if (to === 7 && id)
        setMissing(
          (
            await api<{
              data: { missing: { field: string; message: string }[] };
            }>(`/owner/schools/${id}/missing`)
          ).data.missing,
        );
      setStep(to);
    } catch (e) {
      err(e);
    } finally {
      setBusy(false);
    }
  };

  async function saveFacilities(sid: number) {
    const items = Object.entries(picked).flatMap(([group, names]) =>
      names.map((name) => ({ group, name })),
    );
    await api(`/owner/schools/${sid}/facilities`, "PUT", { items });
  }
  const toggleFac = (g: string, n: string) => {
    dirty.current = true;
    setPicked((p) => {
      const cur = p[g] ?? [];
      return {
        ...p,
        [g]: cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n],
      };
    });
  };

  async function checkSite() {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{
        data: { ok: boolean; url: string; reason?: string };
      }>("/owner/website/check", "POST", {
        url: f.website,
        ...(id ? { schoolId: id } : {}),
      });
      setSite({
        ok: r.data.ok,
        text:
          r.data.ok ?
            `Reachable: ${r.data.url}`
          : (r.data.reason ?? "Not reachable"),
      });
      if (r.data.ok) setF((p) => ({ ...p, website: r.data.url }));
    } catch (e) {
      err(e);
    } finally {
      setBusy(false);
    }
  }
  async function sendCode() {
    setBusy(true);
    setMsg(null);
    try {
      const sid = id ?? (await save());
      if (!sid) throw new Error("Fill the school email first");
      await save();
      const r = await api<{ demoCode?: string }>(
        `/owner/schools/${sid}/verify/request`,
        "POST",
      );
      setVerif((v) => ({
        ...v,
        sent: true,
        ...(r.demoCode ? { demo: r.demoCode } : {}),
      }));
    } catch (e) {
      err(e);
    } finally {
      setBusy(false);
    }
  }
  async function confirmCode() {
    setBusy(true);
    try {
      await api(`/owner/schools/${id}/verify/confirm`, "POST", {
        code: verif.code,
      });
      setVerif((v) => ({ ...v, email: true }));
      setMsg({ tone: "ok", text: "Email verified." });
    } catch (e) {
      err(e);
    } finally {
      setBusy(false);
    }
  }
  async function submit() {
    setBusy(true);
    setMsg(null);
    try {
      await api(`/owner/schools/${id}/submit`, "POST");
      dirty.current = false;
      router.push("/owner/dashboard");
    } catch (e) {
      err(e);
      if (e instanceof ApiFail) setStep(7);
    } finally {
      setBusy(false);
    }
  }

  if (!owner)
    return (
      <main className="admin-surface grid min-h-screen place-items-center">
        Checking your sign-in…
      </main>
    );
  const needsEmailBeforeSend = !f.email;
  const siteBlocks = step === 4 && site?.ok !== true; // BLOCKED until the website is reachable (the server re-checks at submit)
  const back = step > 0;
  const next = step < 7;

  return (
    <main className="admin-surface min-h-screen p-3 sm:p-6">
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold sm:text-2xl">
              {isBranch ? "Add a branch" : "Add a school"}
            </h1>
            <p className="text-xs text-(--ad-muted)">
              Saved as a draft on every step. You can leave and continue later.
            </p>
          </div>
          <Link href="/owner/dashboard" className={btn}>
            Back to panel
          </Link>
        </div>

        <ol className="flex gap-1.5 overflow-x-auto pb-1" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s} className="min-w-fit flex-1">
              <button
                disabled={busy || (i > 1 && !id && i > step)}
                onClick={() => (i <= step || id ? void go(i) : undefined)}
                className={`w-full rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                  i === step ? "bg-(--ad-primary) text-white shadow"
                  : i < step ? "bg-(--ad-primary-soft) text-(--ad-primary)"
                  : "bg-white text-(--ad-muted) ring-1 ring-(--ad-line)"
                }`}
              >
                <span className="mr-1 opacity-70">{i + 1}</span>
                {s}
              </button>
            </li>
          ))}
        </ol>

        {msg && (
          <p
            role={msg.tone === "err" ? "alert" : "status"}
            className={`rounded-xl p-3 text-sm ${msg.tone === "err" ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}
          >
            {msg.text}
          </p>
        )}

        <Card title={`Step ${step + 1} · ${STEPS[step]}`}>
          {step === 0 && (
            <div className="grid gap-4">
              <Field label="School type">
                <select
                  className={input}
                  value={f.type}
                  onChange={set("type")}
                  disabled={locked.current}
                >
                  {["Day School", "Boarding School", "Play School"].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Field>
              <fieldset className="rounded-xl bg-slate-50 p-3 text-sm">
                <legend className="px-1 font-medium text-slate-700">
                  Is this a branch of a school you already listed?
                </legend>
                <label className="mr-5 inline-flex items-center gap-2">
                  <input
                    type="radio"
                    checked={!isBranch}
                    onChange={() => setIsBranch(false)}
                    disabled={Boolean(id)}
                  />
                  No, a new school
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="radio"
                    checked={isBranch}
                    onChange={() => setIsBranch(true)}
                    disabled={Boolean(id) || parents.length === 0}
                  />
                  Yes, a branch
                  {parents.length === 0 && " (you have no school yet)"}
                </label>
                {isBranch && !id && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Field label="Parent school">
                      <select
                        className={input}
                        value={f.parentId}
                        onChange={set("parentId")}
                      >
                        <option value="">Choose…</option>
                        {parents.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                            {p.branchName ? ` (${p.branchName})` : ""}, {p.city}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field
                      label="Branch name"
                      hint="For example: Whitefield campus"
                    >
                      <input
                        className={input}
                        value={f.branchName}
                        onChange={set("branchName")}
                      />
                    </Field>
                  </div>
                )}
              </fieldset>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="School name">
                <input
                  className={input}
                  value={f.name}
                  onChange={set("name")}
                  disabled={locked.current || (isBranch && Boolean(f.parentId))}
                />
              </Field>
              <Field label="Classes" hint="For example Nursery - 12">
                <input
                  className={input}
                  value={f.classes}
                  onChange={set("classes")}
                />
              </Field>
              <Field label="Gender">
                <select
                  className={input}
                  value={f.gender}
                  onChange={set("gender")}
                >
                  {["Co-ed", "Boys", "Girls"].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Field>
              <Field label="Medium">
                <input
                  className={input}
                  value={f.medium}
                  onChange={set("medium")}
                />
              </Field>
              <fieldset className="sm:col-span-2">
                <legend className="mb-1 text-sm font-medium text-slate-700">
                  Boards
                </legend>
                <div className="flex flex-wrap gap-2">
                  {BOARDS.map((b) => (
                    <label
                      key={b}
                      className={`cursor-pointer rounded-full px-3 py-1.5 text-sm ring-1 transition ${boards.includes(b) ? "bg-(--ad-primary-soft) font-semibold text-(--ad-primary) ring-(--ad-primary)" : "bg-white ring-(--ad-line)"}`}
                    >
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={boards.includes(b)}
                        onChange={() => {
                          dirty.current = true;
                          setBoards((p) =>
                            p.includes(b) ?
                              p.filter((x) => x !== b)
                            : [...p, b],
                          );
                        }}
                      />
                      {b}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={hostel}
                  onChange={(e) => {
                    dirty.current = true;
                    setHostel(e.target.checked);
                  }}
                />
                Hostel available
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={admissionsOpen}
                  onChange={(e) => {
                    dirty.current = true;
                    setAdmissionsOpen(e.target.checked);
                  }}
                />
                Admissions open
              </label>
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Address">
                <input
                  className={input}
                  value={f.address}
                  onChange={set("address")}
                />
              </Field>
              <Field label="Area / locality">
                <input
                  className={input}
                  value={f.area}
                  onChange={set("area")}
                />
              </Field>
              <Field label="City">
                <input
                  className={input}
                  value={f.city}
                  onChange={set("city")}
                  disabled={locked.current}
                />
              </Field>
              <Field label="State">
                <input
                  className={input}
                  value={f.state}
                  onChange={set("state")}
                  disabled={locked.current}
                />
              </Field>
              <Field label="PIN code">
                <input
                  className={input}
                  inputMode="numeric"
                  maxLength={6}
                  value={f.pin}
                  onChange={set("pin")}
                />
              </Field>
              <p className="self-end text-xs text-slate-500 sm:col-span-1">
                Map pin: the public page uses the address. Exact latitude and
                longitude can be set by the admin.
              </p>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <p className="text-sm text-slate-500">
                Tick everything your school has. Missing something? Add it under
                “Other”; the admin reviews custom items.
              </p>
              {Object.entries(catalog).map(([g, items]) => (
                <fieldset key={g}>
                  <legend className="mb-1.5 text-sm font-semibold text-(--ad-ink)">
                    {g}
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {items.map((n) => {
                      const on = picked[g]?.includes(n);
                      return (
                        <label
                          key={n}
                          className={`cursor-pointer rounded-full px-3 py-1.5 text-sm ring-1 transition ${on ? "bg-(--ad-primary-soft) font-semibold text-(--ad-primary) ring-(--ad-primary)" : "bg-white ring-(--ad-line)"}`}
                        >
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={Boolean(on)}
                            onChange={() => toggleFac(g, n)}
                          />
                          {n}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = new FormData(e.currentTarget).get("other");
                  const n = String(v ?? "").trim();
                  if (!n) return;
                  setCatalog((c) => ({
                    ...c,
                    Other: [...new Set([...(c["Other"] ?? []), n])],
                  }));
                  toggleFac("Other", n);
                  e.currentTarget.reset();
                }}
              >
                <input
                  name="other"
                  className={input}
                  placeholder="Add another facility"
                  maxLength={120}
                />
                <button className={btn}>Add</button>
              </form>
            </div>
          )}

          {step === 4 && (
            <div className="grid gap-4">
              <Field
                label="School website"
                hint="We open the address to make sure it works. You cannot continue until it is reachable."
              >
                <div className="flex gap-2">
                  <input
                    className={input}
                    placeholder="https://myschool.edu.in"
                    value={f.website}
                    onChange={(e) => {
                      dirty.current = true;
                      setSite(null);
                      setF((p) => ({ ...p, website: e.target.value }));
                    }}
                  />
                  <button
                    type="button"
                    className={btnPrimary}
                    onClick={checkSite}
                    disabled={busy || f.website.length < 4}
                  >
                    Check website
                  </button>
                </div>
              </Field>
              {site && (
                <p
                  role="status"
                  className={`rounded-xl p-2.5 text-sm ${site.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}
                >
                  {site.ok ? "✓ " : "✕ "}
                  {site.text}
                </p>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="School email">
                  <input
                    className={input}
                    type="email"
                    value={f.email}
                    onChange={(e) => {
                      dirty.current = true;
                      setVerif((v) => ({ ...v, email: false }));
                      setF((p) => ({ ...p, email: e.target.value }));
                    }}
                  />
                </Field>
                <Field label="Phone">
                  <input
                    className={input}
                    inputMode="tel"
                    value={f.phone}
                    onChange={set("phone")}
                  />
                </Field>
                <Field label="UDISE code" hint="11 digits">
                  <input
                    className={input}
                    inputMode="numeric"
                    maxLength={11}
                    value={f.udiseCode}
                    onChange={set("udiseCode")}
                    disabled={locked.current}
                  />
                </Field>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-sm">
                <p className="font-semibold">
                  {verif.email ?
                    "✓ Email verified"
                  : "○ Email not verified yet"}
                </p>
                {!verif.email && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className={btn}
                      disabled={busy || needsEmailBeforeSend}
                      onClick={sendCode}
                    >
                      {verif.sent ? "Resend code" : "Send code"}
                    </button>
                    {verif.sent && (
                      <>
                        <input
                          className={`${input} w-36`}
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="6-digit code"
                          value={verif.code}
                          onChange={(e) =>
                            setVerif((v) => ({ ...v, code: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          className={btnPrimary}
                          disabled={busy || verif.code.length !== 6}
                          onClick={confirmCode}
                        >
                          Verify
                        </button>
                        <span className="text-xs text-slate-500">
                          Demo mode: {verif.demo ?? "123456"} works.
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Yearly fee from (₹)">
                <input
                  className={input}
                  inputMode="numeric"
                  value={f.feeMin}
                  onChange={set("feeMin")}
                />
              </Field>
              <Field label="Yearly fee up to (₹)">
                <input
                  className={input}
                  inputMode="numeric"
                  value={f.feeMax}
                  onChange={set("feeMax")}
                />
              </Field>
              <Field label="Application fee (₹)">
                <input
                  className={input}
                  inputMode="numeric"
                  value={f.applicationFee}
                  onChange={set("applicationFee")}
                />
              </Field>
              <Field label="Founded (year)">
                <input
                  className={input}
                  inputMode="numeric"
                  maxLength={4}
                  value={f.founded}
                  onChange={set("founded")}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Description">
                  <textarea
                    className={input}
                    rows={4}
                    value={f.description}
                    onChange={set("description")}
                  />
                </Field>
              </div>
              <Field label="Highlights (comma separated)">
                <input
                  className={input}
                  value={f.highlights}
                  onChange={set("highlights")}
                />
              </Field>
              <Field label="Languages (comma separated)">
                <input
                  className={input}
                  value={f.languages}
                  onChange={set("languages")}
                />
              </Field>
            </div>
          )}

          {step === 6 &&
            (id ?
              <div>
                <p className="mb-3 text-sm text-slate-500">
                  Add a cover photo and gallery. Every photo is reviewed by the
                  admin; a pending photo is enough to submit.
                </p>
                <PhotoManager schoolId={id} base="/owner" />
              </div>
            : <p className="text-sm text-amber-700">
                Complete the earlier steps first so the draft exists.
              </p>)}

          {step === 7 && (
            <div className="space-y-3">
              {missing === null ?
                <p className="text-sm text-slate-500">Checking…</p>
              : missing.length === 0 ?
                <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
                  ✓ Everything is complete. Press “Submit for review”.
                </p>
              : <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                  <p className="mb-1 font-semibold">Still missing:</p>
                  <ul className="list-inside list-disc space-y-0.5">
                    {missing.map((m) => (
                      <li key={m.field + m.message}>{m.message}</li>
                    ))}
                  </ul>
                </div>
              }
              <p className="text-xs text-slate-500">
                The server checks all of this again when you submit, including
                that your website is reachable right now.
              </p>
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-(--ad-line) pt-4">
            <button
              className={btn}
              disabled={!back || busy}
              onClick={() => void go(step - 1)}
            >
              Back
            </button>
            <div className="flex gap-2">
              {id && (
                <button
                  className={btn}
                  disabled={busy}
                  onClick={() => {
                    setBusy(true);
                    save()
                      .then(() => setMsg({ tone: "ok", text: "Draft saved." }))
                      .catch(err)
                      .finally(() => setBusy(false));
                  }}
                >
                  Save draft
                </button>
              )}
              {next && (
                <button
                  className={btnPrimary}
                  disabled={busy || siteBlocks}
                  onClick={() => void go(step + 1)}
                >
                  {busy ? "Saving…" : "Next"}
                </button>
              )}
              {!next && (
                <button
                  className={btnPrimary}
                  disabled={busy || !id || (missing?.length ?? 1) > 0}
                  onClick={submit}
                >
                  Submit for review
                </button>
              )}
            </div>
          </div>
        </Card>
      </div>
    </main>
  );
}

export default function NewSchoolPage() {
  return (
    <Suspense fallback={null}>
      <Wizard />
    </Suspense>
  );
}

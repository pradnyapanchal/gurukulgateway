"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type SyntheticEvent } from "react";
import { api, ApiFail, fileToDataUrl, removeSchoolImages, thumb } from "@/lib/admin-api";
import RelatedPicksEditor from "./RelatedPicksEditor";
import {
  AreaField,
  Grid,
  LinesField,
  NumberField,
  RowsEditor,
  Section,
  SelectField,
  Tabs,
  TextField,
  Toast,
  Toggle,
  type Column,
  type Row,
} from "./fields";
import PhotoManager from "./PhotoManager";
import {
  Badge,
  btn,
  btnDanger,
  btnPrimary,
  Card,
  ConfirmDialog,
  PageHeader,
  State,
} from "./ui";

/* ------------------------------------------------------------------ constants */
const TYPES = ["Day School", "Boarding School", "Play School"] as const;
const GENDERS = ["Co-ed", "Boys", "Girls"] as const;
const STATUSES = [
  { value: "approved", label: "Published (live on the website)" },
  { value: "draft", label: "Draft" },
  { value: "pending", label: "Pending review" },
  { value: "info_requested", label: "More information requested" },
  { value: "rejected", label: "Rejected" },
  { value: "suspended", label: "Suspended" },
  { value: "archived", label: "Archived (hidden)" },
];
const SESSIONS = ["2026-2027", "2027-2028"] as const;
const BOARDS = [
  "CBSE",
  "ICSE",
  "IB",
  "IGCSE",
  "State Board",
  "Cambridge",
  "NIOS",
] as const;
const CLASSES = [
  "Playgroup",
  "Nursery",
  "LKG",
  "UKG",
  ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`),
];

const TEXT_KEYS = [
  "name",
  "branchName",
  "type",
  "gender",
  "classes",
  "medium",
  "session",
  "academicSession",
  "founded",
  "boardingType",
  "state",
  "city",
  "area",
  "locality",
  "pincode",
  "affiliationNo",
  "schoolTiming",
  "studentCount",
  "teacherCount",
  "about",
  "address",
  "lat",
  "lng",
  "phone",
  "email",
  "website",
  "description",
  "studentTeacherRatio",
  "campusSize",
  "applicationFee",
  "feesNote",
  "feeMin",
  "feeMax",
  "slug",
  "rating",
  "reviews",
  "parentRating",
  "views",
  "sourceUrl",
  "udiseCode",
  "verificationLevel",
  "reviewNote",
  "status",
] as const;
const FEES_NOTE_DEFAULT =
  "Fees shown are approximate for {session}. Please confirm the latest schedule with the school.";
const SOCIAL_KEYS = [
  ["facebook", "Facebook page"],
  ["instagram", "Instagram"],
  ["youtube", "YouTube channel"],
  ["x", "X (Twitter)"],
  ["linkedin", "LinkedIn"],
] as const;
const NUMBER_KEYS: readonly string[] = [
  "studentCount",
  "teacherCount",
  "founded",
  "lat",
  "lng",
  "applicationFee",
  "feeMin",
  "feeMax",
  "rating",
  "reviews",
  "parentRating",
  "views",
];
const OPTIONAL_TEXT: readonly string[] = [
  "slug",
  "udiseCode",
  "verificationLevel",
];
const FLAG_KEYS = [
  "isMainCampus",
  "hostel",
  "admissionsOpen",
  "international",
  "verified",
  "partner",
  "pinRecommended",
] as const;
const LIST_KEYS = [
  "boards",
  "categories",
  "highlights",
  "awards",
  "languages",
  "documentsRequired",
  "documentsOptional",
  "admissionSteps",
] as const;

type Rec = Record<string, unknown>;
type Text = Record<string, string>;
type Flags = Record<string, boolean>;
type Lists = Record<string, string[]>;
interface Owner {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
}
interface FacilityRow extends Row {
  group: string;
  name: string;
  description: string;
  available: boolean;
}
interface Payload {
  school: Rec;
  owner: Owner | null;
  classFees: Rec[];
  results: Rec[];
  videos: Rec[];
  resources: Rec[];
  facilities: Rec[];
  catalog: Record<string, string[]>;
  groups: string[];
}

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const money = (v: unknown) => (v ? String(v) : "");
const clean = (xs: string[]) => xs.map((x) => x.trim()).filter(Boolean);
const blankOf = (cols: readonly Column[]): Row =>
  Object.fromEntries(cols.map((c) => [c.key, c.kind === "check" ? true : ""]));
const empty = (r: Row) =>
  Object.values(r).every((v) => typeof v !== "string" || v.trim() === "");

/* Column layouts for each table */
export interface ClassFeeItem {
  className: string;
  session: string;
  annualFee: number;
  monthlyFee: number;
  oneTimeFee: number;
  firstYearTotal?: number;
  applyBy: string;
  minAge: string;
  ageAsOn?: string;
  open: boolean;
}
const RESULT_COLS: readonly Column[] = [
  { key: "year", label: "Year", kind: "number", placeholder: "2025" },
  { key: "board", label: "Board", placeholder: "CBSE" },
  {
    key: "level",
    label: "Level",
    kind: "select",
    options: ["Class 10", "Class 12"],
  },
  { key: "passPercent", label: "Pass %", kind: "number" },
  { key: "distinction", label: "Distinction %", kind: "number" },
  { key: "topScore", label: "Top score", placeholder: "96%" },
];
const VIDEO_COLS: readonly Column[] = [
  { key: "title", label: "Title", span: 2, placeholder: "Campus tour" },
  {
    key: "youtubeId",
    label: "YouTube link or video id",
    span: 2,
    placeholder: "https://youtu.be/…",
  },
];
const RESOURCE_COLS: readonly Column[] = [
  { key: "title", label: "Title", placeholder: "Prospectus" },
  { key: "description", label: "Description", span: 2 },
  { key: "url", label: "Link", placeholder: "https://…" },
];
const FAQ_COLS: readonly Column[] = [
  { key: "q", label: "Question", span: 4 },
  { key: "a", label: "Answer", kind: "area", span: 4 },
];
const ALUMNI_COLS: readonly Column[] = [
  { key: "name", label: "Name" },
  { key: "batch", label: "Batch", placeholder: "2019" },
  { key: "rank", label: "Achievement", placeholder: "AIR 12" },
  { key: "wentTo", label: "Went on to", placeholder: "IIT Delhi" },
  { key: "photo", label: "Photo link", span: 4, placeholder: "https://…" },
];
const FACILITY_COLS: readonly Column[] = [
  { key: "group", label: "Group", kind: "select" },
  { key: "name", label: "Facility name", span: 2 },
  { key: "available", label: "Available", kind: "check" },
  { key: "description", label: "Description", kind: "area", span: 4 },
];

/* ------------------------------------------------------------------ helpers */
function explain(e: unknown): string {
  if (e instanceof ApiFail) {
    const lines = Object.entries(e.details ?? {}).map(
      ([k, v]) =>
        `${k.replace(/^school\./, "").replace(/\./g, " › ")}: ${v.join(", ")}`,
    );
    return lines.length ? `${e.message}\n${lines.join("\n")}` : e.message;
  }
  return e instanceof Error ? e.message : "Something went wrong";
}

function ChipSelect({
  label,
  options,
  value,
  onChange,
}: Readonly<{
  label: string;
  options: readonly string[];
  value: string[];
  onChange: (v: string[]) => void;
}>) {
  const all = [
    ...options,
    ...value.filter((v) => v.trim() && !options.includes(v)),
  ];
  const toggle = (o: string) =>
    onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o]);
  return (
    <fieldset className="min-w-0 sm:col-span-2 xl:col-span-3">
      <legend className="mb-1.5 text-[0.8125rem] font-medium text-(--ad-ink)">
        {label}
      </legend>
      <div className="flex flex-wrap gap-2">
        {all.map((o) => {
          const on = value.includes(o);
          return (
            <button
              key={o}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(o)}
              className={`h-9 rounded-full border px-4 text-[0.8125rem] font-medium transition ${on ? "border-(--ad-primary) bg-(--ad-primary) text-white" : "border-(--ad-line-strong) bg-white text-(--ad-text) hover:border-(--ad-primary)"}`}
            >
              {o}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function FacilityPicker({
  rows,
  onChange,
  catalog,
  groups,
}: Readonly<{
  rows: FacilityRow[];
  onChange: (r: FacilityRow[]) => void;
  catalog: Record<string, string[]>;
  groups: string[];
}>) {
  const inCatalog = (r: FacilityRow) =>
    catalog[r.group]?.includes(r.name) ?? false;
  const find = (g: string, n: string) =>
    rows.find((r) => r.group === g && r.name === n);
  const toggle = (g: string, n: string) => {
    const ex = find(g, n);
    if (ex?.available) onChange(rows.filter((r) => r !== ex));
    else if (ex)
      onChange(rows.map((r) => (r === ex ? { ...r, available: true } : r)));
    else
      onChange([
        ...rows,
        { group: g, name: n, description: "", available: true },
      ]);
  };
  const custom = rows.filter((r) => !inCatalog(r));
  const cols = FACILITY_COLS.map((c) =>
    c.key === "group" ? { ...c, options: groups } : c,
  );
  return (
    <div className="space-y-6">
      <Section
        title="Tick what the school offers"
        description="Ticked items appear in Facilities, Activities & Safety on the profile and in the listing filters."
      >
        <div className="space-y-5">
          {Object.entries(catalog).map(([g, names]) => (
            <fieldset key={g}>
              <legend className="mb-2 text-[0.8125rem] font-semibold text-(--ad-ink)">
                {g}
              </legend>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {names.map((n) => (
                  <Toggle
                    key={n}
                    label={n}
                    checked={Boolean(find(g, n)?.available)}
                    onChange={() => toggle(g, n)}
                  />
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </Section>
      <Section
        title="Your own facilities"
        description="Anything not in the lists above. Add a description to show a short line under the facility name."
      >
        <RowsEditor
          rows={custom}
          noun="Facility"
          columns={cols}
          blank={{ group: "Other", name: "", description: "", available: true }}
          addLabel="Add a facility"
          emptyText="No custom facilities yet."
          onChange={(next) =>
            onChange([
              ...rows.filter(inCatalog),
              ...(next as FacilityRow[]).filter(
                (r) => r.name.trim() || r.description.trim(),
              ),
            ])
          }
        />
      </Section>
    </div>
  );
}

/* ------------------------------------------------------------------ create form (needs only 5 fields, then opens the full editor) */
function NewSchool() {
  const router = useRouter();
  const [f, setF] = useState({
    name: "",
    type: "Day School",
    classes: "Nursery - 12",
    state: "",
    city: "",
    status: "draft",
    feesNote: "",
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function submit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ data: { id: number } }>(
        "/admin/schools",
        "POST",
        f,
      );
      router.replace(`/admin/schools/${r.data.id}`);
    } catch (x) {
      setErr(explain(x));
    } finally {
      setBusy(false);
    }
  }
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="New school"
        subtitle="Start with the basics. The full form (fees, facilities, photos, FAQs …) opens right after you create it."
        actions={
          <Link className={btn} href="/admin/schools">
            Back to schools
          </Link>
        }
      />
      <form onSubmit={submit}>
        <Card title="Basic details">
          <Grid cols={2}>
            <TextField
              label="School name"
              required
              className="sm:col-span-2"
              value={f.name}
              onChange={set("name")}
            />
            <SelectField
              label="School type"
              required
              value={f.type}
              onChange={set("type")}
              options={TYPES}
            />
            <TextField
              label="Classes"
              required
              value={f.classes}
              onChange={set("classes")}
              hint="For example Nursery - 12"
            />
            <TextField
              label="State"
              required
              value={f.state}
              onChange={set("state")}
            />
            <TextField
              label="City"
              required
              value={f.city}
              onChange={set("city")}
            />
            <SelectField
              label="Listing status"
              value={f.status}
              onChange={set("status")}
              options={STATUSES}
              hint="Keep Draft while you fill in the details."
            />
            <AreaField
              label="Fee note (optional)"
              className="sm:col-span-2"
              rows={3}
              maxLength={1000}
              value={f.feesNote}
              onChange={set("feesNote")}
              placeholder={FEES_NOTE_DEFAULT}
              hint="Shown under the Fee Structure table. Leave empty for the standard message. Type {session} to insert the academic session."
            />
          </Grid>
          {err && (
            <p
              className="mt-4 whitespace-pre-line rounded-lg bg-rose-50 p-3 text-sm text-rose-700"
              role="alert"
            >
              {err}
            </p>
          )}
          <div className="mt-5 flex justify-end">
            <button className={btnPrimary} disabled={busy}>
              {busy ? "Creating…" : "Create and continue"}
            </button>
          </div>
        </Card>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ the editor */
const TABS = [
  { id: "basic", label: "Basic details" },
  { id: "location", label: "Location & contact" },
  { id: "facilities", label: "Facilities" },
  { id: "about", label: "About & highlights" },
  { id: "admissions", label: "Admissions info" },
  { id: "faqs", label: "FAQs & alumni" },
  { id: "fees", label: "Fees" },
  { id: "results", label: "Results, videos & resources" },
  { id: "photos", label: "Photos" },
  { id: "related", label: "Related schools (6+6)" },
  { id: "advanced", label: "Admin & advanced" },
] as const;

export default function SchoolEditor({ id }: Readonly<{ id?: number }>) {
  if (!id) return <NewSchool />;
  return <Editor id={id} />;
}

function Editor({ id }: Readonly<{ id: number }>) {
  const router = useRouter();
  const [tab, setTab] = useState<string>("basic");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState<{
    tone: "ok" | "error";
    msg: string;
  } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [text, setText] = useState<Text>({});
  const [flags, setFlags] = useState<Flags>({});
  const [lists, setLists] = useState<Lists>({});
  const [faqs, setFaqs] = useState<Row[]>([]);
  const [alumni, setAlumni] = useState<Row[]>([]);
  const [fees, setFees] = useState<ClassFeeItem[]>([]);

  // Manual Class Fee Row Builder States
  const [manualFeeClass, setManualFeeClass] = useState<string>('Class 3');
  const [manualFeeSession, setManualFeeSession] = useState<string>('2027-28');
  const [manualFeeAnnual, setManualFeeAnnual] = useState<number | ''>(235000);
  const [manualFeeMonthly, setManualFeeMonthly] = useState<number | ''>('');
  const [manualFeeOneTime, setManualFeeOneTime] = useState<number | ''>(15000);
  const [manualFeeApplyBy, setManualFeeApplyBy] = useState<string>('30 Nov 2026');
  const [manualFeeMinAge, setManualFeeMinAge] = useState<string>('8+ Years');
  const [manualFeeOpen, setManualFeeOpen] = useState<boolean>(true);

  const handleManualAddFee = () => {
    if (!manualFeeClass.trim()) {
      alert('Please enter a class name (e.g. Class 3)');
      return;
    }
    const annual = typeof manualFeeAnnual === 'number' ? manualFeeAnnual : 0;
    const monthly = typeof manualFeeMonthly === 'number' && manualFeeMonthly > 0
      ? manualFeeMonthly
      : Math.round(annual / 12);
    const oneTime = typeof manualFeeOneTime === 'number' ? manualFeeOneTime : 0;

    const newRow: ClassFeeItem = {
      className: manualFeeClass.trim(),
      session: manualFeeSession || '2027-28',
      annualFee: annual,
      monthlyFee: monthly,
      oneTimeFee: oneTime,
      firstYearTotal: annual + oneTime,
      applyBy: manualFeeApplyBy || '30 Nov 2026',
      minAge: manualFeeMinAge || '8+ Years',
      ageAsOn: '31 March',
      open: manualFeeOpen,
    };

    setFees((prev) => [...prev, newRow]);
    setManualFeeClass('');
  };

  const autoGenerateFees = () => {
    const standardClasses = CLASSES.filter((c) => c !== 'Playgroup');
    const baseFee = Number(text['feeMin']) || 225000;
    const maxFee = Number(text['feeMax']) || 240000;
    const session = SESSIONS[1] || '2027-28';

    const generated: ClassFeeItem[] = standardClasses.map((cls, idx) => {
      const ratio = standardClasses.length > 1 ? idx / (standardClasses.length - 1) : 0;
      const annual = Math.round((baseFee + (maxFee - baseFee) * ratio) / 1000) * 1000;
      const monthly = Math.round(annual / 12);
      let minAge = '3+ Years';
      if (cls === 'LKG') minAge = '4+ Years';
      else if (cls === 'UKG') minAge = '5+ Years';
      else if (cls.startsWith('Class ')) {
        const num = parseInt(cls.replace('Class ', ''), 10);
        minAge = `${num + 5}+ Years`;
      }

      return {
        className: cls,
        session,
        annualFee: annual,
        monthlyFee: monthly,
        oneTimeFee: 15000,
        firstYearTotal: annual + 15000,
        applyBy: '30 Nov 2026',
        minAge,
        ageAsOn: '31 March',
        open: true,
      };
    });

    setFees(generated);
  };

  const updateFeeRow = (idx: number, patch: Partial<ClassFeeItem>) => {
    setFees((prev) => {
      const next = [...prev];
      if (next[idx]) {
        next[idx] = { ...next[idx], ...patch };
      }
      return next;
    });
  };

  const removeFeeRow = (idx: number) => {
    setFees((prev) => prev.filter((_, i) => i !== idx));
  };
  const [results, setResults] = useState<Row[]>([]);
  const [videos, setVideos] = useState<Row[]>([]);
  const [resources, setResources] = useState<Row[]>([]);
  const [facilities, setFacilities] = useState<FacilityRow[]>([]);
  const [catalog, setCatalog] = useState<Record<string, string[]>>({});
  const [groups, setGroups] = useState<string[]>([]);
  const [owner, setOwner] = useState<Owner | null>(null);
  const [coverImage, setCoverImage] = useState<string>("");
  const [logoImage, setLogoImage] = useState<string>("");
  const [logoUrlInput, setLogoUrlInput] = useState<string>("");
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [removingImg, setRemovingImg] = useState<boolean>(false);

  const hydrate = useCallback((p: Payload) => {
    const s = p.school;
    setCoverImage(str(s["image"]));
    setLogoImage(str(s["logo"]));
    setLogoUrlInput(str(s["logo"]));
    setGalleryImages(Array.isArray(s["gallery"]) ? (s["gallery"] as string[]).filter(Boolean) : []);
    const v = (s["verification"] ?? {}) as Rec;
    const t: Text = {};
    for (const k of TEXT_KEYS) t[k] = str(s[k]);
    t["udiseCode"] = str(v["udiseCode"]);
    t["verificationLevel"] = str(v["level"]) || "none";
    for (const k of ["applicationFee", "feeMin", "feeMax"]) t[k] = money(s[k]);
    const soc = (s["social"] ?? {}) as Rec;
    for (const [k] of SOCIAL_KEYS) t[`social_${k}`] = str(soc[k]);
    setText(t);
    setFlags(
      Object.fromEntries(
        FLAG_KEYS.map((k) => [
          k,
          Boolean(s[k] ?? (k === "isMainCampus" || k === "admissionsOpen")),
        ]),
      ),
    );
    setLists(
      Object.fromEntries(
        LIST_KEYS.map((k) => [
          k,
          Array.isArray(s[k]) ? (s[k] as string[]) : [],
        ]),
      ),
    );
    const rows = (x: unknown) => (Array.isArray(x) ? (x as Rec[]) : []);
    setFaqs(rows(s["faqs"]).map((r) => ({ q: str(r["q"]), a: str(r["a"]) })));
    setAlumni(
      rows(s["alumni"]).map((r) => ({
        name: str(r["name"]),
        batch: str(r["batch"]),
        rank: str(r["rank"]),
        wentTo: str(r["wentTo"]),
        photo: str(r["photo"]),
      })),
    );
    setFees(
      p.classFees.map((r) => {
        const annual = Number(r["annualFee"]) || 0;
        const oneTime = Number(r["oneTimeFee"]) || 0;
        return {
          session: str(r["session"]) || "2027-28",
          className: str(r["className"]),
          applyBy: str(r["applyBy"]) || "30 Nov 2026",
          open: r["open"] !== false,
          annualFee: annual,
          monthlyFee: Number(r["monthlyFee"]) || Math.round(annual / 12),
          oneTimeFee: oneTime,
          firstYearTotal: Number(r["firstYearTotal"]) || (annual + oneTime),
          minAge: str(r["minAge"]) || "8+ Years",
          ageAsOn: str(r["ageAsOn"]) || "31 March",
        };
      })
    );
    setResults(
      p.results.map((r) => ({
        year: str(r["year"]),
        board: str(r["board"]),
        level: str(r["level"]),
        passPercent: money(r["passPercent"]),
        distinction: money(r["distinction"]),
        topScore: str(r["topScore"]),
      })),
    );
    setVideos(
      p.videos.map((r) => ({
        title: str(r["title"]),
        youtubeId: str(r["youtubeId"]),
      })),
    );
    setResources(
      p.resources.map((r) => ({
        title: str(r["title"]),
        description: str(r["description"]),
        url: str(r["url"]),
      })),
    );
    setFacilities(
      p.facilities.map((r) => ({
        group: str(r["group"]),
        name: str(r["name"]),
        description: str(r["description"]),
        available: r["available"] !== false,
      })),
    );
    setCatalog(p.catalog);
    setGroups(p.groups);
    setOwner(p.owner);
  }, []);

  useEffect(() => {
    let live = true;
    setLoading(true);
    api<{ data: Payload }>(`/admin/schools/${id}/editor`)
      .then((r) => {
        if (live) {
          hydrate(r.data);
          setLoadError(null);
        }
      })
      .catch((e: unknown) => {
        if (live) setLoadError(explain(e));
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [id, hydrate]);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const touch = () => setDirty(true);
  const setT = (k: string) => (v: string) => {
    setText((p) => ({ ...p, [k]: v }));
    touch();
  };
  const setF = (k: string) => (v: boolean) => {
    setFlags((p) => ({ ...p, [k]: v }));
    touch();
  };
  const setL = (k: string) => (v: string[]) => {
    setLists((p) => ({ ...p, [k]: v }));
    touch();
  };
  const rows = (set: (r: Row[]) => void) => (r: Row[]) => {
    set(r);
    touch();
  };
  const T = (k: string) => text[k] ?? "";
  const L = (k: string) => lists[k] ?? [];

  function buildBody() {
    const school: Rec = {};
    for (const k of TEXT_KEYS) {
      const v = T(k).trim();
      if (NUMBER_KEYS.includes(k)) {
        if (v !== "") {
          const n = Number(v);
          if (!Number.isNaN(n)) school[k] = n;
        }
      } else if (OPTIONAL_TEXT.includes(k)) {
        if (v) school[k] = v;
      } else school[k] = v;
    }
    school["social"] = Object.fromEntries(
      SOCIAL_KEYS.map(([k]) => [k, T(`social_${k}`).trim()]).filter(
        ([, v]) => v,
      ),
    );
    for (const k of FLAG_KEYS) school[k] = flags[k] ?? false;
    for (const k of LIST_KEYS) school[k] = clean(L(k));
    school["faqs"] = faqs
      .filter((r) => !empty(r))
      .map((r) => ({ q: str(r["q"]).trim(), a: str(r["a"]).trim() }));
    school["alumni"] = alumni
      .filter((r) => !empty(r))
      .map((r) =>
        Object.fromEntries(
          Object.entries(r)
            .map(([k, v]) => [k, str(v).trim()])
            .filter(([k, v]) => v !== "" || k === "name" || k === "wentTo"),
        ),
      );
    const n = (v: unknown) => (str(v).trim() === "" ? 0 : Number(v));
    return {
      school,
      classFees: fees
        .filter((r) => r.className.trim())
        .map((r) => ({
          className: r.className.trim(),
          session: r.session,
          applyBy: r.applyBy.trim(),
          open: r.open === true,
          annualFee: Number(r.annualFee) || 0,
          monthlyFee: Number(r.monthlyFee) || 0,
          oneTimeFee: Number(r.oneTimeFee) || 0,
          firstYearTotal: Number(r.firstYearTotal) || (Number(r.annualFee) + Number(r.oneTimeFee)),
          minAge: r.minAge.trim(),
          ageAsOn: (r.ageAsOn || "").trim(),
        })),
      results: results
        .filter((r) => str(r["year"]).trim())
        .map((r) => ({
          year: Number(r["year"]),
          board: str(r["board"]).trim() || "CBSE",
          level: str(r["level"]) || "Class 12",
          passPercent: n(r["passPercent"]),
          distinction: n(r["distinction"]),
          topScore: str(r["topScore"]).trim(),
        })),
      videos: videos
        .filter((r) => str(r["title"]).trim())
        .map((r) => ({
          title: str(r["title"]).trim(),
          youtubeId: str(r["youtubeId"]).trim(),
        })),
      resources: resources
        .filter((r) => str(r["title"]).trim())
        .map((r) => ({
          title: str(r["title"]).trim(),
          description: str(r["description"]).trim(),
          url: str(r["url"]).trim(),
        })),
      facilities: facilities
        .filter((r) => r.name.trim())
        .map((r) => ({
          group: r.group,
          name: r.name.trim(),
          description: r.description.trim(),
          available: r.available,
        })),
    };
  }

  async function save() {
    setBusy(true);
    setToast(null);
    try {
      const r = await api<{ data: Payload }>(
        `/admin/schools/${id}/editor`,
        "PUT",
        buildBody(),
      );
      hydrate(r.data);
      setDirty(false);
      setToast({
        tone: "ok",
        msg: "Saved. The website now shows these details.",
      });
    } catch (e) {
      setToast({ tone: "error", msg: explain(e) });
    } finally {
      setBusy(false);
    }
  }

  const reloadEditor = useCallback(() => {
    api<{ data: Payload }>(`/admin/schools/${id}/editor`)
      .then((r) => hydrate(r.data))
      .catch(() => null);
  }, [id, hydrate]);

  async function handleRemoveImage(
    target: "image" | "logo" | "gallery" | "all",
    url?: string,
  ) {
    const label =
      target === "all"
        ? "all images and gallery photos"
        : target === "logo"
          ? "the school logo"
          : target === "gallery"
            ? "this gallery photo"
            : "the cover image";
    if (!confirm(`Remove ${label} from ${T("name") || "this school"}?`)) return;
    setRemovingImg(true);
    setToast(null);
    try {
      await removeSchoolImages(id, target, url);
      if (target === "all") {
        setCoverImage("");
        setLogoImage("");
        setGalleryImages([]);
      } else if (target === "image") {
        setCoverImage("");
        if (url) setGalleryImages((prev) => prev.filter((u) => u !== url));
      } else if (target === "logo") {
        setLogoImage("");
      } else if (target === "gallery" && url) {
        setGalleryImages((prev) => prev.filter((u) => u !== url));
        if (coverImage === url) setCoverImage("");
      }
      reloadEditor();
      setToast({
        tone: "ok",
        msg: "Image removed from school.",
      });
    } catch (e) {
      setToast({ tone: "error", msg: explain(e) });
    } finally {
      setRemovingImg(false);
    }
  }

  async function handleSaveLogoUrl() {
    if (!logoUrlInput.trim()) return;
    setRemovingImg(true);
    setToast(null);
    try {
      await api(`/admin/schools/${id}`, "PUT", { logo: logoUrlInput.trim() });
      setLogoImage(logoUrlInput.trim());
      reloadEditor();
      setToast({ tone: "ok", msg: "School logo updated." });
    } catch (e) {
      setToast({ tone: "error", msg: explain(e) });
    } finally {
      setRemovingImg(false);
    }
  }

  async function handleUploadLogoFile(f: File | undefined) {
    if (!f) return;
    setRemovingImg(true);
    setToast(null);
    try {
      const dataUrl = await fileToDataUrl(f);
      const res = await api<{ data: { url: string } }>(`/admin/schools/${id}/photos`, "POST", {
        role: "logo",
        fileName: f.name,
        data: dataUrl,
        watermark: false,
      });
      if (res?.data?.url) {
        setLogoImage(res.data.url);
        setLogoUrlInput(res.data.url);
      }
      reloadEditor();
      setToast({ tone: "ok", msg: "School logo uploaded and live." });
    } catch (e) {
      setToast({ tone: "error", msg: explain(e) });
    } finally {
      setRemovingImg(false);
    }
  }

  async function remove() {
    setConfirmDelete(false);
    try {
      await api(`/admin/schools/${id}`, "DELETE");
      setDirty(false);
      router.replace("/super-admin/schools");
    } catch (e) {
      setToast({ tone: "error", msg: explain(e) });
    }
  }

  const counts: Record<string, number> = {
    facilities: facilities.filter((f) => f.available).length,
    faqs: faqs.length + alumni.length,
    fees: fees.length,
    results: results.length + videos.length + resources.length,
  };
  const name = T("name");

  return (
    <div>
      <PageHeader
        title={name || "Edit school"}
        subtitle={[
          [T("city"), T("state")].filter(Boolean).join(", "),
          `School ID ${id}`,
        ]
          .filter(Boolean)
          .join(" · ")}
        actions={
          <>
            {T("status") && <Badge value={T("status")} />}
            {(coverImage || logoImage || galleryImages.length > 0) && (
              <button
                type="button"
                disabled={removingImg}
                onClick={() => handleRemoveImage("all")}
                className={`${btn} border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold`}
              >
                {removingImg ? "Removing…" : "🗑 Remove image"}
              </button>
            )}
            {T("slug") && (
              <a
                className={btn}
                href={`/schools/${T("slug")}`}
                target="_blank"
                rel="noreferrer"
              >
                View on website ↗
              </a>
            )}
            <Link className={btn} href="/super-admin/schools">
              All schools
            </Link>
          </>
        }
      />
      <State loading={loading} error={loadError}>
        <Card>
          <Tabs
            tabs={TABS.map((t) => ({
              id: t.id,
              label: t.label,
              count: counts[t.id] ?? 0,
            }))}
            active={tab}
            onChange={setTab}
          />
          <div className="pt-6">
            {tab === "basic" && (
              <div className="space-y-6">
                <Section
                  title="School Logo, Cover Image & Gallery"
                  description="Manage the school logo (fetched from Cloudinary or uploaded directly) and cover/gallery images shown in the Schools Directory and profile header."
                >
                  <div className="grid gap-4 lg:grid-cols-2">
                    {/* 1. School Logo Card */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-slate-800">
                          🏫 School Logo (Replaces Initials Badge)
                        </p>
                        {logoImage && (
                          <button
                            type="button"
                            disabled={removingImg}
                            onClick={() => handleRemoveImage("logo", logoImage)}
                            className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer disabled:opacity-50"
                          >
                            🗑 Remove Logo
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-4">
                        {logoImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={logoImage}
                            alt={T("name") || "School logo"}
                            className="h-16 w-16 rounded-xl object-contain border border-slate-200 bg-white p-1 shadow-xs shrink-0"
                          />
                        ) : (
                          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl border border-dashed border-slate-300 bg-white text-xs font-bold text-slate-400">
                            No Logo
                          </div>
                        )}
                        <div className="flex-1 space-y-2 min-w-0">
                          <div className="flex gap-2">
                            <input
                              type="url"
                              value={logoUrlInput}
                              onChange={(e) => setLogoUrlInput(e.target.value)}
                              placeholder="Paste Cloudinary or direct logo URL (https://...)"
                              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                            />
                            <button
                              type="button"
                              disabled={removingImg || !logoUrlInput.trim()}
                              onClick={handleSaveLogoUrl}
                              className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 shrink-0 cursor-pointer disabled:opacity-50"
                            >
                              Save URL
                            </button>
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                              <span>📤 Upload Logo File</span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                className="hidden"
                                onChange={(e) => handleUploadLogoFile(e.target.files?.[0])}
                              />
                            </label>
                            <span className="text-[11px] text-slate-500">
                              Shown in the profile header &amp; listing cards
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 2. Cover Image & Gallery Card */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3">
                      {coverImage ? (
                        <div className="flex flex-wrap items-center gap-4">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={thumb(coverImage, 280)}
                            alt={T("name") || "School cover"}
                            className="h-20 w-32 rounded-xl object-cover border border-slate-200 bg-white shadow-xs"
                          />
                          <div className="space-y-2">
                            <p className="text-xs font-bold text-slate-800">
                              Active Cover Image
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={removingImg}
                                onClick={() => handleRemoveImage("image", coverImage)}
                                className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer disabled:opacity-50"
                              >
                                {removingImg ? "Removing…" : "🗑 Remove Cover Image"}
                              </button>
                              {(galleryImages.length > 0 || logoImage) && (
                                <button
                                  type="button"
                                  disabled={removingImg}
                                  onClick={() => handleRemoveImage("all")}
                                  className="rounded-lg border border-rose-600 bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 transition cursor-pointer disabled:opacity-50"
                                >
                                  🗑 Remove All Images ({galleryImages.length + (coverImage ? 1 : 0)})
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setTab("photos")}
                                className={`${btn} text-xs`}
                              >
                                Open Photos Tab →
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3 w-full my-auto">
                          <div>
                            <p className="text-xs font-bold text-slate-800">Cover Image &amp; Gallery</p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              No cover image set ({galleryImages.length} gallery photo{galleryImages.length === 1 ? "" : "s"}).
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {galleryImages.length > 0 && (
                              <button
                                type="button"
                                disabled={removingImg}
                                onClick={() => handleRemoveImage("all")}
                                className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer disabled:opacity-50"
                              >
                                🗑 Remove Gallery Photos ({galleryImages.length})
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setTab("photos")}
                              className={`${btn} text-xs`}
                            >
                              Upload in Photos Tab →
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </Section>

                <Section
                  title="School"
                  description="The name and type shown on cards and the profile header."
                >
                  <Grid>
                    <TextField
                      label="School name"
                      required
                      className="sm:col-span-2 xl:col-span-2"
                      value={T("name")}
                      onChange={setT("name")}
                    />
                    <TextField
                      label="Branch name"
                      value={T("branchName")}
                      onChange={setT("branchName")}
                      hint="Only for schools with several campuses."
                    />
                    <SelectField
                      label="School type"
                      required
                      value={T("type")}
                      onChange={setT("type")}
                      options={TYPES}
                    />
                    <SelectField
                      label="Students"
                      value={T("gender")}
                      onChange={setT("gender")}
                      options={GENDERS}
                    />
                    <TextField
                      label="Classes"
                      required
                      value={T("classes")}
                      onChange={setT("classes")}
                      hint="For example Nursery - 12"
                    />
                    <TextField
                      label="Medium of instruction"
                      value={T("medium")}
                      onChange={setT("medium")}
                      placeholder="English"
                    />
                    <TextField
                      label="Admission session"
                      value={T("session")}
                      onChange={setT("session")}
                      placeholder="2027-28"
                    />
                    <TextField
                      label="Academic session"
                      value={T("academicSession")}
                      onChange={setT("academicSession")}
                      placeholder="April – March"
                    />
                    <NumberField
                      label="Founded (year)"
                      value={T("founded")}
                      onChange={setT("founded")}
                      placeholder="1998"
                    />
                    <TextField
                      label="Boarding type"
                      value={T("boardingType")}
                      onChange={setT("boardingType")}
                      placeholder="Full / weekly"
                    />
                    <TextField
                      label="Affiliation number"
                      value={T("affiliationNo")}
                      onChange={setT("affiliationNo")}
                      placeholder="e.g. 1130123"
                    />
                    <TextField
                      label="School timing"
                      value={T("schoolTiming")}
                      onChange={setT("schoolTiming")}
                      placeholder="8:00 AM – 2:30 PM"
                    />
                    <NumberField
                      label="Number of students"
                      value={T("studentCount")}
                      onChange={setT("studentCount")}
                      placeholder="1200"
                    />
                    <NumberField
                      label="Number of teachers"
                      value={T("teacherCount")}
                      onChange={setT("teacherCount")}
                      placeholder="60"
                    />
                    <ChipSelect
                      label="Boards"
                      options={BOARDS}
                      value={L("boards")}
                      onChange={setL("boards")}
                    />
                  </Grid>
                </Section>
                <Section title="Options">
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <Toggle
                      label="Admissions open"
                      checked={flags["admissionsOpen"] ?? false}
                      onChange={setF("admissionsOpen")}
                    />
                    <Toggle
                      label="Hostel available"
                      checked={flags["hostel"] ?? false}
                      onChange={setF("hostel")}
                    />
                    <Toggle
                      label="International school"
                      checked={flags["international"] ?? false}
                      onChange={setF("international")}
                    />
                    <Toggle
                      label="Main campus"
                      checked={flags["isMainCampus"] ?? false}
                      onChange={setF("isMainCampus")}
                    />
                  </div>
                  <Grid>
                    <LinesField
                      label="Categories"
                      hint="One per line, e.g. Co-ed, Day School, Residential."
                      value={L("categories")}
                      onChange={setL("categories")}
                      rows={3}
                    />
                  </Grid>
                </Section>
              </div>
            )}

            {tab === "location" && (
              <div className="space-y-6">
                <Section title="Where the school is">
                  <Grid>
                    <TextField
                      label="State"
                      required
                      value={T("state")}
                      onChange={setT("state")}
                    />
                    <TextField
                      label="City"
                      required
                      value={T("city")}
                      onChange={setT("city")}
                    />
                    <TextField
                      label="Area"
                      value={T("area")}
                      onChange={setT("area")}
                    />
                    <TextField
                      label="Locality / neighbourhood"
                      value={T("locality")}
                      onChange={setT("locality")}
                      hint="Shown under the school name on cards and the profile."
                    />
                    <TextField
                      label="Pincode"
                      inputMode="numeric"
                      value={T("pincode")}
                      onChange={setT("pincode")}
                      placeholder="403507"
                    />
                    <AreaField
                      label="Full address"
                      className="sm:col-span-2 xl:col-span-3"
                      rows={3}
                      value={T("address")}
                      onChange={setT("address")}
                    />
                    <NumberField
                      label="Latitude"
                      decimal
                      value={T("lat")}
                      onChange={setT("lat")}
                      placeholder="29.3919"
                    />
                    <NumberField
                      label="Longitude"
                      decimal
                      value={T("lng")}
                      onChange={setT("lng")}
                      placeholder="79.4542"
                    />
                  </Grid>
                </Section>
                <Section
                  title="Contact"
                  description="Shown in the Contact block of the profile."
                >
                  <Grid>
                    <TextField
                      label="Phone"
                      type="tel"
                      inputMode="tel"
                      value={T("phone")}
                      onChange={setT("phone")}
                    />
                    <TextField
                      label="Email"
                      type="email"
                      inputMode="email"
                      value={T("email")}
                      onChange={setT("email")}
                    />
                    <TextField
                      label="Website"
                      type="url"
                      inputMode="url"
                      value={T("website")}
                      onChange={setT("website")}
                      placeholder="https://"
                    />
                  </Grid>
                </Section>
                <Section
                  title="Social media"
                  description="Full links. Shown as icons in the Contact block of the profile."
                >
                  <Grid>
                    {SOCIAL_KEYS.map(([k, label]) => (
                      <TextField
                        key={k}
                        label={label}
                        type="url"
                        inputMode="url"
                        value={T(`social_${k}`)}
                        onChange={setT(`social_${k}`)}
                        placeholder="https://"
                      />
                    ))}
                  </Grid>
                </Section>
              </div>
            )}

            {tab === "facilities" && (
              <FacilityPicker
                rows={facilities}
                catalog={catalog}
                groups={groups}
                onChange={(r) => {
                  setFacilities(r);
                  touch();
                }}
              />
            )}

            {tab === "about" && (
              <div className="space-y-6">
                <Section title="About the school">
                  <AreaField
                    label="Description"
                    rows={7}
                    maxLength={3000}
                    value={T("description")}
                    onChange={setT("description")}
                    hint="Up to 3,000 characters. Shown in the About section."
                  />
                  <AreaField
                    label="Full “About us” text"
                    rows={10}
                    maxLength={20000}
                    value={T("about")}
                    onChange={setT("about")}
                    hint="Longer history / introduction. Shown under the short description on the profile."
                  />
                  <Grid>
                    <TextField
                      label="Student-teacher ratio"
                      value={T("studentTeacherRatio")}
                      onChange={setT("studentTeacherRatio")}
                      placeholder="15:1"
                    />
                    <TextField
                      label="Campus size"
                      value={T("campusSize")}
                      onChange={setT("campusSize")}
                      placeholder="12 acres"
                    />
                    <LinesField
                      label="Languages taught"
                      value={L("languages")}
                      onChange={setL("languages")}
                      rows={3}
                    />
                  </Grid>
                </Section>
                <Section title="Highlights and awards">
                  <Grid cols={2}>
                    <LinesField
                      label="Highlights"
                      value={L("highlights")}
                      onChange={setL("highlights")}
                      rows={6}
                    />
                    <LinesField
                      label="Awards"
                      value={L("awards")}
                      onChange={setL("awards")}
                      rows={6}
                    />
                  </Grid>
                </Section>
              </div>
            )}

            {tab === "admissions" && (
              <div className="space-y-6">
                <Section
                  title="Admission process"
                  description="Shown in Admissions → Documents and → How to apply. Leave a box empty to show the standard list."
                >
                  <Grid cols={2}>
                    <LinesField
                      label="Required documents"
                      value={L("documentsRequired")}
                      onChange={setL("documentsRequired")}
                      rows={6}
                    />
                    <LinesField
                      label="Optional documents"
                      value={L("documentsOptional")}
                      onChange={setL("documentsOptional")}
                      rows={6}
                    />
                    <LinesField
                      label="Steps to apply"
                      value={L("admissionSteps")}
                      onChange={setL("admissionSteps")}
                      rows={6}
                    />
                  </Grid>
                </Section>
                <Section title="Application fee">
                  <Grid>
                    <NumberField
                      label="Application fee (₹)"
                      decimal
                      value={T("applicationFee")}
                      onChange={setT("applicationFee")}
                      hint="Leave empty if there is none."
                    />
                  </Grid>
                </Section>
              </div>
            )}

            {tab === "faqs" && (
              <div className="space-y-8">
                <Section
                  title="FAQs"
                  description="Your own questions appear first in the FAQs section, above the automatic answers."
                >
                  <RowsEditor
                    rows={faqs}
                    noun="Question"
                    columns={FAQ_COLS}
                    blank={blankOf(FAQ_COLS)}
                    addLabel="Add a question"
                    emptyText="No FAQs yet."
                    onChange={rows(setFaqs)}
                  />
                </Section>
                <Section
                  title="Alumni and top achievers"
                  description="Cards in Alumni & Top Achievers."
                >
                  <RowsEditor
                    rows={alumni}
                    noun="Alumnus"
                    columns={ALUMNI_COLS}
                    blank={blankOf(ALUMNI_COLS)}
                    addLabel="Add an alumnus"
                    emptyText="No alumni added yet."
                    onChange={rows(setAlumni)}
                  />
                </Section>
              </div>
            )}

            {tab === "fees" && (
              <div className="space-y-6">
                <Section
                  title="Manual Class & Fee Row Builder"
                  description="Add custom class fee rows, auto-generate standard schedules, or edit any cell inline. Displays on the school profile 'Fee Structure' tab."
                >
                  <div className="space-y-4">
                    {/* Manual Row Inputs */}
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 shadow-2xs space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                          + Add Single Class Fee Row
                        </span>
                        <span className="text-[11px] text-slate-500 font-medium">All fields editable inline below after adding</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Class Name *</label>
                          <input
                            type="text"
                            value={manualFeeClass}
                            onChange={(e) => setManualFeeClass(e.target.value)}
                            placeholder="e.g. Class 3"
                            className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs font-bold text-slate-900 outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Session</label>
                          <input
                            type="text"
                            value={manualFeeSession}
                            onChange={(e) => setManualFeeSession(e.target.value)}
                            placeholder="2027-28"
                            className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-900 outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Annual Fee (₹) *</label>
                          <input
                            type="number"
                            value={manualFeeAnnual}
                            onChange={(e) => {
                              const val = e.target.value ? Number(e.target.value) : '';
                              setManualFeeAnnual(val);
                              setManualFeeMonthly(val ? Math.round(val / 12) : '');
                            }}
                            placeholder="235000"
                            className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-900 outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Monthly Equiv (₹)</label>
                          <input
                            type="number"
                            value={manualFeeMonthly}
                            onChange={(e) => setManualFeeMonthly(e.target.value ? Number(e.target.value) : '')}
                            placeholder="Auto"
                            className="w-full rounded-xl border border-slate-300 bg-slate-100 p-2 text-xs text-slate-700 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">One-Time Fee (₹)</label>
                          <input
                            type="number"
                            value={manualFeeOneTime}
                            onChange={(e) => setManualFeeOneTime(e.target.value ? Number(e.target.value) : '')}
                            placeholder="15000"
                            className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-900 outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Apply By</label>
                          <input
                            type="text"
                            value={manualFeeApplyBy}
                            onChange={(e) => setManualFeeApplyBy(e.target.value)}
                            placeholder="30 Nov 2026"
                            className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-900 outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Min Age</label>
                          <input
                            type="text"
                            value={manualFeeMinAge}
                            onChange={(e) => setManualFeeMinAge(e.target.value)}
                            placeholder="8+ Years"
                            className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-900 outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Status</label>
                          <select
                            value={manualFeeOpen ? 'open' : 'closed'}
                            onChange={(e) => setManualFeeOpen(e.target.value === 'open')}
                            className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs font-semibold text-slate-900 outline-none focus:border-blue-500"
                          >
                            <option value="open">Open</option>
                            <option value="closed">Closed</option>
                          </select>
                        </div>
                      </div>
                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={handleManualAddFee}
                          className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 text-xs shadow-xs transition cursor-pointer"
                        >
                          + Add Class Fee Row
                        </button>
                      </div>
                    </div>

                    {/* Table View with Row Count Badge and Auto-Generate */}
                    <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                      <div className="bg-slate-50 p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                            Class-by-Class Fee Breakdown Table
                          </h3>
                          <span className="rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-xs font-bold">
                            {fees.length} rows
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={autoGenerateFees}
                          className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2 transition shadow-xs cursor-pointer"
                        >
                          ⚡ Auto-Generate Rows From Selected Classes
                        </button>
                      </div>

                      {fees.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-500 italic">
                          No class fee rows yet. Click &quot;⚡ Auto-Generate Rows From Selected Classes&quot; or add rows above.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                              <tr>
                                <th className="p-3">Class</th>
                                <th className="p-3">Session</th>
                                <th className="p-3">Annual Tuition &amp; Boarding (₹)</th>
                                <th className="p-3">Monthly Equiv (₹)</th>
                                <th className="p-3">One-Time Fee (₹)</th>
                                <th className="p-3">Apply By</th>
                                <th className="p-3">Min Age</th>
                                <th className="p-3">Admission Status</th>
                                <th className="p-3 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {fees.map((row, idx) => {
                                const annual = Number(row['annualFee']) || 0;
                                const monthly = Number(row['monthlyFee']) || Math.round(annual / 12);
                                const isOpen = row['open'] !== false;
                                return (
                                  <tr key={idx} className="hover:bg-slate-50/70">
                                    <td className="p-3">
                                      <input
                                        type="text"
                                        value={str(row['className'])}
                                        onChange={(e) => updateFeeRow(idx, { className: e.target.value })}
                                        className="w-24 rounded-lg border border-slate-200 p-1.5 text-xs font-bold text-slate-900"
                                      />
                                    </td>
                                    <td className="p-3">
                                      <input
                                        type="text"
                                        value={str(row['session']) || '2027-28'}
                                        onChange={(e) => updateFeeRow(idx, { session: e.target.value })}
                                        className="w-20 rounded-lg border border-slate-200 p-1.5 text-xs text-slate-700"
                                      />
                                    </td>
                                    <td className="p-3">
                                      <input
                                        type="number"
                                        value={annual}
                                        onChange={(e) => {
                                          const val = Number(e.target.value);
                                          updateFeeRow(idx, { annualFee: val, monthlyFee: Math.round(val / 12) });
                                        }}
                                        className="w-28 rounded-lg border border-slate-200 p-1.5 text-xs font-semibold text-slate-900"
                                      />
                                    </td>
                                    <td className="p-3 text-slate-600 font-mono">
                                      ₹{monthly.toLocaleString('en-IN')}
                                    </td>
                                    <td className="p-3">
                                      <input
                                        type="number"
                                        value={Number(row['oneTimeFee']) || 0}
                                        onChange={(e) => updateFeeRow(idx, { oneTimeFee: Number(e.target.value) })}
                                        className="w-24 rounded-lg border border-slate-200 p-1.5 text-xs text-slate-700"
                                      />
                                    </td>
                                    <td className="p-3">
                                      <input
                                        type="text"
                                        value={str(row['applyBy'])}
                                        onChange={(e) => updateFeeRow(idx, { applyBy: e.target.value })}
                                        className="w-28 rounded-lg border border-slate-200 p-1.5 text-xs text-slate-700"
                                      />
                                    </td>
                                    <td className="p-3">
                                      <input
                                        type="text"
                                        value={str(row['minAge'])}
                                        onChange={(e) => updateFeeRow(idx, { minAge: e.target.value })}
                                        placeholder="Age criteria"
                                        className="w-24 rounded-lg border border-slate-200 p-1.5 text-xs text-slate-700"
                                      />
                                    </td>
                                    <td className="p-3">
                                      <button
                                        type="button"
                                        onClick={() => updateFeeRow(idx, { open: !isOpen })}
                                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border transition cursor-pointer ${
                                          isOpen
                                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                            : 'bg-slate-100 text-slate-600 border-slate-300'
                                        }`}
                                      >
                                        {isOpen ? 'Open' : 'Closed'}
                                      </button>
                                    </td>
                                    <td className="p-3 text-right">
                                      <button
                                        type="button"
                                        onClick={() => removeFeeRow(idx)}
                                        className="text-rose-600 hover:text-rose-800 font-bold text-xs cursor-pointer"
                                      >
                                        Delete
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                </Section>
                <Section
                  title="Fee range"
                  description="Used only when there is no class table above."
                >
                  <Grid cols={2}>
                    <NumberField
                      label="Lowest yearly fee (₹)"
                      value={T("feeMin")}
                      onChange={setT("feeMin")}
                    />
                    <NumberField
                      label="Highest yearly fee (₹)"
                      value={T("feeMax")}
                      onChange={setT("feeMax")}
                    />
                  </Grid>
                </Section>
                <Section
                  title="Fee note"
                  description="The yellow note shown under the Fee Structure table on the school profile."
                >
                  <AreaField
                    label="Fee note"
                    rows={3}
                    maxLength={1000}
                    value={T("feesNote")}
                    onChange={setT("feesNote")}
                    placeholder={FEES_NOTE_DEFAULT}
                    hint="Leave empty to show the standard message. Type {session} to insert the selected academic session."
                  />
                </Section>
              </div>
            )}

            {tab === "results" && (
              <div className="space-y-8">
                <Section
                  title="Board results"
                  description="School Results block."
                >
                  <RowsEditor
                    rows={results}
                    noun="Result"
                    columns={RESULT_COLS}
                    blank={{
                      ...blankOf(RESULT_COLS),
                      board: "CBSE",
                      level: "Class 12",
                    }}
                    addLabel="Add a result"
                    emptyText="No results added."
                    onChange={rows(setResults)}
                  />
                </Section>
                <Section
                  title="Videos"
                  description="Paste the full YouTube link or just the video id."
                >
                  <RowsEditor
                    rows={videos}
                    noun="Video"
                    columns={VIDEO_COLS}
                    blank={blankOf(VIDEO_COLS)}
                    addLabel="Add a video"
                    emptyText="No videos added."
                    onChange={rows(setVideos)}
                  />
                </Section>
                <Section
                  title="Academic resources"
                  description="Syllabus, prospectus, entrance papers. An empty link shows “ask the school”."
                >
                  <RowsEditor
                    rows={resources}
                    noun="Resource"
                    columns={RESOURCE_COLS}
                    blank={blankOf(RESOURCE_COLS)}
                    addLabel="Add a resource"
                    emptyText="No resources added."
                    onChange={rows(setResources)}
                  />
                </Section>
              </div>
            )}

            {tab === "photos" && (
              <Section
                title="Logo, cover and gallery"
                description="Photos upload straight away and go live at once. They are separate from the Save button."
              >
                {(coverImage || logoImage || galleryImages.length > 0) && (
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/60 p-3.5">
                    <div className="flex items-center gap-3">
                      {coverImage && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumb(coverImage, 160)}
                          alt="Cover"
                          className="h-12 w-18 rounded-lg object-cover border border-rose-200 bg-white"
                        />
                      )}
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          Current Directory Cover &amp; Gallery Images
                        </p>
                        <p className="text-[11px] text-slate-600">
                          {coverImage ? "Cover image active" : "No cover image"} · {galleryImages.length} gallery photo(s)
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {coverImage && (
                        <button
                          type="button"
                          disabled={removingImg}
                          onClick={() => handleRemoveImage("image", coverImage)}
                          className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer disabled:opacity-50"
                        >
                          🗑 Remove Cover Image
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={removingImg}
                        onClick={() => handleRemoveImage("all")}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 transition cursor-pointer disabled:opacity-50"
                      >
                        🗑 Remove All School Images
                      </button>
                    </div>
                  </div>
                )}
                <PhotoManager schoolId={id} base="/admin" onChanged={reloadEditor} />
              </Section>
            )}

            {tab === "related" && (
              <Section title="Parents also applied to & Similar schools">
                <RelatedPicksEditor schoolId={id} schoolName={T("name") || `School #${id}`} />
              </Section>
            )}

            {tab === "advanced" && (
              <div className="space-y-6">
                <Section title="Listing and visibility">
                  <Grid>
                    <SelectField
                      label="Listing status"
                      value={T("status")}
                      onChange={setT("status")}
                      options={STATUSES}
                      hint="Only Published schools are visible to the public."
                    />
                    <TextField
                      label="Web address (slug)"
                      value={T("slug")}
                      onChange={setT("slug")}
                      hint="Changing it changes the school's public URL."
                    />
                  </Grid>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    <Toggle
                      label="Verified badge"
                      checked={flags["verified"] ?? false}
                      onChange={setF("verified")}
                    />
                    <Toggle
                      label="Featured on the home page"
                      checked={flags["partner"] ?? false}
                      onChange={setF("partner")}
                    />
                    <Toggle
                      label="Pinned first in Recommended"
                      checked={flags["pinRecommended"] ?? false}
                      onChange={setF("pinRecommended")}
                    />
                  </div>
                  <AreaField
                    label="Note to the school owner"
                    rows={3}
                    value={T("reviewNote")}
                    onChange={setT("reviewNote")}
                    hint="Shown to the owner with a review decision."
                  />
                </Section>
                <Section title="Verification">
                  <Grid>
                    <SelectField
                      label="Verification level"
                      value={T("verificationLevel") || "none"}
                      onChange={setT("verificationLevel")}
                      options={["none", "contact", "official"]}
                    />
                    <TextField
                      label="UDISE code"
                      inputMode="numeric"
                      value={T("udiseCode")}
                      onChange={setT("udiseCode")}
                      hint="11 digits."
                    />
                    <TextField
                      label="Source link"
                      value={T("sourceUrl")}
                      onChange={setT("sourceUrl")}
                    />
                  </Grid>
                </Section>
                <Section
                  title="Ratings and counters"
                  description="Normally calculated from parent reviews. Change only to correct a number."
                >
                  <Grid cols={4}>
                    <NumberField
                      label="Rating (0–5)"
                      decimal
                      value={T("rating")}
                      onChange={setT("rating")}
                    />
                    <NumberField
                      label="Parent rating (0–5)"
                      decimal
                      value={T("parentRating")}
                      onChange={setT("parentRating")}
                    />
                    <NumberField
                      label="Review count"
                      value={T("reviews")}
                      onChange={setT("reviews")}
                    />
                    <NumberField
                      label="Profile views"
                      value={T("views")}
                      onChange={setT("views")}
                    />
                  </Grid>
                </Section>
                <Section title="Owner">
                  {owner ?
                    <p className="text-sm">
                      Managed by{" "}
                      <Link
                        className="font-semibold text-(--ad-primary) hover:underline"
                        href={`/admin/owners/${owner.id}`}
                      >
                        {owner.firstName} {owner.lastName}
                      </Link>{" "}
                      · {owner.email}
                      {owner.phone ? ` · ${owner.phone}` : ""}
                    </p>
                  : <p className="text-sm text-(--ad-muted)">
                      No owner is linked to this school.
                    </p>
                  }
                </Section>
                <Section
                  title="Danger zone"
                  description="Deleting removes the school, its photos and all its fee, facility and result rows. This cannot be undone. Use status Archived to hide it instead."
                >
                  <button
                    type="button"
                    className={btnDanger}
                    onClick={() => setConfirmDelete(true)}
                  >
                    Delete this school
                  </button>
                </Section>
              </div>
            )}
          </div>
        </Card>

        <div className="sticky bottom-0 z-30 -mx-4 mt-6 border-t border-(--ad-line) bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[0.8125rem] text-(--ad-muted)">
              {dirty ?
                <span className="font-medium text-amber-700">
                  ● Unsaved changes
                </span>
              : "All changes saved"}
              <span className="hidden sm:inline">
                {" "}
                · Photos save on their own.
              </span>
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                className={btnPrimary}
                disabled={busy}
                onClick={save}
              >
                {busy ? "Saving…" : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      </State>
      <Toast
        message={toast?.msg ?? null}
        tone={toast?.tone ?? "ok"}
        onClose={() => setToast(null)}
      />
      <ConfirmDialog
        open={confirmDelete}
        title={`Delete ${name || "this school"}?`}
        message="The school, its photos and all of its rows are removed permanently."
        onCancel={() => setConfirmDelete(false)}
        onConfirm={remove}
      />
    </div>
  );
}

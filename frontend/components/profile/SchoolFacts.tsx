import type { ListedSchool } from "@/components/schools/types";
import { PANEL, PanelHeading } from "./ui";
import { cleanHighlightText } from "./extras";

const SOCIAL: readonly [key: string, label: string][] = [
  ["facebook", "Facebook"],
  ["instagram", "Instagram"],
  ["youtube", "YouTube"],
  ["x", "X"],
  ["linkedin", "LinkedIn"],
];

const has = (v: unknown) =>
  v !== undefined && v !== null && v !== "" && v !== 0;

/** "School at a glance": every detail the admin typed or imported (locality, pincode, affiliation, timing, strength, medium ...).
 *  Rows without a value are skipped, so schools with fewer details still look clean. */
export default function SchoolFacts({
  school,
}: Readonly<{ school: ListedSchool }>) {
  const place = [school.locality, school.area, school.city, school.state]
    .filter((x, i, a) => x && a.indexOf(x) === i)
    .join(", ");
  const formatGender = (g?: string) => {
    if (!g) return "Co-ed";
    const cleaned = cleanHighlightText(g);
    const lower = cleaned.trim().toLowerCase();
    if (lower === "c" || lower === "co-ed" || lower === "coed") return "Co-ed";
    if (lower === "b" || lower === "boys") return "Boys";
    if (lower === "g" || lower === "girls") return "Girls";
    return cleaned;
  };
  const cleanGender = formatGender(school.gender);
  const rows: readonly [string, string | undefined][] = [
    ["Location", place],
    ["Pincode", school.pincode],
    ["Affiliation no.", school.affiliationNo],
    ["Board", school.boards?.join(", ")],
    ["Medium", school.medium],
    ["Gender", cleanGender],
    ["Academic session", school.academicSession],
    ["School timing", school.schoolTiming],
    ["Boarding type", school.boardingType],
    [
      "Students",
      has(school.studentCount) ? String(school.studentCount) : undefined,
    ],
    [
      "Teachers",
      has(school.teacherCount) ? String(school.teacherCount) : undefined,
    ],
    ["Student : teacher", school.studentTeacherRatio],
    ["Founded", has(school.founded) ? String(school.founded) : undefined],
  ];
  const shown = rows.filter(([, v]) => has(v));
  const links = SOCIAL.filter(([k]) => school.social?.[k]);
  const extra = has(school.about) && school.about !== school.description;
  if (!shown.length && !links.length && !extra) return null;
  return (
    <div id="at-a-glance" className={PANEL}>
      <PanelHeading
        icon={<span aria-hidden="true" className="font-bold text-sm">ℹ</span>}
        title="School at a glance"
      />
      {shown.length > 0 && (
        <dl className="mt-5 grid grid-cols-1 gap-x-8 gap-y-3.5 sm:grid-cols-2 md:grid-cols-3">
          {shown.map(([k, v]) => (
            <div key={k} className="min-w-0 border-b border-slate-100 pb-2.5">
              <dt className="text-[0.78rem] text-slate-500">{k}</dt>
              <dd className="mt-0.5 text-[0.93rem] font-semibold leading-snug text-[#0e1f4d]">
                {v}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {extra && (
        <div className="mt-5">
          <h3 className="text-[0.95rem] font-bold text-[#0e1f4d]">
            About {school.name}
          </h3>
          <p className="mt-2 whitespace-pre-line text-[0.9rem] leading-7 text-slate-600">
            {school.about}
          </p>
        </div>
      )}
      {links.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {links.map(([k, label]) => (
            <a
              key={k}
              href={school.social?.[k]}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-[0.82rem] font-semibold text-[#3441d6] transition hover:border-[#3441d6] hover:bg-[#f3f5ff]"
            >
              {label} ↗
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

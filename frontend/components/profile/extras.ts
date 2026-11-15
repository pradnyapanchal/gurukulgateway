// import type { ListedSchool } from "@/components/schools/types";
// import { sceneArt, type Scene } from "./art";

// // Local copies (not imported from ./data) so data.ts can import this file without a circular import.
// const inr = new Intl.NumberFormat("en-IN");
// const formatINR = (n: number): string => `₹${inr.format(n)}`;
// const annualFee = (s: ListedSchool): string =>
//   s.feeMax === 0 ? "On request"
//   : s.feeMin === s.feeMax ? formatINR(s.feeMax)
//   : `${formatINR(s.feeMin)} – ${formatINR(s.feeMax)}`;

// function seeded(id: number, salt: number): number {
//   return ((id * 9301 + salt * 49297) % 233280) / 233280;
// }
// const clamp = (n: number, lo: number, hi: number) =>
//   Math.min(hi, Math.max(lo, n));
// const compact = (n: number): string =>
//   n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n);

// /** Boarding schools quote fees per year; day and play schools per month. */
// export function feeHeadline(s: ListedSchool): {
//   label: string;
//   value: string;
//   note: string;
// } {
//   if (s.feeMax === 0)
//     return {
//       label: s.type === "Boarding School" ? "Annual fee" : "Monthly fee",
//       value: "On request",
//       note: "",
//     };
//   if (s.type === "Boarding School")
//     return {
//       label: "Annual fee",
//       value: annualFee(s),
//       note: "per year, incl. boarding (indicative)",
//     };
//   const m = (y: number) => formatINR(Math.round(y / 12 / 10) * 10);
//   return {
//     label: "Monthly fee",
//     value:
//       s.feeMin === s.feeMax ? m(s.feeMax) : `${m(s.feeMin)} – ${m(s.feeMax)}`,
//     note: `per month · about ${annualFee(s)} a year`,
//   };
// }

// /** Board shown on cards. Play schools follow no exam board, so they show their teaching style instead of "No Board". */
// export const boardLabel = (s: ListedSchool): string =>
//   s.boards.length > 0 ? s.boards.join(", ")
//   : s.type === "Play School" ? "Play-based"
//   : "Not disclosed";

// export const profileViews = (s: ListedSchool): string =>
//   compact(s.views ?? Math.round(2000 + seeded(s.id, 1) * 38000));
// export const parentRating = (s: ListedSchool): number =>
//   Math.round(
//     clamp(s.parentRating ?? (s.rating > 0 ? s.rating - 0.1 : 0), 0, 5) * 10,
//   ) / 10;

// export function addressOf(s: ListedSchool): {
//   full: string;
//   mapSrc: string;
//   mapsHref: string;
// } {
//   const full =
//     s.address && s.address.trim() !== "" ?
//       s.address
//     : [s.area, s.city, s.state]
//         .filter((x, i, a) => x && a.indexOf(x) === i)
//         .join(", ");
//   const q =
//     s.lat != null && s.lng != null ? `${s.lat},${s.lng}` : `${s.name}, ${full}`;
//   return {
//     full,
//     mapSrc: `https://www.google.com/maps?q=${encodeURIComponent(q)}&z=15&output=embed`,
//     mapsHref: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`,
//   };
// }

// export interface Photo {
//   src: string;
//   label: string;
// }
// export function galleryOf(s: ListedSchool): Photo[] {
//   const real: Photo[] = [
//     ...(s.gallery ?? []),
//     ...(s.image ? [s.image] : []),
//   ].map((src, i) => ({ src, label: i === 0 ? "Campus" : `Photo ${i + 1}` }));
//   const scenes: Scene[] =
//     s.type === "Play School" ?
//       ["Playground", "Classroom", "Library", "Annual day"]
//     : [
//         "Campus",
//         "Classroom",
//         "Library",
//         "Science lab",
//         "Sports ground",
//         ...(s.hostel ? ["Hostel" as const] : []),
//         "Annual day",
//       ];
//   const art = scenes.map((sc) => ({ src: sceneArt(sc, s.id), label: sc }));
//   return [...real, ...art.slice(Math.min(real.length, 3))];
// }

// // export interface VideoItem { title: string; youtubeId?: string; searchHref: string }
// // export function videosOf(s: ListedSchool): VideoItem[] {
// //   const search = (t: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${s.name} ${s.city} ${t}`)}`
// //   // const real = (s.videos ?? []).map((v) => ({ title: v.title, youtubeId: v.youtubeId, searchHref: search(v.title) }))
// //   const real = videos.map((video) => ({
// //   title: video.title,
// //   youtubeId: video.youtubeId,
// //   searchHref: search(video.title),
// // }))

// //   return real.length > 0 ? real : [`Campus tour`, `Parents talk`, `Annual day`].map((t) => ({ title: t, searchHref: search(t) }))
// // }

// export interface VideoItem {
//   title: string;
//   youtubeId?: string;
//   searchHref: string;
// }
// export function videosOf(s: ListedSchool): VideoItem[] {
//   const search = (t: string) =>
//     `https://www.youtube.com/results?search_query=${encodeURIComponent(`${s.name} ${s.city} ${t}`)}`;

//   const real: VideoItem[] = (s.videos ?? []).map((v) => ({
//     title: v.title,
//     // only include youtubeId when it actually exists (required by exactOptionalPropertyTypes)
//     ...(v.youtubeId ? { youtubeId: v.youtubeId } : {}),
//     searchHref: search(v.title),
//   }));

//   return real.length > 0 ?
//       real
//     : ["Campus tour", "Parents talk", "Annual day"].map((t) => ({
//         title: t,
//         searchHref: search(t),
//       }));
// }

// export interface Achiever {
//   name: string;
//   batch: string;
//   rank: string;
//   wentTo: string;
//   photo?: string;
//   sample: boolean;
// }
// const DESTINATIONS = [
//   "IIT / NIT",
//   "AIIMS / Medical colleges",
//   "Delhi University & top colleges",
//   "Universities abroad",
//   "Law, design & management",
// ];
// export function alumniOf(s: ListedSchool): {
//   achievers: Achiever[];
//   destinations: { label: string; percent: number }[];
//   sample: boolean;
// } {
//   const real = (s.alumni ?? []).map((a, i) => ({
//     name: a.name,
//     batch: a.batch ?? "",
//     rank: a.rank ?? `#${i + 1}`,
//     wentTo: a.wentTo,
//     ...(a.photo ? { photo: a.photo } : {}),
//     sample: false,
//   }));
//   const achievers =
//     real.length > 0 ?
//       real
//     : [0, 1, 2, 3].map((i) => ({
//         name: `Top achiever ${i + 1}`,
//         batch: `Batch ${2025 - i}`,
//         rank: `School rank ${i + 1}`,
//         wentTo:
//           DESTINATIONS[(s.id + i) % DESTINATIONS.length] ?? "Higher studies",
//         sample: true,
//       }));
//   const raw = DESTINATIONS.map((_, i) => 8 + seeded(s.id, 10 + i) * 30);
//   const total = raw.reduce((a, b) => a + b, 0);
//   return {
//     achievers,
//     destinations: DESTINATIONS.map((label, i) => ({
//       label,
//       percent: Math.round(((raw[i] ?? 0) / total) * 100),
//     })),
//     sample: real.length === 0,
//   };
// }

// export interface ResultRow {
//   year: number;
//   board: string;
//   level: string;
//   passPercent: number;
//   distinction: number;
//   topScore: string;
//   sample: boolean;
// }
// export function resultsOf(s: ListedSchool): ResultRow[] {
//   if (s.type === "Play School") return [];
//   if (s.results && s.results.length > 0)
//     return s.results.map((r) => ({
//       ...r,
//       distinction: r.distinction ?? 0,
//       topScore: r.topScore ?? "-",
//       sample: false,
//     }));
//   const board = s.boards[0] ?? "Board";
//   const base = clamp(88 + (s.rating || 4) * 2 + seeded(s.id, 20) * 2, 85, 99.5);
//   const levels =
//     s.classes.includes("12") ? ["Class 12", "Class 10"]
//     : s.classes.includes("11") ? ["Class 12"]
//     : ["Class 10"];
//   return levels.flatMap((level, li) =>
//     [2025, 2024].map((year, yi) => ({
//       year,
//       board,
//       level,
//       passPercent: Math.round(clamp(base - yi * 0.8 - li, 80, 100) * 10) / 10,
//       distinction: Math.round(
//         clamp(55 + seeded(s.id, 30 + yi + li) * 25, 40, 90),
//       ),
//       topScore: `${Math.round(94 + seeded(s.id, 40 + yi + li) * 5)}%`,
//       sample: true,
//     })),
//   );
// }

// export const highlightsOf = (s: ListedSchool): string[] => [
//   ...(s.highlights ?? []),
//   ...(s.hostel || s.type === "Boarding School" ?
//     ["Residential campus with hostel & mess"]
//   : []),
//   ...(s.facilities.includes("Sports") ? ["Sports ground & coaching"] : []),
//   ...(s.facilities.includes("Labs") ? ["Science & computer labs"] : []),
//   ...(s.type === "Day School" && s.classes.startsWith("11") ?
//     ["Junior college: Science, Commerce & Arts streams"]
//   : []),
// ];

import type { ListedSchool } from "@/components/schools/types";
import { sceneArt, type Scene } from "./art";

// Local copies (not imported from ./data) so data.ts can import this file without a circular import.
const inr = new Intl.NumberFormat("en-IN");
const formatINR = (n: number): string => `₹${inr.format(n)}`;
const annualFee = (s: ListedSchool): string =>
  s.feeMax === 0 ? "On request"
  : s.feeMin === s.feeMax ? formatINR(s.feeMax)
  : `${formatINR(s.feeMin)} – ${formatINR(s.feeMax)}`;

function seeded(id: number, salt: number): number {
  return ((id * 9301 + salt * 49297) % 233280) / 233280;
}
const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));

/** Boarding schools quote fees per year; day and play schools per month. */
export function feeHeadline(s: ListedSchool): {
  label: string;
  value: string;
  note: string;
} {
  if (s.feeMax === 0)
    return {
      label: s.type === "Boarding School" ? "Annual fee" : "Monthly fee",
      value: "On request",
      note: "",
    };
  if (s.type === "Boarding School")
    return {
      label: "Annual fee",
      value: annualFee(s),
      note: "per year, incl. boarding (indicative)",
    };
  const m = (y: number) => formatINR(Math.round(y / 12 / 10) * 10);
  return {
    label: "Monthly fee",
    value:
      s.feeMin === s.feeMax ? m(s.feeMax) : `${m(s.feeMin)} – ${m(s.feeMax)}`,
    note: `per month · about ${annualFee(s)} a year`,
  };
}

/** Board shown on cards. Play schools follow no exam board, so they show their teaching style instead of "No Board". */
export const boardLabel = (s: ListedSchool): string =>
  s.boards.length > 0 ? s.boards.join(", ")
  : s.type === "Play School" ? "Play-based"
  : "Not disclosed";

export const profileViews = (_s: ListedSchool): string => {
  return '0';
};
export const parentRating = (s: ListedSchool): number =>
  Math.round(
    clamp(s.parentRating ?? (s.rating > 0 ? s.rating - 0.1 : 0), 0, 5) * 10,
  ) / 10;

export function addressOf(s: ListedSchool): {
  full: string;
  mapSrc: string;
  mapsHref: string;
} {
  const full =
    s.address && s.address.trim() !== "" ?
      s.address
    : [s.locality, s.area, s.city, s.state, s.pincode]
        .filter((x, i, a) => x && a.indexOf(x) === i)
        .join(", ");
  const q =
    s.lat != null && s.lng != null ? `${s.lat},${s.lng}` : `${s.name}, ${full}`;
  return {
    full,
    mapSrc: `https://www.google.com/maps?q=${encodeURIComponent(q)}&z=15&output=embed`,
    mapsHref: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`,
  };
}

export interface Photo {
  src: string;
  label: string;
}
export function galleryOf(s: ListedSchool): Photo[] {
  const real: Photo[] = [
    ...(s.gallery ?? []),
    ...(s.image ? [s.image] : []),
  ].map((src, i) => ({ src, label: i === 0 ? "Campus" : `Photo ${i + 1}` }));
  const scenes: Scene[] =
    s.type === "Play School" ?
      ["Playground", "Classroom", "Library", "Annual day"]
    : [
        "Campus",
        "Classroom",
        "Library",
        "Science lab",
        "Sports ground",
        ...(s.hostel ? ["Hostel" as const] : []),
        "Annual day",
      ];
  const art = scenes.map((sc) => ({ src: sceneArt(sc, s.id), label: sc }));
  return [...real, ...art.slice(Math.min(real.length, 3))];
}

// export interface VideoItem { title: string; youtubeId?: string; searchHref: string }
// export function videosOf(s: ListedSchool): VideoItem[] {
//   const search = (t: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${s.name} ${s.city} ${t}`)}`
//   // const real = (s.videos ?? []).map((v) => ({ title: v.title, youtubeId: v.youtubeId, searchHref: search(v.title) }))
//   const real = videos.map((video) => ({
//   title: video.title,
//   youtubeId: video.youtubeId,
//   searchHref: search(video.title),
// }))

//   return real.length > 0 ? real : [`Campus tour`, `Parents talk`, `Annual day`].map((t) => ({ title: t, searchHref: search(t) }))
// }

export interface VideoItem {
  title: string;
  youtubeId?: string;
  searchHref: string;
}
export function videosOf(s: ListedSchool): VideoItem[] {
  const search = (t: string) =>
    `https://www.youtube.com/results?search_query=${encodeURIComponent(`${s.name} ${s.city} ${t}`)}`;

  const real: VideoItem[] = (s.videos ?? []).map((v) => ({
    title: v.title,
    // only include youtubeId when it actually exists (required by exactOptionalPropertyTypes)
    ...(v.youtubeId ? { youtubeId: v.youtubeId } : {}),
    searchHref: search(v.title),
  }));

  return real.length > 0 ?
      real
    : ["Campus tour", "Parents talk", "Annual day"].map((t) => ({
        title: t,
        searchHref: search(t),
      }));
}

export interface Achiever {
  name: string;
  batch: string;
  rank: string;
  wentTo: string;
  photo?: string;
  sample: boolean;
}
const DESTINATIONS = [
  "IIT / NIT",
  "AIIMS / Medical colleges",
  "Delhi University & top colleges",
  "Universities abroad",
  "Law, design & management",
];
export function alumniOf(s: ListedSchool): {
  achievers: Achiever[];
  destinations: { label: string; percent: number }[];
  sample: boolean;
} {
  const real = (s.alumni ?? []).map((a, i) => ({
    name: a.name,
    batch: a.batch ?? "",
    rank: a.rank ?? `#${i + 1}`,
    wentTo: a.wentTo,
    ...(a.photo ? { photo: a.photo } : {}),
    sample: false,
  }));
  const raw = DESTINATIONS.map((_, i) => 8 + seeded(s.id, 10 + i) * 30);
  const total = raw.reduce((a, b) => a + b, 0);
  return {
    achievers: real,
    destinations:
      real.length > 0 ?
        DESTINATIONS.map((label, i) => ({
          label,
          percent: Math.round(((raw[i] ?? 0) / total) * 100),
        }))
      : [],
    sample: false,
  };
}

export interface ResultRow {
  year: number;
  board: string;
  level: string;
  passPercent: number;
  distinction: number;
  topScore: string;
  sample: boolean;
}
export function resultsOf(s: ListedSchool): ResultRow[] {
  if (s.type === "Play School") return [];
  if (s.results && s.results.length > 0)
    return s.results.map((r) => ({
      ...r,
      distinction: r.distinction ?? 0,
      topScore: r.topScore ?? "-",
      sample: false,
    }));
  return [];
}

export function sanitizeHighlights(items: unknown[]): string[] {
  const result: string[] = [];

  const processItem = (val: unknown) => {
    if (!val) return;
    if (Array.isArray(val)) {
      val.forEach(processItem);
      return;
    }
    if (typeof val !== 'string') return;
    let s = val.trim();
    if (!s) return;

    // Check if it's stringified JSON array/object or contains quotes/brackets like '["[\'\\\'\']"]'
    if (s.startsWith('[') || s.startsWith('{') || s.startsWith('"') || s.startsWith("'")) {
      try {
        const parsed = JSON.parse(s.replace(/'/g, '"'));
        if (Array.isArray(parsed)) {
          parsed.forEach(processItem);
          return;
        }
        if (typeof parsed === 'string') s = parsed.trim();
      } catch {
        // Strip brackets, quotes, escapes
        s = s.replace(/[\[\]"'\\]/g, '').trim();
      }
    }

    // Strip any lingering brackets, escaped backslashes, single/double quotes
    const alphanumeric = s.replace(/[\[\]"'\\]/g, '').trim();
    // Discard if empty or shorter than 3 letters or contains purely punctuation
    if (!alphanumeric || alphanumeric.length < 3 || /^[^a-zA-Z0-9]+$/.test(alphanumeric)) {
      return;
    }

    const cleaned = alphanumeric.charAt(0).toUpperCase() + alphanumeric.slice(1);
    if (!result.includes(cleaned)) {
      result.push(cleaned);
    }
  };

  items.forEach(processItem);
  return result;
}

export const highlightsOf = (s: ListedSchool): string[] => {
  const raw: unknown[] = [
    ...(s.highlights ?? []),
    ...(s.hostel || s.type === "Boarding School" ?
      ["Residential campus with hostel & mess"]
    : []),
    ...(s.facilities?.includes("Sports") ? ["Sports ground & coaching"] : []),
    ...(s.facilities?.includes("Labs") ? ["Science & computer labs"] : []),
    ...(s.type === "Day School" && s.classes?.startsWith("11") ?
      ["Junior college: Science, Commerce & Arts streams"]
    : []),
  ];
  return sanitizeHighlights(raw);
};

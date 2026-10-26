// // import { cache } from 'react'
// // import type { ListedSchool } from '@/components/schools/types'
// // import { fetchAllSchools, getSchoolExtras, type SchoolExtrasData } from './api'

// // /**
// //  * Loads all schools from the backend for server components (layout, profile page).
// //  * cache() makes the layout and the page share one request per render.
// //  * If the backend is down this returns an empty list instead of crashing the whole site.
// //  */
// // export const loadSchools = cache(async (): Promise<ListedSchool[]> => {
// //   try {
// //     return await fetchAllSchools()
// //   } catch (error) {
// //     console.error('Could not load schools from the backend:', error)
// //     return []
// //   }
// // })

// // /** Reviews, facilities and photos of one school. Returns null if the backend is down, so the page falls back to its defaults. */
// // export const loadSchoolExtras = cache(async (id: number | string): Promise<SchoolExtrasData | null> => {
// //   try {
// //     return await getSchoolExtras(id)
// //   } catch (error) {
// //     console.error(`Could not load reviews/facilities/photos for school ${id}:`, error)
// //     return null
// //   }
// // })

// import { cache } from "react";
// import type { ListedSchool } from "@/components/schools/types";
// import { fetchAllSchools, getSchoolExtras, type SchoolExtrasData } from "./api";

// /** Next.js signals "this page must be rendered per request" by throwing; that signal must never be swallowed by a catch. */
// function isNextSignal(error: unknown): boolean {
//   const digest = (error as { digest?: unknown } | null)?.digest;
//   return (
//     typeof digest === "string" &&
//     (digest.includes("DYNAMIC_SERVER_USAGE") ||
//       digest.startsWith("NEXT_") ||
//       digest.startsWith("BAILOUT"))
//   );
// }

// /**
//  * Loads all schools from the backend for server components (layout, profile page).
//  * cache() makes the layout and the page share one request per render.
//  * If the backend is down this returns an empty list instead of crashing the whole site.
//  */
// export const loadSchools = cache(async (): Promise<ListedSchool[]> => {
//   try {
//     return await fetchAllSchools();
//   } catch (error) {
//     if (isNextSignal(error)) throw error; // let Next.js render this page per request instead of baking in an empty list
//     console.error("Could not load schools from the backend:", error);
//     return [];
//   }
// });

// /** Reviews, facilities and photos of one school. Returns null if the backend is down, so the page falls back to its defaults. */
// export const loadSchoolExtras = cache(
//   async (id: number | string): Promise<SchoolExtrasData | null> => {
//     try {
//       return await getSchoolExtras(id);
//     } catch (error) {
//       if (isNextSignal(error)) throw error;
//       console.error(
//         `Could not load reviews/facilities/photos for school ${id}:`,
//         error,
//       );
//       return null;
//     }
//   },
// );

import { cache } from "react";
import type { ListedSchool } from "@/components/schools/types";
import { fetchAllSchools, getSchoolExtras, type SchoolExtrasData } from "./api";

/** Next.js uses thrown errors to signal "render this page dynamically" or "not found"; they must never be swallowed. */
function isNextSignal(error: unknown): boolean {
  const digest = (error as { digest?: unknown } | null)?.digest;
  return (
    typeof digest === "string" &&
    (digest === "DYNAMIC_SERVER_USAGE" ||
      digest === "BAILOUT_TO_CLIENT_SIDE_RENDERING" ||
      digest.startsWith("NEXT_"))
  );
}

/**
 * Loads all schools from the backend for server components (layout, profile page).
 * cache() makes the layout and the page share one request per render.
 * If the backend is down this returns an empty list instead of crashing the whole site.
 */
export const loadSchools = cache(async (): Promise<ListedSchool[]> => {
  try {
    return await fetchAllSchools();
  } catch (error) {
    if (isNextSignal(error)) throw error;
    console.error("Could not load schools from the backend:", error);
    return [];
  }
});

/** Reviews, facilities and photos of one school. Returns null if the backend is down, so the page falls back to its defaults. */
export const loadSchoolExtras = cache(
  async (id: number | string): Promise<SchoolExtrasData | null> => {
    try {
      return await getSchoolExtras(id);
    } catch (error) {
      if (isNextSignal(error)) throw error;
      console.error(
        `Could not load reviews/facilities/photos for school ${id}:`,
        error,
      );
      return null;
    }
  },
);
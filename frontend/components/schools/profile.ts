// import type { ListedSchool } from './types'

// const normalize = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]/g, '')

// /** Finds a school by id. */
// export function findSchoolById(schools: readonly ListedSchool[], id: number): ListedSchool | undefined {
//   return schools.find((s) => s.id === id)
// }

// /** Finds a school by (roughly) its name, so cards on the home page can open the right profile. */
// export function findSchoolByName(schools: readonly ListedSchool[], name: string): ListedSchool | undefined {
//   const key = normalize(name)
//   if (key === '') return undefined
//   return (
//     schools.find((s) => normalize(s.name) === key) ??
//     schools.find((s) => normalize(s.name).includes(key) || key.includes(normalize(s.name)))
//   )
// }

// /** Up to `limit` other schools: same type and city first, then same type, then same city. */
// export function similarSchools(schools: readonly ListedSchool[], school: ListedSchool, limit = 3): ListedSchool[] {
//   const score = (s: ListedSchool) => (s.type === school.type ? 2 : 0) + (s.city === school.city ? 1 : 0)
//   return schools.filter((s) => s.id !== school.id && score(s) > 0)
//     .sort((a, b) => score(b) - score(a) || b.rating - a.rating)
//     .slice(0, limit)
// }

// /** "Welham Boys' School" + "Dehradun" -> "welham-boys-school-dehradun" */
// export function schoolSlug(school: ListedSchool): string {
//   return `${school.name} ${school.city}`
//     .toLowerCase()
//     .replace(/['’]/g, '')
//     .replace(/[^a-z0-9]+/g, '-')
//     .replace(/^-+|-+$/g, '')
// }

// export function findSchoolBySlug(schools: readonly ListedSchool[], slug: string): ListedSchool | undefined {
//   return schools.find((s) => schoolSlug(s) === slug)
// }

// /** Address of a school's profile page. */
// export function profileHref(school: ListedSchool): string {
//   return `/schools/${schoolSlug(school)}`
// }

// /** Profile address from a card's school name; falls back to the results page. */
// export function profileHrefByName(schools: readonly ListedSchool[], name: string): string {
//   const school = findSchoolByName(schools, name)
//   return school ? profileHref(school) : `/explore-schools?q=${encodeURIComponent(name)}`
// }

import type { ListedSchool } from "./types";

const normalize = (name: string): string =>
  name.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Finds a school by id. */
export function findSchoolById(
  schools: readonly ListedSchool[],
  id: number,
): ListedSchool | undefined {
  return schools.find((s) => s.id === id);
}

/** Finds a school by (roughly) its name, so cards on the home page can open the right profile. */
export function findSchoolByName(
  schools: readonly ListedSchool[],
  name: string,
): ListedSchool | undefined {
  const key = normalize(name);
  if (key === "") return undefined;
  return (
    schools.find((s) => normalize(s.name) === key) ??
    schools.find(
      (s) => normalize(s.name).includes(key) || key.includes(normalize(s.name)),
    )
  );
}

/** Up to `limit` other schools: same type and city first, then same type, then same city. */
export function similarSchools(
  schools: readonly ListedSchool[],
  school: ListedSchool,
  limit = 3,
): ListedSchool[] {
  const score = (s: ListedSchool) =>
    (s.type === school.type ? 2 : 0) + (s.city === school.city ? 1 : 0);
  return schools
    .filter((s) => s.id !== school.id && score(s) > 0)
    .sort((a, b) => score(b) - score(a) || b.rating - a.rating)
    .slice(0, limit);
}

/** "Welham Boys' School" + "Dehradun" -> "welham-boys-school-dehradun" (the old address style). */
function nameCitySlug(school: ListedSchool): string {
  return `${school.name} ${school.city}`
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** The backend's own slug (what /api/schools/<slug>/seo and /profile look up); name + city only if a school has none. */
export function schoolSlug(school: ListedSchool): string {
  const own = (school as { slug?: string }).slug;
  return own && own !== "" ? own : nameCitySlug(school);
}

export function findSchoolBySlug(
  schools: readonly ListedSchool[],
  slug: string,
): ListedSchool | undefined {
  // the backend slug first; the old name + city address still works so existing links do not break
  return (
    schools.find((s) => schoolSlug(s) === slug) ??
    schools.find((s) => nameCitySlug(s) === slug)
  );
}

/** Address of a school's profile page. */
export function profileHref(school: ListedSchool): string {
  return `/schools/${schoolSlug(school)}`;
}

/** Profile address from a card's school name; falls back to the results page. */
export function profileHrefByName(
  schools: readonly ListedSchool[],
  name: string,
): string {
  const school = findSchoolByName(schools, name);
  return school ?
      profileHref(school)
    : `/explore-schools?q=${encodeURIComponent(name)}`;
}

// export const INDIAN_STATES: readonly string[] = [
//   'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
//   'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand',
//   'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha',
//   'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
// ]





export const INDIAN_STATES: readonly string[] = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

const STATE_BY_KEY = new Map(INDIAN_STATES.map((s) => [s.toLowerCase(), s]));
const STATE_ALIASES: Record<string, string> = {
  orissa: "Odisha",
  uttaranchal: "Uttarakhand",
  pondicherry: "Puducherry",
  "new delhi": "Delhi",
  "nct of delhi": "Delhi",
  darjeeling: "West Bengal",
  kalimpong: "West Bengal",
  "west godavari": "Andhra Pradesh",
  junagadh: "Gujarat",
  bharuch: "Gujarat",
  linch: "Gujarat",
};
export function cleanPlace(raw: string | null | undefined): string {
  return (String(raw ?? "").split("|")[0] ?? "")
    .replace(/\(\s*\d+\s*\)/g, "")
    .replace(/[\s\u00a0]+/g, " ")
    .trim();
}
/** "maharashtra " -> "Maharashtra"; "Gujarat | 57.96 km from Bharuch" -> "Gujarat"; unknown text -> '' (never becomes its own state). */
export function normalizeState(raw: string | null | undefined): string {
  const key = cleanPlace(raw).toLowerCase();
  return STATE_BY_KEY.get(key) ?? STATE_ALIASES[key] ?? "";
}

/** For the sidebar counts: merge rows that clean to the same name ("Maharashtra" + "Maharashtra | 126 km from X") and add their counts. */
export function cleanFacetRows(
  group: string,
  rows: [string, number][],
): [string, number][] {
  const merged = new Map<string, number>();
  for (const [name, n] of rows) {
    const clean =
      group === "state" ?
        normalizeState(name) || cleanPlace(name)
      : cleanPlace(name);
    if (clean) merged.set(clean, (merged.get(clean) ?? 0) + n);
  }
  return [...merged.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  );
}

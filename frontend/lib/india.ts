// // export const INDIAN_STATES: readonly string[] = [
// //   'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
// //   'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand',
// //   'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha',
// //   'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
// // ]





// export const INDIAN_STATES: readonly string[] = [
//   "Andaman and Nicobar Islands",
//   "Andhra Pradesh",
//   "Arunachal Pradesh",
//   "Assam",
//   "Bihar",
//   "Chandigarh",
//   "Chhattisgarh",
//   "Dadra and Nagar Haveli and Daman and Diu",
//   "Delhi",
//   "Goa",
//   "Gujarat",
//   "Haryana",
//   "Himachal Pradesh",
//   "Jammu and Kashmir",
//   "Jharkhand",
//   "Karnataka",
//   "Kerala",
//   "Ladakh",
//   "Lakshadweep",
//   "Madhya Pradesh",
//   "Maharashtra",
//   "Manipur",
//   "Meghalaya",
//   "Mizoram",
//   "Nagaland",
//   "Odisha",
//   "Puducherry",
//   "Punjab",
//   "Rajasthan",
//   "Sikkim",
//   "Tamil Nadu",
//   "Telangana",
//   "Tripura",
//   "Uttar Pradesh",
//   "Uttarakhand",
//   "West Bengal",
// ];

// const STATE_BY_KEY = new Map(INDIAN_STATES.map((s) => [s.toLowerCase(), s]));
// const STATE_ALIASES: Record<string, string> = {
//   orissa: "Odisha",
//   uttaranchal: "Uttarakhand",
//   pondicherry: "Puducherry",
//   "new delhi": "Delhi",
//   "nct of delhi": "Delhi",
//   darjeeling: "West Bengal",
//   kalimpong: "West Bengal",
//   "west godavari": "Andhra Pradesh",
//   junagadh: "Gujarat",
//   bharuch: "Gujarat",
//   linch: "Gujarat",
// };
// export function cleanPlace(raw: string | null | undefined): string {
//   return (String(raw ?? "").split("|")[0] ?? "")
//     .replace(/\(\s*\d+\s*\)/g, "")
//     .replace(/[\s\u00a0]+/g, " ")
//     .trim();
// }
// /** "maharashtra " -> "Maharashtra"; "Gujarat | 57.96 km from Bharuch" -> "Gujarat"; unknown text -> '' (never becomes its own state). */
// export function normalizeState(raw: string | null | undefined): string {
//   const key = cleanPlace(raw).toLowerCase();
//   return STATE_BY_KEY.get(key) ?? STATE_ALIASES[key] ?? "";
// }

// /** For the sidebar counts: merge rows that clean to the same name ("Maharashtra" + "Maharashtra | 126 km from X") and add their counts. */
// export function cleanFacetRows(
//   group: string,
//   rows: [string, number][],
// ): [string, number][] {
//   const merged = new Map<string, number>();
//   for (const [name, n] of rows) {
//     const clean =
//       group === "state" ?
//         normalizeState(name) || cleanPlace(name)
//       : cleanPlace(name);
//     if (clean) merged.set(clean, (merged.get(clean) ?? 0) + n);
//   }
//   return [...merged.entries()].sort(
//     (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
//   );
// }
















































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

/** Other spellings of a real state or UT. */
const STATE_NAME_ALIASES: Record<string, string> = {
  orissa: "Odisha",
  uttaranchal: "Uttarakhand",
  pondicherry: "Puducherry",
  "new delhi": "Delhi",
  "nct of delhi": "Delhi",
  "delhi ncr": "Delhi",
  tamilnadu: "Tamil Nadu",
  telengana: "Telangana",
  "jammu & kashmir": "Jammu and Kashmir",
  "j&k": "Jammu and Kashmir",
  "andaman & nicobar": "Andaman and Nicobar Islands",
  "andaman & nicobar islands": "Andaman and Nicobar Islands",
  chattisgarh: "Chhattisgarh",
  chhatisgarh: "Chhattisgarh",
};
/** District / city names that were typed into the state column -> the state they belong to. */
const DISTRICT_TO_STATE: Record<string, string> = {
  darjeeling: "West Bengal",
  kalimpong: "West Bengal",
  "west godavari": "Andhra Pradesh",
  junagadh: "Gujarat",
  bharuch: "Gujarat",
  linch: "Gujarat",
};
/** Names that are both a state/UT and a real city, so they are allowed in the City list. */
const CITY_THAT_IS_ALSO_STATE = new Set([
  "delhi",
  "new delhi",
  "chandigarh",
  "puducherry",
]);

/** "Mumbai | 32.01 km from Panvel" -> "Mumbai"; "Pune (3)" -> "Pune"; extra spaces collapsed. Works for state, city and area. */
export function cleanPlace(raw: string | null | undefined): string {
  return (String(raw ?? "").split("|")[0] ?? "")
    .replace(/\(\s*\d+\s*\)/g, "")
    .replace(/[\s\u00a0]+/g, " ")
    .trim();
}

/** True only for a real state / UT name (or its other spelling). "Mumbai" is NOT a state. */
export function isStateName(raw: string | null | undefined): boolean {
  const key = cleanPlace(raw).toLowerCase();
  return STATE_BY_KEY.has(key) || key in STATE_NAME_ALIASES;
}

/** "maharashtra " -> "Maharashtra"; "Gujarat | 57.96 km from Bharuch" -> "Gujarat"; a city or unknown text -> "" (never its own state). */
export function normalizeState(raw: string | null | undefined): string {
  const key = cleanPlace(raw).toLowerCase();
  return (
    STATE_BY_KEY.get(key) ??
    STATE_NAME_ALIASES[key] ??
    DISTRICT_TO_STATE[key] ??
    ""
  );
}

/** Common Indian cities -> canonical State/UT so imported rows with a city in `state` still map accurately. */
export const BUILTIN_CITY_TO_STATE: Record<string, string> = {
  agra: "Uttar Pradesh",
  ahmedabad: "Gujarat",
  ahmednagar: "Maharashtra",
  ajmer: "Rajasthan",
  aligarh: "Uttar Pradesh",
  almora: "Uttarakhand",
  alwar: "Rajasthan",
  ambala: "Haryana",
  amritsar: "Punjab",
  anand: "Gujarat",
  aurangabad: "Maharashtra",
  bangalore: "Karnataka",
  bengaluru: "Karnataka",
  bareilly: "Uttar Pradesh",
  belgaum: "Karnataka",
  belagavi: "Karnataka",
  bharuch: "Gujarat",
  bhiwani: "Haryana",
  bhopal: "Madhya Pradesh",
  bhubaneswar: "Odisha",
  "bhubaneswar (bbsr)": "Odisha",
  bilaspur: "Chhattisgarh",
  calcutta: "West Bengal",
  kolkata: "West Bengal",
  calicut: "Kerala",
  kozhikode: "Kerala",
  "central delhi": "Delhi",
  chandigarh: "Chandigarh",
  chennai: "Tamil Nadu",
  coimbatore: "Tamil Nadu",
  coonoor: "Tamil Nadu",
  cuttack: "Odisha",
  dalhousie: "Himachal Pradesh",
  darjeeling: "West Bengal",
  davangere: "Karnataka",
  dehradun: "Uttarakhand",
  delhi: "Delhi",
  "delhi ncr": "Delhi",
  "new delhi": "Delhi",
  dhanbad: "Jharkhand",
  dharwad: "Karnataka",
  durgapur: "West Bengal",
  "east delhi": "Delhi",
  ernakulam: "Kerala",
  erode: "Tamil Nadu",
  faridabad: "Haryana",
  firozabad: "Uttar Pradesh",
  gandhinagar: "Gujarat",
  gangtok: "Sikkim",
  ghaziabad: "Uttar Pradesh",
  goa: "Goa",
  gorakhpur: "Uttar Pradesh",
  "greater noida": "Uttar Pradesh",
  "greater noida west": "Uttar Pradesh",
  guntur: "Andhra Pradesh",
  gurgaon: "Haryana",
  gurugram: "Haryana",
  guwahati: "Assam",
  gwalior: "Madhya Pradesh",
  haldwani: "Uttarakhand",
  haridwar: "Uttarakhand",
  haveri: "Karnataka",
  hisar: "Haryana",
  hosur: "Tamil Nadu",
  hubballi: "Karnataka",
  hubli: "Karnataka",
  hyderabad: "Telangana",
  indore: "Madhya Pradesh",
  itanagar: "Arunachal Pradesh",
  jabalpur: "Madhya Pradesh",
  jaipur: "Rajasthan",
  jalandhar: "Punjab",
  jammu: "Jammu and Kashmir",
  jamshedpur: "Jharkhand",
  jhunjhunu: "Rajasthan",
  jodhpur: "Rajasthan",
  kalimpong: "West Bengal",
  kanpur: "Uttar Pradesh",
  karnal: "Haryana",
  kochi: "Kerala",
  "kochi (cochin)": "Kerala",
  kodaikanal: "Tamil Nadu",
  kolhapur: "Maharashtra",
  kota: "Rajasthan",
  kottayam: "Kerala",
  lucknow: "Uttar Pradesh",
  ludhiana: "Punjab",
  madurai: "Tamil Nadu",
  mangalore: "Karnataka",
  mangaluru: "Karnataka",
  mathura: "Uttar Pradesh",
  meerut: "Uttar Pradesh",
  mohali: "Punjab",
  "mount abu": "Rajasthan",
  mumbai: "Maharashtra",
  mussoorie: "Uttarakhand",
  mysore: "Karnataka",
  mysuru: "Karnataka",
  nagpur: "Maharashtra",
  nainital: "Uttarakhand",
  nashik: "Maharashtra",
  "navi mumbai": "Maharashtra",
  noida: "Uttar Pradesh",
  "north delhi": "Delhi",
  "north east delhi": "Delhi",
  "north west delhi": "Delhi",
  ooty: "Tamil Nadu",
  palakkad: "Kerala",
  panchgani: "Maharashtra",
  panchkula: "Haryana",
  patna: "Bihar",
  pilani: "Rajasthan",
  pondicherry: "Puducherry",
  puducherry: "Puducherry",
  prayagraj: "Uttar Pradesh",
  "prayagraj (allahabad)": "Uttar Pradesh",
  pune: "Maharashtra",
  raipur: "Chhattisgarh",
  rajkot: "Gujarat",
  ranchi: "Jharkhand",
  rishikesh: "Uttarakhand",
  rohtak: "Haryana",
  shahdara: "Delhi",
  shimla: "Himachal Pradesh",
  shillong: "Meghalaya",
  sikar: "Rajasthan",
  siliguri: "West Bengal",
  solan: "Himachal Pradesh",
  sonipat: "Haryana",
  "south delhi": "Delhi",
  "south east delhi": "Delhi",
  "south west delhi": "Delhi",
  surat: "Gujarat",
  thane: "Maharashtra",
  thiruvananthapuram: "Kerala",
  trivandrum: "Kerala",
  tiruchirappalli: "Tamil Nadu",
  tirupati: "Andhra Pradesh",
  udaipur: "Rajasthan",
  udupi: "Karnataka",
  vadodara: "Gujarat",
  "vadodara (baroda)": "Gujarat",
  varanasi: "Uttar Pradesh",
  vijayawada: "Andhra Pradesh",
  visakhapatnam: "Andhra Pradesh",
  "visakhapatnam (vizag)": "Andhra Pradesh",
  "west delhi": "Delhi",
  "yamuna nagar": "Haryana",
};

/** Resolve canonical state for a school row even when the raw `state` field mistakenly stores a city name. */
export function inferStateFromSchool(
  cityRaw: string | null | undefined,
  stateRaw: string | null | undefined,
  extraCityToState?: ReadonlyMap<string, string>,
): string {
  const direct = normalizeState(stateRaw);
  if (direct) return direct;
  const stToken = cleanPlace(stateRaw).toLowerCase();
  if (stToken) {
    const fromExtra = extraCityToState?.get(stToken);
    if (fromExtra) return fromExtra;
    if (BUILTIN_CITY_TO_STATE[stToken]) return BUILTIN_CITY_TO_STATE[stToken];
  }
  const ctToken = cleanPlace(cityRaw).toLowerCase();
  if (ctToken) {
    const fromExtra = extraCityToState?.get(ctToken);
    if (fromExtra) return fromExtra;
    if (BUILTIN_CITY_TO_STATE[ctToken]) return BUILTIN_CITY_TO_STATE[ctToken];
  }
  return "";
}

/** A usable city / area name: not empty, and not a state name ("Maharashtra" is not a city). */
export function isCityName(raw: string | null | undefined): boolean {
  const c = cleanPlace(raw);
  if (!c) return false;
  return !isStateName(c) || CITY_THAT_IS_ALSO_STATE.has(c.toLowerCase());
}

/**
 * Sidebar counts, strict: State lists only real states, City / Area never list a state name.
 * Rows that clean to the same name are merged and their counts added.
 */
export function cleanFacetRows(
  group: string,
  rows: [string, number][],
): [string, number][] {
  const merged = new Map<string, number>();
  for (const [name, n] of rows) {
    let clean: string;
    if (group === "state") {
      clean = normalizeState(name); // a city or junk in the state column is dropped
    } else {
      clean = isCityName(name) ? cleanPlace(name) : "";
    }
    if (clean) merged.set(clean, (merged.get(clean) ?? 0) + n);
  }
  return [...merged.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  );
}

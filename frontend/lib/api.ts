// // // import type { ListedSchool } from '@/components/schools/types'

// // // /**
// // //  * Client for the GurukulGateway backend (../backend). Works on the server and in the browser.
// // //  * Change the address with NEXT_PUBLIC_API_URL in .env.local.
// // //  */
// // // const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api').replace(/\/+$/, '')

// // // /** The backend sends a few extra fields (slug, reviews, ...) on top of ListedSchool; they are harmless. */
// // // export type ApiSchool = ListedSchool & { readonly slug: string; readonly reviews: number }

// // // /** Stable positive number from text, used when a record has no numeric id. */
// // // const hashId = (text: string): number => {
// // //   let h = 0
// // //   for (const ch of text) h = (h * 31 + ch.codePointAt(0)!) % 2_000_000_000
// // //   return h + 1
// // // }

// // // /** What you must send to add a school. Everything else is optional; the backend fills id, initials, classLevels and feeLabel. */
// // // export type SchoolInput = Pick<ListedSchool, 'name' | 'city' | 'state' | 'type' | 'classes'> &
// // //   Partial<Omit<ListedSchool, 'id' | 'initials' | 'classLevels' | 'feeLabel'>>

// // // /** Update any subset of the fields. */
// // // export type SchoolPatch = Partial<SchoolInput>

// // // export interface ListParams {
// // //   q?: string
// // //   city?: string
// // //   state?: string
// // //   type?: ListedSchool['type']
// // //   board?: string
// // //   gender?: ListedSchool['gender']
// // //   minFee?: number
// // //   maxFee?: number
// // //   admissionsOpen?: boolean
// // //   hostel?: boolean
// // //   sort?: 'rating' | '-rating' | 'fee' | '-fee' | 'name' | '-name' | 'newest'
// // //   page?: number
// // //   limit?: number
// // // }

// // // interface Envelope<T> {
// // //   success: boolean
// // //   data: T
// // //   meta?: { total: number; page: number; limit: number; pages: number }
// // // }

// // // export class ApiError extends Error {
// // //   readonly status: number

// // //   constructor(status: number, message: string) {
// // //     super(message)
// // //     this.name = 'ApiError'
// // //     this.status = status
// // //   }
// // // }

// // // type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE'

// // // async function request<T>(path: string, method: Method = 'GET', body?: unknown): Promise<Envelope<T>> {
// // //   const init: RequestInit = { method, cache: 'no-store', credentials: 'include', headers: { 'X-Requested-With': 'gurukul' } }
// // //   if (body !== undefined) {
// // //     init.headers = { 'Content-Type': 'application/json', 'X-Requested-With': 'gurukul' }
// // //     init.body = JSON.stringify(body)
// // //   }
// // //   const res = await fetch(`${API_URL}${path}`, init)
// // //   const json: unknown = await res.json().catch(() => null)
// // //   if (!res.ok) {
// // //     const message = (json as { message?: unknown } | null)?.message
// // //     throw new ApiError(res.status, typeof message === 'string' ? message : `Request failed (${res.status})`)
// // //   }
// // //   return json as Envelope<T>
// // // }

// // // function toQuery(params: ListParams): string {
// // //   const qs = new URLSearchParams()
// // //   for (const [key, value] of Object.entries(params)) {
// // //     if (value !== undefined && value !== '') qs.set(key, String(value))
// // //   }
// // //   const text = qs.toString()
// // //   return text === '' ? '' : `?${text}`
// // // }

// // // /**
// // //  * Fills the fields every page relies on, so one incomplete record in the database
// // //  * (for example a school saved without `classes`) can never crash the site.
// // //  */
// // // export function normalizeSchool(raw: ApiSchool): ApiSchool {
// // //   return {
// // //     ...raw,
// // //     id: typeof raw.id === 'number' ? raw.id : hashId(String(raw.slug ?? raw.name ?? Math.random())),
// // //     name: raw.name ?? 'Unnamed school',
// // //     initials: raw.initials ?? (raw.name ?? 'S').slice(0, 2).toUpperCase(),
// // //     city: raw.city ?? '',
// // //     state: raw.state ?? '',
// // //     area: raw.area ?? '',
// // //     classes: raw.classes ?? '',
// // //     session: raw.session ?? '2027-28',
// // //     description: raw.description ?? '',
// // //     boards: raw.boards ?? [],
// // //     classLevels: raw.classLevels ?? [],
// // //     categories: raw.categories ?? [],
// // //     facilities: raw.facilities ?? [],
// // //     gender: raw.gender ?? 'Co-ed',
// // //     rating: raw.rating ?? 0,
// // //     reviews: raw.reviews ?? 0,
// // //     feeMin: raw.feeMin ?? 0,
// // //     feeMax: raw.feeMax ?? raw.feeMin ?? 0,
// // //     feeLabel: raw.feeLabel ?? 'On request',
// // //     hostel: raw.hostel ?? false,
// // //     admissionsOpen: raw.admissionsOpen ?? true,
// // //     international: raw.international ?? false,
// // //     partner: raw.partner ?? false,
// // //   }
// // // }

// // // /** One page of schools (filters and sorting are done by the backend). */
// // // export async function listSchools(params: ListParams = {}): Promise<{ schools: ApiSchool[]; total: number; pages: number }> {
// // //   const { data, meta } = await request<ApiSchool[]>(`/schools${toQuery(params)}`)
// // //   return { schools: data.map(normalizeSchool), total: meta?.total ?? data.length, pages: meta?.pages ?? 1 }
// // // }

// // // /** Every school, fetched page by page (the backend returns at most 100 per page). */
// // // export async function fetchAllSchools(): Promise<ApiSchool[]> {
// // //   const all: ApiSchool[] = []
// // //   let page = 1
// // //   let pages = 1
// // //   do {
// // //     const result = await listSchools({ page, limit: 100, sort: 'name' })
// // //     all.push(...result.schools)
// // //     pages = result.pages
// // //     page += 1
// // //   } while (page <= pages)
// // //   // Paging can return the same school twice (equal sort values, or the data changing between pages),
// // //   // which breaks React keys, so keep one copy of each school.
// // //   const seen = new Set<string>()
// // //   return all.filter((s) => {
// // //     const k = String(s.slug ?? s.id)
// // //     if (seen.has(k)) return false
// // //     seen.add(k)
// // //     return true
// // //   })
// // // }

// // // /** One school by numeric id or slug. */
// // // export async function getSchool(idOrSlug: number | string): Promise<ApiSchool> {
// // //   return normalizeSchool((await request<ApiSchool>(`/schools/${encodeURIComponent(String(idOrSlug))}`)).data)
// // // }

// // // export async function createSchool(input: SchoolInput): Promise<ApiSchool> {
// // //   return (await request<ApiSchool>('/schools', 'POST', input)).data
// // // }

// // // export async function updateSchool(idOrSlug: number | string, patch: SchoolPatch): Promise<ApiSchool> {
// // //   return (await request<ApiSchool>(`/schools/${encodeURIComponent(String(idOrSlug))}`, 'PATCH', patch)).data
// // // }

// // // export async function deleteSchool(idOrSlug: number | string): Promise<ApiSchool> {
// // //   return (await request<ApiSchool>(`/schools/${encodeURIComponent(String(idOrSlug))}`, 'DELETE')).data
// // // }

// // // /* ---------------- Reviews, facilities and photos (separate collections in the backend) ---------------- */

// // // export interface ApiReview {
// // //   readonly id: number
// // //   readonly schoolId: number
// // //   readonly author: string
// // //   readonly role?: string
// // //   readonly rating: number
// // //   readonly title?: string
// // //   readonly text?: string
// // //   /** Per-facility ratings 1-5, keyed like RATING_KEYS in the backend (campus, food, library, ...). */
// // //   readonly ratings?: Readonly<Record<string, number>>
// // //   readonly verified?: boolean
// // //   readonly helpful?: number
// // //   readonly reviewedOn: string
// // //   readonly source?: string
// // //   readonly status?: 'published' | 'pending' | 'hidden'
// // // }

// // // export interface ApiFacility {
// // //   readonly id: number
// // //   readonly schoolId: number
// // //   readonly group: string
// // //   readonly name: string
// // //   readonly description?: string
// // //   readonly available: boolean
// // //   readonly icon?: string
// // //   readonly sortOrder?: number
// // // }

// // // export interface ApiPhoto {
// // //   readonly id: number
// // //   readonly schoolId: number
// // //   readonly url: string
// // //   readonly caption?: string
// // //   readonly category?: string
// // //   readonly isCover?: boolean
// // //   readonly sortOrder?: number
// // // }

// // // export interface ReviewSummary {
// // //   readonly count: number
// // //   readonly average: number
// // //   readonly stars: Readonly<Record<'1' | '2' | '3' | '4' | '5', number>>
// // //   readonly parameters: Readonly<Record<string, number>>
// // // }

// // // export interface SchoolExtrasData {
// // //   readonly reviews: readonly ApiReview[]
// // //   readonly facilities: readonly ApiFacility[]
// // //   readonly photos: readonly ApiPhoto[]
// // //   readonly reviewSummary: ReviewSummary
// // // }

// // // /** The school's reviews, facilities and photos in one request (GET /schools/:id/profile). */
// // // export async function getSchoolExtras(idOrSlug: number | string): Promise<SchoolExtrasData> {
// // //   const { data } = await request<SchoolExtrasData & { school: ApiSchool }>(`/schools/${encodeURIComponent(String(idOrSlug))}/profile`)
// // //   return { reviews: data.reviews, facilities: data.facilities, photos: data.photos, reviewSummary: data.reviewSummary }
// // // }

// // // export type ReviewInput = Pick<ApiReview, 'author' | 'rating'> & Partial<Omit<ApiReview, 'id' | 'schoolId' | 'author' | 'rating'>>
// // // export type FacilityInput = Pick<ApiFacility, 'name'> & Partial<Omit<ApiFacility, 'id' | 'schoolId' | 'name'>>
// // // export type PhotoInput = Pick<ApiPhoto, 'url'> & Partial<Omit<ApiPhoto, 'id' | 'schoolId' | 'url'>>

// // // /** Post a parent review for a school (used by the "Write a review" form). */
// // // export async function addReview(schoolIdOrSlug: number | string, input: ReviewInput): Promise<ApiReview> {
// // //   return (await request<ApiReview>(`/schools/${encodeURIComponent(String(schoolIdOrSlug))}/reviews`, 'POST', input)).data
// // // }
// // // export async function updateReview(id: number, patch: Partial<ReviewInput>): Promise<ApiReview> {
// // //   return (await request<ApiReview>(`/reviews/${id}`, 'PATCH', patch)).data
// // // }
// // // export async function deleteReview(id: number): Promise<ApiReview> {
// // //   return (await request<ApiReview>(`/reviews/${id}`, 'DELETE')).data
// // // }
// // // export async function addFacility(schoolIdOrSlug: number | string, input: FacilityInput): Promise<ApiFacility> {
// // //   return (await request<ApiFacility>(`/schools/${encodeURIComponent(String(schoolIdOrSlug))}/facilities`, 'POST', input)).data
// // // }
// // // export async function updateFacility(id: number, patch: Partial<FacilityInput>): Promise<ApiFacility> {
// // //   return (await request<ApiFacility>(`/facilities/${id}`, 'PATCH', patch)).data
// // // }
// // // export async function deleteFacility(id: number): Promise<ApiFacility> {
// // //   return (await request<ApiFacility>(`/facilities/${id}`, 'DELETE')).data
// // // }
// // // export async function addPhoto(schoolIdOrSlug: number | string, input: PhotoInput): Promise<ApiPhoto> {
// // //   return (await request<ApiPhoto>(`/schools/${encodeURIComponent(String(schoolIdOrSlug))}/photos`, 'POST', input)).data
// // // }
// // // export async function updatePhoto(id: number, patch: Partial<PhotoInput>): Promise<ApiPhoto> {
// // //   return (await request<ApiPhoto>(`/photos/${id}`, 'PATCH', patch)).data
// // // }
// // // export async function deletePhoto(id: number): Promise<ApiPhoto> {
// // //   return (await request<ApiPhoto>(`/photos/${id}`, 'DELETE')).data
// // // }

// // import type { ListedSchool } from "@/components/schools/types";

// // /**
// //  * Client for the GurukulGateway backend (../backend). Works on the server and in the browser.
// //  * Change the address with NEXT_PUBLIC_API_URL in .env.local.
// //  */
// // const API_URL = (
// //   process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api"
// // ).replace(/\/+$/, "");

// // /** The backend sends a few extra fields (slug, reviews, ...) on top of ListedSchool; they are harmless. */
// // export type ApiSchool = ListedSchool & {
// //   readonly slug: string;
// //   readonly reviews: number;
// // };

// // /** Stable positive number from text, used when a record has no numeric id. */
// // const hashId = (text: string): number => {
// //   let h = 0;
// //   for (const ch of text) h = (h * 31 + ch.codePointAt(0)!) % 2_000_000_000;
// //   return h + 1;
// // };

// // /** What you must send to add a school. Everything else is optional; the backend fills id, initials, classLevels and feeLabel. */
// // export type SchoolInput = Pick<
// //   ListedSchool,
// //   "name" | "city" | "state" | "type" | "classes"
// // > &
// //   Partial<Omit<ListedSchool, "id" | "initials" | "classLevels" | "feeLabel">>;

// // /** Update any subset of the fields. */
// // export type SchoolPatch = Partial<SchoolInput>;

// // export interface ListParams {
// //   q?: string;
// //   city?: string;
// //   state?: string;
// //   type?: ListedSchool["type"];
// //   board?: string;
// //   gender?: ListedSchool["gender"];
// //   minFee?: number;
// //   maxFee?: number;
// //   admissionsOpen?: boolean;
// //   hostel?: boolean;
// //   sort?: "rating" | "-rating" | "fee" | "-fee" | "name" | "-name" | "newest";
// //   page?: number;
// //   limit?: number;
// // }

// // interface Envelope<T> {
// //   success: boolean;
// //   data: T;
// //   meta?: { total: number; page: number; limit: number; pages: number };
// // }

// // export class ApiError extends Error {
// //   readonly status: number;

// //   constructor(status: number, message: string) {
// //     super(message);
// //     this.name = "ApiError";
// //     this.status = status;
// //   }
// // }

// // type Method = "GET" | "POST" | "PATCH" | "DELETE";

// // async function request<T>(
// //   path: string,
// //   method: Method = "GET",
// //   body?: unknown,
// // ): Promise<Envelope<T>> {
// //   const init: RequestInit = {
// //     method,
// //     cache: "no-store",
// //     credentials: "include",
// //     headers: { "X-Requested-With": "gurukul" },
// //   };
// //   if (body !== undefined) {
// //     init.headers = {
// //       "Content-Type": "application/json",
// //       "X-Requested-With": "gurukul",
// //     };
// //     init.body = JSON.stringify(body);
// //   }
// //   const res = await fetch(`${API_URL}${path}`, init);
// //   const json: unknown = await res.json().catch(() => null);
// //   if (!res.ok) {
// //     const message = (json as { message?: unknown } | null)?.message;
// //     throw new ApiError(
// //       res.status,
// //       typeof message === "string" ? message : `Request failed (${res.status})`,
// //     );
// //   }
// //   return json as Envelope<T>;
// // }

// // function toQuery(params: ListParams): string {
// //   const qs = new URLSearchParams();
// //   for (const [key, value] of Object.entries(params)) {
// //     if (value !== undefined && value !== "") qs.set(key, String(value));
// //   }
// //   const text = qs.toString();
// //   return text === "" ? "" : `?${text}`;
// // }

// // /**
// //  * Fills the fields every page relies on, so one incomplete record in the database
// //  * (for example a school saved without `classes`) can never crash the site.
// //  */
// // export function normalizeSchool(raw: ApiSchool): ApiSchool {
// //   return {
// //     ...raw,
// //     id:
// //       typeof raw.id === "number" ?
// //         raw.id
// //       : hashId(String(raw.slug ?? raw.name ?? Math.random())),
// //     name: raw.name ?? "Unnamed school",
// //     initials: raw.initials ?? (raw.name ?? "S").slice(0, 2).toUpperCase(),
// //     city: raw.city ?? "",
// //     state: raw.state ?? "",
// //     area: raw.area ?? "",
// //     classes: raw.classes ?? "",
// //     session: raw.session ?? "2027-28",
// //     description: raw.description ?? "",
// //     boards: raw.boards ?? [],
// //     classLevels: raw.classLevels ?? [],
// //     categories: raw.categories ?? [],
// //     facilities: raw.facilities ?? [],
// //     gender: raw.gender ?? "Co-ed",
// //     rating: raw.rating ?? 0,
// //     reviews: raw.reviews ?? 0,
// //     feeMin: raw.feeMin ?? 0,
// //     feeMax: raw.feeMax ?? raw.feeMin ?? 0,
// //     feeLabel: raw.feeLabel ?? "On request",
// //     hostel: raw.hostel ?? false,
// //     admissionsOpen: raw.admissionsOpen ?? true,
// //     international: raw.international ?? false,
// //     partner: raw.partner ?? false,
// //   };
// // }

// // /** One page of schools (filters and sorting are done by the backend). */
// // export async function listSchools(
// //   params: ListParams = {},
// // ): Promise<{ schools: ApiSchool[]; total: number; pages: number }> {
// //   const { data, meta } = await request<ApiSchool[]>(
// //     `/schools${toQuery(params)}`,
// //   );
// //   return {
// //     schools: data.map(normalizeSchool),
// //     total: meta?.total ?? data.length,
// //     pages: meta?.pages ?? 1,
// //   };
// // }

// // /** Every school, fetched page by page (the backend returns at most 100 per page). */
// // export async function fetchAllSchools(): Promise<ApiSchool[]> {
// //   const all: ApiSchool[] = [];
// //   let page = 1;
// //   let pages = 1;
// //   do {
// //     const result = await listSchools({ page, limit: 100, sort: "name" });
// //     all.push(...result.schools);
// //     pages = result.pages;
// //     page += 1;
// //   } while (page <= pages);
// //   // Paging can return the same school twice (equal sort values, or the data changing between pages),
// //   // which breaks React keys, so keep one copy of each school.
// //   const seen = new Set<string>();
// //   return all.filter((s) => {
// //     const k = String(s.slug ?? s.id);
// //     if (seen.has(k)) return false;
// //     seen.add(k);
// //     return true;
// //   });
// // }

// // /** One school by numeric id or slug. */
// // export async function getSchool(idOrSlug: number | string): Promise<ApiSchool> {
// //   return normalizeSchool(
// //     (
// //       await request<ApiSchool>(
// //         `/schools/${encodeURIComponent(String(idOrSlug))}`,
// //       )
// //     ).data,
// //   );
// // }

// // export async function createSchool(input: SchoolInput): Promise<ApiSchool> {
// //   return (await request<ApiSchool>("/schools", "POST", input)).data;
// // }

// // export async function updateSchool(
// //   idOrSlug: number | string,
// //   patch: SchoolPatch,
// // ): Promise<ApiSchool> {
// //   return (
// //     await request<ApiSchool>(
// //       `/schools/${encodeURIComponent(String(idOrSlug))}`,
// //       "PATCH",
// //       patch,
// //     )
// //   ).data;
// // }

// // export async function deleteSchool(
// //   idOrSlug: number | string,
// // ): Promise<ApiSchool> {
// //   return (
// //     await request<ApiSchool>(
// //       `/schools/${encodeURIComponent(String(idOrSlug))}`,
// //       "DELETE",
// //     )
// //   ).data;
// // }

// // /* ---------------- Reviews, facilities and photos (separate collections in the backend) ---------------- */

// // export interface ApiReview {
// //   readonly id: number;
// //   readonly schoolId: number;
// //   readonly author: string;
// //   readonly role?: string;
// //   readonly rating: number;
// //   readonly title?: string;
// //   readonly text?: string;
// //   /** Per-facility ratings 1-5, keyed like RATING_KEYS in the backend (campus, food, library, ...). */
// //   readonly ratings?: Readonly<Record<string, number>>;
// //   readonly verified?: boolean;
// //   readonly helpful?: number;
// //   readonly reviewedOn: string;
// //   readonly source?: string;
// //   readonly status?: "published" | "pending" | "hidden";
// // }

// // export interface ApiFacility {
// //   readonly id: number;
// //   readonly schoolId: number;
// //   readonly group: string;
// //   readonly name: string;
// //   readonly description?: string;
// //   readonly available: boolean;
// //   readonly icon?: string;
// //   readonly sortOrder?: number;
// // }

// // export interface ApiPhoto {
// //   readonly id: number;
// //   readonly schoolId: number;
// //   readonly url: string;
// //   readonly caption?: string;
// //   readonly category?: string;
// //   readonly isCover?: boolean;
// //   readonly sortOrder?: number;
// // }

// // export interface ReviewSummary {
// //   readonly count: number;
// //   readonly average: number;
// //   readonly stars: Readonly<Record<"1" | "2" | "3" | "4" | "5", number>>;
// //   readonly parameters: Readonly<Record<string, number>>;
// // }

// // export interface SchoolExtrasData {
// //   readonly reviews: readonly ApiReview[];
// //   readonly facilities: readonly ApiFacility[];
// //   readonly photos: readonly ApiPhoto[];
// //   readonly reviewSummary: ReviewSummary;
// //   // DEPLOY FIX 6 (new): the full school record from the /profile endpoint. It carries class fees, results, videos and resources,
// //   // which the list endpoint does not. The profile page merges it over the list data (see app/schools/[slug]/page.tsx).
// //   readonly school?: ApiSchool;
// // }

// // /** The school's reviews, facilities and photos in one request (GET /schools/:id/profile). */
// // export async function getSchoolExtras(
// //   idOrSlug: number | string,
// // ): Promise<SchoolExtrasData> {
// //   const { data } = await request<SchoolExtrasData & { school: ApiSchool }>(
// //     `/schools/${encodeURIComponent(String(idOrSlug))}/profile`,
// //   );
// //   // DEPLOY FIX 6: also return data.school (it used to be thrown away)
// //   return {
// //     reviews: data.reviews,
// //     facilities: data.facilities,
// //     photos: data.photos,
// //     reviewSummary: data.reviewSummary,
// //     ...(data.school ? { school: normalizeSchool(data.school) } : {}),
// //   };
// // }

// // export type ReviewInput = Pick<ApiReview, "author" | "rating"> &
// //   Partial<Omit<ApiReview, "id" | "schoolId" | "author" | "rating">>;
// // export type FacilityInput = Pick<ApiFacility, "name"> &
// //   Partial<Omit<ApiFacility, "id" | "schoolId" | "name">>;
// // export type PhotoInput = Pick<ApiPhoto, "url"> &
// //   Partial<Omit<ApiPhoto, "id" | "schoolId" | "url">>;

// // /** Post a parent review for a school (used by the "Write a review" form). */
// // export async function addReview(
// //   schoolIdOrSlug: number | string,
// //   input: ReviewInput,
// // ): Promise<ApiReview> {
// //   return (
// //     await request<ApiReview>(
// //       `/schools/${encodeURIComponent(String(schoolIdOrSlug))}/reviews`,
// //       "POST",
// //       input,
// //     )
// //   ).data;
// // }
// // export async function updateReview(
// //   id: number,
// //   patch: Partial<ReviewInput>,
// // ): Promise<ApiReview> {
// //   return (await request<ApiReview>(`/reviews/${id}`, "PATCH", patch)).data;
// // }
// // export async function deleteReview(id: number): Promise<ApiReview> {
// //   return (await request<ApiReview>(`/reviews/${id}`, "DELETE")).data;
// // }
// // export async function addFacility(
// //   schoolIdOrSlug: number | string,
// //   input: FacilityInput,
// // ): Promise<ApiFacility> {
// //   return (
// //     await request<ApiFacility>(
// //       `/schools/${encodeURIComponent(String(schoolIdOrSlug))}/facilities`,
// //       "POST",
// //       input,
// //     )
// //   ).data;
// // }
// // export async function updateFacility(
// //   id: number,
// //   patch: Partial<FacilityInput>,
// // ): Promise<ApiFacility> {
// //   return (await request<ApiFacility>(`/facilities/${id}`, "PATCH", patch)).data;
// // }
// // export async function deleteFacility(id: number): Promise<ApiFacility> {
// //   return (await request<ApiFacility>(`/facilities/${id}`, "DELETE")).data;
// // }
// // export async function addPhoto(
// //   schoolIdOrSlug: number | string,
// //   input: PhotoInput,
// // ): Promise<ApiPhoto> {
// //   return (
// //     await request<ApiPhoto>(
// //       `/schools/${encodeURIComponent(String(schoolIdOrSlug))}/photos`,
// //       "POST",
// //       input,
// //     )
// //   ).data;
// // }
// // export async function updatePhoto(
// //   id: number,
// //   patch: Partial<PhotoInput>,
// // ): Promise<ApiPhoto> {
// //   return (await request<ApiPhoto>(`/photos/${id}`, "PATCH", patch)).data;
// // }
// // export async function deletePhoto(id: number): Promise<ApiPhoto> {
// //   return (await request<ApiPhoto>(`/photos/${id}`, "DELETE")).data;
// // }

// // /* ---------------- Home sections (curated in /admin/ > Home sections) ---------------- */
// // export interface HomeSectionData {
// //   readonly key: string;
// //   readonly title: string;
// //   readonly order: number;
// //   readonly schoolIds: readonly number[];
// // }

// // export async function getHomeSections(): Promise<HomeSectionData[]> {
// //   return (await request<HomeSectionData[]>("/home-sections")).data;
// // }

// // /* ---------------- Enquiries (saved in the database, shown to the school owner and in /admin/) ---------------- */
// // export interface EnquiryInput {
// //   parentName: string;
// //   phone: string;
// //   email?: string;
// //   classApplying?: string;
// //   message?: string;
// // }

// // export async function createEnquiry(
// //   schoolIdOrSlug: number | string,
// //   input: EnquiryInput,
// // ): Promise<void> {
// //   await request<unknown>(
// //     `/schools/${encodeURIComponent(String(schoolIdOrSlug))}/enquiries`,
// //     "POST",
// //     input,
// //   );
// // }








// // import type { ListedSchool } from '@/components/schools/types'

// // /**
// //  * Client for the GurukulGateway backend (../backend). Works on the server and in the browser.
// //  * Change the address with NEXT_PUBLIC_API_URL in .env.local.
// //  */
// // const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api').replace(/\/+$/, '')

// // /** The backend sends a few extra fields (slug, reviews, ...) on top of ListedSchool; they are harmless. */
// // export type ApiSchool = ListedSchool & { readonly slug: string; readonly reviews: number }

// // /** Stable positive number from text, used when a record has no numeric id. */
// // const hashId = (text: string): number => {
// //   let h = 0
// //   for (const ch of text) h = (h * 31 + ch.codePointAt(0)!) % 2_000_000_000
// //   return h + 1
// // }

// // /** What you must send to add a school. Everything else is optional; the backend fills id, initials, classLevels and feeLabel. */
// // export type SchoolInput = Pick<ListedSchool, 'name' | 'city' | 'state' | 'type' | 'classes'> &
// //   Partial<Omit<ListedSchool, 'id' | 'initials' | 'classLevels' | 'feeLabel'>>

// // /** Update any subset of the fields. */
// // export type SchoolPatch = Partial<SchoolInput>

// // export interface ListParams {
// //   q?: string
// //   city?: string
// //   state?: string
// //   type?: ListedSchool['type']
// //   board?: string
// //   gender?: ListedSchool['gender']
// //   minFee?: number
// //   maxFee?: number
// //   admissionsOpen?: boolean
// //   hostel?: boolean
// //   sort?: 'rating' | '-rating' | 'fee' | '-fee' | 'name' | '-name' | 'newest'
// //   page?: number
// //   limit?: number
// // }

// // interface Envelope<T> {
// //   success: boolean
// //   data: T
// //   meta?: { total: number; page: number; limit: number; pages: number }
// // }

// // export class ApiError extends Error {
// //   readonly status: number

// //   constructor(status: number, message: string) {
// //     super(message)
// //     this.name = 'ApiError'
// //     this.status = status
// //   }
// // }

// // type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE'

// // async function request<T>(path: string, method: Method = 'GET', body?: unknown): Promise<Envelope<T>> {
// //   const init: RequestInit = { method, cache: 'no-store', credentials: 'include', headers: { 'X-Requested-With': 'gurukul' } }
// //   if (body !== undefined) {
// //     init.headers = { 'Content-Type': 'application/json', 'X-Requested-With': 'gurukul' }
// //     init.body = JSON.stringify(body)
// //   }
// //   const res = await fetch(`${API_URL}${path}`, init)
// //   const json: unknown = await res.json().catch(() => null)
// //   if (!res.ok) {
// //     const message = (json as { message?: unknown } | null)?.message
// //     throw new ApiError(res.status, typeof message === 'string' ? message : `Request failed (${res.status})`)
// //   }
// //   return json as Envelope<T>
// // }

// // function toQuery(params: ListParams): string {
// //   const qs = new URLSearchParams()
// //   for (const [key, value] of Object.entries(params)) {
// //     if (value !== undefined && value !== '') qs.set(key, String(value))
// //   }
// //   const text = qs.toString()
// //   return text === '' ? '' : `?${text}`
// // }

// // /**
// //  * Fills the fields every page relies on, so one incomplete record in the database
// //  * (for example a school saved without `classes`) can never crash the site.
// //  */
// // export function normalizeSchool(raw: ApiSchool): ApiSchool {
// //   return {
// //     ...raw,
// //     id: typeof raw.id === 'number' ? raw.id : hashId(String(raw.slug ?? raw.name ?? Math.random())),
// //     name: raw.name ?? 'Unnamed school',
// //     initials: raw.initials ?? (raw.name ?? 'S').slice(0, 2).toUpperCase(),
// //     city: raw.city ?? '',
// //     state: raw.state ?? '',
// //     area: raw.area ?? '',
// //     classes: raw.classes ?? '',
// //     session: raw.session ?? '2027-28',
// //     description: raw.description ?? '',
// //     boards: raw.boards ?? [],
// //     classLevels: raw.classLevels ?? [],
// //     categories: raw.categories ?? [],
// //     facilities: raw.facilities ?? [],
// //     gender: raw.gender ?? 'Co-ed',
// //     rating: raw.rating ?? 0,
// //     reviews: raw.reviews ?? 0,
// //     feeMin: raw.feeMin ?? 0,
// //     feeMax: raw.feeMax ?? raw.feeMin ?? 0,
// //     feeLabel: raw.feeLabel ?? 'On request',
// //     hostel: raw.hostel ?? false,
// //     admissionsOpen: raw.admissionsOpen ?? true,
// //     international: raw.international ?? false,
// //     partner: raw.partner ?? false,
// //   }
// // }

// // /** One page of schools (filters and sorting are done by the backend). */
// // export async function listSchools(params: ListParams = {}): Promise<{ schools: ApiSchool[]; total: number; pages: number }> {
// //   const { data, meta } = await request<ApiSchool[]>(`/schools${toQuery(params)}`)
// //   return { schools: data.map(normalizeSchool), total: meta?.total ?? data.length, pages: meta?.pages ?? 1 }
// // }

// // /** Every school, fetched page by page (the backend returns at most 100 per page). */
// // export async function fetchAllSchools(): Promise<ApiSchool[]> {
// //   const all: ApiSchool[] = []
// //   let page = 1
// //   let pages = 1
// //   do {
// //     const result = await listSchools({ page, limit: 100, sort: 'name' })
// //     all.push(...result.schools)
// //     pages = result.pages
// //     page += 1
// //   } while (page <= pages)
// //   // Paging can return the same school twice (equal sort values, or the data changing between pages),
// //   // which breaks React keys, so keep one copy of each school.
// //   const seen = new Set<string>()
// //   return all.filter((s) => {
// //     const k = String(s.slug ?? s.id)
// //     if (seen.has(k)) return false
// //     seen.add(k)
// //     return true
// //   })
// // }

// // /** One school by numeric id or slug. */
// // export async function getSchool(idOrSlug: number | string): Promise<ApiSchool> {
// //   return normalizeSchool((await request<ApiSchool>(`/schools/${encodeURIComponent(String(idOrSlug))}`)).data)
// // }

// // export async function createSchool(input: SchoolInput): Promise<ApiSchool> {
// //   return (await request<ApiSchool>('/schools', 'POST', input)).data
// // }

// // export async function updateSchool(idOrSlug: number | string, patch: SchoolPatch): Promise<ApiSchool> {
// //   return (await request<ApiSchool>(`/schools/${encodeURIComponent(String(idOrSlug))}`, 'PATCH', patch)).data
// // }

// // export async function deleteSchool(idOrSlug: number | string): Promise<ApiSchool> {
// //   return (await request<ApiSchool>(`/schools/${encodeURIComponent(String(idOrSlug))}`, 'DELETE')).data
// // }

// // /* ---------------- Reviews, facilities and photos (separate collections in the backend) ---------------- */

// // export interface ApiReview {
// //   readonly id: number
// //   readonly schoolId: number
// //   readonly author: string
// //   readonly role?: string
// //   readonly rating: number
// //   readonly title?: string
// //   readonly text?: string
// //   /** Per-facility ratings 1-5, keyed like RATING_KEYS in the backend (campus, food, library, ...). */
// //   readonly ratings?: Readonly<Record<string, number>>
// //   readonly verified?: boolean
// //   readonly helpful?: number
// //   readonly reviewedOn: string
// //   readonly source?: string
// //   readonly status?: 'published' | 'pending' | 'hidden'
// // }

// // export interface ApiFacility {
// //   readonly id: number
// //   readonly schoolId: number
// //   readonly group: string
// //   readonly name: string
// //   readonly description?: string
// //   readonly available: boolean
// //   readonly icon?: string
// //   readonly sortOrder?: number
// // }

// // export interface ApiPhoto {
// //   readonly id: number
// //   readonly schoolId: number
// //   readonly url: string
// //   readonly caption?: string
// //   readonly category?: string
// //   readonly isCover?: boolean
// //   readonly sortOrder?: number
// // }

// // export interface ReviewSummary {
// //   readonly count: number
// //   readonly average: number
// //   readonly stars: Readonly<Record<'1' | '2' | '3' | '4' | '5', number>>
// //   readonly parameters: Readonly<Record<string, number>>
// // }

// // export interface SchoolExtrasData {
// //   readonly reviews: readonly ApiReview[]
// //   readonly facilities: readonly ApiFacility[]
// //   readonly photos: readonly ApiPhoto[]
// //   readonly reviewSummary: ReviewSummary
// // }

// // /** The school's reviews, facilities and photos in one request (GET /schools/:id/profile). */
// // export async function getSchoolExtras(idOrSlug: number | string): Promise<SchoolExtrasData> {
// //   const { data } = await request<SchoolExtrasData & { school: ApiSchool }>(`/schools/${encodeURIComponent(String(idOrSlug))}/profile`)
// //   return { reviews: data.reviews, facilities: data.facilities, photos: data.photos, reviewSummary: data.reviewSummary }
// // }

// // export type ReviewInput = Pick<ApiReview, 'author' | 'rating'> & Partial<Omit<ApiReview, 'id' | 'schoolId' | 'author' | 'rating'>>
// // export type FacilityInput = Pick<ApiFacility, 'name'> & Partial<Omit<ApiFacility, 'id' | 'schoolId' | 'name'>>
// // export type PhotoInput = Pick<ApiPhoto, 'url'> & Partial<Omit<ApiPhoto, 'id' | 'schoolId' | 'url'>>

// // /** Post a parent review for a school (used by the "Write a review" form). */
// // export async function addReview(schoolIdOrSlug: number | string, input: ReviewInput): Promise<ApiReview> {
// //   return (await request<ApiReview>(`/schools/${encodeURIComponent(String(schoolIdOrSlug))}/reviews`, 'POST', input)).data
// // }
// // export async function updateReview(id: number, patch: Partial<ReviewInput>): Promise<ApiReview> {
// //   return (await request<ApiReview>(`/reviews/${id}`, 'PATCH', patch)).data
// // }
// // export async function deleteReview(id: number): Promise<ApiReview> {
// //   return (await request<ApiReview>(`/reviews/${id}`, 'DELETE')).data
// // }
// // export async function addFacility(schoolIdOrSlug: number | string, input: FacilityInput): Promise<ApiFacility> {
// //   return (await request<ApiFacility>(`/schools/${encodeURIComponent(String(schoolIdOrSlug))}/facilities`, 'POST', input)).data
// // }
// // export async function updateFacility(id: number, patch: Partial<FacilityInput>): Promise<ApiFacility> {
// //   return (await request<ApiFacility>(`/facilities/${id}`, 'PATCH', patch)).data
// // }
// // export async function deleteFacility(id: number): Promise<ApiFacility> {
// //   return (await request<ApiFacility>(`/facilities/${id}`, 'DELETE')).data
// // }
// // export async function addPhoto(schoolIdOrSlug: number | string, input: PhotoInput): Promise<ApiPhoto> {
// //   return (await request<ApiPhoto>(`/schools/${encodeURIComponent(String(schoolIdOrSlug))}/photos`, 'POST', input)).data
// // }
// // export async function updatePhoto(id: number, patch: Partial<PhotoInput>): Promise<ApiPhoto> {
// //   return (await request<ApiPhoto>(`/photos/${id}`, 'PATCH', patch)).data
// // }
// // export async function deletePhoto(id: number): Promise<ApiPhoto> {
// //   return (await request<ApiPhoto>(`/photos/${id}`, 'DELETE')).data
// // }

// import type { ListedSchool } from "@/components/schools/types";
// import { cleanPlace, normalizeState } from "./india";

// /**
//  * Client for the GurukulGateway backend (../backend). Works on the server and in the browser.
//  * Change the address with NEXT_PUBLIC_API_URL in .env.local.
//  */
// const API_URL = (
//   process.env.NEXT_PUBLIC_API_URL ?? (typeof window !== "undefined" && window.location.hostname !== "localhost" ? "https://gurukul-backend-tgj8.onrender.com/api" : process.env.NODE_ENV === "production" || process.env.VERCEL ? "https://gurukul-backend-tgj8.onrender.com/api" : "http://localhost:8000/api")
// ).replace(/\/+$/, "");

// /** The backend sends a few extra fields (slug, reviews, ...) on top of ListedSchool; they are harmless. */
// export type ApiSchool = ListedSchool & {
//   readonly slug: string;
//   readonly reviews: number;
// };

// /** Stable positive number from text, used when a record has no numeric id. */
// const hashId = (text: string): number => {
//   let h = 0;
//   for (const ch of text) h = (h * 31 + ch.codePointAt(0)!) % 2_000_000_000;
//   return h + 1;
// };

// /** What you must send to add a school. Everything else is optional; the backend fills id, initials, classLevels and feeLabel. */
// export type SchoolInput = Pick<
//   ListedSchool,
//   "name" | "city" | "state" | "type" | "classes"
// > &
//   Partial<Omit<ListedSchool, "id" | "initials" | "classLevels" | "feeLabel">>;

// /** Update any subset of the fields. */
// export type SchoolPatch = Partial<SchoolInput>;

// export interface ListParams {
//   q?: string;
//   city?: string;
//   state?: string;
//   type?: ListedSchool["type"];
//   board?: string;
//   gender?: ListedSchool["gender"];
//   minFee?: number;
//   maxFee?: number;
//   admissionsOpen?: boolean;
//   hostel?: boolean;
//   sort?: "rating" | "-rating" | "fee" | "-fee" | "name" | "-name" | "newest";
//   page?: number;
//   limit?: number;
// }

// interface Envelope<T> {
//   success: boolean;
//   data: T;
//   meta?: { total: number; page: number; limit: number; pages: number };
// }

// export class ApiError extends Error {
//   readonly status: number;

//   constructor(status: number, message: string) {
//     super(message);
//     this.name = "ApiError";
//     this.status = status;
//   }
// }

// type Method = "GET" | "POST" | "PATCH" | "DELETE";

// async function request<T>(
//   path: string,
//   method: Method = "GET",
//   body?: unknown,
// ): Promise<Envelope<T>> {
//   const init: RequestInit = {
//     method,
//     cache: "no-store",
//     credentials: "include",
//     headers: { "X-Requested-With": "gurukul" },
//   };
//   if (body !== undefined) {
//     init.headers = {
//       "Content-Type": "application/json",
//       "X-Requested-With": "gurukul",
//     };
//     init.body = JSON.stringify(body);
//   }
//   const res = await fetch(`${API_URL}${path}`, init);
//   const json: unknown = await res.json().catch(() => null);
//   if (!res.ok) {
//     const message = (json as { message?: unknown } | null)?.message;
//     throw new ApiError(
//       res.status,
//       typeof message === "string" ? message : `Request failed (${res.status})`,
//     );
//   }
//   return json as Envelope<T>;
// }

// function toQuery(params: ListParams): string {
//   const qs = new URLSearchParams();
//   for (const [key, value] of Object.entries(params)) {
//     if (value !== undefined && value !== "") qs.set(key, String(value));
//   }
//   const text = qs.toString();
//   return text === "" ? "" : `?${text}`;
// }

// /**
//  * Fills the fields every page relies on, so one incomplete record in the database
//  * (for example a school saved without `classes`) can never crash the site.
//  */
// export function normalizeSchool(raw: ApiSchool): ApiSchool {
//   return {
//     ...raw,
//     id:
//       typeof raw.id === "number" ?
//         raw.id
//       : hashId(String(raw.slug ?? raw.name ?? Math.random())),
//     name: raw.name ?? "Unnamed school",
//     initials: raw.initials ?? (raw.name ?? "S").slice(0, 2).toUpperCase(),
//     city: cleanPlace(raw.city),
//     state: normalizeState(raw.state) || cleanPlace(raw.state),
//     area: cleanPlace(raw.area),
//     classes: raw.classes ?? "",
//     session: raw.session ?? "2027-28",
//     description: raw.description ?? "",
//     boards: raw.boards ?? [],
//     classLevels: raw.classLevels ?? [],
//     categories: raw.categories ?? [],
//     facilities: raw.facilities ?? [],
//     gender: raw.gender ?? "Co-ed",
//     rating: raw.rating ?? 0,
//     reviews: raw.reviews ?? 0,
//     feeMin: raw.feeMin ?? 0,
//     feeMax: raw.feeMax ?? raw.feeMin ?? 0,
//     feeLabel: raw.feeLabel ?? "On request",
//     hostel: raw.hostel ?? false,
//     admissionsOpen: raw.admissionsOpen ?? true,
//     international: raw.international ?? false,
//     partner: raw.partner ?? false,
//   };
// }

// /** One page of schools (filters and sorting are done by the backend). */
// export async function listSchools(
//   params: ListParams = {},
// ): Promise<{ schools: ApiSchool[]; total: number; pages: number }> {
//   const { data, meta } = await request<ApiSchool[]>(
//     `/schools${toQuery(params)}`,
//   );
//   return {
//     schools: data.map(normalizeSchool),
//     total: meta?.total ?? data.length,
//     pages: meta?.pages ?? 1,
//   };
// }

// /** Every school, fetched page by page (the backend returns at most 100 per page). */
// export async function fetchAllSchools(): Promise<ApiSchool[]> {
//   const all: ApiSchool[] = [];
//   let page = 1;
//   let pages = 1;
//   do {
//     const result = await listSchools({ page, limit: 100, sort: "name" });
//     all.push(...result.schools);
//     pages = result.pages;
//     page += 1;
//   } while (page <= pages);
//   // Paging can return the same school twice (equal sort values, or the data changing between pages),
//   // which breaks React keys, so keep one copy of each school.
//   const seen = new Set<string>();
//   return all.filter((s) => {
//     const k = String(s.slug ?? s.id);
//     if (seen.has(k)) return false;
//     seen.add(k);
//     return true;
//   });
// }

// /** One school by numeric id or slug. */
// export async function getSchool(idOrSlug: number | string): Promise<ApiSchool> {
//   return normalizeSchool(
//     (
//       await request<ApiSchool>(
//         `/schools/${encodeURIComponent(String(idOrSlug))}`,
//       )
//     ).data,
//   );
// }

// export async function createSchool(input: SchoolInput): Promise<ApiSchool> {
//   return (await request<ApiSchool>("/schools", "POST", input)).data;
// }

// export async function updateSchool(
//   idOrSlug: number | string,
//   patch: SchoolPatch,
// ): Promise<ApiSchool> {
//   return (
//     await request<ApiSchool>(
//       `/schools/${encodeURIComponent(String(idOrSlug))}`,
//       "PATCH",
//       patch,
//     )
//   ).data;
// }

// export async function deleteSchool(
//   idOrSlug: number | string,
// ): Promise<ApiSchool> {
//   return (
//     await request<ApiSchool>(
//       `/schools/${encodeURIComponent(String(idOrSlug))}`,
//       "DELETE",
//     )
//   ).data;
// }

// /* ---------------- Reviews, facilities and photos (separate collections in the backend) ---------------- */

// export interface ApiReview {
//   readonly id: number;
//   readonly schoolId: number;
//   readonly author: string;
//   readonly role?: string;
//   readonly rating: number;
//   readonly title?: string;
//   readonly text?: string;
//   /** Per-facility ratings 1-5, keyed like RATING_KEYS in the backend (campus, food, library, ...). */
//   readonly ratings?: Readonly<Record<string, number>>;
//   readonly verified?: boolean;
//   readonly helpful?: number;
//   readonly reviewedOn: string;
//   readonly source?: string;
//   readonly status?: "published" | "pending" | "hidden";
// }

// export interface ApiFacility {
//   readonly id: number;
//   readonly schoolId: number;
//   readonly group: string;
//   readonly name: string;
//   readonly description?: string;
//   readonly available: boolean;
//   readonly icon?: string;
//   readonly sortOrder?: number;
// }

// export interface ApiPhoto {
//   readonly id: number;
//   readonly schoolId: number;
//   readonly url: string;
//   readonly caption?: string;
//   readonly category?: string;
//   readonly isCover?: boolean;
//   readonly sortOrder?: number;
// }

// export interface ReviewSummary {
//   readonly count: number;
//   readonly average: number;
//   readonly stars: Readonly<Record<"1" | "2" | "3" | "4" | "5", number>>;
//   readonly parameters: Readonly<Record<string, number>>;
// }

// export interface SchoolExtrasData {
//   readonly reviews: readonly ApiReview[];
//   readonly facilities: readonly ApiFacility[];
//   readonly photos: readonly ApiPhoto[];
//   readonly reviewSummary: ReviewSummary;
//   // DEPLOY FIX 6 (new): the full school record from the /profile endpoint. It carries class fees, results, videos and resources,
//   // which the list endpoint does not. The profile page merges it over the list data (see app/schools/[slug]/page.tsx).
//   readonly school?: ApiSchool;
// }

// /** The school's reviews, facilities and photos in one request (GET /schools/:id/profile). */
// export async function getSchoolExtras(
//   idOrSlug: number | string,
// ): Promise<SchoolExtrasData> {
//   const { data } = await request<SchoolExtrasData & { school: ApiSchool }>(
//     `/schools/${encodeURIComponent(String(idOrSlug))}/profile`,
//   );
//   // DEPLOY FIX 6: also return data.school (it used to be thrown away)
//   return {
//     reviews: data.reviews,
//     facilities: data.facilities,
//     photos: data.photos,
//     reviewSummary: data.reviewSummary,
//     ...(data.school ? { school: normalizeSchool(data.school) } : {}),
//   };
// }

// export type ReviewInput = Pick<ApiReview, "author" | "rating"> &
//   Partial<Omit<ApiReview, "id" | "schoolId" | "author" | "rating">>;
// export type FacilityInput = Pick<ApiFacility, "name"> &
//   Partial<Omit<ApiFacility, "id" | "schoolId" | "name">>;
// export type PhotoInput = Pick<ApiPhoto, "url"> &
//   Partial<Omit<ApiPhoto, "id" | "schoolId" | "url">>;

// /** Post a parent review for a school (used by the "Write a review" form). */
// export async function addReview(
//   schoolIdOrSlug: number | string,
//   input: ReviewInput,
// ): Promise<ApiReview> {
//   return (
//     await request<ApiReview>(
//       `/schools/${encodeURIComponent(String(schoolIdOrSlug))}/reviews`,
//       "POST",
//       input,
//     )
//   ).data;
// }
// export async function updateReview(
//   id: number,
//   patch: Partial<ReviewInput>,
// ): Promise<ApiReview> {
//   return (await request<ApiReview>(`/reviews/${id}`, "PATCH", patch)).data;
// }
// export async function deleteReview(id: number): Promise<ApiReview> {
//   return (await request<ApiReview>(`/reviews/${id}`, "DELETE")).data;
// }
// export async function addFacility(
//   schoolIdOrSlug: number | string,
//   input: FacilityInput,
// ): Promise<ApiFacility> {
//   return (
//     await request<ApiFacility>(
//       `/schools/${encodeURIComponent(String(schoolIdOrSlug))}/facilities`,
//       "POST",
//       input,
//     )
//   ).data;
// }
// export async function updateFacility(
//   id: number,
//   patch: Partial<FacilityInput>,
// ): Promise<ApiFacility> {
//   return (await request<ApiFacility>(`/facilities/${id}`, "PATCH", patch)).data;
// }
// export async function deleteFacility(id: number): Promise<ApiFacility> {
//   return (await request<ApiFacility>(`/facilities/${id}`, "DELETE")).data;
// }
// export async function addPhoto(
//   schoolIdOrSlug: number | string,
//   input: PhotoInput,
// ): Promise<ApiPhoto> {
//   return (
//     await request<ApiPhoto>(
//       `/schools/${encodeURIComponent(String(schoolIdOrSlug))}/photos`,
//       "POST",
//       input,
//     )
//   ).data;
// }
// export async function updatePhoto(
//   id: number,
//   patch: Partial<PhotoInput>,
// ): Promise<ApiPhoto> {
//   return (await request<ApiPhoto>(`/photos/${id}`, "PATCH", patch)).data;
// }
// export async function deletePhoto(id: number): Promise<ApiPhoto> {
//   return (await request<ApiPhoto>(`/photos/${id}`, "DELETE")).data;
// }

// /* ---------------- Home sections (curated in /admin/ > Home sections) ---------------- */
// export interface HomeSectionData {
//   readonly key: string;
//   readonly title: string;
//   readonly order: number;
//   readonly schoolIds: readonly number[];
// }

// export async function getHomeSections(): Promise<HomeSectionData[]> {
//   return (await request<HomeSectionData[]>("/home-sections")).data;
// }

// /* ---------------- Enquiries (saved in the database, shown to the school owner and in /admin/) ---------------- */
// export interface EnquiryInput {
//   parentName: string;
//   phone: string;
//   email?: string;
//   classApplying?: string;
//   message?: string;
// }

// export async function createEnquiry(
//   schoolIdOrSlug: number | string,
//   input: EnquiryInput,
// ): Promise<void> {
//   await request<unknown>(
//     `/schools/${encodeURIComponent(String(schoolIdOrSlug))}/enquiries`,
//     "POST",
//     input,
//   );
// }




































// import type { ListedSchool } from '@/components/schools/types'

// /**
//  * Client for the GurukulGateway backend (../backend). Works on the server and in the browser.
//  * Change the address with NEXT_PUBLIC_API_URL in .env.local.
//  */
// const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api').replace(/\/+$/, '')

// /** The backend sends a few extra fields (slug, reviews, ...) on top of ListedSchool; they are harmless. */
// export type ApiSchool = ListedSchool & { readonly slug: string; readonly reviews: number }

// /** Stable positive number from text, used when a record has no numeric id. */
// const hashId = (text: string): number => {
//   let h = 0
//   for (const ch of text) h = (h * 31 + ch.codePointAt(0)!) % 2_000_000_000
//   return h + 1
// }

// /** What you must send to add a school. Everything else is optional; the backend fills id, initials, classLevels and feeLabel. */
// export type SchoolInput = Pick<ListedSchool, 'name' | 'city' | 'state' | 'type' | 'classes'> &
//   Partial<Omit<ListedSchool, 'id' | 'initials' | 'classLevels' | 'feeLabel'>>

// /** Update any subset of the fields. */
// export type SchoolPatch = Partial<SchoolInput>

// export interface ListParams {
//   q?: string
//   city?: string
//   state?: string
//   type?: ListedSchool['type']
//   board?: string
//   gender?: ListedSchool['gender']
//   minFee?: number
//   maxFee?: number
//   admissionsOpen?: boolean
//   hostel?: boolean
//   sort?: 'rating' | '-rating' | 'fee' | '-fee' | 'name' | '-name' | 'newest'
//   page?: number
//   limit?: number
// }

// interface Envelope<T> {
//   success: boolean
//   data: T
//   meta?: { total: number; page: number; limit: number; pages: number }
// }

// export class ApiError extends Error {
//   readonly status: number

//   constructor(status: number, message: string) {
//     super(message)
//     this.name = 'ApiError'
//     this.status = status
//   }
// }

// type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE'

// async function request<T>(path: string, method: Method = 'GET', body?: unknown): Promise<Envelope<T>> {
//   const init: RequestInit = { method, cache: 'no-store', credentials: 'include', headers: { 'X-Requested-With': 'gurukul' } }
//   if (body !== undefined) {
//     init.headers = { 'Content-Type': 'application/json', 'X-Requested-With': 'gurukul' }
//     init.body = JSON.stringify(body)
//   }
//   const res = await fetch(`${API_URL}${path}`, init)
//   const json: unknown = await res.json().catch(() => null)
//   if (!res.ok) {
//     const message = (json as { message?: unknown } | null)?.message
//     throw new ApiError(res.status, typeof message === 'string' ? message : `Request failed (${res.status})`)
//   }
//   return json as Envelope<T>
// }

// function toQuery(params: ListParams): string {
//   const qs = new URLSearchParams()
//   for (const [key, value] of Object.entries(params)) {
//     if (value !== undefined && value !== '') qs.set(key, String(value))
//   }
//   const text = qs.toString()
//   return text === '' ? '' : `?${text}`
// }

// /**
//  * Fills the fields every page relies on, so one incomplete record in the database
//  * (for example a school saved without `classes`) can never crash the site.
//  */
// export function normalizeSchool(raw: ApiSchool): ApiSchool {
//   return {
//     ...raw,
//     id: typeof raw.id === 'number' ? raw.id : hashId(String(raw.slug ?? raw.name ?? Math.random())),
//     name: raw.name ?? 'Unnamed school',
//     initials: raw.initials ?? (raw.name ?? 'S').slice(0, 2).toUpperCase(),
//     city: raw.city ?? '',
//     state: raw.state ?? '',
//     area: raw.area ?? '',
//     classes: raw.classes ?? '',
//     session: raw.session ?? '2027-28',
//     description: raw.description ?? '',
//     boards: raw.boards ?? [],
//     classLevels: raw.classLevels ?? [],
//     categories: raw.categories ?? [],
//     facilities: raw.facilities ?? [],
//     gender: raw.gender ?? 'Co-ed',
//     rating: raw.rating ?? 0,
//     reviews: raw.reviews ?? 0,
//     feeMin: raw.feeMin ?? 0,
//     feeMax: raw.feeMax ?? raw.feeMin ?? 0,
//     feeLabel: raw.feeLabel ?? 'On request',
//     hostel: raw.hostel ?? false,
//     admissionsOpen: raw.admissionsOpen ?? true,
//     international: raw.international ?? false,
//     partner: raw.partner ?? false,
//   }
// }

// /** One page of schools (filters and sorting are done by the backend). */
// export async function listSchools(params: ListParams = {}): Promise<{ schools: ApiSchool[]; total: number; pages: number }> {
//   const { data, meta } = await request<ApiSchool[]>(`/schools${toQuery(params)}`)
//   return { schools: data.map(normalizeSchool), total: meta?.total ?? data.length, pages: meta?.pages ?? 1 }
// }

// /** Every school, fetched page by page (the backend returns at most 100 per page). */
// export async function fetchAllSchools(): Promise<ApiSchool[]> {
//   const all: ApiSchool[] = []
//   let page = 1
//   let pages = 1
//   do {
//     const result = await listSchools({ page, limit: 100, sort: 'name' })
//     all.push(...result.schools)
//     pages = result.pages
//     page += 1
//   } while (page <= pages)
//   // Paging can return the same school twice (equal sort values, or the data changing between pages),
//   // which breaks React keys, so keep one copy of each school.
//   const seen = new Set<string>()
//   return all.filter((s) => {
//     const k = String(s.slug ?? s.id)
//     if (seen.has(k)) return false
//     seen.add(k)
//     return true
//   })
// }

// /** One school by numeric id or slug. */
// export async function getSchool(idOrSlug: number | string): Promise<ApiSchool> {
//   return normalizeSchool((await request<ApiSchool>(`/schools/${encodeURIComponent(String(idOrSlug))}`)).data)
// }

// export async function createSchool(input: SchoolInput): Promise<ApiSchool> {
//   return (await request<ApiSchool>('/schools', 'POST', input)).data
// }

// export async function updateSchool(idOrSlug: number | string, patch: SchoolPatch): Promise<ApiSchool> {
//   return (await request<ApiSchool>(`/schools/${encodeURIComponent(String(idOrSlug))}`, 'PATCH', patch)).data
// }

// export async function deleteSchool(idOrSlug: number | string): Promise<ApiSchool> {
//   return (await request<ApiSchool>(`/schools/${encodeURIComponent(String(idOrSlug))}`, 'DELETE')).data
// }

// /* ---------------- Reviews, facilities and photos (separate collections in the backend) ---------------- */

// export interface ApiReview {
//   readonly id: number
//   readonly schoolId: number
//   readonly author: string
//   readonly role?: string
//   readonly rating: number
//   readonly title?: string
//   readonly text?: string
//   /** Per-facility ratings 1-5, keyed like RATING_KEYS in the backend (campus, food, library, ...). */
//   readonly ratings?: Readonly<Record<string, number>>
//   readonly verified?: boolean
//   readonly helpful?: number
//   readonly reviewedOn: string
//   readonly source?: string
//   readonly status?: 'published' | 'pending' | 'hidden'
// }

// export interface ApiFacility {
//   readonly id: number
//   readonly schoolId: number
//   readonly group: string
//   readonly name: string
//   readonly description?: string
//   readonly available: boolean
//   readonly icon?: string
//   readonly sortOrder?: number
// }

// export interface ApiPhoto {
//   readonly id: number
//   readonly schoolId: number
//   readonly url: string
//   readonly caption?: string
//   readonly category?: string
//   readonly isCover?: boolean
//   readonly sortOrder?: number
// }

// export interface ReviewSummary {
//   readonly count: number
//   readonly average: number
//   readonly stars: Readonly<Record<'1' | '2' | '3' | '4' | '5', number>>
//   readonly parameters: Readonly<Record<string, number>>
// }

// export interface SchoolExtrasData {
//   readonly reviews: readonly ApiReview[]
//   readonly facilities: readonly ApiFacility[]
//   readonly photos: readonly ApiPhoto[]
//   readonly reviewSummary: ReviewSummary
// }

// /** The school's reviews, facilities and photos in one request (GET /schools/:id/profile). */
// export async function getSchoolExtras(idOrSlug: number | string): Promise<SchoolExtrasData> {
//   const { data } = await request<SchoolExtrasData & { school: ApiSchool }>(`/schools/${encodeURIComponent(String(idOrSlug))}/profile`)
//   return { reviews: data.reviews, facilities: data.facilities, photos: data.photos, reviewSummary: data.reviewSummary }
// }

// export type ReviewInput = Pick<ApiReview, 'author' | 'rating'> & Partial<Omit<ApiReview, 'id' | 'schoolId' | 'author' | 'rating'>>
// export type FacilityInput = Pick<ApiFacility, 'name'> & Partial<Omit<ApiFacility, 'id' | 'schoolId' | 'name'>>
// export type PhotoInput = Pick<ApiPhoto, 'url'> & Partial<Omit<ApiPhoto, 'id' | 'schoolId' | 'url'>>

// /** Post a parent review for a school (used by the "Write a review" form). */
// export async function addReview(schoolIdOrSlug: number | string, input: ReviewInput): Promise<ApiReview> {
//   return (await request<ApiReview>(`/schools/${encodeURIComponent(String(schoolIdOrSlug))}/reviews`, 'POST', input)).data
// }
// export async function updateReview(id: number, patch: Partial<ReviewInput>): Promise<ApiReview> {
//   return (await request<ApiReview>(`/reviews/${id}`, 'PATCH', patch)).data
// }
// export async function deleteReview(id: number): Promise<ApiReview> {
//   return (await request<ApiReview>(`/reviews/${id}`, 'DELETE')).data
// }
// export async function addFacility(schoolIdOrSlug: number | string, input: FacilityInput): Promise<ApiFacility> {
//   return (await request<ApiFacility>(`/schools/${encodeURIComponent(String(schoolIdOrSlug))}/facilities`, 'POST', input)).data
// }
// export async function updateFacility(id: number, patch: Partial<FacilityInput>): Promise<ApiFacility> {
//   return (await request<ApiFacility>(`/facilities/${id}`, 'PATCH', patch)).data
// }
// export async function deleteFacility(id: number): Promise<ApiFacility> {
//   return (await request<ApiFacility>(`/facilities/${id}`, 'DELETE')).data
// }
// export async function addPhoto(schoolIdOrSlug: number | string, input: PhotoInput): Promise<ApiPhoto> {
//   return (await request<ApiPhoto>(`/schools/${encodeURIComponent(String(schoolIdOrSlug))}/photos`, 'POST', input)).data
// }
// export async function updatePhoto(id: number, patch: Partial<PhotoInput>): Promise<ApiPhoto> {
//   return (await request<ApiPhoto>(`/photos/${id}`, 'PATCH', patch)).data
// }
// export async function deletePhoto(id: number): Promise<ApiPhoto> {
//   return (await request<ApiPhoto>(`/photos/${id}`, 'DELETE')).data
// }

import type { ListedSchool } from "@/components/schools/types";
import { cleanPlace, normalizeState } from "./india";

/**
 * Client for the GurukulGateway backend (../backend). Works on the server and in the browser.
 * Change the address with NEXT_PUBLIC_API_URL in .env.local.
 */
const RAW_API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  (typeof window !== "undefined" && window.location.hostname !== "localhost"
    ? "https://gurukul-backend-tgj8.onrender.com/api"
    : process.env.NODE_ENV === "production" || process.env.VERCEL
      ? "https://gurukul-backend-tgj8.onrender.com/api"
      : "http://localhost:8000/api")
)
  .replace("gurukul-backend.onrender.com", "gurukul-backend-tgj8.onrender.com")
  .replace(/\/+$/, "");

const API_URL = RAW_API_URL.endsWith("/api") ? RAW_API_URL : `${RAW_API_URL}/api`;

/** The backend sends a few extra fields (slug, reviews, ...) on top of ListedSchool; they are harmless. */
export type ApiSchool = ListedSchool & {
  readonly slug: string;
  readonly reviews: number;
};

/** Stable positive number from text, used when a record has no numeric id. */
const hashId = (text: string): number => {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.codePointAt(0)!) % 2_000_000_000;
  return h + 1;
};

/** What you must send to add a school. Everything else is optional; the backend fills id, initials, classLevels and feeLabel. */
export type SchoolInput = Pick<
  ListedSchool,
  "name" | "city" | "state" | "type" | "classes"
> &
  Partial<Omit<ListedSchool, "id" | "initials" | "classLevels" | "feeLabel">>;

/** Update any subset of the fields. */
export type SchoolPatch = Partial<SchoolInput>;

export interface ListParams {
  q?: string;
  city?: string;
  state?: string;
  type?: ListedSchool["type"];
  board?: string;
  gender?: ListedSchool["gender"];
  minFee?: number;
  maxFee?: number;
  admissionsOpen?: boolean;
  hostel?: boolean;
  sort?: "rating" | "-rating" | "fee" | "-fee" | "name" | "-name" | "newest";
  page?: number;
  limit?: number;
}

interface Envelope<T> {
  success: boolean;
  data: T;
  meta?: { total: number; page: number; limit: number; pages: number };
}

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type Method = "GET" | "POST" | "PATCH" | "DELETE";

async function request<T>(
  path: string,
  method: Method = "GET",
  body?: unknown,
): Promise<Envelope<T>> {
   const init: RequestInit = {
     method,
     cache: "no-store",
     credentials: "include",
     headers: { "X-Requested-With": "gurukul" },
     signal: AbortSignal.timeout(20_000),
   };
  if (body !== undefined) {
    init.headers = {
      "Content-Type": "application/json",
      "X-Requested-With": "gurukul",
    };
    init.body = JSON.stringify(body);
  }
  const res = await fetch(`${API_URL}${path}`, init);
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message = (json as { message?: unknown } | null)?.message;
    throw new ApiError(
      res.status,
      typeof message === "string" ? message : `Request failed (${res.status})`,
    );
  }
  return json as Envelope<T>;
}

function toQuery(params: ListParams): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") qs.set(key, String(value));
  }
  const text = qs.toString();
  return text === "" ? "" : `?${text}`;
}

/**
 * Normalizes uploaded / scraped media URLs so local backend assets proxy through same-origin /api/media or /media
 * and dead Cloudinary URLs (zvyadfox 401) fall back cleanly without broken image icons.
 */
export function fixMediaUrl(url?: string | null): string | undefined {
  if (!url || typeof url !== "string") return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (/res\.cloudinary\.com\/zvyadfox\//i.test(trimmed)) return undefined;
  const localMatch = trimmed.match(
    /^https?:\/\/(?:localhost|127\.0\.0\.1|191\.215\.52\.117)(?::\d+)?(\/(?:api\/)?media\/.+)$/i,
  );
  if (localMatch) return localMatch[1];
  return trimmed.replace("gurukul-backend.onrender.com", "gurukul-backend-tgj8.onrender.com");
}

export function normalizeSchool(raw: ApiSchool): ApiSchool {
  const image = fixMediaUrl(raw.image);
  const logo = fixMediaUrl(raw.logo);
  const gallery = Array.isArray(raw.gallery) ? raw.gallery.map(fixMediaUrl).filter((x): x is string => Boolean(x)) : undefined;

  const { image: _rawImage, logo: _rawLogo, gallery: _rawGallery, ...restRaw } = raw;
  void _rawImage;
  void _rawLogo;
  void _rawGallery;

  return {
    ...restRaw,
    id:
      typeof raw.id === "number" ?
        raw.id
      : hashId(String(raw.slug ?? raw.name ?? Math.random())),
    name: raw.name ?? "Unnamed school",
    initials: raw.initials ?? (raw.name ?? "S").slice(0, 2).toUpperCase(),
    city: cleanPlace(raw.city),
    state: normalizeState(raw.state),
    area: cleanPlace(raw.area),
    classes: raw.classes ?? "",
    session: raw.session ?? "2027-28",
    description: raw.description ?? "",
    boards: raw.boards ?? [],
    classLevels: raw.classLevels ?? [],
    categories: raw.categories ?? [],
    facilities: raw.facilities ?? [],
    gender: raw.gender ?? "Co-ed",
    rating: raw.rating ?? 0,
    reviews: raw.reviews ?? 0,
    feeMin: raw.feeMin ?? 0,
    feeMax: raw.feeMax ?? raw.feeMin ?? 0,
    feeLabel: raw.feeLabel ?? "On request",
    hostel: raw.hostel ?? false,
    admissionsOpen: raw.admissionsOpen ?? true,
    international: raw.international ?? false,
    partner: raw.partner ?? false,
    ...(image ? { image } : {}),
    ...(logo ? { logo } : {}),
    ...(gallery ? { gallery } : {}),
  };
}

/** One page of schools (filters and sorting are done by the backend). */
export async function listSchools(
  params: ListParams = {},
): Promise<{ schools: ApiSchool[]; total: number; pages: number }> {
  const { data, meta } = await request<ApiSchool[]>(
    `/schools${toQuery(params)}`,
  );
  return {
    schools: data.map(normalizeSchool),
    total: meta?.total ?? data.length,
    pages: meta?.pages ?? 1,
  };
}

/** Every school, fetched page by page (the backend returns at most 100 per page). */
export async function fetchAllSchools(): Promise<ApiSchool[]> {
  const all: ApiSchool[] = [];
  let page = 1;
  let pages = 1;
  do {
    const result = await listSchools({ page, limit: 100, sort: "name" });
    all.push(...result.schools);
    pages = result.pages;
    page += 1;
  } while (page <= pages);
  // Paging can return the same school twice (equal sort values, or the data changing between pages),
  // which breaks React keys, so keep one copy of each school.
  const seen = new Set<string>();
  return all.filter((s) => {
    const k = String(s.slug ?? s.id);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** One school by numeric id or slug. */
export async function getSchool(idOrSlug: number | string): Promise<ApiSchool> {
  return normalizeSchool(
    (
      await request<ApiSchool>(
        `/schools/${encodeURIComponent(String(idOrSlug))}`,
      )
    ).data,
  );
}

export async function createSchool(input: SchoolInput): Promise<ApiSchool> {
  return (await request<ApiSchool>("/schools", "POST", input)).data;
}

export async function updateSchool(
  idOrSlug: number | string,
  patch: SchoolPatch,
): Promise<ApiSchool> {
  return (
    await request<ApiSchool>(
      `/schools/${encodeURIComponent(String(idOrSlug))}`,
      "PATCH",
      patch,
    )
  ).data;
}

export async function deleteSchool(
  idOrSlug: number | string,
): Promise<ApiSchool> {
  return (
    await request<ApiSchool>(
      `/schools/${encodeURIComponent(String(idOrSlug))}`,
      "DELETE",
    )
  ).data;
}

/* ---------------- Reviews, facilities and photos (separate collections in the backend) ---------------- */

export interface ApiReview {
  readonly id: number;
  readonly schoolId: number;
  readonly author: string;
  readonly role?: string;
  readonly rating: number;
  readonly title?: string;
  readonly text?: string;
  /** Per-facility ratings 1-5, keyed like RATING_KEYS in the backend (campus, food, library, ...). */
  readonly ratings?: Readonly<Record<string, number>>;
  readonly verified?: boolean;
  readonly helpful?: number;
  readonly reviewedOn: string;
  readonly source?: string;
  readonly status?: "published" | "pending" | "hidden";
}

export interface ApiFacility {
  readonly id: number;
  readonly schoolId: number;
  readonly group: string;
  readonly name: string;
  readonly description?: string;
  readonly available: boolean;
  readonly icon?: string;
  readonly sortOrder?: number;
}

export interface ApiPhoto {
  readonly id: number;
  readonly schoolId: number;
  readonly url: string;
  readonly caption?: string;
  readonly category?: string;
  readonly isCover?: boolean;
  readonly sortOrder?: number;
}

export interface ReviewSummary {
  readonly count: number;
  readonly average: number;
  readonly stars: Readonly<Record<"1" | "2" | "3" | "4" | "5", number>>;
  readonly parameters: Readonly<Record<string, number>>;
}

export interface SchoolExtrasData {
  readonly reviews: readonly ApiReview[];
  readonly facilities: readonly ApiFacility[];
  readonly photos: readonly ApiPhoto[];
  readonly reviewSummary: ReviewSummary;
  // DEPLOY FIX 6 (new): the full school record from the /profile endpoint. It carries class fees, results, videos and resources,
  // which the list endpoint does not. The profile page merges it over the list data (see app/schools/[slug]/page.tsx).
  readonly school?: ApiSchool;
}

/** The school's reviews, facilities and photos in one request (GET /schools/:id/profile). */
export async function getSchoolExtras(
  idOrSlug: number | string,
): Promise<SchoolExtrasData> {
  const { data } = await request<SchoolExtrasData & { school: ApiSchool }>(
    `/schools/${encodeURIComponent(String(idOrSlug))}/profile`,
  );
  // DEPLOY FIX 6: also return data.school (it used to be thrown away)
  return {
    reviews: data.reviews,
    facilities: data.facilities,
    photos: data.photos,
    reviewSummary: data.reviewSummary,
    ...(data.school ? { school: normalizeSchool(data.school) } : {}),
  };
}

export type ReviewInput = Pick<ApiReview, "author" | "rating"> &
  Partial<Omit<ApiReview, "id" | "schoolId" | "author" | "rating">>;
export type FacilityInput = Pick<ApiFacility, "name"> &
  Partial<Omit<ApiFacility, "id" | "schoolId" | "name">>;
export type PhotoInput = Pick<ApiPhoto, "url"> &
  Partial<Omit<ApiPhoto, "id" | "schoolId" | "url">>;

/** Post a parent review for a school (used by the "Write a review" form). */
export async function addReview(
  schoolIdOrSlug: number | string,
  input: ReviewInput,
): Promise<ApiReview> {
  return (
    await request<ApiReview>(
      `/schools/${encodeURIComponent(String(schoolIdOrSlug))}/reviews`,
      "POST",
      input,
    )
  ).data;
}
export async function updateReview(
  id: number,
  patch: Partial<ReviewInput>,
): Promise<ApiReview> {
  return (await request<ApiReview>(`/reviews/${id}`, "PATCH", patch)).data;
}
export async function deleteReview(id: number): Promise<ApiReview> {
  return (await request<ApiReview>(`/reviews/${id}`, "DELETE")).data;
}
export async function addFacility(
  schoolIdOrSlug: number | string,
  input: FacilityInput,
): Promise<ApiFacility> {
  return (
    await request<ApiFacility>(
      `/schools/${encodeURIComponent(String(schoolIdOrSlug))}/facilities`,
      "POST",
      input,
    )
  ).data;
}
export async function updateFacility(
  id: number,
  patch: Partial<FacilityInput>,
): Promise<ApiFacility> {
  return (await request<ApiFacility>(`/facilities/${id}`, "PATCH", patch)).data;
}
export async function deleteFacility(id: number): Promise<ApiFacility> {
  return (await request<ApiFacility>(`/facilities/${id}`, "DELETE")).data;
}
export async function addPhoto(
  schoolIdOrSlug: number | string,
  input: PhotoInput,
): Promise<ApiPhoto> {
  return (
    await request<ApiPhoto>(
      `/schools/${encodeURIComponent(String(schoolIdOrSlug))}/photos`,
      "POST",
      input,
    )
  ).data;
}
export async function updatePhoto(
  id: number,
  patch: Partial<PhotoInput>,
): Promise<ApiPhoto> {
  return (await request<ApiPhoto>(`/photos/${id}`, "PATCH", patch)).data;
}
export async function deletePhoto(id: number): Promise<ApiPhoto> {
  return (await request<ApiPhoto>(`/photos/${id}`, "DELETE")).data;
}

/* ---------------- Home sections (curated in /admin/ > Home sections) ---------------- */
export interface HomeSectionData {
  readonly key: string;
  readonly title: string;
  readonly order: number;
  readonly schoolIds: readonly number[];
}

export async function getHomeSections(): Promise<HomeSectionData[]> {
  return (await request<HomeSectionData[]>("/home-sections")).data;
}

/* ---------------- Enquiries (saved in the database, shown to the school owner and in /admin/) ---------------- */
export interface EnquiryInput {
  parentName: string;
  phone: string;
  email?: string;
  classApplying?: string;
  message?: string;
}

export async function createEnquiry(
  schoolIdOrSlug: number | string,
  input: EnquiryInput,
): Promise<void> {
  await request<unknown>(
    `/schools/${encodeURIComponent(String(schoolIdOrSlug))}/enquiries`,
    "POST",
    input,
  );
}

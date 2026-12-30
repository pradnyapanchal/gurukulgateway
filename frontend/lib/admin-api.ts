// // // // "use client";

// // // // /** Browser-side API client for auth + admin pages. Cookies are HttpOnly, so no token is ever kept in JS. */
// // // // const API_URL = (
// // // //   process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8005/api"
// // // // ).replace(/\/+$/, "");

// // // // export class ApiFail extends Error {
// // // //   constructor(
// // // //     public status: number,
// // // //     message: string,
// // // //     public details?: Record<string, string[]>,
// // // //   ) {
// // // //     super(message);
// // // //   }
// // // // }

// // // // export interface Page<T> {
// // // //   data: T[];
// // // //   meta: { total: number; page: number; pages: number; limit: number };
// // // // }
// // // // export interface AppUser {
// // // //   id: string;
// // // //   firstName: string;
// // // //   lastName: string;
// // // //   email: string;
// // // //   phone?: string;
// // // //   classApplying?: string;
// // // //   lastLoginAt?: string;
// // // //   role: "parent" | "school_owner" | "admin";
// // // //   status: "active" | "suspended" | "deleted";
// // // //   emailVerified: boolean;
// // // //   createdAt: string;
// // // // }
// // // // export interface Registration {
// // // //   id: string;
// // // //   schoolName: string;
// // // //   schoolType: string;
// // // //   schoolEmail: string;
// // // //   schoolPhone: string;
// // // //   ownerName: string;
// // // //   ownerEmail?: string;
// // // //   ownerPhone?: string;
// // // //   emailVerified?: boolean;
// // // //   phoneVerified?: boolean;
// // // //   consentAt?: string;
// // // //   city: string;
// // // //   state: string;
// // // //   locality?: string;
// // // //   status: "pending" | "info_requested" | "approved" | "rejected" | "suspended";
// // // //   verified: boolean;
// // // //   reviewNote?: string;
// // // //   createdAt: string;
// // // // }
// // // // export interface OwnerSchool {
// // // //   id: number;
// // // //   slug: string;
// // // //   name: string;
// // // //   branchName?: string;
// // // //   isMainCampus?: boolean;
// // // //   type: string;
// // // //   city: string;
// // // //   state: string;
// // // //   area?: string;
// // // //   classes: string;
// // // //   boards?: string[];
// // // //   address?: string;
// // // //   phone?: string;
// // // //   email?: string;
// // // //   website?: string;
// // // //   description?: string;
// // // //   feeMin?: number;
// // // //   feeMax?: number;
// // // //   status:
// // // //     | "draft"
// // // //     | "pending"
// // // //     | "info_requested"
// // // //     | "approved"
// // // //     | "rejected"
// // // //     | "suspended"
// // // //     | "archived";
// // // //   applicationFee?: number;
// // // //   highlights?: string[];
// // // //   languages?: string[];
// // // //   medium?: string;
// // // //   partner?: boolean;
// // // //   pinRecommended?: boolean;
// // // //   verified?: boolean;
// // // //   logo?: string;
// // // //   image?: string;
// // // //   gallery?: string[];
// // // //   reviewNote?: string;
// // // //   gender?: string;
// // // //   hostel?: boolean;
// // // //   admissionsOpen?: boolean;
// // // //   facilities?: string[];
// // // //   founded?: number;
// // // //   verification?: {
// // // //     level?: string;
// // // //     udiseCode?: string;
// // // //     emailVerifiedAt?: string;
// // // //     phoneVerifiedAt?: string;
// // // //   };
// // // // }
// // // // export interface Institution {
// // // //   name: string;
// // // //   trustName?: string;
// // // //   website?: string;
// // // //   description?: string;
// // // //   foundedYear?: number;
// // // // }
// // // // export interface PhotoRec {
// // // //   id: number;
// // // //   schoolId: number;
// // // //   url: string;
// // // //   role: "logo" | "cover" | "gallery";
// // // //   status: "pending" | "approved" | "rejected";
// // // //   caption?: string;
// // // //   reviewNote?: string;
// // // //   createdAt: string;
// // // //   school?: { name: string; branchName?: string; city: string } | null;
// // // // }
// // // // export const thumb = (url: string, w = 240) =>
// // // //   `${url}${url.includes("?") ? "&" : "?"}tr=w-${w}`;
// // // // export function fileToDataUrl(file: File): Promise<string> {
// // // //   return new Promise((res, rej) => {
// // // //     if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
// // // //       return rej(new Error("Choose a JPG, PNG or WebP image"));
// // // //     if (file.size > 4 * 1024 * 1024)
// // // //       return rej(new Error("Each photo must be 4 MB or smaller"));
// // // //     const r = new FileReader();
// // // //     r.onload = () => res(String(r.result));
// // // //     r.onerror = () => rej(new Error("Could not read the file"));
// // // //     r.readAsDataURL(file);
// // // //   });
// // // // }
// // // // export interface AdminSchool {
// // // //   id: number;
// // // //   slug: string;
// // // //   name: string;
// // // //   city: string;
// // // //   state: string;
// // // //   type: string;
// // // //   status:
// // // //     | "draft"
// // // //     | "pending"
// // // //     | "info_requested"
// // // //     | "approved"
// // // //     | "rejected"
// // // //     | "suspended"
// // // //     | "archived";
// // // //   verified: boolean;
// // // //   partner?: boolean;
// // // //   pinRecommended?: boolean;
// // // //   admissionsOpen?: boolean;
// // // //   image?: string;
// // // //   feeMin?: number;
// // // //   feeMax?: number;
// // // //   branchName?: string;
// // // // }
// // // // export interface Stats {
// // // //   users: number;
// // // //   schools: number;
// // // //   pendingRegistrations: number;
// // // //   approvedSchools: number;
// // // //   rejectedRegistrations: number;
// // // //   suspendedRegistrations: number;
// // // //   approvedRegistrations: number;
// // // //   pendingSubmissions?: number;
// // // //   pendingPhotos?: number;
// // // //   newEnquiries?: number;
// // // //   trend: { days: string[]; users: number[]; registrations: number[] };
// // // //   recentUsers: AppUser[];
// // // //   recentRegistrations: Registration[];
// // // // }

// // // // async function raw(
// // // //   path: string,
// // // //   method: string,
// // // //   body?: unknown,
// // // // ): Promise<Response> {
// // // //   return fetch(`${API_URL}${path}`, {
// // // //     method,
// // // //     credentials: "include",
// // // //     headers: {
// // // //       "X-Requested-With": "gurukul",
// // // //       ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
// // // //     },
// // // //     ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
// // // //   });
// // // // }

// // // // /** Calls the API. On a 401 it tries one silent refresh-token rotation, then repeats the call. */
// // // // export async function api<T = unknown>(
// // // //   path: string,
// // // //   method = "GET",
// // // //   body?: unknown,
// // // // ): Promise<T & { meta?: Page<unknown>["meta"] }> {
// // // //   let res = await raw(path, method, body);
// // // //   if (
// // // //     res.status === 401 &&
// // // //     ![
// // // //       "/auth/login",
// // // //       "/auth/register",
// // // //       "/auth/refresh",
// // // //       "/auth/logout",
// // // //     ].includes(path)
// // // //   ) {
// // // //     if ((await raw("/auth/refresh", "POST")).ok)
// // // //       res = await raw(path, method, body);
// // // //   }
// // // //   const json = (await res.json().catch(() => null)) as {
// // // //     message?: string;
// // // //     details?: Record<string, string[]>;
// // // //   } | null;
// // // //   if (!res.ok)
// // // //     throw new ApiFail(
// // // //       res.status,
// // // //       json?.message ?? `Request failed (${res.status})`,
// // // //       json?.details,
// // // //     );
// // // //   return json as T & { meta?: Page<unknown>["meta"] };
// // // // }

// // // // export const getList = <T>(path: string) => api<Page<T>>(path);

// // // "use client";

// // // /** Browser-side API client for auth + admin pages. Cookies are HttpOnly, so no token is ever kept in JS. */
// // // const API_URL = (
// // //   process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"
// // // ).replace(/\/+$/, "");

// // // export class ApiFail extends Error {
// // //   constructor(
// // //     public status: number,
// // //     message: string,
// // //     public details?: Record<string, string[]>,
// // //   ) {
// // //     super(message);
// // //   }
// // // }

// // // export interface Page<T> {
// // //   data: T[];
// // //   meta: { total: number; page: number; pages: number; limit: number };
// // // }
// // // export interface AppUser {
// // //   id: string;
// // //   firstName: string;
// // //   lastName: string;
// // //   email: string;
// // //   phone?: string;
// // //   classApplying?: string;
// // //   lastLoginAt?: string;
// // //   role: "parent" | "school_owner" | "admin";
// // //   status: "active" | "suspended" | "deleted";
// // //   emailVerified: boolean;
// // //   createdAt: string;
// // // }
// // // export interface Registration {
// // //   id: string;
// // //   schoolName: string;
// // //   schoolType: string;
// // //   schoolEmail: string;
// // //   schoolPhone: string;
// // //   ownerName: string;
// // //   ownerEmail?: string;
// // //   ownerPhone?: string;
// // //   emailVerified?: boolean;
// // //   phoneVerified?: boolean;
// // //   consentAt?: string;
// // //   city: string;
// // //   state: string;
// // //   locality?: string;
// // //   status: "pending" | "info_requested" | "approved" | "rejected" | "suspended";
// // //   verified: boolean;
// // //   reviewNote?: string;
// // //   createdAt: string;
// // // }
// // // export interface OwnerSchool {
// // //   id: number;
// // //   slug: string;
// // //   name: string;
// // //   branchName?: string;
// // //   isMainCampus?: boolean;
// // //   type: string;
// // //   city: string;
// // //   state: string;
// // //   area?: string;
// // //   classes: string;
// // //   boards?: string[];
// // //   address?: string;
// // //   phone?: string;
// // //   email?: string;
// // //   website?: string;
// // //   description?: string;
// // //   feeMin?: number;
// // //   feeMax?: number;
// // //   status:
// // //     | "draft"
// // //     | "pending"
// // //     | "info_requested"
// // //     | "approved"
// // //     | "rejected"
// // //     | "suspended"
// // //     | "archived";
// // //   applicationFee?: number;
// // //   highlights?: string[];
// // //   languages?: string[];
// // //   medium?: string;
// // //   partner?: boolean;
// // //   pinRecommended?: boolean;
// // //   verified?: boolean;
// // //   logo?: string;
// // //   image?: string;
// // //   gallery?: string[];
// // //   reviewNote?: string;
// // //   gender?: string;
// // //   hostel?: boolean;
// // //   admissionsOpen?: boolean;
// // //   facilities?: string[];
// // //   founded?: number;
// // //   verification?: {
// // //     level?: string;
// // //     udiseCode?: string;
// // //     emailVerifiedAt?: string;
// // //     phoneVerifiedAt?: string;
// // //   };
// // // }
// // // export interface Institution {
// // //   name: string;
// // //   trustName?: string;
// // //   website?: string;
// // //   description?: string;
// // //   foundedYear?: number;
// // // }
// // // export interface PhotoRec {
// // //   id: number;
// // //   schoolId: number;
// // //   url: string;
// // //   role: "logo" | "cover" | "gallery";
// // //   status: "pending" | "approved" | "rejected";
// // //   caption?: string;
// // //   reviewNote?: string;
// // //   createdAt: string;
// // //   school?: { name: string; branchName?: string; city: string } | null;
// // // }
// // // export const thumb = (url: string, w = 240) =>
// // //   `${url}${url.includes("?") ? "&" : "?"}tr=w-${w}`;
// // // export function fileToDataUrl(file: File): Promise<string> {
// // //   return new Promise((res, rej) => {
// // //     if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
// // //       return rej(new Error("Choose a JPG, PNG or WebP image"));
// // //     if (file.size > 4 * 1024 * 1024)
// // //       return rej(new Error("Each photo must be 4 MB or smaller"));
// // //     const r = new FileReader();
// // //     r.onload = () => res(String(r.result));
// // //     r.onerror = () => rej(new Error("Could not read the file"));
// // //     r.readAsDataURL(file);
// // //   });
// // // }
// // // export interface AdminSchool {
// // //   id: number;
// // //   slug: string;
// // //   name: string;
// // //   city: string;
// // //   state: string;
// // //   type: string;
// // //   status:
// // //     | "draft"
// // //     | "pending"
// // //     | "info_requested"
// // //     | "approved"
// // //     | "rejected"
// // //     | "suspended"
// // //     | "archived";
// // //   verified: boolean;
// // //   partner?: boolean;
// // //   pinRecommended?: boolean;
// // //   admissionsOpen?: boolean;
// // //   image?: string;
// // //   feeMin?: number;
// // //   feeMax?: number;
// // //   branchName?: string;
// // // }
// // // export interface Stats {
// // //   users: number;
// // //   schools: number;
// // //   pendingRegistrations: number;
// // //   approvedSchools: number;
// // //   rejectedRegistrations: number;
// // //   suspendedRegistrations: number;
// // //   approvedRegistrations: number;
// // //   pendingSubmissions?: number;
// // //   pendingPhotos?: number;
// // //   newEnquiries?: number;
// // //   trend: { days: string[]; users: number[]; registrations: number[] };
// // //   recentUsers: AppUser[];
// // //   recentRegistrations: Registration[];
// // // }

// // // async function raw(
// // //   path: string,
// // //   method: string,
// // //   body?: unknown,
// // // ): Promise<Response> {
// // //   return fetch(`${API_URL}${path}`, {
// // //     method,
// // //     credentials: "include",
// // //     headers: {
// // //       "X-Requested-With": "gurukul",
// // //       ...(body !== undefined && !(body instanceof FormData) ?
// // //         { "Content-Type": "application/json" }
// // //       : {}),
// // //     },
// // //     ...(body !== undefined ?
// // //       { body: body instanceof FormData ? body : JSON.stringify(body) }
// // //     : {}),
// // //   });
// // // }

// // // /** Calls the API. On a 401 it tries one silent refresh-token rotation, then repeats the call. */
// // // export async function api<T = unknown>(
// // //   path: string,
// // //   method = "GET",
// // //   body?: unknown,
// // // ): Promise<T & { meta?: Page<unknown>["meta"] }> {
// // //   let res = await raw(path, method, body);
// // //   if (
// // //     res.status === 401 &&
// // //     ![
// // //       "/auth/login",
// // //       "/auth/register",
// // //       "/auth/refresh",
// // //       "/auth/logout",
// // //     ].includes(path)
// // //   ) {
// // //     if ((await raw("/auth/refresh", "POST")).ok)
// // //       res = await raw(path, method, body);
// // //   }
// // //   const json = (await res.json().catch(() => null)) as {
// // //     message?: string;
// // //     details?: Record<string, string[]>;
// // //   } | null;
// // //   if (!res.ok)
// // //     throw new ApiFail(
// // //       res.status,
// // //       json?.message ?? `Request failed (${res.status})`,
// // //       json?.details,
// // //     );
// // //   return json as T & { meta?: Page<unknown>["meta"] };
// // // }

// // // export const getList = <T>(path: string) => api<Page<T>>(path);




























// // // // "use client";

// // // // /** Browser-side API client for auth + admin pages. Cookies are HttpOnly, so no token is ever kept in JS. */
// // // // const API_URL = (
// // // //   process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"
// // // // ).replace(/\/+$/, "");

// // // // export class ApiFail extends Error {
// // // //   constructor(
// // // //     public status: number,
// // // //     message: string,
// // // //     public details?: Record<string, string[]>,
// // // //   ) {
// // // //     super(message);
// // // //   }
// // // // }

// // // // export interface Page<T> {
// // // //   data: T[];
// // // //   meta: { total: number; page: number; pages: number; limit: number };
// // // // }
// // // // export interface AppUser {
// // // //   id: string;
// // // //   firstName: string;
// // // //   lastName: string;
// // // //   email: string;
// // // //   phone?: string;
// // // //   classApplying?: string;
// // // //   lastLoginAt?: string;
// // // //   role: "parent" | "school_owner" | "admin";
// // // //   status: "active" | "suspended" | "deleted";
// // // //   emailVerified: boolean;
// // // //   createdAt: string;
// // // // }
// // // // export interface Registration {
// // // //   id: string;
// // // //   schoolName: string;
// // // //   schoolType: string;
// // // //   schoolEmail: string;
// // // //   schoolPhone: string;
// // // //   ownerName: string;
// // // //   ownerEmail?: string;
// // // //   ownerPhone?: string;
// // // //   emailVerified?: boolean;
// // // //   phoneVerified?: boolean;
// // // //   consentAt?: string;
// // // //   city: string;
// // // //   state: string;
// // // //   locality?: string;
// // // //   status: "pending" | "info_requested" | "approved" | "rejected" | "suspended";
// // // //   verified: boolean;
// // // //   reviewNote?: string;
// // // //   createdAt: string;
// // // // }
// // // // export interface OwnerSchool {
// // // //   id: number;
// // // //   slug: string;
// // // //   name: string;
// // // //   branchName?: string;
// // // //   isMainCampus?: boolean;
// // // //   type: string;
// // // //   city: string;
// // // //   state: string;
// // // //   area?: string;
// // // //   classes: string;
// // // //   boards?: string[];
// // // //   address?: string;
// // // //   phone?: string;
// // // //   email?: string;
// // // //   website?: string;
// // // //   description?: string;
// // // //   feeMin?: number;
// // // //   feeMax?: number;
// // // //   status:
// // // //     | "draft"
// // // //     | "pending"
// // // //     | "info_requested"
// // // //     | "approved"
// // // //     | "rejected"
// // // //     | "suspended"
// // // //     | "archived";
// // // //   applicationFee?: number;
// // // //   highlights?: string[];
// // // //   languages?: string[];
// // // //   medium?: string;
// // // //   partner?: boolean;
// // // //   pinRecommended?: boolean;
// // // //   verified?: boolean;
// // // //   logo?: string;
// // // //   image?: string;
// // // //   gallery?: string[];
// // // //   reviewNote?: string;
// // // //   gender?: string;
// // // //   hostel?: boolean;
// // // //   admissionsOpen?: boolean;
// // // //   facilities?: string[];
// // // //   founded?: number;
// // // //   verification?: {
// // // //     level?: string;
// // // //     udiseCode?: string;
// // // //     emailVerifiedAt?: string;
// // // //     phoneVerifiedAt?: string;
// // // //   };
// // // // }
// // // // export interface Institution {
// // // //   name: string;
// // // //   trustName?: string;
// // // //   website?: string;
// // // //   description?: string;
// // // //   foundedYear?: number;
// // // // }
// // // // export interface PhotoRec {
// // // //   id: number;
// // // //   schoolId: number;
// // // //   url: string;
// // // //   role: "logo" | "cover" | "gallery";
// // // //   status: "pending" | "approved" | "rejected";
// // // //   caption?: string;
// // // //   reviewNote?: string;
// // // //   createdAt: string;
// // // //   school?: { name: string; branchName?: string; city: string } | null;
// // // // }
// // // // export const thumb = (url: string, w = 240) =>
// // // //   `${url}${url.includes("?") ? "&" : "?"}tr=w-${w}`;
// // // // export function fileToDataUrl(file: File): Promise<string> {
// // // //   return new Promise((res, rej) => {
// // // //     if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
// // // //       return rej(new Error("Choose a JPG, PNG or WebP image"));
// // // //     if (file.size > 4 * 1024 * 1024)
// // // //       return rej(new Error("Each photo must be 4 MB or smaller"));
// // // //     const r = new FileReader();
// // // //     r.onload = () => res(String(r.result));
// // // //     r.onerror = () => rej(new Error("Could not read the file"));
// // // //     r.readAsDataURL(file);
// // // //   });
// // // // }
// // // // export interface AdminSchool {
// // // //   id: number;
// // // //   slug: string;
// // // //   name: string;
// // // //   city: string;
// // // //   state: string;
// // // //   type: string;
// // // //   status:
// // // //     | "draft"
// // // //     | "pending"
// // // //     | "info_requested"
// // // //     | "approved"
// // // //     | "rejected"
// // // //     | "suspended"
// // // //     | "archived";
// // // //   verified: boolean;
// // // //   partner?: boolean;
// // // //   pinRecommended?: boolean;
// // // //   admissionsOpen?: boolean;
// // // //   image?: string;
// // // //   feeMin?: number;
// // // //   feeMax?: number;
// // // //   branchName?: string;
// // // // }
// // // // export interface Stats {
// // // //   users: number;
// // // //   schools: number;
// // // //   pendingRegistrations: number;
// // // //   approvedSchools: number;
// // // //   rejectedRegistrations: number;
// // // //   suspendedRegistrations: number;
// // // //   approvedRegistrations: number;
// // // //   pendingSubmissions?: number;
// // // //   pendingPhotos?: number;
// // // //   newEnquiries?: number;
// // // //   trend: { days: string[]; users: number[]; registrations: number[] };
// // // //   recentUsers: AppUser[];
// // // //   recentRegistrations: Registration[];
// // // // }

// // // // async function raw(
// // // //   path: string,
// // // //   method: string,
// // // //   body?: unknown,
// // // // ): Promise<Response> {
// // // //   return fetch(`${API_URL}${path}`, {
// // // //     method,
// // // //     credentials: "include",
// // // //     headers: {
// // // //       "X-Requested-With": "gurukul",
// // // //       ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
// // // //     },
// // // //     ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
// // // //   });
// // // // }

// // // // /** Calls the API. On a 401 it tries one silent refresh-token rotation, then repeats the call. */
// // // // export async function api<T = unknown>(
// // // //   path: string,
// // // //   method = "GET",
// // // //   body?: unknown,
// // // // ): Promise<T & { meta?: Page<unknown>["meta"] }> {
// // // //   let res = await raw(path, method, body);
// // // //   if (
// // // //     res.status === 401 &&
// // // //     ![
// // // //       "/auth/login",
// // // //       "/auth/register",
// // // //       "/auth/refresh",
// // // //       "/auth/logout",
// // // //     ].includes(path)
// // // //   ) {
// // // //     if ((await raw("/auth/refresh", "POST")).ok)
// // // //       res = await raw(path, method, body);
// // // //   }
// // // //   const json = (await res.json().catch(() => null)) as {
// // // //     message?: string;
// // // //     details?: Record<string, string[]>;
// // // //   } | null;
// // // //   if (!res.ok)
// // // //     throw new ApiFail(
// // // //       res.status,
// // // //       json?.message ?? `Request failed (${res.status})`,
// // // //       json?.details,
// // // //     );
// // // //   return json as T & { meta?: Page<unknown>["meta"] };
// // // // }

// // // // export const getList = <T>(path: string) => api<Page<T>>(path);

// // // "use client";

// // // /** Browser-side API client for auth + admin pages. Cookies are HttpOnly, so no token is ever kept in JS. */
// // // const API_URL = (
// // //   process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"
// // // ).replace(/\/+$/, "");

// // // export class ApiFail extends Error {
// // //   constructor(
// // //     public status: number,
// // //     message: string,
// // //     public details?: Record<string, string[]>,
// // //   ) {
// // //     super(message);
// // //   }
// // // }

// // // export interface Page<T> {
// // //   data: T[];
// // //   meta: { total: number; page: number; pages: number; limit: number };
// // // }
// // // export interface AppUser {
// // //   id: string;
// // //   firstName: string;
// // //   lastName: string;
// // //   email: string;
// // //   phone?: string;
// // //   classApplying?: string;
// // //   lastLoginAt?: string;
// // //   role: "parent" | "school_owner" | "admin";
// // //   status: "active" | "suspended" | "deleted";
// // //   emailVerified: boolean;
// // //   createdAt: string;
// // // }
// // // export interface Registration {
// // //   id: string;
// // //   schoolName: string;
// // //   schoolType: string;
// // //   schoolEmail: string;
// // //   schoolPhone: string;
// // //   ownerName: string;
// // //   ownerEmail?: string;
// // //   ownerPhone?: string;
// // //   emailVerified?: boolean;
// // //   phoneVerified?: boolean;
// // //   consentAt?: string;
// // //   city: string;
// // //   state: string;
// // //   locality?: string;
// // //   status: "pending" | "info_requested" | "approved" | "rejected" | "suspended";
// // //   verified: boolean;
// // //   reviewNote?: string;
// // //   createdAt: string;
// // // }
// // // export interface OwnerSchool {
// // //   id: number;
// // //   slug: string;
// // //   name: string;
// // //   branchName?: string;
// // //   isMainCampus?: boolean;
// // //   type: string;
// // //   city: string;
// // //   state: string;
// // //   area?: string;
// // //   classes: string;
// // //   boards?: string[];
// // //   address?: string;
// // //   phone?: string;
// // //   email?: string;
// // //   website?: string;
// // //   description?: string;
// // //   feeMin?: number;
// // //   feeMax?: number;
// // //   status:
// // //     | "draft"
// // //     | "pending"
// // //     | "info_requested"
// // //     | "approved"
// // //     | "rejected"
// // //     | "suspended"
// // //     | "archived";
// // //   applicationFee?: number;
// // //   highlights?: string[];
// // //   languages?: string[];
// // //   medium?: string;
// // //   partner?: boolean;
// // //   pinRecommended?: boolean;
// // //   verified?: boolean;
// // //   logo?: string;
// // //   image?: string;
// // //   gallery?: string[];
// // //   reviewNote?: string;
// // //   gender?: string;
// // //   hostel?: boolean;
// // //   admissionsOpen?: boolean;
// // //   facilities?: string[];
// // //   founded?: number;
// // //   verification?: {
// // //     level?: string;
// // //     udiseCode?: string;
// // //     emailVerifiedAt?: string;
// // //     phoneVerifiedAt?: string;
// // //   };
// // // }
// // // export interface Institution {
// // //   name: string;
// // //   trustName?: string;
// // //   website?: string;
// // //   description?: string;
// // //   foundedYear?: number;
// // // }
// // // export interface PhotoRec {
// // //   id: number;
// // //   schoolId: number;
// // //   url: string;
// // //   role: "logo" | "cover" | "gallery";
// // //   status: "pending" | "approved" | "rejected";
// // //   caption?: string;
// // //   reviewNote?: string;
// // //   createdAt: string;
// // //   school?: { name: string; branchName?: string; city: string } | null;
// // // }
// // // export const thumb = (url: string, w = 240) =>
// // //   `${url}${url.includes("?") ? "&" : "?"}tr=w-${w}`;
// // // export function fileToDataUrl(file: File): Promise<string> {
// // //   return new Promise((res, rej) => {
// // //     if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
// // //       return rej(new Error("Choose a JPG, PNG or WebP image"));
// // //     if (file.size > 4 * 1024 * 1024)
// // //       return rej(new Error("Each photo must be 4 MB or smaller"));
// // //     const r = new FileReader();
// // //     r.onload = () => res(String(r.result));
// // //     r.onerror = () => rej(new Error("Could not read the file"));
// // //     r.readAsDataURL(file);
// // //   });
// // // }
// // // export interface AdminSchool {
// // //   id: number;
// // //   slug: string;
// // //   name: string;
// // //   city: string;
// // //   state: string;
// // //   type: string;
// // //   status:
// // //     | "draft"
// // //     | "pending"
// // //     | "info_requested"
// // //     | "approved"
// // //     | "rejected"
// // //     | "suspended"
// // //     | "archived";
// // //   verified: boolean;
// // //   partner?: boolean;
// // //   pinRecommended?: boolean;
// // //   admissionsOpen?: boolean;
// // //   image?: string;
// // //   feeMin?: number;
// // //   feeMax?: number;
// // //   branchName?: string;
// // // }
// // // export interface Stats {
// // //   users: number;
// // //   schools: number;
// // //   pendingRegistrations: number;
// // //   approvedSchools: number;
// // //   rejectedRegistrations: number;
// // //   suspendedRegistrations: number;
// // //   approvedRegistrations: number;
// // //   pendingSubmissions?: number;
// // //   pendingPhotos?: number;
// // //   newEnquiries?: number;
// // //   trend: { days: string[]; users: number[]; registrations: number[] };
// // //   recentUsers: AppUser[];
// // //   recentRegistrations: Registration[];
// // // }

// // // async function raw(
// // //   path: string,
// // //   method: string,
// // //   body?: unknown,
// // // ): Promise<Response> {
// // //   return fetch(`${API_URL}${path}`, {
// // //     method,
// // //     credentials: "include",
// // //     headers: {
// // //       "X-Requested-With": "gurukul",
// // //       ...(body !== undefined && !(body instanceof FormData) ?
// // //         { "Content-Type": "application/json" }
// // //       : {}),
// // //     },
// // //     ...(body !== undefined ?
// // //       { body: body instanceof FormData ? body : JSON.stringify(body) }
// // //     : {}),
// // //   });
// // // }

// // // /** Calls the API. On a 401 it tries one silent refresh-token rotation, then repeats the call. */
// // // export async function api<T = unknown>(
// // //   path: string,
// // //   method = "GET",
// // //   body?: unknown,
// // // ): Promise<T & { meta?: Page<unknown>["meta"] }> {
// // //   let res = await raw(path, method, body);
// // //   if (
// // //     res.status === 401 &&
// // //     ![
// // //       "/auth/login",
// // //       "/auth/register",
// // //       "/auth/refresh",
// // //       "/auth/logout",
// // //     ].includes(path)
// // //   ) {
// // //     if ((await raw("/auth/refresh", "POST")).ok)
// // //       res = await raw(path, method, body);
// // //   }
// // //   const json = (await res.json().catch(() => null)) as {
// // //     message?: string;
// // //     details?: Record<string, string[]>;
// // //   } | null;
// // //   if (!res.ok)
// // //     throw new ApiFail(
// // //       res.status,
// // //       json?.message ?? `Request failed (${res.status})`,
// // //       json?.details,
// // //     );
// // //   return json as T & { meta?: Page<unknown>["meta"] };
// // // }

// // // export const getList = <T>(path: string) => api<Page<T>>(path);



















































// // // "use client";

// // // /** Browser-side API client for auth + admin pages. Cookies are HttpOnly, so no token is ever kept in JS. */
// // // const API_URL = (
// // //   process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"
// // // ).replace(/\/+$/, "");

// // // export class ApiFail extends Error {
// // //   constructor(
// // //     public status: number,
// // //     message: string,
// // //     public details?: Record<string, string[]>,
// // //   ) {
// // //     super(message);
// // //   }
// // // }

// // // export interface Page<T> {
// // //   data: T[];
// // //   meta: { total: number; page: number; pages: number; limit: number };
// // // }
// // // export interface AppUser {
// // //   id: string;
// // //   firstName: string;
// // //   lastName: string;
// // //   email: string;
// // //   phone?: string;
// // //   classApplying?: string;
// // //   lastLoginAt?: string;
// // //   role: "parent" | "school_owner" | "admin";
// // //   status: "active" | "suspended" | "deleted";
// // //   emailVerified: boolean;
// // //   createdAt: string;
// // // }
// // // export interface Registration {
// // //   id: string;
// // //   schoolName: string;
// // //   schoolType: string;
// // //   schoolEmail: string;
// // //   schoolPhone: string;
// // //   ownerName: string;
// // //   ownerEmail?: string;
// // //   ownerPhone?: string;
// // //   emailVerified?: boolean;
// // //   phoneVerified?: boolean;
// // //   consentAt?: string;
// // //   city: string;
// // //   state: string;
// // //   locality?: string;
// // //   status: "pending" | "info_requested" | "approved" | "rejected" | "suspended";
// // //   verified: boolean;
// // //   reviewNote?: string;
// // //   createdAt: string;
// // // }
// // // export interface OwnerSchool {
// // //   id: number;
// // //   slug: string;
// // //   name: string;
// // //   branchName?: string;
// // //   isMainCampus?: boolean;
// // //   type: string;
// // //   city: string;
// // //   state: string;
// // //   area?: string;
// // //   classes: string;
// // //   boards?: string[];
// // //   address?: string;
// // //   phone?: string;
// // //   email?: string;
// // //   website?: string;
// // //   description?: string;
// // //   feeMin?: number;
// // //   feeMax?: number;
// // //   status:
// // //     | "draft"
// // //     | "pending"
// // //     | "info_requested"
// // //     | "approved"
// // //     | "rejected"
// // //     | "suspended"
// // //     | "archived";
// // //   applicationFee?: number;
// // //   highlights?: string[];
// // //   languages?: string[];
// // //   medium?: string;
// // //   partner?: boolean;
// // //   pinRecommended?: boolean;
// // //   verified?: boolean;
// // //   logo?: string;
// // //   image?: string;
// // //   gallery?: string[];
// // //   reviewNote?: string;
// // //   gender?: string;
// // //   hostel?: boolean;
// // //   admissionsOpen?: boolean;
// // //   facilities?: string[];
// // //   founded?: number;
// // //   verification?: {
// // //     level?: string;
// // //     udiseCode?: string;
// // //     emailVerifiedAt?: string;
// // //     phoneVerifiedAt?: string;
// // //   };
// // // }
// // // export interface Institution {
// // //   name: string;
// // //   trustName?: string;
// // //   website?: string;
// // //   description?: string;
// // //   foundedYear?: number;
// // // }
// // // export interface PhotoRec {
// // //   id: number;
// // //   schoolId: number;
// // //   url: string;
// // //   role: "logo" | "cover" | "gallery";
// // //   status: "pending" | "approved" | "rejected";
// // //   caption?: string;
// // //   reviewNote?: string;
// // //   createdAt: string;
// // //   school?: { name: string; branchName?: string; city: string } | null;
// // // }
// // // export const thumb = (url: string, w = 240) =>
// // //   `${url}${url.includes("?") ? "&" : "?"}tr=w-${w}`;
// // // export function fileToDataUrl(file: File): Promise<string> {
// // //   return new Promise((res, rej) => {
// // //     if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
// // //       return rej(new Error("Choose a JPG, PNG or WebP image"));
// // //     if (file.size > 4 * 1024 * 1024)
// // //       return rej(new Error("Each photo must be 4 MB or smaller"));
// // //     const r = new FileReader();
// // //     r.onload = () => res(String(r.result));
// // //     r.onerror = () => rej(new Error("Could not read the file"));
// // //     r.readAsDataURL(file);
// // //   });
// // // }
// // // export interface AdminSchool {
// // //   id: number;
// // //   slug: string;
// // //   name: string;
// // //   city: string;
// // //   state: string;
// // //   type: string;
// // //   status:
// // //     | "draft"
// // //     | "pending"
// // //     | "info_requested"
// // //     | "approved"
// // //     | "rejected"
// // //     | "suspended"
// // //     | "archived";
// // //   verified: boolean;
// // //   partner?: boolean;
// // //   pinRecommended?: boolean;
// // //   admissionsOpen?: boolean;
// // //   image?: string;
// // //   feeMin?: number;
// // //   feeMax?: number;
// // //   branchName?: string;
// // // }
// // // export interface Stats {
// // //   users: number;
// // //   schools: number;
// // //   pendingRegistrations: number;
// // //   approvedSchools: number;
// // //   rejectedRegistrations: number;
// // //   suspendedRegistrations: number;
// // //   approvedRegistrations: number;
// // //   pendingSubmissions?: number;
// // //   pendingPhotos?: number;
// // //   newEnquiries?: number;
// // //   trend: { days: string[]; users: number[]; registrations: number[] };
// // //   recentUsers: AppUser[];
// // //   recentRegistrations: Registration[];
// // // }

// // // async function raw(
// // //   path: string,
// // //   method: string,
// // //   body?: unknown,
// // // ): Promise<Response> {
// // //   return fetch(`${apiBase()}${path}`, {
// // //     method,
// // //     credentials: "include",
// // //     headers: {
// // //       "X-Requested-With": "gurukul",
// // //       ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
// // //     },
// // //     ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
// // //   });
// // // }

// // // /** Calls the API. On a 401 it tries one silent refresh-token rotation, then repeats the call. */
// // // export async function api<T = unknown>(
// // //   path: string,
// // //   method = "GET",
// // //   body?: unknown,
// // // ): Promise<T & { meta?: Page<unknown>["meta"] }> {
// // //   let res = await raw(path, method, body);
// // //   if (
// // //     res.status === 401 &&
// // //     ![
// // //       "/auth/login",
// // //       "/auth/register",
// // //       "/auth/refresh",
// // //       "/auth/logout",
// // //     ].includes(path)
// // //   ) {
// // //     if ((await raw("/auth/refresh", "POST")).ok)
// // //       res = await raw(path, method, body);
// // //   }
// // //   const json = (await res.json().catch(() => null)) as {
// // //     message?: string;
// // //     details?: Record<string, string[]>;
// // //   } | null;
// // //   if (!res.ok)
// // //     throw new ApiFail(
// // //       res.status,
// // //       json?.message ?? `Request failed (${res.status})`,
// // //       json?.details,
// // //     );
// // //   return json as T & { meta?: Page<unknown>["meta"] };
// // // }

// // // export const getList = <T>(path: string) => api<Page<T>>(path);

// // "use client";

// // /** Browser-side API client for auth + admin pages. Cookies are HttpOnly, so no token is ever kept in JS. */
// // const DIRECT_API = (
// //   process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"
// // ).replace(/\/+$/, "");

// // /** Inside /super-admin every call goes to the SAME address as the page ("/api/..."); next.config.ts forwards it to Django.
// //  *  That keeps the HttpOnly login cookie first-party (works on localhost and production VPS). */
// // const inSuperAdmin = () =>
// //   typeof window !== "undefined" &&
// //   window.location.pathname.startsWith("/super-admin");
// // const apiBase = () => (inSuperAdmin() ? "/api" : DIRECT_API);

// // export class ApiFail extends Error {
// //   constructor(
// //     public status: number,
// //     message: string,
// //     public details?: Record<string, string[]>,
// //   ) {
// //     super(message);
// //   }
// // }

// // export interface Page<T> {
// //   data: T[];
// //   meta: { total: number; page: number; pages: number; limit: number };
// // }
// // export interface AppUser {
// //   id: string;
// //   firstName: string;
// //   lastName: string;
// //   email: string;
// //   phone?: string;
// //   classApplying?: string;
// //   lastLoginAt?: string;
// //   role: "parent" | "school_owner" | "admin";
// //   status: "active" | "suspended" | "deleted";
// //   emailVerified: boolean;
// //   createdAt: string;
// // }
// // export interface Registration {
// //   id: string;
// //   schoolName: string;
// //   schoolType: string;
// //   schoolEmail: string;
// //   schoolPhone: string;
// //   ownerName: string;
// //   ownerEmail?: string;
// //   ownerPhone?: string;
// //   emailVerified?: boolean;
// //   phoneVerified?: boolean;
// //   consentAt?: string;
// //   city: string;
// //   state: string;
// //   locality?: string;
// //   status: "pending" | "info_requested" | "approved" | "rejected" | "suspended";
// //   verified: boolean;
// //   reviewNote?: string;
// //   createdAt: string;
// // }
// // export interface OwnerSchool {
// //   id: number;
// //   slug: string;
// //   name: string;
// //   branchName?: string;
// //   isMainCampus?: boolean;
// //   type: string;
// //   city: string;
// //   state: string;
// //   area?: string;
// //   classes: string;
// //   boards?: string[];
// //   address?: string;
// //   phone?: string;
// //   email?: string;
// //   website?: string;
// //   description?: string;
// //   feeMin?: number;
// //   feeMax?: number;
// //   status:
// //     | "draft"
// //     | "pending"
// //     | "info_requested"
// //     | "approved"
// //     | "rejected"
// //     | "suspended"
// //     | "archived";
// //   applicationFee?: number;
// //   highlights?: string[];
// //   languages?: string[];
// //   medium?: string;
// //   partner?: boolean;
// //   pinRecommended?: boolean;
// //   verified?: boolean;
// //   logo?: string;
// //   image?: string;
// //   gallery?: string[];
// //   reviewNote?: string;
// //   gender?: string;
// //   hostel?: boolean;
// //   admissionsOpen?: boolean;
// //   facilities?: string[];
// //   founded?: number;
// //   verification?: {
// //     level?: string;
// //     udiseCode?: string;
// //     emailVerifiedAt?: string;
// //     phoneVerifiedAt?: string;
// //   };
// // }
// // export interface Institution {
// //   name: string;
// //   trustName?: string;
// //   website?: string;
// //   description?: string;
// //   foundedYear?: number;
// // }
// // export interface PhotoRec {
// //   id: number;
// //   schoolId: number;
// //   url: string;
// //   role: "logo" | "cover" | "gallery";
// //   status: "pending" | "approved" | "rejected";
// //   caption?: string;
// //   reviewNote?: string;
// //   createdAt: string;
// //   school?: { name: string; branchName?: string; city: string } | null;
// // }
// // export const thumb = (url: string, w = 240) =>
// //   `${url}${url.includes("?") ? "&" : "?"}tr=w-${w}`;
// // export function fileToDataUrl(file: File): Promise<string> {
// //   return new Promise((res, rej) => {
// //     if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
// //       return rej(new Error("Choose a JPG, PNG or WebP image"));
// //     if (file.size > 4 * 1024 * 1024)
// //       return rej(new Error("Each photo must be 4 MB or smaller"));
// //     const r = new FileReader();
// //     r.onload = () => res(String(r.result));
// //     r.onerror = () => rej(new Error("Could not read the file"));
// //     r.readAsDataURL(file);
// //   });
// // }
// // export interface AdminSchool {
// //   id: number;
// //   slug: string;
// //   name: string;
// //   city: string;
// //   state: string;
// //   type: string;
// //   status:
// //     | "draft"
// //     | "pending"
// //     | "info_requested"
// //     | "approved"
// //     | "rejected"
// //     | "suspended"
// //     | "archived";
// //   verified: boolean;
// //   partner?: boolean;
// //   pinRecommended?: boolean;
// //   admissionsOpen?: boolean;
// //   image?: string;
// //   feeMin?: number;
// //   feeMax?: number;
// //   branchName?: string;
// // }
// // export interface Stats {
// //   users: number;
// //   schools: number;
// //   pendingRegistrations: number;
// //   approvedSchools: number;
// //   rejectedRegistrations: number;
// //   suspendedRegistrations: number;
// //   approvedRegistrations: number;
// //   pendingSubmissions?: number;
// //   pendingPhotos?: number;
// //   newEnquiries?: number;
// //   trend: { days: string[]; users: number[]; registrations: number[] };
// //   recentUsers: AppUser[];
// //   recentRegistrations: Registration[];
// // }

// // async function raw(
// //   path: string,
// //   method: string,
// //   body?: unknown,
// // ): Promise<Response> {
// //   return fetch(`${apiBase()}${path}`, {
// //     method,
// //     credentials: "include",
// //     headers: {
// //       "X-Requested-With": "gurukul",
// //       ...(body !== undefined && !(body instanceof FormData) ?
// //         { "Content-Type": "application/json" }
// //       : {}),
// //     },
// //     ...(body !== undefined ?
// //       { body: body instanceof FormData ? body : JSON.stringify(body) }
// //     : {}),
// //   });
// // }

// // /** Calls the API. On a 401 it tries one silent refresh-token rotation, then repeats the call. */
// // export async function api<T = unknown>(
// //   path: string,
// //   method = "GET",
// //   body?: unknown,
// // ): Promise<T & { meta?: Page<unknown>["meta"] }> {
// //   let res = await raw(path, method, body);
// //   if (res.status === 401 && inSuperAdmin() && !path.startsWith("/super-admin/login")) {
// //     // Session ended (inactivity, signed out elsewhere, password changed): back to the secure sign-in page.
// //     if (window.location.pathname !== "/super-admin/login") window.location.replace("/super-admin/login?expired=1");
// //     throw new ApiFail(401, "Your session ended. Please sign in again.");
// //   }
// //   if (
// //     res.status === 401 &&
// //     ![
// //       "/auth/login",
// //       "/auth/register",
// //       "/auth/refresh",
// //       "/auth/logout",
// //     ].includes(path)
// //   ) {
// //     if ((await raw("/auth/refresh", "POST")).ok)
// //       res = await raw(path, method, body);
// //   }
// //   const json = (await res.json().catch(() => null)) as {
// //     message?: string;
// //     details?: Record<string, string[]>;
// //   } | null;
// //   if (!res.ok)
// //     throw new ApiFail(
// //       res.status,
// //       json?.message ?? `Request failed (${res.status})`,
// //       json?.details,
// //     );
// //   return json as T & { meta?: Page<unknown>["meta"] };
// // }

// // export const getList = <T>(path: string) => api<Page<T>>(path);






































// // // "use client";

// // // /** Browser-side API client for auth + admin pages. Cookies are HttpOnly, so no token is ever kept in JS. */
// // // const API_URL = (
// // //   process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"
// // // ).replace(/\/+$/, "");

// // // export class ApiFail extends Error {
// // //   constructor(
// // //     public status: number,
// // //     message: string,
// // //     public details?: Record<string, string[]>,
// // //   ) {
// // //     super(message);
// // //   }
// // // }

// // // export interface Page<T> {
// // //   data: T[];
// // //   meta: { total: number; page: number; pages: number; limit: number };
// // // }
// // // export interface AppUser {
// // //   id: string;
// // //   firstName: string;
// // //   lastName: string;
// // //   email: string;
// // //   phone?: string;
// // //   classApplying?: string;
// // //   lastLoginAt?: string;
// // //   role: "parent" | "school_owner" | "admin";
// // //   status: "active" | "suspended" | "deleted";
// // //   emailVerified: boolean;
// // //   createdAt: string;
// // // }
// // // export interface Registration {
// // //   id: string;
// // //   schoolName: string;
// // //   schoolType: string;
// // //   schoolEmail: string;
// // //   schoolPhone: string;
// // //   ownerName: string;
// // //   ownerEmail?: string;
// // //   ownerPhone?: string;
// // //   emailVerified?: boolean;
// // //   phoneVerified?: boolean;
// // //   consentAt?: string;
// // //   city: string;
// // //   state: string;
// // //   locality?: string;
// // //   status: "pending" | "info_requested" | "approved" | "rejected" | "suspended";
// // //   verified: boolean;
// // //   reviewNote?: string;
// // //   createdAt: string;
// // // }
// // // export interface OwnerSchool {
// // //   id: number;
// // //   slug: string;
// // //   name: string;
// // //   branchName?: string;
// // //   isMainCampus?: boolean;
// // //   type: string;
// // //   city: string;
// // //   state: string;
// // //   area?: string;
// // //   classes: string;
// // //   boards?: string[];
// // //   address?: string;
// // //   phone?: string;
// // //   email?: string;
// // //   website?: string;
// // //   description?: string;
// // //   feeMin?: number;
// // //   feeMax?: number;
// // //   status:
// // //     | "draft"
// // //     | "pending"
// // //     | "info_requested"
// // //     | "approved"
// // //     | "rejected"
// // //     | "suspended"
// // //     | "archived";
// // //   applicationFee?: number;
// // //   highlights?: string[];
// // //   languages?: string[];
// // //   medium?: string;
// // //   partner?: boolean;
// // //   pinRecommended?: boolean;
// // //   verified?: boolean;
// // //   logo?: string;
// // //   image?: string;
// // //   gallery?: string[];
// // //   reviewNote?: string;
// // //   gender?: string;
// // //   hostel?: boolean;
// // //   admissionsOpen?: boolean;
// // //   facilities?: string[];
// // //   founded?: number;
// // //   verification?: {
// // //     level?: string;
// // //     udiseCode?: string;
// // //     emailVerifiedAt?: string;
// // //     phoneVerifiedAt?: string;
// // //   };
// // // }
// // // export interface Institution {
// // //   name: string;
// // //   trustName?: string;
// // //   website?: string;
// // //   description?: string;
// // //   foundedYear?: number;
// // // }
// // // export interface PhotoRec {
// // //   id: number;
// // //   schoolId: number;
// // //   url: string;
// // //   role: "logo" | "cover" | "gallery";
// // //   status: "pending" | "approved" | "rejected";
// // //   caption?: string;
// // //   reviewNote?: string;
// // //   createdAt: string;
// // //   school?: { name: string; branchName?: string; city: string } | null;
// // // }
// // // export const thumb = (url: string, w = 240) =>
// // //   `${url}${url.includes("?") ? "&" : "?"}tr=w-${w}`;
// // // export function fileToDataUrl(file: File): Promise<string> {
// // //   return new Promise((res, rej) => {
// // //     if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
// // //       return rej(new Error("Choose a JPG, PNG or WebP image"));
// // //     if (file.size > 4 * 1024 * 1024)
// // //       return rej(new Error("Each photo must be 4 MB or smaller"));
// // //     const r = new FileReader();
// // //     r.onload = () => res(String(r.result));
// // //     r.onerror = () => rej(new Error("Could not read the file"));
// // //     r.readAsDataURL(file);
// // //   });
// // // }
// // // export interface AdminSchool {
// // //   id: number;
// // //   slug: string;
// // //   name: string;
// // //   city: string;
// // //   state: string;
// // //   type: string;
// // //   status:
// // //     | "draft"
// // //     | "pending"
// // //     | "info_requested"
// // //     | "approved"
// // //     | "rejected"
// // //     | "suspended"
// // //     | "archived";
// // //   verified: boolean;
// // //   partner?: boolean;
// // //   pinRecommended?: boolean;
// // //   admissionsOpen?: boolean;
// // //   image?: string;
// // //   feeMin?: number;
// // //   feeMax?: number;
// // //   branchName?: string;
// // // }
// // // export interface Stats {
// // //   users: number;
// // //   schools: number;
// // //   pendingRegistrations: number;
// // //   approvedSchools: number;
// // //   rejectedRegistrations: number;
// // //   suspendedRegistrations: number;
// // //   approvedRegistrations: number;
// // //   pendingSubmissions?: number;
// // //   pendingPhotos?: number;
// // //   newEnquiries?: number;
// // //   trend: { days: string[]; users: number[]; registrations: number[] };
// // //   recentUsers: AppUser[];
// // //   recentRegistrations: Registration[];
// // // }

// // // async function raw(
// // //   path: string,
// // //   method: string,
// // //   body?: unknown,
// // // ): Promise<Response> {
// // //   return fetch(`${API_URL}${path}`, {
// // //     method,
// // //     credentials: "include",
// // //     headers: {
// // //       "X-Requested-With": "gurukul",
// // //       ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
// // //     },
// // //     ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
// // //   });
// // // }

// // // /** Calls the API. On a 401 it tries one silent refresh-token rotation, then repeats the call. */
// // // export async function api<T = unknown>(
// // //   path: string,
// // //   method = "GET",
// // //   body?: unknown,
// // // ): Promise<T & { meta?: Page<unknown>["meta"] }> {
// // //   let res = await raw(path, method, body);
// // //   if (
// // //     res.status === 401 &&
// // //     ![
// // //       "/auth/login",
// // //       "/auth/register",
// // //       "/auth/refresh",
// // //       "/auth/logout",
// // //     ].includes(path)
// // //   ) {
// // //     if ((await raw("/auth/refresh", "POST")).ok)
// // //       res = await raw(path, method, body);
// // //   }
// // //   const json = (await res.json().catch(() => null)) as {
// // //     message?: string;
// // //     details?: Record<string, string[]>;
// // //   } | null;
// // //   if (!res.ok)
// // //     throw new ApiFail(
// // //       res.status,
// // //       json?.message ?? `Request failed (${res.status})`,
// // //       json?.details,
// // //     );
// // //   return json as T & { meta?: Page<unknown>["meta"] };
// // // }

// // // export const getList = <T>(path: string) => api<Page<T>>(path);

// // "use client";

// // /** Browser-side API client for auth + admin pages. Cookies are HttpOnly, so no token is ever kept in JS. */
// // const API_URL = (
// //   process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"
// // ).replace(/\/+$/, "");

// // export class ApiFail extends Error {
// //   constructor(
// //     public status: number,
// //     message: string,
// //     public details?: Record<string, string[]>,
// //   ) {
// //     super(message);
// //   }
// // }

// // export interface Page<T> {
// //   data: T[];
// //   meta: { total: number; page: number; pages: number; limit: number };
// // }
// // export interface AppUser {
// //   id: string;
// //   firstName: string;
// //   lastName: string;
// //   email: string;
// //   phone?: string;
// //   classApplying?: string;
// //   lastLoginAt?: string;
// //   role: "parent" | "school_owner" | "admin";
// //   status: "active" | "suspended" | "deleted";
// //   emailVerified: boolean;
// //   createdAt: string;
// // }
// // export interface Registration {
// //   id: string;
// //   schoolName: string;
// //   schoolType: string;
// //   schoolEmail: string;
// //   schoolPhone: string;
// //   ownerName: string;
// //   ownerEmail?: string;
// //   ownerPhone?: string;
// //   emailVerified?: boolean;
// //   phoneVerified?: boolean;
// //   consentAt?: string;
// //   city: string;
// //   state: string;
// //   locality?: string;
// //   status: "pending" | "info_requested" | "approved" | "rejected" | "suspended";
// //   verified: boolean;
// //   reviewNote?: string;
// //   createdAt: string;
// // }
// // export interface OwnerSchool {
// //   id: number;
// //   slug: string;
// //   name: string;
// //   branchName?: string;
// //   isMainCampus?: boolean;
// //   type: string;
// //   city: string;
// //   state: string;
// //   area?: string;
// //   classes: string;
// //   boards?: string[];
// //   address?: string;
// //   phone?: string;
// //   email?: string;
// //   website?: string;
// //   description?: string;
// //   feeMin?: number;
// //   feeMax?: number;
// //   status:
// //     | "draft"
// //     | "pending"
// //     | "info_requested"
// //     | "approved"
// //     | "rejected"
// //     | "suspended"
// //     | "archived";
// //   applicationFee?: number;
// //   highlights?: string[];
// //   languages?: string[];
// //   medium?: string;
// //   partner?: boolean;
// //   pinRecommended?: boolean;
// //   verified?: boolean;
// //   logo?: string;
// //   image?: string;
// //   gallery?: string[];
// //   reviewNote?: string;
// //   gender?: string;
// //   hostel?: boolean;
// //   admissionsOpen?: boolean;
// //   facilities?: string[];
// //   founded?: number;
// //   verification?: {
// //     level?: string;
// //     udiseCode?: string;
// //     emailVerifiedAt?: string;
// //     phoneVerifiedAt?: string;
// //   };
// // }
// // export interface Institution {
// //   name: string;
// //   trustName?: string;
// //   website?: string;
// //   description?: string;
// //   foundedYear?: number;
// // }
// // export interface PhotoRec {
// //   id: number;
// //   schoolId: number;
// //   url: string;
// //   role: "logo" | "cover" | "gallery";
// //   status: "pending" | "approved" | "rejected";
// //   caption?: string;
// //   reviewNote?: string;
// //   createdAt: string;
// //   school?: { name: string; branchName?: string; city: string } | null;
// // }
// // export const thumb = (url: string, w = 240) =>
// //   `${url}${url.includes("?") ? "&" : "?"}tr=w-${w}`;
// // export function fileToDataUrl(file: File): Promise<string> {
// //   return new Promise((res, rej) => {
// //     if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
// //       return rej(new Error("Choose a JPG, PNG or WebP image"));
// //     if (file.size > 4 * 1024 * 1024)
// //       return rej(new Error("Each photo must be 4 MB or smaller"));
// //     const r = new FileReader();
// //     r.onload = () => res(String(r.result));
// //     r.onerror = () => rej(new Error("Could not read the file"));
// //     r.readAsDataURL(file);
// //   });
// // }
// // export interface AdminSchool {
// //   id: number;
// //   slug: string;
// //   name: string;
// //   city: string;
// //   state: string;
// //   type: string;
// //   status:
// //     | "draft"
// //     | "pending"
// //     | "info_requested"
// //     | "approved"
// //     | "rejected"
// //     | "suspended"
// //     | "archived";
// //   verified: boolean;
// //   partner?: boolean;
// //   pinRecommended?: boolean;
// //   admissionsOpen?: boolean;
// //   image?: string;
// //   feeMin?: number;
// //   feeMax?: number;
// //   branchName?: string;
// // }
// // export interface Stats {
// //   users: number;
// //   schools: number;
// //   pendingRegistrations: number;
// //   approvedSchools: number;
// //   rejectedRegistrations: number;
// //   suspendedRegistrations: number;
// //   approvedRegistrations: number;
// //   pendingSubmissions?: number;
// //   pendingPhotos?: number;
// //   newEnquiries?: number;
// //   trend: { days: string[]; users: number[]; registrations: number[] };
// //   recentUsers: AppUser[];
// //   recentRegistrations: Registration[];
// // }

// // async function raw(
// //   path: string,
// //   method: string,
// //   body?: unknown,
// // ): Promise<Response> {
// //   return fetch(`${API_URL}${path}`, {
// //     method,
// //     credentials: "include",
// //     headers: {
// //       "X-Requested-With": "gurukul",
// //       ...(body !== undefined && !(body instanceof FormData) ?
// //         { "Content-Type": "application/json" }
// //       : {}),
// //     },
// //     ...(body !== undefined ?
// //       { body: body instanceof FormData ? body : JSON.stringify(body) }
// //     : {}),
// //   });
// // }

// // /** Calls the API. On a 401 it tries one silent refresh-token rotation, then repeats the call. */
// // export async function api<T = unknown>(
// //   path: string,
// //   method = "GET",
// //   body?: unknown,
// // ): Promise<T & { meta?: Page<unknown>["meta"] }> {
// //   let res = await raw(path, method, body);
// //   if (
// //     res.status === 401 &&
// //     ![
// //       "/auth/login",
// //       "/auth/register",
// //       "/auth/refresh",
// //       "/auth/logout",
// //     ].includes(path)
// //   ) {
// //     if ((await raw("/auth/refresh", "POST")).ok)
// //       res = await raw(path, method, body);
// //   }
// //   const json = (await res.json().catch(() => null)) as {
// //     message?: string;
// //     details?: Record<string, string[]>;
// //   } | null;
// //   if (!res.ok)
// //     throw new ApiFail(
// //       res.status,
// //       json?.message ?? `Request failed (${res.status})`,
// //       json?.details,
// //     );
// //   return json as T & { meta?: Page<unknown>["meta"] };
// // }

// // export const getList = <T>(path: string) => api<Page<T>>(path);



















































// // "use client";

// // /** Browser-side API client for auth + admin pages. Cookies are HttpOnly, so no token is ever kept in JS. */
// // const API_URL = (
// //   process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"
// // ).replace(/\/+$/, "");

// // export class ApiFail extends Error {
// //   constructor(
// //     public status: number,
// //     message: string,
// //     public details?: Record<string, string[]>,
// //   ) {
// //     super(message);
// //   }
// // }

// // export interface Page<T> {
// //   data: T[];
// //   meta: { total: number; page: number; pages: number; limit: number };
// // }
// // export interface AppUser {
// //   id: string;
// //   firstName: string;
// //   lastName: string;
// //   email: string;
// //   phone?: string;
// //   classApplying?: string;
// //   lastLoginAt?: string;
// //   role: "parent" | "school_owner" | "admin";
// //   status: "active" | "suspended" | "deleted";
// //   emailVerified: boolean;
// //   createdAt: string;
// // }
// // export interface Registration {
// //   id: string;
// //   schoolName: string;
// //   schoolType: string;
// //   schoolEmail: string;
// //   schoolPhone: string;
// //   ownerName: string;
// //   ownerEmail?: string;
// //   ownerPhone?: string;
// //   emailVerified?: boolean;
// //   phoneVerified?: boolean;
// //   consentAt?: string;
// //   city: string;
// //   state: string;
// //   locality?: string;
// //   status: "pending" | "info_requested" | "approved" | "rejected" | "suspended";
// //   verified: boolean;
// //   reviewNote?: string;
// //   createdAt: string;
// // }
// // export interface OwnerSchool {
// //   id: number;
// //   slug: string;
// //   name: string;
// //   branchName?: string;
// //   isMainCampus?: boolean;
// //   type: string;
// //   city: string;
// //   state: string;
// //   area?: string;
// //   classes: string;
// //   boards?: string[];
// //   address?: string;
// //   phone?: string;
// //   email?: string;
// //   website?: string;
// //   description?: string;
// //   feeMin?: number;
// //   feeMax?: number;
// //   status:
// //     | "draft"
// //     | "pending"
// //     | "info_requested"
// //     | "approved"
// //     | "rejected"
// //     | "suspended"
// //     | "archived";
// //   applicationFee?: number;
// //   highlights?: string[];
// //   languages?: string[];
// //   medium?: string;
// //   partner?: boolean;
// //   pinRecommended?: boolean;
// //   verified?: boolean;
// //   logo?: string;
// //   image?: string;
// //   gallery?: string[];
// //   reviewNote?: string;
// //   gender?: string;
// //   hostel?: boolean;
// //   admissionsOpen?: boolean;
// //   facilities?: string[];
// //   founded?: number;
// //   verification?: {
// //     level?: string;
// //     udiseCode?: string;
// //     emailVerifiedAt?: string;
// //     phoneVerifiedAt?: string;
// //   };
// // }
// // export interface Institution {
// //   name: string;
// //   trustName?: string;
// //   website?: string;
// //   description?: string;
// //   foundedYear?: number;
// // }
// // export interface PhotoRec {
// //   id: number;
// //   schoolId: number;
// //   url: string;
// //   role: "logo" | "cover" | "gallery";
// //   status: "pending" | "approved" | "rejected";
// //   caption?: string;
// //   reviewNote?: string;
// //   createdAt: string;
// //   school?: { name: string; branchName?: string; city: string } | null;
// // }
// // export const thumb = (url: string, w = 240) =>
// //   `${url}${url.includes("?") ? "&" : "?"}tr=w-${w}`;
// // export function fileToDataUrl(file: File): Promise<string> {
// //   return new Promise((res, rej) => {
// //     if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
// //       return rej(new Error("Choose a JPG, PNG or WebP image"));
// //     if (file.size > 4 * 1024 * 1024)
// //       return rej(new Error("Each photo must be 4 MB or smaller"));
// //     const r = new FileReader();
// //     r.onload = () => res(String(r.result));
// //     r.onerror = () => rej(new Error("Could not read the file"));
// //     r.readAsDataURL(file);
// //   });
// // }
// // export interface AdminSchool {
// //   id: number;
// //   slug: string;
// //   name: string;
// //   city: string;
// //   state: string;
// //   type: string;
// //   status:
// //     | "draft"
// //     | "pending"
// //     | "info_requested"
// //     | "approved"
// //     | "rejected"
// //     | "suspended"
// //     | "archived";
// //   verified: boolean;
// //   partner?: boolean;
// //   pinRecommended?: boolean;
// //   admissionsOpen?: boolean;
// //   image?: string;
// //   feeMin?: number;
// //   feeMax?: number;
// //   branchName?: string;
// // }
// // export interface Stats {
// //   users: number;
// //   schools: number;
// //   pendingRegistrations: number;
// //   approvedSchools: number;
// //   rejectedRegistrations: number;
// //   suspendedRegistrations: number;
// //   approvedRegistrations: number;
// //   pendingSubmissions?: number;
// //   pendingPhotos?: number;
// //   newEnquiries?: number;
// //   trend: { days: string[]; users: number[]; registrations: number[] };
// //   recentUsers: AppUser[];
// //   recentRegistrations: Registration[];
// // }

// // async function raw(
// //   path: string,
// //   method: string,
// //   body?: unknown,
// // ): Promise<Response> {
// //   return fetch(`${apiBase()}${path}`, {
// //     method,
// //     credentials: "include",
// //     headers: {
// //       "X-Requested-With": "gurukul",
// //       ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
// //     },
// //     ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
// //   });
// // }

// // /** Calls the API. On a 401 it tries one silent refresh-token rotation, then repeats the call. */
// // export async function api<T = unknown>(
// //   path: string,
// //   method = "GET",
// //   body?: unknown,
// // ): Promise<T & { meta?: Page<unknown>["meta"] }> {
// //   let res = await raw(path, method, body);
// //   if (
// //     res.status === 401 &&
// //     ![
// //       "/auth/login",
// //       "/auth/register",
// //       "/auth/refresh",
// //       "/auth/logout",
// //     ].includes(path)
// //   ) {
// //     if ((await raw("/auth/refresh", "POST")).ok)
// //       res = await raw(path, method, body);
// //   }
// //   const json = (await res.json().catch(() => null)) as {
// //     message?: string;
// //     details?: Record<string, string[]>;
// //   } | null;
// //   if (!res.ok)
// //     throw new ApiFail(
// //       res.status,
// //       json?.message ?? `Request failed (${res.status})`,
// //       json?.details,
// //     );
// //   return json as T & { meta?: Page<unknown>["meta"] };
// // }

// // export const getList = <T>(path: string) => api<Page<T>>(path);

// "use client";

// /** Browser-side API client for auth + admin pages. Cookies are HttpOnly, so no token is ever kept in JS. */
// const DIRECT_API = (
//   process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"
// ).replace(/\/+$/, "");

// /** Inside /super-admin every call goes to the SAME address as the page ("/api/..."); next.config.ts forwards it to Django.
//  *  That keeps the HttpOnly login cookie first-party (works on localhost and production VPS). */
// const inSuperAdmin = () =>
//   typeof window !== "undefined" &&
//   window.location.pathname.startsWith("/super-admin");
// const apiBase = () => (inSuperAdmin() ? "/api" : DIRECT_API);

// export class ApiFail extends Error {
//   constructor(
//     public status: number,
//     message: string,
//     public details?: Record<string, string[]>,
//   ) {
//     super(message);
//   }
// }

// export interface Page<T> {
//   data: T[];
//   meta: { total: number; page: number; pages: number; limit: number };
// }
// export interface AppUser {
//   id: string;
//   firstName: string;
//   lastName: string;
//   email: string;
//   phone?: string;
//   classApplying?: string;
//   lastLoginAt?: string;
//   role: "parent" | "school_owner" | "admin";
//   status: "active" | "suspended" | "deleted";
//   emailVerified: boolean;
//   createdAt: string;
// }
// export interface Registration {
//   id: string;
//   schoolName: string;
//   schoolType: string;
//   schoolEmail: string;
//   schoolPhone: string;
//   ownerName: string;
//   ownerEmail?: string;
//   ownerPhone?: string;
//   emailVerified?: boolean;
//   phoneVerified?: boolean;
//   consentAt?: string;
//   city: string;
//   state: string;
//   locality?: string;
//   status: "pending" | "info_requested" | "approved" | "rejected" | "suspended";
//   verified: boolean;
//   reviewNote?: string;
//   createdAt: string;
// }
// export interface OwnerSchool {
//   id: number;
//   slug: string;
//   name: string;
//   branchName?: string;
//   isMainCampus?: boolean;
//   type: string;
//   city: string;
//   state: string;
//   area?: string;
//   classes: string;
//   boards?: string[];
//   address?: string;
//   phone?: string;
//   email?: string;
//   website?: string;
//   description?: string;
//   feeMin?: number;
//   feeMax?: number;
//   status:
//     | "draft"
//     | "pending"
//     | "info_requested"
//     | "approved"
//     | "rejected"
//     | "suspended"
//     | "archived";
//   applicationFee?: number;
//   highlights?: string[];
//   languages?: string[];
//   medium?: string;
//   partner?: boolean;
//   pinRecommended?: boolean;
//   verified?: boolean;
//   logo?: string;
//   image?: string;
//   gallery?: string[];
//   reviewNote?: string;
//   gender?: string;
//   hostel?: boolean;
//   admissionsOpen?: boolean;
//   facilities?: string[];
//   founded?: number;
//   verification?: {
//     level?: string;
//     udiseCode?: string;
//     emailVerifiedAt?: string;
//     phoneVerifiedAt?: string;
//   };
// }
// export interface Institution {
//   name: string;
//   trustName?: string;
//   website?: string;
//   description?: string;
//   foundedYear?: number;
// }
// export interface PhotoRec {
//   id: number;
//   schoolId: number;
//   url: string;
//   role: "logo" | "cover" | "gallery";
//   status: "pending" | "approved" | "rejected";
//   caption?: string;
//   reviewNote?: string;
//   createdAt: string;
//   school?: { name: string; branchName?: string; city: string } | null;
// }
// export const thumb = (url: string, w = 240) =>
//   `${url}${url.includes("?") ? "&" : "?"}tr=w-${w}`;
// export function fileToDataUrl(file: File): Promise<string> {
//   return new Promise((res, rej) => {
//     if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
//       return rej(new Error("Choose a JPG, PNG or WebP image"));
//     if (file.size > 4 * 1024 * 1024)
//       return rej(new Error("Each photo must be 4 MB or smaller"));
//     const r = new FileReader();
//     r.onload = () => res(String(r.result));
//     r.onerror = () => rej(new Error("Could not read the file"));
//     r.readAsDataURL(file);
//   });
// }
// export interface AdminSchool {
//   id: number;
//   slug: string;
//   name: string;
//   city: string;
//   state: string;
//   type: string;
//   status:
//     | "draft"
//     | "pending"
//     | "info_requested"
//     | "approved"
//     | "rejected"
//     | "suspended"
//     | "archived";
//   verified: boolean;
//   partner?: boolean;
//   pinRecommended?: boolean;
//   admissionsOpen?: boolean;
//   image?: string;
//   feeMin?: number;
//   feeMax?: number;
//   branchName?: string;
// }
// export interface Stats {
//   users: number;
//   schools: number;
//   pendingRegistrations: number;
//   approvedSchools: number;
//   rejectedRegistrations: number;
//   suspendedRegistrations: number;
//   approvedRegistrations: number;
//   pendingSubmissions?: number;
//   pendingPhotos?: number;
//   newEnquiries?: number;
//   trend: { days: string[]; users: number[]; registrations: number[] };
//   recentUsers: AppUser[];
//   recentRegistrations: Registration[];
// }

// async function raw(
//   path: string,
//   method: string,
//   body?: unknown,
// ): Promise<Response> {
//   return fetch(`${apiBase()}${path}`, {
//     method,
//     credentials: "include",
//     headers: {
//       "X-Requested-With": "gurukul",
//       ...(body !== undefined && !(body instanceof FormData) ?
//         { "Content-Type": "application/json" }
//       : {}),
//     },
//     ...(body !== undefined ?
//       { body: body instanceof FormData ? body : JSON.stringify(body) }
//     : {}),
//   });
// }

// /** Calls the API. On a 401 it tries one silent refresh-token rotation, then repeats the call. */
// export async function api<T = unknown>(
//   path: string,
//   method = "GET",
//   body?: unknown,
// ): Promise<T & { meta?: Page<unknown>["meta"] }> {
//   let res = await raw(path, method, body);
//   if (res.status === 401 && inSuperAdmin() && !path.startsWith("/super-admin/login")) {
//     // Session ended (inactivity, signed out elsewhere, password changed): back to the secure sign-in page.
//     if (window.location.pathname !== "/super-admin/login") window.location.replace("/super-admin/login?expired=1");
//     throw new ApiFail(401, "Your session ended. Please sign in again.");
//   }
//   if (
//     res.status === 401 &&
//     ![
//       "/auth/login",
//       "/auth/register",
//       "/auth/refresh",
//       "/auth/logout",
//       "/auth/me", // a visitor who is not signed in is normal: do not try to refresh
//     ].includes(path)
//   ) {
//     if ((await raw("/auth/refresh", "POST")).ok)
//       res = await raw(path, method, body);
//   }
//   const json = (await res.json().catch(() => null)) as {
//     message?: string;
//     details?: Record<string, string[]>;
//   } | null;
//   if (!res.ok)
//     throw new ApiFail(
//       res.status,
//       json?.message ?? `Request failed (${res.status})`,
//       json?.details,
//     );
//   return json as T & { meta?: Page<unknown>["meta"] };
// }

// export const getList = <T>(path: string) => api<Page<T>>(path);






























// // "use client";

// // /** Browser-side API client for auth + admin pages. Cookies are HttpOnly, so no token is ever kept in JS. */
// // const API_URL = (
// //   process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"
// // ).replace(/\/+$/, "");

// // export class ApiFail extends Error {
// //   constructor(
// //     public status: number,
// //     message: string,
// //     public details?: Record<string, string[]>,
// //   ) {
// //     super(message);
// //   }
// // }

// // export interface Page<T> {
// //   data: T[];
// //   meta: { total: number; page: number; pages: number; limit: number };
// // }
// // export interface AppUser {
// //   id: string;
// //   firstName: string;
// //   lastName: string;
// //   email: string;
// //   phone?: string;
// //   classApplying?: string;
// //   lastLoginAt?: string;
// //   role: "parent" | "school_owner" | "admin";
// //   status: "active" | "suspended" | "deleted";
// //   emailVerified: boolean;
// //   createdAt: string;
// // }
// // export interface Registration {
// //   id: string;
// //   schoolName: string;
// //   schoolType: string;
// //   schoolEmail: string;
// //   schoolPhone: string;
// //   ownerName: string;
// //   ownerEmail?: string;
// //   ownerPhone?: string;
// //   emailVerified?: boolean;
// //   phoneVerified?: boolean;
// //   consentAt?: string;
// //   city: string;
// //   state: string;
// //   locality?: string;
// //   status: "pending" | "info_requested" | "approved" | "rejected" | "suspended";
// //   verified: boolean;
// //   reviewNote?: string;
// //   createdAt: string;
// // }
// // export interface OwnerSchool {
// //   id: number;
// //   slug: string;
// //   name: string;
// //   branchName?: string;
// //   isMainCampus?: boolean;
// //   type: string;
// //   city: string;
// //   state: string;
// //   area?: string;
// //   classes: string;
// //   boards?: string[];
// //   address?: string;
// //   phone?: string;
// //   email?: string;
// //   website?: string;
// //   description?: string;
// //   feeMin?: number;
// //   feeMax?: number;
// //   status:
// //     | "draft"
// //     | "pending"
// //     | "info_requested"
// //     | "approved"
// //     | "rejected"
// //     | "suspended"
// //     | "archived";
// //   applicationFee?: number;
// //   highlights?: string[];
// //   languages?: string[];
// //   medium?: string;
// //   partner?: boolean;
// //   pinRecommended?: boolean;
// //   verified?: boolean;
// //   logo?: string;
// //   image?: string;
// //   gallery?: string[];
// //   reviewNote?: string;
// //   gender?: string;
// //   hostel?: boolean;
// //   admissionsOpen?: boolean;
// //   facilities?: string[];
// //   founded?: number;
// //   verification?: {
// //     level?: string;
// //     udiseCode?: string;
// //     emailVerifiedAt?: string;
// //     phoneVerifiedAt?: string;
// //   };
// // }
// // export interface Institution {
// //   name: string;
// //   trustName?: string;
// //   website?: string;
// //   description?: string;
// //   foundedYear?: number;
// // }
// // export interface PhotoRec {
// //   id: number;
// //   schoolId: number;
// //   url: string;
// //   role: "logo" | "cover" | "gallery";
// //   status: "pending" | "approved" | "rejected";
// //   caption?: string;
// //   reviewNote?: string;
// //   createdAt: string;
// //   school?: { name: string; branchName?: string; city: string } | null;
// // }
// // export const thumb = (url: string, w = 240) =>
// //   `${url}${url.includes("?") ? "&" : "?"}tr=w-${w}`;
// // export function fileToDataUrl(file: File): Promise<string> {
// //   return new Promise((res, rej) => {
// //     if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
// //       return rej(new Error("Choose a JPG, PNG or WebP image"));
// //     if (file.size > 4 * 1024 * 1024)
// //       return rej(new Error("Each photo must be 4 MB or smaller"));
// //     const r = new FileReader();
// //     r.onload = () => res(String(r.result));
// //     r.onerror = () => rej(new Error("Could not read the file"));
// //     r.readAsDataURL(file);
// //   });
// // }
// // export interface AdminSchool {
// //   id: number;
// //   slug: string;
// //   name: string;
// //   city: string;
// //   state: string;
// //   type: string;
// //   status:
// //     | "draft"
// //     | "pending"
// //     | "info_requested"
// //     | "approved"
// //     | "rejected"
// //     | "suspended"
// //     | "archived";
// //   verified: boolean;
// //   partner?: boolean;
// //   pinRecommended?: boolean;
// //   admissionsOpen?: boolean;
// //   image?: string;
// //   feeMin?: number;
// //   feeMax?: number;
// //   branchName?: string;
// // }
// // export interface Stats {
// //   users: number;
// //   schools: number;
// //   pendingRegistrations: number;
// //   approvedSchools: number;
// //   rejectedRegistrations: number;
// //   suspendedRegistrations: number;
// //   approvedRegistrations: number;
// //   pendingSubmissions?: number;
// //   pendingPhotos?: number;
// //   newEnquiries?: number;
// //   trend: { days: string[]; users: number[]; registrations: number[] };
// //   recentUsers: AppUser[];
// //   recentRegistrations: Registration[];
// // }

// // async function raw(
// //   path: string,
// //   method: string,
// //   body?: unknown,
// // ): Promise<Response> {
// //   return fetch(`${API_URL}${path}`, {
// //     method,
// //     credentials: "include",
// //     headers: {
// //       "X-Requested-With": "gurukul",
// //       ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
// //     },
// //     ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
// //   });
// // }

// // /** Calls the API. On a 401 it tries one silent refresh-token rotation, then repeats the call. */
// // export async function api<T = unknown>(
// //   path: string,
// //   method = "GET",
// //   body?: unknown,
// // ): Promise<T & { meta?: Page<unknown>["meta"] }> {
// //   let res = await raw(path, method, body);
// //   if (
// //     res.status === 401 &&
// //     ![
// //       "/auth/login",
// //       "/auth/register",
// //       "/auth/refresh",
// //       "/auth/logout",
// //     ].includes(path)
// //   ) {
// //     if ((await raw("/auth/refresh", "POST")).ok)
// //       res = await raw(path, method, body);
// //   }
// //   const json = (await res.json().catch(() => null)) as {
// //     message?: string;
// //     details?: Record<string, string[]>;
// //   } | null;
// //   if (!res.ok)
// //     throw new ApiFail(
// //       res.status,
// //       json?.message ?? `Request failed (${res.status})`,
// //       json?.details,
// //     );
// //   return json as T & { meta?: Page<unknown>["meta"] };
// // }

// // export const getList = <T>(path: string) => api<Page<T>>(path);

// "use client";

// /** Browser-side API client for auth + admin pages. Cookies are HttpOnly, so no token is ever kept in JS. */
// const API_URL = (
//   process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"
// ).replace(/\/+$/, "");

// export class ApiFail extends Error {
//   constructor(
//     public status: number,
//     message: string,
//     public details?: Record<string, string[]>,
//   ) {
//     super(message);
//   }
// }

// export interface Page<T> {
//   data: T[];
//   meta: { total: number; page: number; pages: number; limit: number };
// }
// export interface AppUser {
//   id: string;
//   firstName: string;
//   lastName: string;
//   email: string;
//   phone?: string;
//   classApplying?: string;
//   lastLoginAt?: string;
//   role: "parent" | "school_owner" | "admin";
//   status: "active" | "suspended" | "deleted";
//   emailVerified: boolean;
//   createdAt: string;
// }
// export interface Registration {
//   id: string;
//   schoolName: string;
//   schoolType: string;
//   schoolEmail: string;
//   schoolPhone: string;
//   ownerName: string;
//   ownerEmail?: string;
//   ownerPhone?: string;
//   emailVerified?: boolean;
//   phoneVerified?: boolean;
//   consentAt?: string;
//   city: string;
//   state: string;
//   locality?: string;
//   status: "pending" | "info_requested" | "approved" | "rejected" | "suspended";
//   verified: boolean;
//   reviewNote?: string;
//   createdAt: string;
// }
// export interface OwnerSchool {
//   id: number;
//   slug: string;
//   name: string;
//   branchName?: string;
//   isMainCampus?: boolean;
//   type: string;
//   city: string;
//   state: string;
//   area?: string;
//   classes: string;
//   boards?: string[];
//   address?: string;
//   phone?: string;
//   email?: string;
//   website?: string;
//   description?: string;
//   feeMin?: number;
//   feeMax?: number;
//   status:
//     | "draft"
//     | "pending"
//     | "info_requested"
//     | "approved"
//     | "rejected"
//     | "suspended"
//     | "archived";
//   applicationFee?: number;
//   highlights?: string[];
//   languages?: string[];
//   medium?: string;
//   partner?: boolean;
//   pinRecommended?: boolean;
//   verified?: boolean;
//   logo?: string;
//   image?: string;
//   gallery?: string[];
//   reviewNote?: string;
//   gender?: string;
//   hostel?: boolean;
//   admissionsOpen?: boolean;
//   facilities?: string[];
//   founded?: number;
//   verification?: {
//     level?: string;
//     udiseCode?: string;
//     emailVerifiedAt?: string;
//     phoneVerifiedAt?: string;
//   };
// }
// export interface Institution {
//   name: string;
//   trustName?: string;
//   website?: string;
//   description?: string;
//   foundedYear?: number;
// }
// export interface PhotoRec {
//   id: number;
//   schoolId: number;
//   url: string;
//   role: "logo" | "cover" | "gallery";
//   status: "pending" | "approved" | "rejected";
//   caption?: string;
//   reviewNote?: string;
//   createdAt: string;
//   school?: { name: string; branchName?: string; city: string } | null;
// }
// export const thumb = (url: string, w = 240) =>
//   `${url}${url.includes("?") ? "&" : "?"}tr=w-${w}`;
// export function fileToDataUrl(file: File): Promise<string> {
//   return new Promise((res, rej) => {
//     if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
//       return rej(new Error("Choose a JPG, PNG or WebP image"));
//     if (file.size > 4 * 1024 * 1024)
//       return rej(new Error("Each photo must be 4 MB or smaller"));
//     const r = new FileReader();
//     r.onload = () => res(String(r.result));
//     r.onerror = () => rej(new Error("Could not read the file"));
//     r.readAsDataURL(file);
//   });
// }
// export interface AdminSchool {
//   id: number;
//   slug: string;
//   name: string;
//   city: string;
//   state: string;
//   type: string;
//   status:
//     | "draft"
//     | "pending"
//     | "info_requested"
//     | "approved"
//     | "rejected"
//     | "suspended"
//     | "archived";
//   verified: boolean;
//   partner?: boolean;
//   pinRecommended?: boolean;
//   admissionsOpen?: boolean;
//   image?: string;
//   feeMin?: number;
//   feeMax?: number;
//   branchName?: string;
// }
// export interface Stats {
//   users: number;
//   schools: number;
//   pendingRegistrations: number;
//   approvedSchools: number;
//   rejectedRegistrations: number;
//   suspendedRegistrations: number;
//   approvedRegistrations: number;
//   pendingSubmissions?: number;
//   pendingPhotos?: number;
//   newEnquiries?: number;
//   trend: { days: string[]; users: number[]; registrations: number[] };
//   recentUsers: AppUser[];
//   recentRegistrations: Registration[];
// }

// async function raw(
//   path: string,
//   method: string,
//   body?: unknown,
// ): Promise<Response> {
//   return fetch(`${API_URL}${path}`, {
//     method,
//     credentials: "include",
//     headers: {
//       "X-Requested-With": "gurukul",
//       ...(body !== undefined && !(body instanceof FormData) ?
//         { "Content-Type": "application/json" }
//       : {}),
//     },
//     ...(body !== undefined ?
//       { body: body instanceof FormData ? body : JSON.stringify(body) }
//     : {}),
//   });
// }

// /** Calls the API. On a 401 it tries one silent refresh-token rotation, then repeats the call. */
// export async function api<T = unknown>(
//   path: string,
//   method = "GET",
//   body?: unknown,
// ): Promise<T & { meta?: Page<unknown>["meta"] }> {
//   let res = await raw(path, method, body);
//   if (
//     res.status === 401 &&
//     ![
//       "/auth/login",
//       "/auth/register",
//       "/auth/refresh",
//       "/auth/logout",
//     ].includes(path)
//   ) {
//     if ((await raw("/auth/refresh", "POST")).ok)
//       res = await raw(path, method, body);
//   }
//   const json = (await res.json().catch(() => null)) as {
//     message?: string;
//     details?: Record<string, string[]>;
//   } | null;
//   if (!res.ok)
//     throw new ApiFail(
//       res.status,
//       json?.message ?? `Request failed (${res.status})`,
//       json?.details,
//     );
//   return json as T & { meta?: Page<unknown>["meta"] };
// }

// export const getList = <T>(path: string) => api<Page<T>>(path);



















































// "use client";

// /** Browser-side API client for auth + admin pages. Cookies are HttpOnly, so no token is ever kept in JS. */
// const API_URL = (
//   process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api"
// ).replace(/\/+$/, "");

// export class ApiFail extends Error {
//   constructor(
//     public status: number,
//     message: string,
//     public details?: Record<string, string[]>,
//   ) {
//     super(message);
//   }
// }

// export interface Page<T> {
//   data: T[];
//   meta: { total: number; page: number; pages: number; limit: number };
// }
// export interface AppUser {
//   id: string;
//   firstName: string;
//   lastName: string;
//   email: string;
//   phone?: string;
//   classApplying?: string;
//   lastLoginAt?: string;
//   role: "parent" | "school_owner" | "admin";
//   status: "active" | "suspended" | "deleted";
//   emailVerified: boolean;
//   createdAt: string;
// }
// export interface Registration {
//   id: string;
//   schoolName: string;
//   schoolType: string;
//   schoolEmail: string;
//   schoolPhone: string;
//   ownerName: string;
//   ownerEmail?: string;
//   ownerPhone?: string;
//   emailVerified?: boolean;
//   phoneVerified?: boolean;
//   consentAt?: string;
//   city: string;
//   state: string;
//   locality?: string;
//   status: "pending" | "info_requested" | "approved" | "rejected" | "suspended";
//   verified: boolean;
//   reviewNote?: string;
//   createdAt: string;
// }
// export interface OwnerSchool {
//   id: number;
//   slug: string;
//   name: string;
//   branchName?: string;
//   isMainCampus?: boolean;
//   type: string;
//   city: string;
//   state: string;
//   area?: string;
//   classes: string;
//   boards?: string[];
//   address?: string;
//   phone?: string;
//   email?: string;
//   website?: string;
//   description?: string;
//   feeMin?: number;
//   feeMax?: number;
//   status:
//     | "draft"
//     | "pending"
//     | "info_requested"
//     | "approved"
//     | "rejected"
//     | "suspended"
//     | "archived";
//   applicationFee?: number;
//   highlights?: string[];
//   languages?: string[];
//   medium?: string;
//   partner?: boolean;
//   pinRecommended?: boolean;
//   verified?: boolean;
//   logo?: string;
//   image?: string;
//   gallery?: string[];
//   reviewNote?: string;
//   gender?: string;
//   hostel?: boolean;
//   admissionsOpen?: boolean;
//   facilities?: string[];
//   founded?: number;
//   verification?: {
//     level?: string;
//     udiseCode?: string;
//     emailVerifiedAt?: string;
//     phoneVerifiedAt?: string;
//   };
// }
// export interface Institution {
//   name: string;
//   trustName?: string;
//   website?: string;
//   description?: string;
//   foundedYear?: number;
// }
// export interface PhotoRec {
//   id: number;
//   schoolId: number;
//   url: string;
//   role: "logo" | "cover" | "gallery";
//   status: "pending" | "approved" | "rejected";
//   caption?: string;
//   reviewNote?: string;
//   createdAt: string;
//   school?: { name: string; branchName?: string; city: string } | null;
// }
// export const thumb = (url: string, w = 240) =>
//   `${url}${url.includes("?") ? "&" : "?"}tr=w-${w}`;
// export function fileToDataUrl(file: File): Promise<string> {
//   return new Promise((res, rej) => {
//     if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
//       return rej(new Error("Choose a JPG, PNG or WebP image"));
//     if (file.size > 4 * 1024 * 1024)
//       return rej(new Error("Each photo must be 4 MB or smaller"));
//     const r = new FileReader();
//     r.onload = () => res(String(r.result));
//     r.onerror = () => rej(new Error("Could not read the file"));
//     r.readAsDataURL(file);
//   });
// }
// export interface AdminSchool {
//   id: number;
//   slug: string;
//   name: string;
//   city: string;
//   state: string;
//   type: string;
//   status:
//     | "draft"
//     | "pending"
//     | "info_requested"
//     | "approved"
//     | "rejected"
//     | "suspended"
//     | "archived";
//   verified: boolean;
//   partner?: boolean;
//   pinRecommended?: boolean;
//   admissionsOpen?: boolean;
//   image?: string;
//   feeMin?: number;
//   feeMax?: number;
//   branchName?: string;
// }
// export interface Stats {
//   users: number;
//   schools: number;
//   pendingRegistrations: number;
//   approvedSchools: number;
//   rejectedRegistrations: number;
//   suspendedRegistrations: number;
//   approvedRegistrations: number;
//   pendingSubmissions?: number;
//   pendingPhotos?: number;
//   newEnquiries?: number;
//   trend: { days: string[]; users: number[]; registrations: number[] };
//   recentUsers: AppUser[];
//   recentRegistrations: Registration[];
// }

// async function raw(
//   path: string,
//   method: string,
//   body?: unknown,
// ): Promise<Response> {
//   return fetch(`${apiBase()}${path}`, {
//     method,
//     credentials: "include",
//     headers: {
//       "X-Requested-With": "gurukul",
//       ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
//     },
//     ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
//   });
// }

// /** Calls the API. On a 401 it tries one silent refresh-token rotation, then repeats the call. */
// export async function api<T = unknown>(
//   path: string,
//   method = "GET",
//   body?: unknown,
// ): Promise<T & { meta?: Page<unknown>["meta"] }> {
//   let res = await raw(path, method, body);
//   if (
//     res.status === 401 &&
//     ![
//       "/auth/login",
//       "/auth/register",
//       "/auth/refresh",
//       "/auth/logout",
//     ].includes(path)
//   ) {
//     if ((await raw("/auth/refresh", "POST")).ok)
//       res = await raw(path, method, body);
//   }
//   const json = (await res.json().catch(() => null)) as {
//     message?: string;
//     details?: Record<string, string[]>;
//   } | null;
//   if (!res.ok)
//     throw new ApiFail(
//       res.status,
//       json?.message ?? `Request failed (${res.status})`,
//       json?.details,
//     );
//   return json as T & { meta?: Page<unknown>["meta"] };
// }

// export const getList = <T>(path: string) => api<Page<T>>(path);

"use client";

/** Browser-side API client for auth + admin pages: always same-origin "/api" (Next.js rewrites to Django), SSR falls back to BACKEND_URL. */
const RAW_DIRECT_API = (
  typeof window !== "undefined"
    ? "/api"
    : (process.env.BACKEND_URL ? `${process.env.BACKEND_URL.replace(/\/+$/, "")}/api` : "") ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://127.0.0.1:8005/api"
).replace(/\/+$/, "");

const DIRECT_API = RAW_DIRECT_API.endsWith("/api") ? RAW_DIRECT_API : `${RAW_DIRECT_API}/api`;

/** Inside /super-admin every call goes to the SAME address as the page ("/api/..."); next.config.ts forwards it to Django.
 *  That keeps the HttpOnly login cookie first-party (works on localhost and production VPS). */
const inSuperAdmin = () =>
  typeof window !== "undefined" &&
  window.location.pathname.startsWith("/super-admin");
const apiBase = () => (inSuperAdmin() ? "/api" : DIRECT_API);

export class ApiFail extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: Record<string, string[]>,
  ) {
    super(message);
  }
}

export interface Page<T> {
  data: T[];
  meta: { total: number; page: number; pages: number; limit: number };
}
export interface AppUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  city?: string;
  state?: string;
  classApplying?: string;
  lastLoginAt?: string;
  role: "parent" | "student" | "school_owner" | "admin";
  status: "active" | "suspended" | "deleted";
  ownerStatus?: "pending_verification" | "info_requested" | "approved" | "rejected" | "suspended";
  designation?: string;
  designationOther?: string;
  institutionName?: string;
  affiliationRef?: string;
  emailVerified: boolean;
  createdAt: string;
}
export interface Registration {
  id: string;
  schoolName: string;
  schoolType: string;
  schoolTypeOther?: string;
  schoolEmail: string;
  schoolPhone: string;
  ownerName: string;
  ownerEmail?: string;
  ownerPhone?: string;
  designation?: string;
  designationOther?: string;
  institutionName?: string;
  affiliationRef?: string;
  isClaim?: boolean;
  claimedSchoolId?: number;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  consentAt?: string;
  city: string;
  state: string;
  locality?: string;
  status: "pending" | "info_requested" | "approved" | "rejected" | "suspended";
  verified: boolean;
  reviewNote?: string;
  createdAt: string;
}
export interface OwnerSchool {
  id: number;
  slug: string;
  name: string;
  branchName?: string;
  isMainCampus?: boolean;
  type: string;
  city: string;
  state: string;
  area?: string;
  classes: string;
  boards?: string[];
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  description?: string;
  feeMin?: number;
  feeMax?: number;
  status:
    | "draft"
    | "pending"
    | "info_requested"
    | "approved"
    | "rejected"
    | "suspended"
    | "archived";
  applicationFee?: number;
  highlights?: string[];
  languages?: string[];
  medium?: string;
  partner?: boolean;
  pinRecommended?: boolean;
  verified?: boolean;
  logo?: string;
  image?: string;
  gallery?: string[];
  reviewNote?: string;
  gender?: string;
  hostel?: boolean;
  admissionsOpen?: boolean;
  facilities?: string[];
  founded?: number;
  hasPendingChanges?: boolean;
  pendingChanges?: Record<string, unknown>;
  pendingSubmittedAt?: string;
  pendingReviewNote?: string;
  createdAt?: string;
  updatedAt?: string;
  verification?: {
    level?: string;
    udiseCode?: string;
    emailVerifiedAt?: string;
    phoneVerifiedAt?: string;
  };
}
export interface PendingSchoolEdit {
  id: number;
  slug: string;
  name: string;
  city: string;
  state: string;
  ownerId?: string;
  ownerEmail?: string;
  ownerName?: string;
  pendingSubmittedAt?: string;
  pendingChanges: Record<string, unknown>;
  diff: Array<{
    key: string;
    field: string;
    currentValue: unknown;
    proposedValue: unknown;
  }>;
}
export interface Institution {
  name: string;
  trustName?: string;
  website?: string;
  description?: string;
  foundedYear?: number;
}
export interface WatermarkSettings {
  style?: "diagonal" | "center" | "bottom-right" | "tiled";
  text?: string;
  opacity?: number;
  size?: number;
  color?: string;
}
export interface PhotoRec {
  id: number;
  schoolId: number;
  url: string;
  originalUrl?: string;
  isWatermarked?: boolean;
  watermarkSettings?: WatermarkSettings;
  role: "logo" | "cover" | "gallery";
  category?: string;
  status: "pending" | "approved" | "rejected";
  caption?: string;
  reviewNote?: string;
  createdAt: string;
  school?: { id?: number; name: string; branchName?: string; city: string } | null;
}
export const thumb = (url: string, w = 240) =>
  `${url}${url.includes("?") ? "&" : "?"}tr=w-${w}`;
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((res, rej) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
      return rej(new Error("Choose a JPG, PNG or WebP image"));
    if (file.size > 4 * 1024 * 1024)
      return rej(new Error("Each photo must be 4 MB or smaller"));
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(new Error("Could not read the file"));
    r.readAsDataURL(file);
  });
}
export interface AdminSchool {
  id: number;
  slug: string;
  name: string;
  city: string;
  state: string;
  type: string;
  status:
    | "draft"
    | "pending"
    | "info_requested"
    | "approved"
    | "rejected"
    | "suspended"
    | "archived";
  verified: boolean;
  partner?: boolean;
  pinRecommended?: boolean;
  admissionsOpen?: boolean;
  image?: string;
  feeMin?: number;
  feeMax?: number;
  branchName?: string;
}
export interface Stats {
  users: number;
  schools: number;
  pendingRegistrations: number;
  approvedSchools: number;
  rejectedRegistrations: number;
  suspendedRegistrations: number;
  approvedRegistrations: number;
  pendingSubmissions?: number;
  pendingPhotos?: number;
  newEnquiries?: number;
  trend: { days: string[]; users: number[]; registrations: number[] };
  recentUsers: AppUser[];
  recentRegistrations: Registration[];
}
async function raw(
  path: string,
  method: string,
  body?: unknown,
): Promise<Response> {
  const cleanPath = path.startsWith('/api/') ? path.slice(4) : path.startsWith('/') ? path : `/${path}`;

  const ms =
    body instanceof FormData ? 120_000
    : cleanPath === "/auth/me" ? 6_000
    : cleanPath.includes("captcha") ? 35_000
    : 25_000;

  const portalScope =
    typeof window !== "undefined"
      ? window.location.pathname.startsWith("/super-admin")
        ? "super-admin"
        : window.location.pathname.startsWith("/owner")
        ? "owner"
        : window.location.pathname.startsWith("/account")
        ? "parent"
        : "public"
      : "public";

  const doRequest = (base: string) =>
    fetch(`${base.replace(/\/+$/, '')}${cleanPath}`, {
      method,
      credentials: "include",
      cache: "no-store",
      signal: AbortSignal.timeout(ms),
      headers: {
        "X-Requested-With": "gurukul",
        "X-Portal": portalScope,
        ...(body !== undefined && !(body instanceof FormData) ?
          { "Content-Type": "application/json" }
        : {}),
      },
      ...(body !== undefined ?
        { body: body instanceof FormData ? body : JSON.stringify(body) }
      : {}),
    });

  return await doRequest(apiBase());
}
let _refreshPromise: Promise<Response | null> | null = null;
let _lastRefreshFailedAt = 0;

function trySharedRefresh(): Promise<Response | null> {
  if (typeof window !== "undefined" && Date.now() - _lastRefreshFailedAt < 15_000) {
    return Promise.resolve(null);
  }
  if (_refreshPromise) return _refreshPromise;
  _refreshPromise = raw("/auth/refresh", "POST")
    .then((r) => {
      if (!r || !r.ok) _lastRefreshFailedAt = Date.now();
      else _lastRefreshFailedAt = 0;
      return r;
    })
    .catch(() => {
      _lastRefreshFailedAt = Date.now();
      return null;
    })
    .finally(() => {
      _refreshPromise = null;
    });
  return _refreshPromise;
}

/** Calls the API. On a 401 it tries one shared refresh-token rotation, then repeats the call. */
export async function api<T = unknown>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T & { meta?: Page<unknown>["meta"] }> {
  if (path.startsWith("/auth/login") || path.startsWith("/auth/register") || path.startsWith("/auth/otp")) {
    _lastRefreshFailedAt = 0;
  }
  let res = await raw(path, method, body);

  // If unauthorized, first attempt ONE shared silent refresh for existing sessions
  if (
    res.status === 401 &&
    ![
      "/auth/login",
      "/auth/register",
      "/auth/refresh",
      "/auth/logout",
    ].includes(path)
  ) {
    const refreshRes = await trySharedRefresh();
    if (refreshRes && refreshRes.ok) {
      res = await raw(path, method, body);
    }
  }

  // If still 401 after refresh attempt, handle super admin expiration
  if (res.status === 401 && inSuperAdmin() && !path.startsWith("/super-admin/login") && path !== "/auth/me" && path !== "/notifications") {
    // Session ended (inactivity, signed out elsewhere, password changed): back to the secure sign-in page.
    if (typeof window !== "undefined" && window.location.pathname !== "/super-admin/login") {
      window.location.replace("/super-admin/login?expired=1");
    }
    throw new ApiFail(401, "Your session ended. Please sign in again.");
  }

  const json = (await res.json().catch(() => null)) as {
    message?: string;
    details?: Record<string, string[]>;
  } | null;
  if (res.status === 401) {
    if (path === "/auth/me") {
      return { data: null } as unknown as T & { meta?: Page<unknown>["meta"] };
    }
    if (path === "/notifications") {
      return { data: [], unread: 0 } as unknown as T & { meta?: Page<unknown>["meta"] };
    }
  }
  if (!res.ok)
    throw new ApiFail(
      res.status,
      json?.message ?? `Request failed (${res.status})`,
      json?.details,
    );
  return json as T & { meta?: Page<unknown>["meta"] };
}

export const getList = <T>(path: string) => api<Page<T>>(path);

export interface DailyMetrics {
  totalUsers: number;
  parents: number;
  schoolOwners: number;
  admins: number;
  newSchools: number;
  newRegistrations: number;
  approvedRegistrations: number;
  rejectedRegistrations: number;
  pendingRegistrations: number;
  approvedPhotos: number;
  enquiries: number;
  logins: number;
  auditEvents: number;
  recordsCreated: number;
  recordsUpdated: number;
  recordsDeleted: number;
  otherActions: number;
}

export interface DailyActivityItem {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  meta: Record<string, unknown> | null;
  ip: string | null;
  createdAt: string;
  actor: { id: string; email: string; name: string } | null;
}

export interface DailyStats {
  selectedDate: string;
  isToday: boolean;
  metrics: DailyMetrics;
  roleBreakdown: Array<{ role: string; count: number; color: string }>;
  decisionBreakdown: Array<{ label: string; count: number; color: string }>;
  hourlyDistribution: number[];
  trend: {
    days: string[];
    users: number[];
    registrations: number[];
    enquiries: number[];
  };
  activities: DailyActivityItem[];
}

export interface UserPreferences {
  theme: string;
  accent: string;
}

/**
 * Removes a school's cover image, logo, a specific gallery URL, or all photos/images.
 * Works across both the local Django backend and remote deployments by cleaning Photo rows,
 * calling the dedicated /image endpoint, patching the School fields, and clearing local media cache.
 */
export async function removeSchoolImages(
  schoolId: number | string,
  target: "image" | "logo" | "gallery" | "all" = "image",
  url?: string,
): Promise<void> {
  const id = Number(schoolId);
  // 1. Try dedicated endpoint on backend
  await api(`/admin/schools/${id}/image`, "DELETE", { target, ...(url ? { url } : {}) }).catch(() => null);

  // 2. Fetch and delete matching Photo rows so sync_school_images / profile endpoints never resurrect deleted images
  try {
    const res = await api<{ data: PhotoRec[] }>(`/admin/schools/${id}/photos`);
    const photos = res?.data ?? [];
    for (const p of photos) {
      const matchesTarget =
        target === "all" ||
        (target === "logo" && (p.role === "logo" || (url && p.url === url))) ||
        (target === "image" && (p.role === "cover" || (url && (p.url === url || p.originalUrl === url)))) ||
        (target === "gallery" && url && (p.url === url || p.originalUrl === url));
      if (matchesTarget) {
        await api(`/admin/photos/${p.id}`, "DELETE").catch(() => null);
      }
    }
  } catch {
    // ignore if photos list fails
  }

  // 3. Patch School scalar/array fields directly to guarantee removal on all backend versions
  const patchBody: Record<string, unknown> =
    target === "all"
      ? { image: "", logo: "", gallery: [] }
      : target === "logo"
        ? { logo: "" }
        : target === "image"
          ? { image: "" }
          : {};

  if (Object.keys(patchBody).length > 0) {
    await api(`/admin/schools/${id}`, "PUT", patchBody).catch(() => null);
  }

  // 4. Clean local storage media override if present
  if (typeof window !== "undefined") {
    try {
      if (target === "all") {
        localStorage.removeItem(`school_media_${id}`);
      } else {
        const rawMedia = localStorage.getItem(`school_media_${id}`);
        if (rawMedia && url) {
          const parsed = JSON.parse(rawMedia);
          if (Array.isArray(parsed.photos)) {
            parsed.photos = parsed.photos.filter((item: { url?: string }) => item.url !== url);
            localStorage.setItem(`school_media_${id}`, JSON.stringify(parsed));
          }
        }
      }
    } catch {
      // ignore storage errors
    }
  }
}



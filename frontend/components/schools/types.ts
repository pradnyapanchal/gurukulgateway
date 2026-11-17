// export type ListedType = 'Day School' | 'Boarding School' | 'Play School'
// export type ListedGender = 'Co-ed' | 'Boys' | 'Girls'

// /** One school in the search results. Loaded from the backend API (see lib/api.ts). */
// export interface ListedSchool {
//   readonly id: number
//   /** URL-friendly id from the backend (used when a record has no numeric id). */
//   readonly slug?: string
//   readonly name: string
//   /** Letters shown in the logo box when there is no logo image. */
//   readonly initials: string
//   readonly city: string
//   readonly state: string
//   readonly area: string
//   readonly type: ListedType
//   readonly boards: readonly string[]
//   /** Shown on the card, e.g. "3 - 12". */
//   readonly classes: string
//   readonly classLevels: readonly string[]
//   readonly gender: ListedGender
//   readonly session: string
//   readonly description: string
//   readonly hostel: boolean
//   readonly rating: number
//   /** Number of reviews behind the rating (sent by the backend). */
//   readonly reviews?: number
//   /** Yearly fee range in rupees, used for the fee filters. */
//   readonly feeMin: number
//   readonly feeMax: number
//   /** Fee text shown on the card. */
//   readonly feeLabel: string
//   readonly admissionsOpen: boolean
//   readonly international: boolean
//   readonly partner: boolean
//   /** Admin pin: shown first in the Recommended section. */
//   readonly pinRecommended?: boolean
//   readonly categories: readonly string[]
//   readonly facilities: readonly string[]
//   /** Optional photo in /public/schools/. A gradient shows until the file exists. */
//   readonly image?: string

//   /** Extra profile data (all optional; the profile page falls back to sensible defaults). */
//   readonly views?: number
//   readonly parentRating?: number
//   readonly address?: string
//   readonly lat?: number
//   readonly lng?: number
//   readonly founded?: number
//   readonly highlights?: readonly string[]
//   /** Real photo URLs (campus, classrooms, labs...). */
//   readonly gallery?: readonly string[]
//   readonly videos?: readonly { readonly title: string; readonly youtubeId?: string }[]
//   /** Rows typed in the admin "Add school" form: one per class and session (admissions, fee structure, age criteria). */
//   readonly classFees?: readonly { readonly session: string; readonly cls: string; readonly applyBy: string; readonly open: boolean; readonly annualFee: number; readonly monthlyFee: number; readonly minAge: string; readonly ageAsOn: string }[]
//   /** Academic resources typed in the admin form. */
//   readonly resources?: readonly { readonly title: string; readonly description: string; readonly url: string }[]
//   readonly alumni?: readonly { readonly name: string; readonly batch?: string; readonly rank?: string; readonly wentTo: string; readonly photo?: string }[]
//   readonly studentTeacherRatio?: string
//   readonly campusSize?: string
//   readonly boardingType?: string
//   readonly medium?: string
//   readonly academicSession?: string
//   readonly languages?: readonly string[]
//   readonly applicationFee?: number
//   readonly email?: string
//   readonly website?: string
//   readonly phone?: string
//   readonly awards?: readonly string[]
//   readonly ratingParameters?: Readonly<Record<string, number>>
//   readonly results?: readonly { readonly year: number; readonly board: string; readonly level: string; readonly passPercent: number; readonly distinction?: number; readonly topScore?: string }[]
// }

export type ListedType = "Day School" | "Boarding School" | "Play School";
export type ListedGender = "Co-ed" | "Boys" | "Girls";

/** One school in the search results. Loaded from the backend API (see lib/api.ts). */
export interface ListedSchool {
  readonly id: number;
  /** URL-friendly id from the backend (used when a record has no numeric id). */
  readonly slug?: string;
  readonly name: string;
  /** Letters shown in the logo box when there is no logo image. */
  readonly initials: string;
  readonly city: string;
  readonly state: string;
  readonly area: string;
  readonly type: ListedType;
  readonly boards: readonly string[];
  /** Shown on the card, e.g. "3 - 12". */
  readonly classes: string;
  readonly classLevels: readonly string[];
  readonly gender: ListedGender;
  readonly session: string;
  readonly description: string;
  readonly hostel: boolean;
  readonly rating: number;
  /** Number of reviews behind the rating (sent by the backend). */
  readonly reviews?: number;
  /** Yearly fee range in rupees, used for the fee filters. */
  readonly feeMin: number;
  readonly feeMax: number;
  /** Fee text shown on the card. */
  readonly feeLabel: string;
  readonly admissionsOpen: boolean;
  readonly international: boolean;
  readonly partner: boolean;
  /** Admin pin: shown first in the Recommended section. */
  readonly pinRecommended?: boolean;
  readonly categories: readonly string[];
  readonly facilities: readonly string[];
  /** Optional photo in /public/schools/. A gradient shows until the file exists. */
  readonly image?: string;
  /** School logo URL (from Cloudinary / CloudFront / uploads). */
  readonly logo?: string;
  readonly verified?: boolean;
  readonly ownerId?: number | null;

  /** Extra profile data (all optional; the profile page falls back to sensible defaults). */
  readonly views?: number;
  readonly parentRating?: number;
  readonly address?: string;
  readonly lat?: number;
  readonly lng?: number;
  readonly founded?: number;
  readonly highlights?: readonly string[];
  /** Real photo URLs (campus, classrooms, labs...). */
  readonly gallery?: readonly string[];
  readonly videos?: readonly {
    readonly title: string;
    readonly youtubeId?: string;
  }[];
  /** Rows typed in the admin "Add school" form: one per class and session (admissions, fee structure, age criteria). */
  readonly classFees?: readonly {
    readonly session: string;
    readonly cls: string;
    readonly applyBy: string;
    readonly open: boolean;
    readonly annualFee: number;
    readonly monthlyFee: number;
    readonly minAge: string;
    readonly ageAsOn: string;
    readonly oneTimeFee?: number;
    readonly firstYearTotal?: number;
  }[];
  /** Academic resources typed in the admin form. */
  readonly resources?: readonly {
    readonly title: string;
    readonly description: string;
    readonly url: string;
  }[];
  readonly alumni?: readonly {
    readonly name: string;
    readonly batch?: string;
    readonly rank?: string;
    readonly wentTo: string;
    readonly photo?: string;
  }[];
  readonly studentTeacherRatio?: string;
  /** Imported / admin-typed profile details. */
  readonly locality?: string;
  readonly pincode?: string;
  readonly affiliationNo?: string;
  readonly schoolTiming?: string;
  readonly studentCount?: number;
  readonly teacherCount?: number;
  readonly about?: string;
  /** Admin-written note under the Fee Structure table. {session} is replaced by the chosen session. Empty = standard message. */
  readonly feesNote?: string;
  readonly social?: Readonly<Record<string, string>>;
  readonly campusSize?: string;
  readonly boardingType?: string;
  readonly medium?: string;
  readonly academicSession?: string;
  readonly languages?: readonly string[];
  readonly applicationFee?: number;
  readonly email?: string;
  readonly website?: string;
  readonly phone?: string;
  readonly awards?: readonly string[];
  readonly ratingParameters?: Readonly<Record<string, number>>;
  readonly results?: readonly {
    readonly year: number;
    readonly board: string;
    readonly level: string;
    readonly passPercent: number;
    readonly distinction?: number;
    readonly topScore?: string;
  }[];
}

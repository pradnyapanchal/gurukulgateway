export type SchoolType = 'Boarding School' | 'Day School' | 'Play School'
export type TypeFilter = SchoolType
export type SchoolTypeFilter = SchoolType

export type FeeBand = 'Below ₹1 Lakh' | '₹1 – 3 Lakhs' | '₹3 – 5 Lakhs' | '₹5 – 8 Lakhs' | 'Above ₹8 Lakhs'
export type Gender = 'Only Boys' | 'Only Girls' | 'Co-ed'
export type Category = 'International curriculum' | 'Budget friendly' | 'Premium'

export interface CountOption<T extends string> {
  readonly label: T
  readonly count: number
}

export interface Article {
  readonly id: number | string
  /** Set for city-specific stories. */
  readonly city?: string | undefined
  readonly tag: string
  readonly tone: 'blue' | 'green'
  readonly title: string
  readonly excerpt: string
  readonly href: string
  readonly image?: string | undefined
  readonly fallbackColor: string
  readonly schoolType?: SchoolType | undefined
  readonly isPopular?: boolean | undefined
  readonly views?: number | undefined
  readonly slug?: string | undefined
  readonly author?: { readonly name: string; readonly role: string; readonly photo?: string } | undefined
  readonly date?: string | undefined
  readonly readTime?: string | undefined
  readonly content?: string | undefined
  readonly sections?: ReadonlyArray<{ readonly title: string; readonly body: string }> | undefined
  readonly relatedSchoolSlugs?: readonly string[] | undefined
  readonly icon?: string | undefined
  readonly badgeTitle?: string | undefined
}

export interface FaqItem {
  readonly question: string
  readonly answer: string
}

export interface NavLink {
  readonly label: string
  readonly href: string
  /** Short line shown under the label in dropdown menus. */
  readonly description?: string
}

export interface ParentStory {
  readonly id: number
  readonly parentName: string
  readonly city: string
  readonly school: string
  readonly quote: string
  readonly duration: string
  /** Thumbnail gradient colours. */
  readonly from: string
  readonly to: string
  /** 11-character YouTube id. Leave undefined and the card shows "Video coming soon". */
  readonly youtubeId?: string | undefined
  readonly schoolType?: SchoolType | undefined
  readonly rating?: number | undefined
}

export interface NavItemData extends NavLink {
  readonly menu?: readonly NavLink[]
}

export interface Board {
  readonly name: string
  readonly count: number
}

export interface School {
  readonly id: number
  readonly name: string
  readonly place: string
  readonly badge: string
  readonly type: SchoolType
  readonly classes: string
  readonly board: string
  readonly rating: string
  readonly reviews?: number
  readonly logo?: string
  readonly image?: string
  readonly fallbackColor?: string
  readonly fee?: FeeBand | undefined
  /** "Annual fee" for boarding schools, "Monthly fee" for day and play schools. */
  readonly feeLabel?: string
  readonly feeText?: string
  readonly views?: string
  readonly parentRating?: number
  readonly highlight?: string
  readonly gender?: Gender
  readonly categories?: readonly Category[]
}

export interface VideoItem {
  readonly name: string
  readonly place: string
  readonly big?: boolean | undefined
  readonly mark?: string | undefined
  readonly image?: string | undefined
  readonly fallbackColor?: string | undefined
  /** 11-character YouTube id. Leave undefined for MP4/uploaded videos. */
  readonly youtubeId?: string | undefined
  readonly videoUrl?: string | undefined
  readonly videoFormat?: 'mp4' | 'youtube' | 'video' | undefined
  readonly category?: string | undefined
  readonly schoolType?: SchoolType | undefined
  readonly views?: number | undefined
  readonly isPopular?: boolean | undefined
  readonly slug?: string | undefined
  readonly duration?: string | undefined
  readonly videoType?: 'Campus Tour' | 'Student Story' | 'Principal Explainer' | 'Hostel Walkthrough' | string | undefined
  readonly description?: string | undefined
  readonly keyPoints?: readonly string[] | undefined
}

export interface PressItem {
  readonly tag: string
  readonly outlet: string
  readonly text: string
  readonly url: string
}

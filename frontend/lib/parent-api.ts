import { api } from './admin-api'

export interface Child {
  id: string
  name: string
  dob?: string | null | undefined
  gender?: string | undefined
  classApplying: string
  board?: string | undefined
  typePreference?: string | undefined
  budget?: string | undefined
  createdAt?: string | undefined
}

export interface BasketItem {
  id: string
  schoolId: number
  schoolName: string
  city: string
  state: string
  schoolType: string
  board: string
  gender: string
  logo?: string | undefined
  childId?: string | null | undefined
  childName?: string | null | undefined
  isEligible: boolean
  eligibilityReasons: string[]
  addedAt: string
}

export interface ParentApplication {
  id: string
  reference?: string | undefined
  slug?: string | undefined
  batchId: string
  schoolId: number
  schoolName: string
  city: string
  state: string
  studentName: string
  classApplying: string
  session: string
  status: string
  step: number
  reviewNote?: string | undefined
  feeAmount?: number | undefined
  paymentStatus?: string | undefined
  offerStatus?: string | undefined
  testStatus?: string | undefined
  testSlot?: string | null | undefined
  createdAt: string
}

export interface OfferItem {
  admissionId: string
  reference?: string | undefined
  schoolId: number
  schoolName: string
  city: string
  studentName: string
  classApplying: string
  offerStatus: 'offer_received' | 'offer_accepted' | 'offer_declined' | 'offer_expired' | 'waitlisted'
  offerNote: string
  feeInfo: string
  joiningDate: string
  acceptByDate: string
  timeExtended: boolean
  isExpired: boolean
}

export interface ParentEnquiry {
  id: string
  schoolId: number
  schoolSlug?: string | undefined
  schoolName: string
  city: string
  state?: string | undefined
  board?: string | undefined
  parentName: string
  email?: string | undefined
  phone: string
  classApplying?: string | undefined
  message: string
  status: string
  statusLabel?: string | undefined
  leadStage?: string | undefined
  leadStageDisplay?: string | undefined
  events?: Array<{
    id: string
    type: string
    author: string
    message: string
    createdAt: string
  }> | undefined
  responseNote?: string | undefined
  followUpMessage?: string | undefined
  createdAt: string
}

export interface CampusVisitItem {
  id: string
  schoolId: number
  schoolName: string
  city: string
  studentName: string
  visitDate: string
  visitTime: string
  status: 'requested' | 'confirmed' | 'rescheduled' | 'cancelled' | 'completed'
  notes?: string | undefined
  createdAt: string
}

export interface TestItem {
  admissionId: string
  schoolId: number
  schoolName: string
  studentName: string
  classApplying: string
  slot: string
  status: 'proposed' | 'confirmed' | 'reschedule_requested'
  instructions: string
}

export interface CounsellingRequestItem {
  id: string
  studentName: string
  phone?: string | undefined
  classApplying: string
  preferredLocation: string
  budget: string
  status: string
  counsellorName: string
  sessionTime?: string | null | undefined
  notes?: string | undefined
  createdAt?: string | undefined
  recommendedSchools?: Array<{
    id: number
    slug?: string | undefined
    name: string
    city: string
    state: string
    board: string
    schoolType: string
  }> | undefined
}

export interface CounsellingData {
  hasRequest: boolean
  count?: number | undefined
  requests?: CounsellingRequestItem[] | undefined
  request?: {
    id: string
    studentName: string
    classApplying: string
    preferredLocation: string
    budget: string
    status: string
    counsellorName: string
    sessionTime?: string | null | undefined
    notes: string
    recommendedSchools: Array<{
      id: number
      name: string
      city: string
      state: string
      board: string
      schoolType: string
    }>
  } | undefined
}

export interface SavedSchoolItem {
  id: string
  schoolId: number
  schoolName: string
  schoolSlug?: string | undefined
  slug?: string | undefined
  city: string
  state: string
  board: string
  shortlistName: string
  notes: string
  alertFee: boolean
  alertAdmission: boolean
  createdAt: string
}

export interface ImportantDateItem {
  id: string
  schoolId: number | null
  schoolName: string
  schoolSlug: string
  city: string
  state: string
  board: string
  boards: string[]
  schoolType: string
  category: string
  categoryLabel: string
  title: string
  dateLabel: string
  isoDate: string | null
  status: 'urgent' | 'upcoming' | 'open' | 'past'
  classRange: string
  description: string
  isSaved: boolean
  isPersonal: boolean
}

export interface ImportantDatesResponse {
  total: number
  totalAll: number
  dates: ImportantDateItem[]
  categories: Array<{ key: string; label: string; count: number }>
  schools: Array<{ id: number; name: string; slug: string; city: string; state: string; board: string; isSaved: boolean }>
  boards: string[]
  cities: string[]
}

export interface StudentProfilePreferences {
  currentSchool: string
  currentClass: string
  currentBoard: string
  academicScore: string
  preferredClass: string
  preferredBoard: string
  preferredLocation: string
  admissionRequirements: string
  commEmail: boolean
  commSms: boolean
  commWhatsapp: boolean
}

export interface ParentOverviewData {
  counts: {
    applications: number
    enquiries: number
    counselling?: number | undefined
    offers: number
    saved: number
    basket: number
    unreadNotifications?: number | undefined
  }
  recentEnquiries?: Array<{
    id: string
    schoolId: number
    schoolSlug: string
    schoolName: string
    city: string
    classApplying: string
    status: string
    responseNote: string
    createdAt: string
  }> | undefined
  recentNotifications?: Array<{
    id: string
    type: string
    title: string
    body: string
    link: string
    read: boolean
    createdAt: string
  }> | undefined
  activeChild?: {
    id?: string | undefined
    name: string
    classApplying: string
  } | null | undefined
  upcomingVisit?: {
    schoolName: string
    date: string
    time: string
    status: string
  } | null | undefined
  upcomingTest?: {
    schoolName: string
    slot: string
    status: string
  } | null | undefined
  continueAction?: {
    title: string
    status: string
    link: string
  } | null | undefined
  recommendedSchools: Array<{
    id: number
    slug: string
    name: string
    city: string
    state: string
    board: string
    rating: number
    schoolType: string
  }>
}

export const parentApi = {
  // Overview
  getOverview: () => api<{ data: ParentOverviewData }>('/parent/overview'),

  // Children
  getChildren: () => api<{ data: { activeChildId: string | null; children: Child[] } }>('/parent/children'),
  createChild: (body: Partial<Child>) => api<{ data: { child: Child } }>('/parent/children', 'POST', body),
  updateChild: (id: string, body: Partial<Child>) => api<{ data: { success: boolean; child: Child } }>(`/parent/children/${id}`, 'PUT', body),
  deleteChild: (id: string) => api<{ data: { success: boolean } }>(`/parent/children/${id}`, 'DELETE'),
  setActiveChild: (childId: string) => api<{ data: { activeChildId: string; name: string } }>('/parent/active-child', 'POST', { childId }),

  // Basket
  getBasket: (childId?: string | undefined) => api<{ data: { count: number; items: BasketItem[]; maxBatchLimit: number } }>(`/parent/basket${childId ? `?child_id=${childId}` : ''}`),
  addToBasket: (schoolId: number, childId?: string | undefined) => api<{ data: { success: boolean; basketId: string } }>('/parent/basket', 'POST', { schoolId, childId }),
  removeFromBasket: (id: string) => api<{ data: { success: boolean } }>(`/parent/basket/${id}`, 'DELETE'),
  clearBasket: (childId?: string | undefined) => api<{ data: { success: boolean } }>(`/parent/basket/clear${childId ? `?child_id=${childId}` : ''}`, 'POST'),

  // Batch Applications
  submitBatch: (body: {
    schoolIds: number[]
    childId?: string | undefined
    studentName: string
    classApplying: string
    guardianName: string
    email?: string | undefined
    phone?: string | undefined
    session?: string | undefined
    dob?: string | undefined
    gender?: string | undefined
    address?: string | undefined
    message?: string | undefined
    relation?: string | undefined
  }) => api<{ data: { batchId: string; count: number; applications: Array<{ id: string; reference: string; schoolId: number; schoolName: string }>; skippedDuplicates: string[] } }>('/parent/applications/batch', 'POST', body),

  getApplications: (childId?: string | undefined) => api<{ data: { count: number; applications: ParentApplication[] } }>(`/parent/applications${childId ? `?child_id=${childId}` : ''}`),
  withdrawApplication: (id: string) => api<{ data: { success: boolean; message: string } }>(`/parent/applications/${id}/withdraw`, 'POST'),

  // Offers
  getOffers: (childId?: string | undefined) => api<{ data: { count: number; offers: OfferItem[] } }>(`/parent/offers${childId ? `?child_id=${childId}` : ''}`),
  decideOffer: (id: string, action: 'accept' | 'decline' | 'request_time', withdrawOthers = false) => api<{ data: { success: boolean; status?: string | undefined; newAcceptBy?: string | undefined } }>(`/parent/offers/${id}/decide`, 'POST', { action, withdrawOthers }),

  // Enquiries
  getEnquiries: () => api<{ data: { count: number; enquiries: ParentEnquiry[] } }>('/parent/enquiries'),
  submitEnquiry: (body: {
    schoolId: number | string
    studentName?: string | undefined
    parentName?: string | undefined
    phone?: string | undefined
    classApplying?: string | undefined
    board?: string | undefined
    boardingType?: string | undefined
    preferredLocation?: string | undefined
    message?: string | undefined
  }) => api<{ data: { success: boolean; enquiryId: string; leadId?: string; schoolId: number; schoolSlug: string; schoolName: string; message: string } }>('/parent/enquiries', 'POST', body),
  sendFollowUp: (id: string, message: string) => api<{ data: { success: boolean; message: string } }>(`/parent/enquiries/${id}/follow-up`, 'POST', { message }),

  // Important Dates across ALL schools (segregated & filterable)
  getImportantDates: (params?: {
    school?: string
    category?: string
    city?: string
    board?: string
    status?: string
    savedOnly?: boolean
    q?: string
  }) => {
    const qs = new URLSearchParams()
    if (params?.school) qs.set('school', params.school)
    if (params?.category && params.category !== 'all') qs.set('category', params.category)
    if (params?.city && params.city !== 'all') qs.set('city', params.city)
    if (params?.board && params.board !== 'all') qs.set('board', params.board)
    if (params?.status && params.status !== 'all') qs.set('status', params.status)
    if (params?.savedOnly) qs.set('savedOnly', '1')
    if (params?.q) qs.set('q', params.q)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return api<{ data: ImportantDatesResponse }>(`/schools/important-dates${suffix}`)
  },

  // Visits
  getVisits: () => api<{ data: { count: number; visits: CampusVisitItem[] } }>('/parent/visits'),
  bookVisit: (body: { schoolId: number; studentName: string; visitDate: string; visitTime?: string | undefined; notes?: string | undefined }) => api<{ data: { success: boolean; visitId: string } }>('/parent/visits', 'POST', body),
  decideVisit: (id: string, action: 'reschedule' | 'cancel', visitDate?: string | undefined, visitTime?: string | undefined, reason?: string | undefined) => api<{ data: { success: boolean; status: string } }>(`/parent/visits/${id}`, 'PUT', { action, visitDate, visitTime, reason }),

  // Tests
  getTests: () => api<{ data: { count: number; tests: TestItem[] } }>('/parent/tests'),
  decideTest: (id: string, action: 'confirm' | 'reschedule') => api<{ data: { success: boolean; status: string } }>(`/parent/tests/${id}/decide`, 'POST', { action }),

  // Counselling
  getCounselling: () => api<{ data: CounsellingData }>('/parent/counselling'),
  requestCounselling: (body: { studentName?: string | undefined; phone: string; classApplying?: string | undefined; preferredLocation?: string | undefined; budget?: string | undefined; board?: string | undefined; notes?: string | undefined }) => api<{ data: { success: boolean; requestId: string; leadId?: string; message?: string } }>('/parent/counselling', 'POST', body),
  applyAllRecommended: () => api<{ data: { success: boolean; added: number; message: string } }>('/parent/counselling/apply-recommended', 'POST'),

  // Saved & Compare
  getSaved: () => api<{ data: { count: number; saved: SavedSchoolItem[] } }>('/parent/saved'),
  saveSchool: (schoolId: number, shortlistName?: string | undefined, notes?: string | undefined) => api<{ data: { success: boolean; savedId: string } }>('/parent/saved', 'POST', { schoolId, shortlistName, notes }),
  removeSaved: (id: string) => api<{ data: { success: boolean } }>(`/parent/saved/${id}`, 'DELETE'),
  updateSaved: (id: string, body: { notes?: string | undefined; shortlistName?: string | undefined; alertFee?: boolean | undefined; alertAdmission?: boolean | undefined }) => api<{ data: { success: boolean } }>(`/parent/saved/${id}`, 'PATCH', body),

  // Reviews
  getReviews: () => api<{ data: { count: number; reviews: Array<{ id: string; schoolId: number; schoolName: string; rating: number; title: string; body: string; status: string; rejectReason: string; createdAt: string }> } }>('/parent/reviews'),
  submitReview: (body: { schoolId: number; rating: number; title?: string; text: string }) => api<{ data: any }>('/parent/reviews', 'POST', body),

  // Profile & Privacy
  getProfile: () => api<{ data: { user: { id: string; firstName: string; lastName: string; email: string; phone?: string | undefined; city?: string | undefined; state?: string | undefined; role: string; classApplying?: string | undefined; parentEmail?: string | undefined; emailVerified?: boolean; phoneVerified?: boolean; consentTerms: boolean; consentContact: boolean; consentEmailUpdates: boolean; createdAt: string; preferences?: StudentProfilePreferences }; preferences?: StudentProfilePreferences; sessionsCount: number } }>('/parent/profile'),
  updateProfile: (body: {
    firstName?: string | undefined
    lastName?: string | undefined
    phone?: string | undefined
    city?: string | undefined
    state?: string | undefined
    role?: 'parent' | 'student' | undefined
    parentEmail?: string | undefined
    password?: string | undefined
    consentEmailUpdates?: boolean | undefined
    consentContact?: boolean | undefined
    currentSchool?: string | undefined
    currentClass?: string | undefined
    currentBoard?: string | undefined
    academicScore?: string | undefined
    preferredClass?: string | undefined
    preferredBoard?: string | undefined
    preferredLocation?: string | undefined
    admissionRequirements?: string | undefined
    commEmail?: boolean | undefined
    commSms?: boolean | undefined
    commWhatsapp?: boolean | undefined
  }) => api<{ data: { success: boolean } }>('/parent/profile', 'PUT', body),

  // Auth OTP
  sendOtp: (email: string) => api<{ success: boolean; message: string; data: { email: string; expiresInSeconds: number; resendAfterSeconds: number } }>('/auth/otp/send', 'POST', { email }),
  loginWithOtp: (email: string, code: string) => api<{ success: boolean; data: { id: string; email: string; firstName: string; lastName: string; role: string } }>('/auth/otp/login', 'POST', { email, code }),
  guestEnquiry: (body: { name: string; email: string; code: string; phone: string; schoolId: number; classApplying?: string | undefined; message?: string | undefined }) => api<{ success: boolean; data: { enquiryId: string; user: { id: string; email: string } } }>('/auth/guest-enquiry', 'POST', body),
}

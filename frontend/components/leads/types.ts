export interface LeadItem {
  id: string
  schoolId: number
  schoolName: string
  schoolCity: string
  source: 'enquiry' | 'application' | 'visit' | 'callback' | 'counselling' | 'manual'
  parentName: string
  phone: string
  email: string
  childName: string
  classApplying: string
  session: string
  message: string
  stage: 'new' | 'contacted' | 'visit_planned' | 'applied' | 'admitted' | 'lost'
  stageLabel: string
  stageDisplay?: string
  parentLabel?: string
  lostReason?: string | null
  assignedTo?: string | null
  followUpAt?: string | null
  followUpDate?: string | null
  firstResponseMinutes?: number | null
  lastActivityAt: string
  createdAt: string
  noReply48h: boolean
  isFollowUpOverdue?: boolean
  isFollowUpToday?: boolean
  isOverdue?: boolean
  isDueToday?: boolean
  country?: string
  city?: string
  state?: string
  schoolState?: string
  studentName?: string
  boardingType?: string
  isMasked?: boolean
  contactLocked?: boolean
  lockReason?: string
  preferredBoard?: string
  planTier?: 'free' | 'paid'
  upgradeRequired?: boolean
  isClaimed?: boolean
  claimed?: boolean
  claimStatus?: string
}

export interface LeadEventItem {
  id: string
  eventType: 'created' | 'stage_changed' | 'note_added' | 'followup_set' | 'assigned' | 'replied' | 'merged'
  summary: string
  metadata: Record<string, unknown>
  authorName: string
  createdAt: string
}

export interface LeadTemplateItem {
  id: string
  name: string
  channel: 'email' | 'whatsapp' | 'sms'
  subject: string
  body: string
  isSystem: boolean
  isOwnerCustom: boolean
}

export interface LeadReportsData {
  totalLeads: number
  unreplied48hCount: number
  overdueFollowupsCount: number
  avgFirstResponseMinutes: number | null
  medianFirstResponseMinutes: number | null
  repliedWithin24hPercent: number
  funnel: Record<string, number>
  bySource: Record<string, number>
  byCity: Record<string, number>
  slowSchools: Array<{
    schoolId: number
    schoolName: string
    city: string
    unrepliedCount: number
    oldestUnrepliedHours: number
  }>
}

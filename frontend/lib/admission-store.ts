export interface AdmissionDateRecord {
  id: string
  schoolName: string
  city: string
  state: string
  board: string
  opensAt: string
  deadline: string
  testDate?: string
  sessionStarts: string
  status: 'open' | 'closing' | 'closed'
  sourceType: 'school' | 'manual'
  note?: string
}

export const DEFAULT_ADMISSION_RECORDS: AdmissionDateRecord[] = [
  {
    id: 'rec-01',
    schoolName: 'The Doon School',
    city: 'Dehradun',
    state: 'Uttarakhand',
    board: 'IB, ICSE',
    opensAt: '01 Aug 2026',
    deadline: '30 Nov 2026',
    testDate: '15 Dec 2026',
    sessionStarts: 'April 2027',
    status: 'open',
    sourceType: 'school',
    note: 'Entrance aptitude assessment conducted across major Indian metropolitan centers.',
  },
  {
    id: 'rec-02',
    schoolName: 'Bishop Cotton School',
    city: 'Shimla',
    state: 'Himachal Pradesh',
    board: 'ICSE',
    opensAt: '15 Sep 2026',
    deadline: '20 Dec 2026',
    testDate: '10 Jan 2027',
    sessionStarts: 'March 2027',
    status: 'open',
    sourceType: 'manual',
    note: 'Written entrance test followed by personal interview with the Headmaster.',
  },
  {
    id: 'rec-03',
    schoolName: 'Mayo College',
    city: 'Ajmer',
    state: 'Rajasthan',
    board: 'CBSE',
    opensAt: '01 Oct 2026',
    deadline: '15 Dec 2026',
    testDate: 'Rolling / Interaction',
    sessionStarts: 'April 2027',
    status: 'open',
    sourceType: 'school',
  },
  {
    id: 'rec-04',
    schoolName: 'Good Shepherd International School',
    city: 'Ooty',
    state: 'Tamil Nadu',
    board: 'IB, Cambridge, ICSE',
    opensAt: '01 Aug 2026',
    deadline: '31 Jan 2027',
    testDate: 'Rolling Assessments',
    sessionStarts: 'July 2027',
    status: 'open',
    sourceType: 'school',
  },
  {
    id: 'rec-05',
    schoolName: 'Woodstock School',
    city: 'Mussoorie',
    state: 'Uttarakhand',
    board: 'International Baccalaureate',
    opensAt: '01 Jul 2026',
    deadline: '15 Nov 2026',
    testDate: 'Online Aptitude & Interview',
    sessionStarts: 'July 2027',
    status: 'closing',
    sourceType: 'manual',
    note: 'Early applications recommended for residential dorm space allotment.',
  },
]

const STORAGE_KEY = 'gg_admission_dates_v1'

export function getStoredAdmissionRecords(): AdmissionDateRecord[] {
  if (typeof window === 'undefined') return DEFAULT_ADMISSION_RECORDS
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {}
  return DEFAULT_ADMISSION_RECORDS
}

export function saveStoredAdmissionRecords(records: AdmissionDateRecord[]) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
  } catch {}
}

'use client'

import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { useOwner } from '@/components/owner/OwnerContext'
import { api } from '@/lib/admin-api'
import { submitOwnerEdit } from '@/lib/approvals'
import AccountSecurityCard from '@/components/shared/AccountSecurityCard'

type TabKey = 'basic' | 'campus' | 'leadership' | 'fees' | 'facilities' | 'faqs' | 'dates'

export interface ClassFeeRow {
  className: string
  session: string
  annualFee: number
  monthlyFee: number
  oneTimeFee: number
  applyBy: string
  open: boolean
  minAge?: string | undefined
}

export const DEFAULT_CLASS_FEES: ClassFeeRow[] = [
  { className: 'Class 3', session: '2027-2028', annualFee: 225000, monthlyFee: 18750, oneTimeFee: 15000, applyBy: '30 Nov 2026', open: true, minAge: '8 years' },
  { className: 'Class 4', session: '2027-2028', annualFee: 232500, monthlyFee: 19375, oneTimeFee: 15000, applyBy: '30 Nov 2026', open: true, minAge: '9 years' },
  { className: 'Class 5', session: '2027-2028', annualFee: 240000, monthlyFee: 20000, oneTimeFee: 15000, applyBy: '30 Nov 2026', open: true, minAge: '10 years' },
  { className: 'Class 6', session: '2027-2028', annualFee: 245000, monthlyFee: 20417, oneTimeFee: 15000, applyBy: '30 Nov 2026', open: true, minAge: '11 years' },
  { className: 'Class 7', session: '2027-2028', annualFee: 250000, monthlyFee: 20833, oneTimeFee: 15000, applyBy: '30 Nov 2026', open: true, minAge: '12 years' },
  { className: 'Class 8', session: '2027-2028', annualFee: 255000, monthlyFee: 21250, oneTimeFee: 15000, applyBy: '30 Nov 2026', open: true, minAge: '13 years' },
  { className: 'Class 9', session: '2027-2028', annualFee: 260000, monthlyFee: 21667, oneTimeFee: 15000, applyBy: '30 Nov 2026', open: true, minAge: '14 years' },
  { className: 'Class 10', session: '2027-2028', annualFee: 265000, monthlyFee: 22083, oneTimeFee: 15000, applyBy: '30 Nov 2026', open: true, minAge: '15 years' },
  { className: 'Class 11', session: '2027-2028', annualFee: 275000, monthlyFee: 22917, oneTimeFee: 15000, applyBy: '30 Nov 2026', open: true, minAge: '16 years' },
  { className: 'Class 12', session: '2027-2028', annualFee: 285000, monthlyFee: 23750, oneTimeFee: 15000, applyBy: '30 Nov 2026', open: true, minAge: '17 years' },
]

export interface SchoolImportantDate {
  id: string
  title: string
  date: string
  category: 'deadline' | 'exam' | 'tour' | 'interview' | 'opening' | 'result'
  status: 'open' | 'closing_soon' | 'upcoming'
  notes?: string | undefined
}

export const DEFAULT_IMPORTANT_DATES: SchoolImportantDate[] = [
  {
    id: 'dt-1',
    title: 'Admissions Application Deadline 2027-28',
    date: '30 Nov 2026',
    category: 'deadline',
    status: 'closing_soon',
    notes: 'Online submissions close at 11:59 PM IST.',
  },
  {
    id: 'dt-2',
    title: 'Common Entrance Aptitude Assessment',
    date: '15 Dec 2026',
    category: 'exam',
    status: 'upcoming',
    notes: 'Admit cards will be emailed 7 days prior to candidate email.',
  },
  {
    id: 'dt-3',
    title: 'Interactive Parent & Candidate Interview',
    date: '10 Jan 2027',
    category: 'interview',
    status: 'upcoming',
    notes: 'Interaction with Head of Institution & Dean of Boarding.',
  },
  {
    id: 'dt-4',
    title: 'Final Document Verification & Fee Confirmation',
    date: '20 Jan 2027',
    category: 'result',
    status: 'upcoming',
    notes: 'Original birth certificate, report cards & TC required.',
  },
]

interface FAQItem {
  id: string
  question: string
  answer: string
}

const DEFAULT_FAQS: FAQItem[] = [
  {
    id: 'faq-1',
    question: 'What is the admission procedure for the upcoming academic session?',
    answer:
      'Parents can submit an online enquiry or registration form through Gurukul Gateway. Shortlisted applicants are invited for an informal campus interaction and baseline academic evaluation followed by document verification.',
  },
  {
    id: 'faq-2',
    question: 'Are boarding and residential facilities available for outstation students?',
    answer:
      'Yes, the campus provides modern, air-conditioned residential boarding facilities with separate dormitories for boys and girls, supervised 24/7 by dedicated housemasters and pastoral care teams.',
  },
  {
    id: 'faq-3',
    question: 'What is the student-to-teacher ratio maintained in classrooms?',
    answer:
      'The school strictly maintains an optimal student-teacher ratio of 1:15 to guarantee individual attention, personalized mentorship, and differentiated learning.',
  },
]

const ALL_FACILITIES = [
  {
    category: 'Academic & Technology',
    items: ['Smart classes', 'Science labs', 'Computer lab', 'Robotics lab', 'Library', 'Language lab', 'Stem lab'],
  },
  {
    category: 'Sports & Athletics',
    items: ['Sports ground', 'Swimming pool', 'Basketball court', 'Tennis court', 'Indoor sports complex', 'Cricket pitch', 'Gymnasium', 'Football ground'],
  },
  {
    category: 'Residential & Campus Life',
    items: ['Hostel', 'Boys hostel', 'Girls hostel', 'AC dining hall', 'Hygienic kitchen', 'Laundry service', 'Transport', 'Cafeteria'],
  },
  {
    category: 'Health, Safety & Arts',
    items: ['CCTV surveillance', 'Medical room', '24/7 Security', 'Wi-Fi campus', 'AC classrooms', 'Auditorium', 'Music and arts', 'Dance studio'],
  },
]

export default function OwnerProfilePage() {
  const { owner, primarySchool, schools, activeSchoolId, setActiveSchoolId, reload } = useOwner()

  const [activeTab, setActiveTab] = useState<TabKey>('basic')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  // 1. Basic Info State
  const [name, setName] = useState('')
  const [schoolLogo, setSchoolLogo] = useState('')
  const [schoolType, setSchoolType] = useState('Day School')
  const [gender, setGender] = useState('Co-ed')
  const [classes, setClasses] = useState('Nursery - 12')
  const [boards, setBoards] = useState<string[]>(['CBSE'])
  const [address, setAddress] = useState('')
  const [area, setArea] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [website, setWebsite] = useState('')
  const [schoolPhone, setSchoolPhone] = useState('')
  const [schoolEmail, setSchoolEmail] = useState('')
  const [description, setDescription] = useState('')

  // 2. Campus & Verification State
  const [campusSize, setCampusSize] = useState('12 Acres')
  const [founded, setFounded] = useState('2003')
  const [studentTeacherRatio, setStudentTeacherRatio] = useState('1:15')
  const [academicSession, setAcademicSession] = useState('April - March')
  const [schoolTiming, setSchoolTiming] = useState('8:00 AM - 2:30 PM')
  const [udiseCode, setUdiseCode] = useState('')
  const [affiliationNo, setAffiliationNo] = useState('')
  const [boardingType, setBoardingType] = useState('Full Boarding')
  const [hostel, setHostel] = useState(false)
  const [transport, setTransport] = useState(true)

  // 3. Leadership & DP State
  const [dpPhoto, setDpPhoto] = useState<string | null>(null)
  const [bio, setBio] = useState(
    'Educator and institutional leader committed to holistic learning, academic excellence, and modern pastoral care. Overseeing campus admissions, faculty development, and student welfare.'
  )
  const [fullName, setFullName] = useState('')
  const [designation, setDesignation] = useState('Principal')
  const [leaderPhone, setLeaderPhone] = useState('')
  const [leaderEmail, setLeaderEmail] = useState('')
  const [trustName, setTrustName] = useState('')

  // 4. Fees & Admission State
  const [feeMin, setFeeMin] = useState('80000')
  const [feeMax, setFeeMax] = useState('150000')
  const [applicationFee, setApplicationFee] = useState('1000')
  const [admissionsOpen, setAdmissionsOpen] = useState(true)
  const [feeAcademicSession, setFeeAcademicSession] = useState('2027-2028')
  const [hostelFee, setHostelFee] = useState('60000')
  const [feeNote, setFeeNote] = useState('Includes tuition, composite fee, laboratory charges, and sports amenities.')
  const [classFees, setClassFees] = useState<ClassFeeRow[]>(DEFAULT_CLASS_FEES)
  const [feesApprovalStatus, setFeesApprovalStatus] = useState<'pending' | 'approved' | 'rejected' | 'none'>('none')
  const [manualClass, setManualClass] = useState('Class 3')
  const [manualSession, setManualSession] = useState('2027-2028')
  const [manualAnnualFee, setManualAnnualFee] = useState('225000')
  const [manualMonthlyFee, setManualMonthlyFee] = useState('')
  const [manualOneTimeFee, setManualOneTimeFee] = useState('15000')
  const [manualApplyBy, setManualApplyBy] = useState('30 Nov 2026')
  const [manualMinAge, setManualMinAge] = useState('')
  const [manualStatus, setManualStatus] = useState<'open' | 'closed'>('open')

  // 5. Facilities State
  const [facilities, setFacilities] = useState<string[]>([
    'Smart classes',
    'Science labs',
    'Computer lab',
    'Library',
    'Sports ground',
    'Swimming pool',
    'CCTV surveillance',
    'Medical room',
    'Transport',
  ])
  const [customFacility, setCustomFacility] = useState('')

  // 6. FAQs State
  const [faqs, setFaqs] = useState<FAQItem[]>(DEFAULT_FAQS)

  // 7. Important Dates & Deadlines State
  const [importantDates, setImportantDates] = useState<SchoolImportantDate[]>(DEFAULT_IMPORTANT_DATES)
  const [datesApprovalStatus, setDatesApprovalStatus] = useState<'pending' | 'approved' | 'none'>('none')
  const [newDateTitle, setNewDateTitle] = useState('')
  const [newDateValue, setNewDateValue] = useState('')
  const [newDateCategory, setNewDateCategory] = useState<SchoolImportantDate['category']>('deadline')
  const [newDateStatus, setNewDateStatus] = useState<SchoolImportantDate['status']>('upcoming')
  const [newDateNotes, setNewDateNotes] = useState('')

  // Handle URL query ?tab=... and hash
  useEffect(() => {
    const handleUrlSync = () => {
      if (typeof window === 'undefined') return
      const urlParams = new URLSearchParams(window.location.search)
      const tabParam = urlParams.get('tab') as TabKey | null
      const hash = window.location.hash.replace('#', '')

      if (tabParam && ['basic', 'campus', 'leadership', 'fees', 'facilities', 'faqs', 'dates'].includes(tabParam)) {
        setActiveTab(tabParam)
        return
      }

      if (hash === 'basic-info') setActiveTab('basic')
      else if (hash === 'campus-details' || hash === 'campus') setActiveTab('campus')
      else if (hash === 'leadership' || hash === 'credentials') setActiveTab('leadership')
      else if (hash === 'fee-structure' || hash === 'fees') setActiveTab('fees')
      else if (hash === 'facilities') setActiveTab('facilities')
      else if (hash === 'faqs') setActiveTab('faqs')
      else if (hash === 'dates' || hash === 'important-dates') setActiveTab('dates')
    }

    handleUrlSync()
    window.addEventListener('popstate', handleUrlSync)
    window.addEventListener('hashchange', handleUrlSync)
    return () => {
      window.removeEventListener('popstate', handleUrlSync)
      window.removeEventListener('hashchange', handleUrlSync)
    }
  }, [])

  // Sync data from active primary school & owner
  useEffect(() => {
    if (primarySchool) {
      setName(primarySchool.name || '')
      setSchoolLogo(primarySchool.logo || '')
      setSchoolType(primarySchool.type || 'Day School')
      setGender(primarySchool.gender || 'Co-ed')
      setClasses(primarySchool.classes || 'Nursery - 12')
      if (Array.isArray(primarySchool.boards) && primarySchool.boards.length > 0) {
        setBoards(primarySchool.boards)
      }
      setAddress(primarySchool.address || '')
      setArea(primarySchool.area || '')
      setCity(primarySchool.city || '')
      setState(primarySchool.state || '')
      setWebsite(primarySchool.website || '')
      setSchoolPhone(primarySchool.phone || '')
      setSchoolEmail(primarySchool.email || '')
      setDescription(primarySchool.description || '')

      setFounded(String(primarySchool.founded || '2003'))
      setUdiseCode(primarySchool.verification?.udiseCode || '')
      setHostel(Boolean(primarySchool.hostel))
      setAdmissionsOpen(primarySchool.admissionsOpen !== false)

      if (primarySchool.feeMin) setFeeMin(String(primarySchool.feeMin))
      if (primarySchool.feeMax) setFeeMax(String(primarySchool.feeMax))
      if (primarySchool.applicationFee) setApplicationFee(String(primarySchool.applicationFee))

      if (Array.isArray(primarySchool.facilities) && primarySchool.facilities.length > 0) {
        setFacilities(primarySchool.facilities)
      }
    }

    if (owner) {
      setFullName([owner.firstName, owner.lastName].filter(Boolean).join(' ') || '')
      setLeaderEmail(owner.email || '')
      setLeaderPhone(owner.phone || '')
      setTrustName(owner.institutionName || '')
    }

    // Try reading saved drafts from localStorage
    try {
      const savedDp = localStorage.getItem('gurukul_owner_dp')
      if (savedDp) setDpPhoto(savedDp)

      const savedBio = localStorage.getItem('gurukul_owner_bio')
      if (savedBio) setBio(savedBio)

      if (primarySchool?.id) {
        const savedDates = localStorage.getItem(`school_dates_${primarySchool.id}`)
        if (savedDates) {
          try {
            const parsedDates = JSON.parse(savedDates)
            if (Array.isArray(parsedDates) && parsedDates.length > 0) {
              setImportantDates(parsedDates)
            }
          } catch {}
        }

        const savedDraft = localStorage.getItem(`school_profile_draft_${primarySchool.id}`)
        if (savedDraft) {
          const p = JSON.parse(savedDraft)
          if (p.name) setName(p.name)
          if (p.campusSize) setCampusSize(p.campusSize)
          if (p.studentTeacherRatio) setStudentTeacherRatio(p.studentTeacherRatio)
          if (p.academicSession) setAcademicSession(p.academicSession)
          if (p.schoolTiming) setSchoolTiming(p.schoolTiming)
          if (p.boardingType) setBoardingType(p.boardingType)
          if (p.faqs && Array.isArray(p.faqs)) setFaqs(p.faqs)
          if (p.importantDates && Array.isArray(p.importantDates) && p.importantDates.length > 0) {
            setImportantDates(p.importantDates)
          }
          if (p.classFees && Array.isArray(p.classFees) && p.classFees.length > 0) {
            setClassFees(p.classFees)
          }
        }

        const savedFeesStatus = localStorage.getItem(`school_fees_status_${primarySchool.id}`) as any
        if (savedFeesStatus) setFeesApprovalStatus(savedFeesStatus)

        const savedPendingFees = localStorage.getItem(`school_fees_pending_${primarySchool.id}`)
        const savedApprovedFees = localStorage.getItem(`school_class_fees_${primarySchool.id}`)
        if (savedFeesStatus === 'pending' && savedPendingFees) {
          try {
            const parsed = JSON.parse(savedPendingFees)
            if (Array.isArray(parsed) && parsed.length > 0) setClassFees(parsed)
          } catch {}
        } else if (savedApprovedFees) {
          try {
            const parsed = JSON.parse(savedApprovedFees)
            if (Array.isArray(parsed) && parsed.length > 0) setClassFees(parsed)
          } catch {}
        }
      }
    } catch {}

    const handleFeeSync = () => {
      if (!primarySchool?.id) return
      try {
        const approved = localStorage.getItem(`school_class_fees_${primarySchool.id}`)
        const status = localStorage.getItem(`school_fees_status_${primarySchool.id}`) as any
        if (status) setFeesApprovalStatus(status)
        if (approved && status === 'approved') {
          const parsed = JSON.parse(approved)
          if (Array.isArray(parsed)) setClassFees(parsed)
        }
      } catch {}
    }
    window.addEventListener('gurukul_school_fees_changed', handleFeeSync)
    return () => window.removeEventListener('gurukul_school_fees_changed', handleFeeSync)
  }, [primarySchool, owner])

  const switchTab = (tab: TabKey) => {
    setActiveTab(tab)
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `/owner/profile?tab=${tab}`)
      window.dispatchEvent(new Event('gurukul_owner_tab_changed'))
    }
  }

  // Handle Photo Upload
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 3 * 1024 * 1024) {
      setMsg({ ok: false, text: 'Image file too large. Please select a photo under 3MB.' })
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      const result = event.target?.result as string
      setDpPhoto(result)
      try {
        localStorage.setItem('gurukul_owner_dp', result)
      } catch {}
      setMsg({ ok: true, text: 'Profile picture updated successfully.' })
    }
    reader.readAsDataURL(file)
  }

  const handleRemovePhoto = () => {
    setDpPhoto(null)
    try {
      localStorage.removeItem('gurukul_owner_dp')
    } catch {}
    setMsg({ ok: true, text: 'Profile picture removed.' })
  }

  // Handle School Logo File Upload (Cloudinary / Storage)
  const handleSchoolLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 4 * 1024 * 1024) {
      setMsg({ ok: false, text: 'Logo file must be 4 MB or smaller.' })
      return
    }
    const reader = new FileReader()
    reader.onload = async (ev) => {
      const dataUrl = ev.target?.result as string
      setSchoolLogo(dataUrl)
      if (primarySchool?.id) {
        try {
          const res = await api<{ data: { url: string } }>(`/owner/schools/${primarySchool.id}/photos`, 'POST', {
            role: 'logo',
            fileName: file.name,
            data: dataUrl,
            watermark: false,
          })
          if (res?.data?.url) setSchoolLogo(res.data.url)
        } catch {}
      }
      setMsg({ ok: true, text: 'School logo uploaded and submitted for approval.' })
    }
    reader.readAsDataURL(file)
  }

  const handleRemoveSchoolLogo = () => {
    setSchoolLogo('')
    setMsg({ ok: true, text: 'School logo cleared. Click Submit Basic Info to save.' })
  }

  // Facility Toggle
  const toggleFacility = (item: string) => {
    setFacilities((prev) =>
      prev.includes(item) ? prev.filter((f) => f !== item) : [...prev, item]
    )
  }

  const addCustomFacility = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = customFacility.trim()
    if (!trimmed) return
    if (!facilities.includes(trimmed)) {
      setFacilities((prev) => [...prev, trimmed])
    }
    setCustomFacility('')
  }

  // Board Toggle
  const toggleBoard = (board: string) => {
    setBoards((prev) =>
      prev.includes(board) ? prev.filter((b) => b !== board) : [...prev, board]
    )
  }

  // Universal Save & Submit with Multi-Click Guard
  const handleSaveTab = async (sectionName: string, entityType: 'Profile Details' | 'Fee Structure', payload: Record<string, unknown>, summaryText: string) => {
    if (busy) return
    setBusy(true)
    setMsg(null)

    const targetSchoolId = primarySchool?.id || 'default'
    const targetSchoolName = primarySchool?.name || name || 'Your School'

    try {
      // 1. Submit to Approval Queue for Super Admin
      submitOwnerEdit(
        targetSchoolId,
        targetSchoolName,
        entityType,
        `${sectionName} Update`,
        summaryText,
        payload
      )

      // 2. Save locally for instant persistence
      try {
        const existingDraft = JSON.parse(localStorage.getItem(`school_profile_draft_${targetSchoolId}`) || '{}')
        localStorage.setItem(
          `school_profile_draft_${targetSchoolId}`,
          JSON.stringify({ ...existingDraft, ...payload })
        )
      } catch {}

      // 3. Patch backend if school ID exists
      if (primarySchool?.id) {
        await api(`/owner/schools/${primarySchool.id}`, 'PATCH', payload).catch(() => null)
      }

      setMsg({
        ok: true,
        text: `✓ ${sectionName} saved and submitted for Super Admin review! Live profile continues displaying current data until approved.`,
      })
      await reload()
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'Failed to save changes' })
    } finally {
      setBusy(false)
      setTimeout(() => setMsg(null), 6000)
    }
  }

  // Tab Save Handlers
  const saveBasicInfo = () => {
    handleSaveTab(
      'Basic Info & Address',
      'Profile Details',
      {
        name,
        logo: schoolLogo,
        type: schoolType,
        gender,
        classes,
        boards,
        address,
        area,
        city,
        state,
        website,
        phone: schoolPhone,
        email: schoolEmail,
        description,
      },
      `Updated school type (${schoolType}), classes (${classes}), boards (${boards.join(', ')}), location (${city}, ${state}).`
    )
  }

  const saveCampus = () => {
    handleSaveTab(
      'Campus & Verification',
      'Profile Details',
      {
        campusSize,
        founded: Number(founded) || 2003,
        studentTeacherRatio,
        academicSession,
        schoolTiming,
        udiseCode,
        affiliationNo,
        boardingType,
        hostel,
        transport,
      },
      `Updated campus size (${campusSize}), ratio (${studentTeacherRatio}), timings (${schoolTiming}), affiliation (${affiliationNo || 'N/A'}).`
    )
  }

  const saveLeadership = () => {
    try {
      localStorage.setItem('gurukul_owner_bio', bio)
      if (dpPhoto) localStorage.setItem('gurukul_owner_dp', dpPhoto)
    } catch {}

    handleSaveTab(
      'Leadership & DP',
      'Profile Details',
      {
        fullName,
        designation,
        bio,
        phone: leaderPhone,
        email: leaderEmail,
        trustName,
        affiliationNo,
      },
      `Updated executive leader (${fullName}, ${designation}) and institutional credentials (${trustName}).`
    )
  }

  const handleManualAddClassFee = () => {
    if (!manualClass.trim()) return
    const ann = Number(manualAnnualFee) || 0
    const mth = manualMonthlyFee ? Number(manualMonthlyFee) : Math.round(ann / 12)
    const one = Number(manualOneTimeFee) || 0

    const newRow: ClassFeeRow = {
      className: manualClass.trim(),
      session: manualSession.trim() || '2027-2028',
      annualFee: ann,
      monthlyFee: mth,
      oneTimeFee: one,
      applyBy: manualApplyBy.trim() || '30 Nov 2026',
      open: manualStatus === 'open',
      minAge: manualMinAge.trim() || undefined,
    }

    setClassFees((prev) => [...prev, newRow])
    setManualClass('')
    setManualMinAge('')
  }

  const updateClassFee = (index: number, partial: Partial<ClassFeeRow>) => {
    setClassFees((prev) =>
      prev.map((r, i) => {
        if (i !== index) return r
        const updated = { ...r, ...partial }
        if (partial.annualFee !== undefined && partial.monthlyFee === undefined) {
          updated.monthlyFee = Math.round(partial.annualFee / 12)
        }
        return updated
      })
    )
  }

  const removeClassFee = (index: number) => {
    setClassFees((prev) => prev.filter((_, i) => i !== index))
  }

  const autoGenerateClassFees = () => {
    const list = [
      'Nursery', 'LKG', 'UKG',
      'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
      'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
      'Class 11', 'Class 12'
    ]
    const minF = Number(feeMin) || 80000
    const maxF = Number(feeMax) || 150000
    const generated: ClassFeeRow[] = list.map((cls, idx) => {
      const ann = Math.round((minF + ((maxF - minF) * idx) / (list.length - 1)) / 1000) * 1000
      return {
        className: cls,
        session: feeAcademicSession || '2027-2028',
        annualFee: ann,
        monthlyFee: Math.round(ann / 12),
        oneTimeFee: Number(applicationFee) > 0 ? Number(applicationFee) * 10 : 15000,
        applyBy: '30 Nov 2026',
        open: true,
        minAge: idx === 0 ? '3 years' : idx === 1 ? '4 years' : idx === 2 ? '5 years' : `${idx + 3} years`,
      }
    })
    setClassFees(generated)
  }

  const saveFees = () => {
    const schoolId = primarySchool?.id || 'default'
    try {
      localStorage.setItem(`school_fees_pending_${schoolId}`, JSON.stringify(classFees))
      localStorage.setItem(`school_fees_status_${schoolId}`, 'pending')
      setFeesApprovalStatus('pending')
    } catch {}

    handleSaveTab(
      'Fee Structure & Class Breakdown',
      'Fee Structure',
      {
        feeMin: Number(feeMin) || 0,
        feeMax: Number(feeMax) || 0,
        applicationFee: Number(applicationFee) || 0,
        admissionsOpen,
        feeAcademicSession,
        hostelFee: Number(hostelFee) || 0,
        feeNote,
        classFees,
      },
      `Updated class-by-class fee schedule (${classFees.length} class rows) and annual fee range (₹${Number(feeMin).toLocaleString('en-IN')} - ₹${Number(feeMax).toLocaleString('en-IN')}).`
    )
  }

  const saveFacilities = () => {
    handleSaveTab(
      'Campus Facilities',
      'Profile Details',
      {
        facilities,
      },
      `Updated campus facilities with ${facilities.length} features selected.`
    )
  }

  const saveFaqs = () => {
    handleSaveTab(
      'Institutional FAQs',
      'Profile Details',
      {
        faqs,
      },
      `Updated school FAQs with ${faqs.length} parent admission Q&As.`
    )
  }

  const addFaqItem = () => {
    setFaqs((prev) => [
      ...prev,
      {
        id: `faq-${Date.now()}`,
        question: 'New Question',
        answer: 'Provide a helpful, detailed answer for prospective parents...',
      },
    ])
  }

  const removeFaqItem = (id: string) => {
    setFaqs((prev) => prev.filter((f) => f.id !== id))
  }

  const updateFaqItem = (id: string, field: 'question' | 'answer', value: string) => {
    setFaqs((prev) =>
      prev.map((f) => (f.id === id ? { ...f, [field]: value } : f))
    )
  }

  const resetRecommendedFaqs = () => {
    setFaqs(DEFAULT_FAQS)
  }

  // 7. Important Dates Handlers
  const addImportantDate = () => {
    if (!newDateTitle.trim() || !newDateValue.trim()) {
      setMsg({ ok: false, text: 'Please enter both a title and date for the important event.' })
      return
    }

    const newItem: SchoolImportantDate = {
      id: `dt-${Date.now()}`,
      title: newDateTitle.trim(),
      date: newDateValue.trim(),
      category: newDateCategory,
      status: newDateStatus,
      notes: newDateNotes.trim() || undefined,
    }

    const updated = [newItem, ...importantDates]
    setImportantDates(updated)
    setNewDateTitle('')
    setNewDateValue('')
    setNewDateNotes('')

    if (primarySchool?.id) {
      try {
        localStorage.setItem(`school_dates_pending_${primarySchool.id}`, JSON.stringify(updated))
        const existing = JSON.parse(localStorage.getItem('gurukul_pending_date_requests') || '[]')
        const newReq = {
          id: `req-${primarySchool.id}`,
          schoolId: primarySchool.id,
          schoolName: primarySchool.name,
          city: primarySchool.city || '',
          dates: updated,
          submittedAt: new Date().toISOString(),
          status: 'pending_approval',
        }
        const updatedReqs = [newReq, ...existing.filter((r: any) => String(r.schoolId) !== String(primarySchool.id))]
        localStorage.setItem('gurukul_pending_date_requests', JSON.stringify(updatedReqs))
        setDatesApprovalStatus('pending')
        window.dispatchEvent(new Event('gurukul_pending_dates_updated'))
      } catch {}
    }
    setMsg({ ok: true, text: 'Important date queued. Submit for Super Admin approval to go live.' })
  }

  const removeImportantDate = (id: string) => {
    const updated = importantDates.filter((d) => d.id !== id)
    setImportantDates(updated)
    if (primarySchool?.id) {
      try {
        localStorage.setItem(`school_dates_pending_${primarySchool.id}`, JSON.stringify(updated))
        const existing = JSON.parse(localStorage.getItem('gurukul_pending_date_requests') || '[]')
        const newReq = {
          id: `req-${primarySchool.id}`,
          schoolId: primarySchool.id,
          schoolName: primarySchool.name,
          city: primarySchool.city || '',
          dates: updated,
          submittedAt: new Date().toISOString(),
          status: 'pending_approval',
        }
        const updatedReqs = [newReq, ...existing.filter((r: any) => String(r.schoolId) !== String(primarySchool.id))]
        localStorage.setItem('gurukul_pending_date_requests', JSON.stringify(updatedReqs))
        setDatesApprovalStatus('pending')
        window.dispatchEvent(new Event('gurukul_pending_dates_updated'))
      } catch {}
    }
  }

  const saveImportantDates = () => {
    if (primarySchool?.id) {
      try {
        localStorage.setItem(`school_dates_pending_${primarySchool.id}`, JSON.stringify(importantDates))
        const existing = JSON.parse(localStorage.getItem('gurukul_pending_date_requests') || '[]')
        const newReq = {
          id: `req-${primarySchool.id}`,
          schoolId: primarySchool.id,
          schoolName: primarySchool.name,
          city: primarySchool.city || '',
          dates: importantDates,
          submittedAt: new Date().toISOString(),
          status: 'pending_approval',
        }
        const updatedReqs = [newReq, ...existing.filter((r: any) => String(r.schoolId) !== String(primarySchool.id))]
        localStorage.setItem('gurukul_pending_date_requests', JSON.stringify(updatedReqs))
        setDatesApprovalStatus('pending')
        window.dispatchEvent(new Event('gurukul_pending_dates_updated'))
      } catch {}
    }

    handleSaveTab(
      'Admission Important Dates',
      'Profile Details',
      {
        pendingImportantDates: importantDates,
      },
      `Submitted ${importantDates.length} important admission dates for Super Admin approval.`
    )
    setMsg({
      ok: true,
      text: 'Dates submitted for Super Admin approval! Once approved, they will sync across your public profile, student panel, and admission calendar.',
    })
  }

  const TABS = useMemo(
    () => [
      { key: 'basic' as const, label: 'Basic info', icon: '🏫', badge: undefined },
      { key: 'campus' as const, label: 'Campus & verification', icon: '🛡️', badge: undefined },
      { key: 'leadership' as const, label: 'Leadership & DP', icon: '👤', badge: undefined },
      { key: 'fees' as const, label: 'Fees & admission', icon: '💳', badge: admissionsOpen ? 'Open' : 'Closed' },
      { key: 'facilities' as const, label: 'Facilities', icon: '✨', badge: `${facilities.length}` },
      { key: 'faqs' as const, label: 'FAQs', icon: '❓', badge: `${faqs.length}` },
      { key: 'dates' as const, label: 'Important dates', icon: '📅', badge: `${importantDates.length}` },
    ],
    [admissionsOpen, facilities.length, faqs.length, importantDates.length]
  )

  const isApproved = primarySchool?.status === 'approved'

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Top Breadcrumb & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <Link
            href="/owner/dashboard"
            className="font-semibold text-brand hover:underline inline-flex items-center gap-1"
          >
            ← Dashboard
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-semibold text-slate-600">School Profile Suite</span>
        </div>

        <div className="flex items-center gap-3">
          {primarySchool?.slug && (
            <Link
              href={`/schools/${primarySchool.slug}`}
              target="_blank"
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline inline-flex items-center gap-1"
            >
              <span>View Public Page</span>
              <span>↗</span>
            </Link>
          )}
          <Link
            href="/owner/approvals"
            className="text-xs font-semibold text-slate-500 hover:text-navy hover:underline"
          >
            View Approval Queue →
          </Link>
        </div>
      </div>

      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl md:rounded-3xl border border-blue-200/80 bg-gradient-to-br from-white via-blue-50/50 to-indigo-50/40 p-5 sm:p-6 shadow-[0_20px_50px_-15px_rgba(14,31,77,0.08),0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-blue-400/10 blur-2xl" />
        <div className="pointer-events-none absolute right-1/4 bottom-0 h-32 w-32 rounded-full bg-amber-400/10 blur-xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white/90 px-3 py-0.5 text-xs font-bold text-[#2563eb] shadow-2xs">
                <span className="size-2 rounded-full bg-[#2563eb] animate-pulse" />
                <span>Verified School Profile Suite</span>
              </span>
              <span className="rounded-full bg-amber-100 border border-amber-300 text-amber-900 px-2.5 py-0.5 text-[10.5px] font-bold">
                🔒 Super Admin Moderation Protected
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-[#0e1f4d]">
              {primarySchool?.name || name || 'Your School Profile'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
              Edit school information, campus facilities, leadership credentials, fee structure, and FAQs. Changes are safeguarded through moderation to maintain parental trust.
            </p>
          </div>

          {/* School Switcher if multiple schools */}
          {schools.length > 1 && (
            <div className="shrink-0 bg-white/90 rounded-2xl p-2.5 border border-slate-200 shadow-2xs space-y-1">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Switch Active School
              </label>
              <select
                value={activeSchoolId || primarySchool?.id || ''}
                onChange={(e) => setActiveSchoolId(Number(e.target.value))}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-navy outline-none focus:border-blue-500 cursor-pointer"
              >
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.city})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Status Notification Toast - Floating and Inline */}
        {msg && (
          <>
            <div className="fixed top-6 right-6 sm:right-10 z-[99999] max-w-md w-full animate-in fade-in slide-in-from-top-4 duration-300">
              <div
                className={`flex items-start gap-3 rounded-2xl p-4 shadow-2xl border backdrop-blur-md ${
                  msg.ok
                    ? 'bg-[#0f241a]/95 text-white border-emerald-500/60 shadow-emerald-950/40'
                    : 'bg-[#290d12]/95 text-white border-rose-500/60 shadow-rose-950/40'
                }`}
              >
                <span className="text-2xl shrink-0">{msg.ok ? '✅' : '❌'}</span>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-sm tracking-tight text-white">
                    {msg.ok ? 'Changes Saved & Submitted' : 'Error Saving Changes'}
                  </h4>
                  <p className="text-xs text-slate-200 mt-0.5 leading-relaxed break-words">{msg.text}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMsg(null)}
                  className="rounded-lg bg-white/10 hover:bg-white/20 p-1 text-slate-300 hover:text-white transition shrink-0 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            <div
              className={`mt-4 inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold border shadow-2xs ${
                msg.ok
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-rose-50 border-rose-300 text-rose-900'
              }`}
            >
              <span className={`size-2 rounded-full ${msg.ok ? 'bg-emerald-600' : 'bg-rose-600'}`} />
              <span>{msg.text}</span>
            </div>
          </>
        )}
      </div>

      {/* Top Tab Bar: Fully Responsive */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none border-b border-slate-200">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => switchTab(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer shrink-0 border ${
                isActive
                  ? 'bg-navy text-white border-navy shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[9.5px] font-bold ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Tab 1: Basic Info */}
      {activeTab === 'basic' && (
        <div id="basic-info" className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-navy flex items-center gap-2">
                  <span>Basic School Information</span>
                  <span className="rounded bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 uppercase">
                    Public Listing
                  </span>
                </h2>
                <p className="text-xs text-slate-500">
                  Fundamental directory credentials displayed across search, filters, and school header.
                </p>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={saveBasicInfo}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shrink-0"
              >
                {busy ? (
                  <>
                    <span className="size-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Submit Basic Info for Review →</span>
                )}
              </button>
            </div>

            {/* School Logo Section */}
            <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                {schoolLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={schoolLogo}
                    alt={`${name || 'School'} logo`}
                    className="h-16 w-16 rounded-xl object-contain border border-slate-200 bg-white p-1 shadow-xs shrink-0"
                  />
                ) : (
                  <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl border border-dashed border-slate-300 bg-white text-xs font-bold text-slate-400">
                    No Logo
                  </div>
                )}
                <div className="space-y-1">
                  <h3 className="text-xs font-bold text-navy">🏫 Official School Logo (Cloudinary / Upload)</h3>
                  <p className="text-[11px] text-slate-500">
                    Replaces the letter initials badge on your public profile header and directory cards.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:w-auto w-full">
                <input
                  type="url"
                  value={schoolLogo}
                  onChange={(e) => setSchoolLogo(e.target.value)}
                  placeholder="Paste Cloudinary / Logo URL..."
                  className="h-9 sm:w-64 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-navy outline-none focus:border-blue-500"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 transition">
                  <span>📤 Upload Logo</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleSchoolLogoFileUpload}
                  />
                </label>
                {schoolLogo && (
                  <button
                    type="button"
                    onClick={handleRemoveSchoolLogo}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                  >
                    🗑 Remove Logo
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  School Name {isApproved && <span className="text-[11px] font-normal text-amber-700">(Verified field)</span>}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. ABACUS International Montessori School"
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">School Type</label>
                <select
                  value={schoolType}
                  onChange={(e) => setSchoolType(e.target.value)}
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white cursor-pointer"
                >
                  <option>Day School</option>
                  <option>Boarding School</option>
                  <option>Day-cum-Boarding</option>
                  <option>Play School / Kindergarten</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Gender Admission</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white cursor-pointer"
                >
                  <option>Co-ed</option>
                  <option>Boys only</option>
                  <option>Girls only</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Classes Offered</label>
                <input
                  type="text"
                  value={classes}
                  onChange={(e) => setClasses(e.target.value)}
                  placeholder="e.g. Nursery - 12 Class"
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Official Website</label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://abacusschool.edu.in"
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              {/* Boards Selection */}
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Affiliated Boards
                </label>
                <div className="flex flex-wrap gap-2">
                  {['CBSE', 'ICSE', 'IB (International Baccalaureate)', 'Cambridge IGCSE', 'State Board', 'NIOS'].map(
                    (b) => {
                      const checked = boards.includes(b)
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() => toggleBoard(b)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition border cursor-pointer ${
                            checked
                              ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {checked ? '✓ ' : '+ '}
                          {b}
                        </button>
                      )
                    }
                  )}
                </div>
              </div>

              {/* Address details */}
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-bold text-slate-700 mb-1">Campus Full Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="S. F. No. 516, Perunthozhuvu Road, Kangayam Rd"
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Area / Locality</label>
                <input
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="Kangayam Rd"
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Tiruppur"
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">State</label>
                <input
                  type="text"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="Tamil Nadu"
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Official School Phone</label>
                <input
                  type="tel"
                  value={schoolPhone}
                  onChange={(e) => setSchoolPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Official School Email</label>
                <input
                  type="email"
                  value={schoolEmail}
                  onChange={(e) => setSchoolEmail(e.target.value)}
                  placeholder="admissions@abacus.edu.in"
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  About School &amp; Educational Philosophy
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your school's vision, history, awards, and learning methodology..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={saveBasicInfo}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {busy ? 'Saving...' : 'Submit Basic Info for Review →'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Campus & Verification */}
      {activeTab === 'campus' && (
        <div id="campus-details" className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-navy flex items-center gap-2">
                  <span>Campus Specifications &amp; Verification</span>
                  <span className="rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 uppercase">
                    Institutional Audit
                  </span>
                </h2>
                <p className="text-xs text-slate-500">
                  Campus infrastructure metrics, UDISE code, affiliation records, and verification credentials.
                </p>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={saveCampus}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-60 shrink-0"
              >
                {busy ? 'Saving...' : 'Submit Campus Details →'}
              </button>
            </div>

            {/* School Logo Section */}
            <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                {schoolLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={schoolLogo}
                    alt={`${name || 'School'} logo`}
                    className="h-16 w-16 rounded-xl object-contain border border-slate-200 bg-white p-1 shadow-xs shrink-0"
                  />
                ) : (
                  <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl border border-dashed border-slate-300 bg-white text-xs font-bold text-slate-400">
                    No Logo
                  </div>
                )}
                <div className="space-y-1">
                  <h3 className="text-xs font-bold text-navy">🏫 Official School Logo (Cloudinary / Upload)</h3>
                  <p className="text-[11px] text-slate-500">
                    Replaces the letter initials badge on your public profile header and directory cards.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:w-auto w-full">
                <input
                  type="url"
                  value={schoolLogo}
                  onChange={(e) => setSchoolLogo(e.target.value)}
                  placeholder="Paste Cloudinary / Logo URL..."
                  className="h-9 sm:w-64 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-navy outline-none focus:border-blue-500"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 transition">
                  <span>📤 Upload Logo</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleSchoolLogoFileUpload}
                  />
                </label>
                {schoolLogo && (
                  <button
                    type="button"
                    onClick={handleRemoveSchoolLogo}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                  >
                    🗑 Remove Logo
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Campus Size</label>
                <input
                  type="text"
                  value={campusSize}
                  onChange={(e) => setCampusSize(e.target.value)}
                  placeholder="e.g. 15 Acres"
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Year Founded</label>
                <input
                  type="number"
                  value={founded}
                  onChange={(e) => setFounded(e.target.value)}
                  placeholder="2003"
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Student-Teacher Ratio</label>
                <input
                  type="text"
                  value={studentTeacherRatio}
                  onChange={(e) => setStudentTeacherRatio(e.target.value)}
                  placeholder="e.g. 1:15"
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Academic Session Cycle</label>
                <input
                  type="text"
                  value={academicSession}
                  onChange={(e) => setAcademicSession(e.target.value)}
                  placeholder="e.g. April - March"
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Daily School Timing</label>
                <input
                  type="text"
                  value={schoolTiming}
                  onChange={(e) => setSchoolTiming(e.target.value)}
                  placeholder="e.g. 8:00 AM - 2:30 PM"
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Boarding Model</label>
                <select
                  value={boardingType}
                  onChange={(e) => setBoardingType(e.target.value)}
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white cursor-pointer"
                >
                  <option>Full Boarding (Residential)</option>
                  <option>Day-cum-Boarding (Weekly)</option>
                  <option>Day Boarding Only</option>
                  <option>Day School</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  UDISE+ Code (Ministry of Education)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={11}
                    value={udiseCode}
                    onChange={(e) => setUdiseCode(e.target.value)}
                    placeholder="e.g. 33020701201"
                    className="flex-1 h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs font-mono text-navy outline-none focus:border-blue-500 focus:bg-white"
                  />
                  <span className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-2 text-xs font-bold whitespace-nowrap">
                    {udiseCode ? '✓ UDISE on Record' : '○ Code Missing'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Board Affiliation / Reg No.
                </label>
                <input
                  type="text"
                  value={affiliationNo}
                  onChange={(e) => setAffiliationNo(e.target.value)}
                  placeholder="e.g. CBSE/AFF/1930542"
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs font-mono text-navy outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              {/* Toggles */}
              <div className="sm:col-span-2 lg:col-span-3 pt-2 flex flex-wrap items-center gap-6">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hostel}
                    onChange={(e) => setHostel(e.target.checked)}
                    className="size-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span>Residential Hostel Available on Campus</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={transport}
                    onChange={(e) => setTransport(e.target.checked)}
                    className="size-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span>GPS Tracked Campus Bus Transport Provided</span>
                </label>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={saveCampus}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Saving...' : 'Submit Campus Details →'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Leadership & DP */}
      {activeTab === 'leadership' && (
        <div id="leadership" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: DP & Bio */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs space-y-5">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-navy">Leadership Profile &amp; DP</h2>
                  <p className="text-xs text-slate-500">Official avatar and executive bio shown on public profile</p>
                </div>
                <span className="text-[11px] font-semibold text-slate-400">JPG, PNG or WebP</span>
              </div>

              {/* Avatar Box */}
              <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50">
                <div className="relative group shrink-0">
                  <div className="size-24 sm:size-28 rounded-2xl overflow-hidden border-2 border-white shadow-md bg-gradient-to-tr from-[#0e1f4d] to-[#2563eb] flex items-center justify-center text-white">
                    {dpPhoto ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={dpPhoto} alt="Leadership DP" className="size-full object-cover" />
                    ) : (
                      <span className="text-3xl font-bold font-serif">
                        {(fullName[0] || leaderEmail[0] || 'P').toUpperCase()}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-2 text-center sm:text-left flex-1">
                  <p className="text-xs font-bold text-slate-800">
                    {fullName || 'Principal / Institutional Leader'}
                  </p>
                  <p className="text-[11px] text-slate-500 leading-tight">
                    High-resolution square photos work best. Max file size: 3MB.
                  </p>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                    <label className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 cursor-pointer transition">
                      <span>Upload New Photo</span>
                      <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                    </label>

                    {dpPhoto && (
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Bio Field */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Executive Leadership Biography
                </label>
                <textarea
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Share your educational vision, achievements, years of experience, and philosophy for parents..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/40 p-3 text-xs text-[#0e1f4d] outline-none transition focus:border-blue-500 focus:bg-white"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Featured on school profile and parent communications</span>
                  <span>{bio.length} characters</span>
                </div>
              </div>
            </div>

            {/* Credentials Card */}
            <div id="credentials" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h2 className="text-sm font-bold text-navy flex items-center gap-2">
                  <span>Institutional Credentials</span>
                  <span className="rounded-full bg-amber-100 border border-amber-300 text-amber-900 px-2 py-0.5 text-[9.5px] font-bold">
                    🔒 Moderation Protected
                  </span>
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Leader Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Dr. Sanjana Prajapati"
                    className="w-full h-8.5 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Designation</label>
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="Principal / Director"
                    className="w-full h-8.5 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Official Leader Email</label>
                  <input
                    type="email"
                    value={leaderEmail}
                    onChange={(e) => setLeaderEmail(e.target.value)}
                    placeholder="principal@school.edu.in"
                    className="w-full h-8.5 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Contact Phone</label>
                  <input
                    type="tel"
                    value={leaderPhone}
                    onChange={(e) => setLeaderPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full h-8.5 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Trust / Society Name</label>
                  <input
                    type="text"
                    value={trustName}
                    onChange={(e) => setTrustName(e.target.value)}
                    placeholder="e.g. Abacus Educational & Charitable Trust"
                    className="w-full h-8.5 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  disabled={busy}
                  onClick={saveLeadership}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'Saving...' : 'Submit Leadership for Review →'}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Live Parent Preview */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-blue-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="rounded-full bg-blue-50 text-blue-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                    Live Public Preview
                  </span>
                  <h3 className="text-sm font-bold text-navy mt-1">
                    How Leadership Appears to Parents
                  </h3>
                </div>
                <span className="text-xs font-semibold text-emerald-600">✓ Verified Profile View</span>
              </div>

              {/* Profile Snippet Preview */}
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-center gap-3.5">
                  <div className="size-14 rounded-2xl overflow-hidden bg-gradient-to-tr from-[#0e1f4d] to-[#2563eb] text-white flex items-center justify-center font-bold text-lg shrink-0 shadow-xs">
                    {dpPhoto ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={dpPhoto} alt="DP" className="size-full object-cover" />
                    ) : (
                      (fullName[0] || 'P').toUpperCase()
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-navy text-sm">{fullName || 'Dr. Sanjana Prajapati'}</h4>
                    <p className="text-xs text-blue-700 font-semibold">{designation || 'Principal / Institutional Leader'}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{primarySchool?.name || name || 'Gurukul Gateway Listed Institution'}</p>
                  </div>
                </div>

                <div className="text-xs text-slate-700 leading-relaxed italic bg-white p-3 rounded-xl border border-slate-200">
                  &ldquo;{bio}&rdquo;
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 pt-1">
                  <div>
                    <strong>Trust / Society:</strong> {trustName || 'Official Society'}
                  </div>
                  <div>
                    <strong>Affiliation No:</strong> {affiliationNo || 'Affiliation on File'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Fees & Admission */}
      {activeTab === 'fees' && (
        <div id="fee-structure" className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-navy flex items-center gap-2">
                  <span>Fee Structure &amp; Admission Status</span>
                  <span className="rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 uppercase">
                    Annual Fees
                  </span>
                </h2>
                <p className="text-xs text-slate-500">
                  Indicative fee range shown to prospective parents, application registration fee, and admissions intake status.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {feesApprovalStatus === 'pending' && (
                  <span className="rounded-full bg-amber-100 text-amber-900 border border-amber-300 px-3 py-1 text-xs font-bold flex items-center gap-1.5 shadow-2xs">
                    <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                    Pending Super Admin Approval
                  </span>
                )}
                {feesApprovalStatus === 'approved' && (
                  <span className="rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 px-3 py-1 text-xs font-bold flex items-center gap-1.5 shadow-2xs">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    ✓ Live &amp; Approved by Super Admin
                  </span>
                )}
                {feesApprovalStatus === 'rejected' && (
                  <span className="rounded-full bg-rose-100 text-rose-900 border border-rose-300 px-3 py-1 text-xs font-bold flex items-center gap-1.5 shadow-2xs">
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                    ✕ Revision Requested
                  </span>
                )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={saveFees}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'Saving...' : 'Submit Fees for Super Admin Approval 🚀'}
                </button>
              </div>
            </div>

            {/* Approval Notice Banner */}
            {feesApprovalStatus === 'pending' && (
              <div className="rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50/60 to-yellow-50/40 p-4 shadow-xs">
                <div className="flex items-start gap-3">
                  <span className="text-xl">⏳</span>
                  <div className="space-y-0.5 text-xs text-amber-900">
                    <h4 className="font-bold text-amber-950">Fee Structure Awaiting Super Admin Review</h4>
                    <p>
                      Your proposed class fees and annual structure have been submitted to Super Admin. Once approved, the changes will immediately update on your live public profile and fee calculators.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {feesApprovalStatus === 'approved' && (
              <div className="rounded-2xl border border-emerald-300 bg-gradient-to-r from-emerald-50 to-teal-50/50 p-4 shadow-xs">
                <div className="flex items-start gap-3">
                  <span className="text-xl">✓</span>
                  <div className="space-y-0.5 text-xs text-emerald-900">
                    <h4 className="font-bold text-emerald-950">Fee Structure Verified &amp; Live</h4>
                    <p>
                      All class-by-class fees below are live and published on your Gurukul Gateway school profile. Any edits you make here will be submitted for Super Admin permission before going live.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Admission Status Toggle Box */}
            <div className="p-4 rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50/60 to-indigo-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-navy">Admissions Intake Status</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      admissionsOpen
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-rose-100 text-rose-800 border border-rose-300'
                    }`}
                  >
                    {admissionsOpen ? 'Admissions Open' : 'Admissions Closed'}
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  Controls the &ldquo;Apply Now&rdquo; and &ldquo;Enquire for Admission&rdquo; buttons on your public listing.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setAdmissionsOpen(!admissionsOpen)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    admissionsOpen
                      ? 'bg-emerald-600 text-white shadow-xs hover:bg-emerald-700'
                      : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                  }`}
                >
                  {admissionsOpen ? '✓ Currently Open (Click to Close)' : '✕ Currently Closed (Click to Open)'}
                </button>
              </div>
            </div>

            {/* Fee Fields */}
            {/* School Logo Section */}
            <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                {schoolLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={schoolLogo}
                    alt={`${name || 'School'} logo`}
                    className="h-16 w-16 rounded-xl object-contain border border-slate-200 bg-white p-1 shadow-xs shrink-0"
                  />
                ) : (
                  <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl border border-dashed border-slate-300 bg-white text-xs font-bold text-slate-400">
                    No Logo
                  </div>
                )}
                <div className="space-y-1">
                  <h3 className="text-xs font-bold text-navy">🏫 Official School Logo (Cloudinary / Upload)</h3>
                  <p className="text-[11px] text-slate-500">
                    Replaces the letter initials badge on your public profile header and directory cards.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:w-auto w-full">
                <input
                  type="url"
                  value={schoolLogo}
                  onChange={(e) => setSchoolLogo(e.target.value)}
                  placeholder="Paste Cloudinary / Logo URL..."
                  className="h-9 sm:w-64 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-navy outline-none focus:border-blue-500"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 transition">
                  <span>📤 Upload Logo</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleSchoolLogoFileUpload}
                  />
                </label>
                {schoolLogo && (
                  <button
                    type="button"
                    onClick={handleRemoveSchoolLogo}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                  >
                    🗑 Remove Logo
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Indicative Annual Fee From (₹/year)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    value={feeMin}
                    onChange={(e) => setFeeMin(e.target.value)}
                    placeholder="80000"
                    className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 pl-7 pr-3 text-xs font-semibold text-navy outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
                <span className="text-[11px] text-slate-400 mt-0.5 block">e.g. ₹80,000 / year</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Indicative Annual Fee Up To (₹/year)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    value={feeMax}
                    onChange={(e) => setFeeMax(e.target.value)}
                    placeholder="150000"
                    className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 pl-7 pr-3 text-xs font-semibold text-navy outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
                <span className="text-[11px] text-slate-400 mt-0.5 block">e.g. ₹1,50,000 / year</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Application / Registration Fee (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    value={applicationFee}
                    onChange={(e) => setApplicationFee(e.target.value)}
                    placeholder="1000"
                    className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 pl-7 pr-3 text-xs font-semibold text-navy outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
                <span className="text-[11px] text-slate-400 mt-0.5 block">Non-refundable prospectus fee</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Academic Intake Session
                </label>
                <input
                  type="text"
                  value={feeAcademicSession}
                  onChange={(e) => setFeeAcademicSession(e.target.value)}
                  placeholder="2027-2028"
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs font-semibold text-navy outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Hostel / Boarding Component (Annual ₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    value={hostelFee}
                    onChange={(e) => setHostelFee(e.target.value)}
                    placeholder="60000"
                    className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/50 pl-7 pr-3 text-xs font-semibold text-navy outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
                <span className="text-[11px] text-slate-400 mt-0.5 block">Optional boarding fee</span>
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Fee Inclusions &amp; Transparency Details
                </label>
                <textarea
                  rows={3}
                  value={feeNote}
                  onChange={(e) => setFeeNote(e.target.value)}
                  placeholder="Mention what the fee covers (tuition, meals, sports, books, laundry, etc.)..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>
            </div>

            {/* Manual Class & Fee Row Entry Builder */}
            <div className="rounded-2xl border border-blue-200 bg-blue-50/30 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200/80 pb-2">
                <div>
                  <h3 className="text-xs font-bold text-navy uppercase tracking-wide flex items-center gap-2">
                    <span>➕ Manual Class &amp; Fee Row Entry</span>
                    <span className="rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5">
                      Abhyaas Profile Standard
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Add or update customized fee breakdown for any class. All updates require Super Admin approval.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Class Name</label>
                  <input
                    type="text"
                    value={manualClass}
                    onChange={(e) => setManualClass(e.target.value)}
                    placeholder="e.g. Class 3"
                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs font-semibold outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Session</label>
                  <input
                    type="text"
                    value={manualSession}
                    onChange={(e) => setManualSession(e.target.value)}
                    placeholder="2027-2028"
                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Annual Fee (₹)</label>
                  <input
                    type="number"
                    value={manualAnnualFee}
                    onChange={(e) => {
                      const val = e.target.value
                      setManualAnnualFee(val)
                      if (val) setManualMonthlyFee(String(Math.round(Number(val) / 12)))
                    }}
                    placeholder="225000"
                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs font-semibold outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Monthly Equiv (₹)</label>
                  <input
                    type="number"
                    value={manualMonthlyFee}
                    onChange={(e) => setManualMonthlyFee(e.target.value)}
                    placeholder="18750"
                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">One-Time Fee (₹)</label>
                  <input
                    type="number"
                    value={manualOneTimeFee}
                    onChange={(e) => setManualOneTimeFee(e.target.value)}
                    placeholder="15000"
                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Apply By</label>
                  <input
                    type="text"
                    value={manualApplyBy}
                    onChange={(e) => setManualApplyBy(e.target.value)}
                    placeholder="30 Nov 2026"
                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Min Age Criteria</label>
                  <input
                    type="text"
                    value={manualMinAge}
                    onChange={(e) => setManualMinAge(e.target.value)}
                    placeholder="e.g. 8 years"
                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs outline-none focus:border-blue-500"
                  />
                </div>
                <div className="flex flex-col justify-end gap-1">
                  <label className="block font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={manualStatus}
                    onChange={(e) => setManualStatus(e.target.value as 'open' | 'closed')}
                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs outline-none focus:border-blue-500"
                  >
                    <option value="open">Open</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleManualAddClassFee}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-5 text-xs shadow-xs transition cursor-pointer"
                >
                  + Add Class Fee Row
                </button>
              </div>
            </div>

            {/* Class-by-Class Fee Breakdown CRUD Table */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <div className="bg-slate-50 p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                    <span>Class-by-Class Fee Breakdown Table</span>
                    <span className="rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5">
                      {classFees.length} Classes Configured
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Displays on public profile &ldquo;Fee Structure&rdquo; tab with live parent download CSV button.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={autoGenerateClassFees}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2 transition shadow-xs cursor-pointer"
                >
                  ⚡ Auto-Generate Rows From Selected Classes
                </button>
              </div>

              {classFees.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No class fee rows configured yet. Click &ldquo;Auto-Generate Rows From Selected Classes&rdquo; or manually enter rows above.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="p-3">Class</th>
                        <th className="p-3">Session</th>
                        <th className="p-3">Annual Tuition &amp; Boarding (₹)</th>
                        <th className="p-3">Monthly Equiv (₹)</th>
                        <th className="p-3">One-Time Fee (₹)</th>
                        <th className="p-3">Apply By</th>
                        <th className="p-3">Min Age</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {classFees.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/70">
                          <td className="p-3 font-bold text-slate-900">
                            <input
                              type="text"
                              value={row.className}
                              onChange={(e) => updateClassFee(idx, { className: e.target.value })}
                              className="w-24 rounded-lg border border-slate-200 p-1.5 text-xs font-bold"
                            />
                          </td>
                          <td className="p-3 text-slate-600">
                            <input
                              type="text"
                              value={row.session}
                              onChange={(e) => updateClassFee(idx, { session: e.target.value })}
                              className="w-20 rounded-lg border border-slate-200 p-1.5 text-xs"
                            />
                          </td>
                          <td className="p-3">
                            <input
                              type="number"
                              value={row.annualFee}
                              onChange={(e) => {
                                const val = Number(e.target.value)
                                updateClassFee(idx, { annualFee: val, monthlyFee: Math.round(val / 12) })
                              }}
                              className="w-28 rounded-lg border border-slate-200 p-1.5 text-xs font-semibold"
                            />
                          </td>
                          <td className="p-3 text-slate-600 font-mono">₹{row.monthlyFee.toLocaleString('en-IN')}</td>
                          <td className="p-3">
                            <input
                              type="number"
                              value={row.oneTimeFee}
                              onChange={(e) => updateClassFee(idx, { oneTimeFee: Number(e.target.value) })}
                              className="w-24 rounded-lg border border-slate-200 p-1.5 text-xs"
                            />
                          </td>
                          <td className="p-3">
                            <input
                              type="text"
                              value={row.applyBy}
                              onChange={(e) => updateClassFee(idx, { applyBy: e.target.value })}
                              className="w-28 rounded-lg border border-slate-200 p-1.5 text-xs"
                            />
                          </td>
                          <td className="p-3">
                            <input
                              type="text"
                              value={row.minAge || ''}
                              onChange={(e) => updateClassFee(idx, { minAge: e.target.value })}
                              placeholder="Age criteria"
                              className="w-24 rounded-lg border border-slate-200 p-1.5 text-xs"
                            />
                          </td>
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() => updateClassFee(idx, { open: !row.open })}
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border cursor-pointer ${
                                row.open ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-slate-100 text-slate-600 border-slate-300'
                              }`}
                            >
                              {row.open ? 'Open' : 'Closed'}
                            </button>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => removeClassFee(idx)}
                              className="text-rose-600 hover:text-rose-800 font-bold text-xs cursor-pointer"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
              <span className="text-xs text-slate-500">
                🔒 All updates are securely dispatched to the Super Admin approval workflow.
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={saveFees}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-6 py-2.5 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Saving...' : 'Submit Fee Structure for Super Admin Approval 🚀'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Facilities */}
      {activeTab === 'facilities' && (
        <div id="facilities" className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-navy flex items-center gap-2">
                  <span>Campus Facilities &amp; Amenities</span>
                  <span className="rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5">
                    {facilities.length} Selected
                  </span>
                </h2>
                <p className="text-xs text-slate-500">
                  Select all available facilities to appear in search filters and highlight badges on your school card.
                </p>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={saveFacilities}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-60 shrink-0"
              >
                {busy ? 'Saving...' : 'Submit Facilities →'}
              </button>
            </div>

            {/* Categorized Facilities Checkboxes */}
            <div className="space-y-5">
              {ALL_FACILITIES.map((cat) => (
                <div key={cat.category} className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {cat.category}
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                    {cat.items.map((item) => {
                      const selected = facilities.includes(item)
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleFacility(item)}
                          className={`p-3 rounded-xl border text-xs font-semibold text-left transition flex items-center justify-between gap-2 cursor-pointer ${
                            selected
                              ? 'bg-blue-50/80 border-blue-400 text-blue-900 shadow-2xs'
                              : 'bg-slate-50/50 border-slate-200 text-slate-600 hover:bg-slate-100/70'
                          }`}
                        >
                          <span className="truncate">{item}</span>
                          <span
                            className={`size-4 rounded flex items-center justify-center text-[10px] font-bold shrink-0 ${
                              selected ? 'bg-blue-600 text-white' : 'border border-slate-300'
                            }`}
                          >
                            {selected ? '✓' : ''}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Custom Facility Add */}
            <form onSubmit={addCustomFacility} className="pt-2 flex items-center gap-2 max-w-md">
              <input
                type="text"
                value={customFacility}
                onChange={(e) => setCustomFacility(e.target.value)}
                placeholder="Add custom facility (e.g. Horse Riding, Pottery)"
                className="flex-1 h-9 rounded-xl border border-slate-200 bg-slate-50/50 px-3 text-xs text-navy outline-none focus:border-blue-500 focus:bg-white"
              />
              <button
                type="submit"
                className="h-9 px-4 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer transition shrink-0"
              >
                + Add
              </button>
            </form>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={saveFacilities}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Saving...' : 'Submit Facilities for Review →'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 6: FAQs */}
      {activeTab === 'faqs' && (
        <div id="faqs" className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-navy flex items-center gap-2">
                  <span>Institutional Admission FAQs</span>
                  <span className="rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5">
                    {faqs.length} FAQs
                  </span>
                </h2>
                <p className="text-xs text-slate-500">
                  Provide instant answers to prospective families visiting your public profile.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={resetRecommendedFaqs}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  Load Presets
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={saveFaqs}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'Saving...' : 'Submit FAQs for Review →'}
                </button>
              </div>
            </div>

            {/* FAQs List */}
            <div className="space-y-4">
              {faqs.map((faq, idx) => (
                <div key={faq.id} className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-blue-700">Question #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeFaqItem(faq.id)}
                      className="text-xs font-bold text-rose-600 hover:text-rose-800 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Question</label>
                    <input
                      type="text"
                      value={faq.question}
                      onChange={(e) => updateFaqItem(faq.id, 'question', e.target.value)}
                      placeholder="e.g. What is the admission deadline?"
                      className="w-full h-8.5 rounded-xl border border-slate-200 bg-white px-3 text-xs text-navy outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Answer</label>
                    <textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => updateFaqItem(faq.id, 'answer', e.target.value)}
                      placeholder="Detailed answer for parents..."
                      className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-navy outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={addFaqItem}
                className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-blue-400 bg-blue-50/60 px-4 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 transition cursor-pointer"
              >
                <span>+ Add Another FAQ</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={saveFaqs}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Saving...' : 'Submit FAQs for Review →'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 7: Important Dates & Admission Deadlines */}
      {activeTab === 'dates' && (
        <div id="dates" className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-navy flex items-center gap-2">
                    <span>Important Admission Dates &amp; Milestones</span>
                    <span className="rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold px-2 py-0.5">
                      {importantDates.length} Scheduled
                    </span>
                  </h2>
                  {datesApprovalStatus === 'pending' ? (
                    <span className="rounded-full bg-amber-500/10 text-amber-800 border border-amber-300 text-[10px] font-bold px-2.5 py-0.5 flex items-center gap-1">
                      <span>⏳</span>
                      <span>Pending Super Admin Approval</span>
                    </span>
                  ) : datesApprovalStatus === 'approved' ? (
                    <span className="rounded-full bg-emerald-500/10 text-emerald-800 border border-emerald-300 text-[10px] font-bold px-2.5 py-0.5 flex items-center gap-1">
                      <span>✓</span>
                      <span>Live &amp; Approved by Super Admin</span>
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Manage deadlines, test schedules, and tour dates. All dates submitted by school owners require Super Admin approval before going live.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setImportantDates(DEFAULT_IMPORTANT_DATES)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  Load Recommended
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={saveImportantDates}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'Submitting...' : 'Submit Dates for Super Admin Approval 🚀'}
                </button>
              </div>
            </div>

            {/* Approval Notice Banner */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 flex items-start gap-3 text-xs">
              <span className="text-base shrink-0">🛡️</span>
              <div className="space-y-0.5">
                <p className="font-bold text-amber-950">Super Admin Approval Workflow Required</p>
                <p className="text-amber-900 leading-relaxed">
                  Before owner dates appear on your live school profile, homepage admission dates directory, and student account notifications, the Super Admin team reviews and approves them. Once approved, all dates automatically synchronize across the platform.
                </p>
              </div>
            </div>

            {/* Add New Date Card */}
            <div className="rounded-2xl border border-blue-200/80 bg-blue-50/40 p-4 sm:p-5 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                <span>➕</span>
                <span>Add New Admission Milestone / Important Date</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Event / Milestone Title *
                  </label>
                  <input
                    type="text"
                    value={newDateTitle}
                    onChange={(e) => setNewDateTitle(e.target.value)}
                    placeholder="e.g. Session 2027-28 Application Deadline"
                    className="w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs text-navy outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Date & Year *
                  </label>
                  <input
                    type="text"
                    value={newDateValue}
                    onChange={(e) => setNewDateValue(e.target.value)}
                    placeholder="e.g. 30 Nov 2026"
                    className="w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs text-navy outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Event Type
                  </label>
                  <select
                    value={newDateCategory}
                    onChange={(e) => setNewDateCategory(e.target.value as SchoolImportantDate['category'])}
                    className="w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs text-navy outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="deadline">Application Deadline</option>
                    <option value="exam">Entrance Assessment / Exam</option>
                    <option value="interview">Parent & Candidate Interview</option>
                    <option value="tour">Campus Tour / Open Day</option>
                    <option value="opening">Registration Form Opening</option>
                    <option value="result">Document Due / Merit List</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Status Tag
                  </label>
                  <select
                    value={newDateStatus}
                    onChange={(e) => setNewDateStatus(e.target.value as SchoolImportantDate['status'])}
                    className="w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs text-navy outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="closing_soon">Closes Soon / Urgent</option>
                    <option value="open">Open / Active</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Instructions / Note for Parents (Optional)
                  </label>
                  <input
                    type="text"
                    value={newDateNotes}
                    onChange={(e) => setNewDateNotes(e.target.value)}
                    placeholder="e.g. Online portal closes at 11:59 PM. Admit cards will be emailed."
                    className="w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs text-navy outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={addImportantDate}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
                >
                  <span>+ Add Date to Schedule</span>
                </button>
              </div>
            </div>

            {/* List of Configured Important Dates */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Configured Important Dates ({importantDates.length})
              </h3>

              {importantDates.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
                  No important dates listed yet. Add a deadline or entrance exam date above.
                </div>
              ) : (
                importantDates.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-slate-200/90 bg-white hover:border-slate-300 transition shadow-2xs"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-blue-50 border border-blue-100 text-blue-900 font-bold">
                        <span className="text-[10px] leading-tight text-blue-600 uppercase">
                          {item.date.split(' ')[1] || 'DATE'}
                        </span>
                        <span className="text-sm leading-tight">
                          {item.date.split(' ')[0] || String(idx + 1)}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs sm:text-sm font-bold text-[#0e1f4d]">
                            {item.title}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              item.status === 'closing_soon'
                                ? 'bg-amber-100 text-amber-900'
                                : item.status === 'open'
                                  ? 'bg-emerald-100 text-emerald-900'
                                  : 'bg-blue-100 text-blue-900'
                            }`}
                          >
                            {item.status === 'closing_soon'
                              ? 'Closes Soon'
                              : item.status === 'open'
                                ? 'Admissions Open'
                                : 'Upcoming'}
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            {item.category.replace('_', ' ').toUpperCase()}
                          </span>
                        </div>

                        <p className="text-xs text-slate-500">
                          Date: <span className="font-semibold text-slate-700">{item.date}</span>
                          {item.notes && (
                            <> · <span className="text-slate-600">{item.notes}</span></>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <button
                        type="button"
                        onClick={() => removeImportantDate(item.id)}
                        className="rounded-lg border border-rose-200 bg-rose-50/60 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={saveImportantDates}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Saving...' : 'Save & Publish Important Dates →'}
              </button>
            </div>
          </div>
        </div>
      )}

      <AccountSecurityCard email={owner?.email || ''} onEmailUpdated={() => void reload()} />
    </div>
  )
}

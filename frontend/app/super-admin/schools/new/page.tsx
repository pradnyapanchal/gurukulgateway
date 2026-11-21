'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/admin-api'

type SchoolCategory = 'Boarding School' | 'Day School' | 'Play School' | 'Day Cum Boarding'
type SchoolStatus = 'approved' | 'draft' | 'pending' | 'suspended'

interface ClassFeeRow {
  className: string
  session: string
  annualFee: number
  monthlyFee: number
  oneTimeFee: number
  applyBy: string
  open: boolean
  minAge: string
}

interface UrgentDateRow {
  id: string
  title: string
  date: string
  isUrgent: boolean
  notifyStudents: boolean
  notes?: string | undefined
}

interface VideoRow {
  title: string
  youtubeId: string
}

interface ResultRow {
  year: number
  board: string
  level: string
  passPercent: number
  distinction: number
  topScore: string
}

interface FaqRow {
  q: string
  a: string
}

interface GalleryPhoto {
  url: string
  label: string
}

const PLAY_SCHOOL_CLASSES = ['Toddler', 'Playgroup', 'Nursery', 'KG', 'LKG', 'UKG']
const STANDARD_CLASSES = [
  'Nursery', 'LKG', 'UKG',
  'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
  'Class 11', 'Class 12'
]

const ALL_BOARDS = ['CBSE', 'ICSE', 'State Board', 'IB', 'IGCSE', 'Cambridge', 'Montessori', 'Play School Curriculum']
const ALL_MEDIUMS = ['English', 'Hindi', 'Bilingual (English & Hindi)', 'Regional']
const COMMON_LANGUAGES = ['English', 'Hindi', 'Sanskrit', 'French', 'German', 'Spanish', 'Urdu', 'Punjabi']

const DEFAULT_FACILITY_CATALOG: Record<string, string[]> = {
  Academics: ['Smart Classrooms', 'Science Labs', 'Physics Lab', 'Chemistry Lab', 'Biology Lab', 'Computer Lab', 'Library', 'Language Lab', 'Robotics Lab', 'Auditorium'],
  Sports: ['Cricket Ground', 'Football Field', 'Basketball Court', 'Swimming Pool', 'Obstacle Course / NCC Ground', 'Indoor Badminton Court', 'Lawn Tennis Court', 'Horse Riding', 'Gymnasium', 'Athletics Track', 'Shooting Range'],
  Residential: ['AC Hostels', 'Non-AC Hostels', 'Hygienic Mess / Dining Hall', '24x7 Power Backup', 'RO Drinking Water', '24x7 Security & CCTV', 'Medical Infirmary & Doctor', 'Laundry Service', 'Pastoral Care & Warden'],
  CoCurricular: ['NDA Preparation Wing', 'SSB Interview Coaching', 'Music & Dance Studios', 'Art & Craft Room', 'Martial Arts', 'Wi-Fi Campus', 'GPS Enabled Buses', 'Debate & Drama Society']
}

const DEFAULT_DOCS_REQ = [
  'Birth Certificate',
  'Transfer Certificate (TC)',
  'Previous Academic Report / Marks Sheet',
  'Passport Size Photographs (Student & Parents)',
  'Aadhaar Card (Student & Parents)',
  'Medical Fitness & Immunization Record'
]

const DEFAULT_DOCS_OPT = [
  'Caste / Category Certificate (if applicable)',
  'Sports / NCC / Extracurricular Achievement Certificates',
  'Income Certificate for Fee Concession / Scholarship'
]

const DEFAULT_ADMISSION_STEPS = [
  'Online Registration & Application Submission',
  'Written Entrance Aptitude & Academic Assessment',
  'Physical Fitness Test & Candidate Interaction',
  'Document Verification & Admission Fee Payment'
]

const LOCAL_STORAGE_KEY = 'gurukul_admin_add_school_draft_v2'

export default function NewSchoolWizardPage() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState<number>(1)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [draftSavedTime, setDraftSavedTime] = useState<string | null>(null)

  // STEP 1: CATEGORY & CLASSIFICATION
  const [category, setCategory] = useState<SchoolCategory>('Boarding School')
  const [boardingType, setBoardingType] = useState('Full Boarding')
  const [gender, setGender] = useState<'Co-ed' | 'Boys' | 'Girls'>('Co-ed')
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [branchName, setBranchName] = useState('')
  const [founded, setFounded] = useState<string>('2014')
  const [affiliationNo, setAffiliationNo] = useState('')
  const [selectedBoards, setSelectedBoards] = useState<string[]>(['CBSE', 'State Board'])
  const [medium, setMedium] = useState('English')
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(['English', 'Hindi', 'Sanskrit'])

  // STEP 2: LOCATION & CONTACT
  const [address, setAddress] = useState('')
  const [locality, setLocality] = useState('')
  const [area, setArea] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [pincode, setPincode] = useState('')
  const [lat, setLat] = useState<string>('')
  const [lng, setLng] = useState<string>('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('')
  const [socialFb, setSocialFb] = useState('')
  const [socialInsta, setSocialInsta] = useState('')
  const [socialYt, setSocialYt] = useState('')
  const [socialX, setSocialX] = useState('')
  const [socialLinkedin, setSocialLinkedin] = useState('')
  const [socialWhatsapp, setSocialWhatsapp] = useState('')

  // STEP 3: ACADEMICS & CAMPUS METRICS
  const [selectedClasses, setSelectedClasses] = useState<string[]>([
    'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'
  ])
  const [customClasses, setCustomClasses] = useState<string[]>([])
  const [newCustomClass, setNewCustomClass] = useState('')
  const [academicSession, setAcademicSession] = useState('2027-28')
  const [schoolTiming, setSchoolTiming] = useState('Residential Schedule (24×7 Pastoral Care)')
  const [studentCount, setStudentCount] = useState<number | ''>(450)
  const [teacherCount, setTeacherCount] = useState<number | ''>(32)
  const [studentTeacherRatio, setStudentTeacherRatio] = useState('14:1')
  const [campusSize, setCampusSize] = useState('25 Acres')
  const [description, setDescription] = useState('')
  const [about, setAbout] = useState('')
  const [highlights, setHighlights] = useState<string[]>([
    'Premier Defence & Armed Forces Preparatory Campus',
    'Rigorous NDA & SSB Interview Coaching with Ex-Servicemen Officers',
    'Comprehensive Sports Complex with Obstacle & Physical Training Grounds',
    'CBSE & State Board Integrated Holistic Academic Curriculum',
    'Nutritious Balanced Meals & 24x7 Doctor / Pastoral Care'
  ])
  const [newHighlight, setNewHighlight] = useState('')

  // STEP 4: FEES & FEE STRUCTURE
  const [feeMin, setFeeMin] = useState<number>(225000)
  const [feeMax, setFeeMax] = useState<number>(240000)
  const [feeLabel, setFeeLabel] = useState('per year, incl. boarding (indicative)')
  const [applicationFee, setApplicationFee] = useState<number>(1000)
  const [feesNote, setFeesNote] = useState(
    'Fees shown are approximate for {session}. Includes tuition, hostel accommodation, and mess charges. Please confirm the latest schedule with the academy administration.'
  )
  const [classFees, setClassFees] = useState<ClassFeeRow[]>([])
  // Manual class fee row inputs
  const [manualFeeClass, setManualFeeClass] = useState('')
  const [manualFeeSession, setManualFeeSession] = useState('2027-28')
  const [manualFeeAnnual, setManualFeeAnnual] = useState<number | ''>(235000)
  const [manualFeeMonthly, setManualFeeMonthly] = useState<number | ''>('')
  const [manualFeeOneTime, setManualFeeOneTime] = useState<number | ''>(15000)
  const [manualFeeApplyBy, setManualFeeApplyBy] = useState('30 Nov 2026')
  const [manualFeeMinAge, setManualFeeMinAge] = useState('8+ Years')
  const [manualFeeOpen, setManualFeeOpen] = useState(true)

  // STEP 5: FACILITIES & AMENITIES
  const [facilityCatalog, setFacilityCatalog] = useState<Record<string, string[]>>(DEFAULT_FACILITY_CATALOG)
  const [newFacilityForCat, setNewFacilityForCat] = useState<Record<string, string>>({})
  const [newCategoryName, setNewCategoryName] = useState('')
  const [hostel, setHostel] = useState(true)
  const [facilities, setFacilities] = useState<string[]>([
    'Smart Classrooms', 'Science Labs', 'Library', 'Computer Lab', 'Obstacle Course / NCC Ground',
    'Cricket Ground', 'Football Field', 'Gymnasium', 'Shooting Range', 'AC Hostels',
    'Hygienic Mess / Dining Hall', '24x7 Power Backup', 'RO Drinking Water', '24x7 Security & CCTV',
    'Medical Infirmary & Doctor', 'NDA Preparation Wing', 'SSB Interview Coaching'
  ])
  const [customFacility, setCustomFacility] = useState('')

  // STEP 6: MEDIA, GALLERY & VIDEO TOURS
  const [logoUrl, setLogoUrl] = useState('')
  const [coverUrl, setCoverUrl] = useState('')
  const [gallery, setGallery] = useState<GalleryPhoto[]>([
    { url: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=1200&auto=format&fit=crop&q=80', label: 'Campus Overview' },
    { url: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=1200&auto=format&fit=crop&q=80', label: 'Academic & Training Block' },
    { url: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?w=1200&auto=format&fit=crop&q=80', label: 'Sports & Parade Ground' }
  ])
  const [newPhotoUrl, setNewPhotoUrl] = useState('')
  const [newPhotoLabel, setNewPhotoLabel] = useState('')
  const [videos, setVideos] = useState<VideoRow[]>([
    { title: 'Campus Tour & Cadet Training Routine', youtubeId: 'dQw4w9WgXcQ' }
  ])
  const [newVideoTitle, setNewVideoTitle] = useState('')
  const [newVideoId, setNewVideoId] = useState('')

  // STEP 7: ADMISSIONS, DATES & DOCUMENTS
  const [admissionsOpen, setAdmissionsOpen] = useState(true)
  const [deadlineDate, setDeadlineDate] = useState('30 Nov 2026')
  const [urgentDates, setUrgentDates] = useState<UrgentDateRow[]>([
    {
      id: 'urg-1',
      title: 'Entrance Aptitude & Assessment Session',
      date: '15 Dec 2026',
      isUrgent: false,
      notifyStudents: true,
      notes: 'Admit cards will be available in student panel 7 days prior.'
    },
    {
      id: 'urg-2',
      title: 'Personal Interaction & Medical Fitness Slot',
      date: '20 Dec 2026',
      isUrgent: false,
      notifyStudents: false,
      notes: 'Mandatory on-campus physical verification.'
    }
  ])
  const [newUrgentTitle, setNewUrgentTitle] = useState('')
  const [newUrgentDate, setNewUrgentDate] = useState('')
  const [newUrgentIsUrgent, setNewUrgentIsUrgent] = useState(false)
  const [newUrgentNotify, setNewUrgentNotify] = useState(true)
  const [newUrgentNotes, setNewUrgentNotes] = useState('')

  const [admissionSteps, setAdmissionSteps] = useState<string[]>(DEFAULT_ADMISSION_STEPS)
  const [newStepText, setNewStepText] = useState('')
  const [docsRequired, setDocsRequired] = useState<string[]>(DEFAULT_DOCS_REQ)
  const [newDocReq, setNewDocReq] = useState('')
  const [docsOptional, setDocsOptional] = useState<string[]>(DEFAULT_DOCS_OPT)
  const [newDocOpt, setNewDocOpt] = useState('')

  // STEP 8: RESULTS & FAQS
  const [results, setResults] = useState<ResultRow[]>([
    { year: 2026, board: 'CBSE', level: 'Class 12 & NDA', passPercent: 99.2, distinction: 84.5, topScore: 'AIR 38 (NDA) / 97.4%' },
    { year: 2025, board: 'CBSE', level: 'Class 10', passPercent: 100, distinction: 88.0, topScore: '98.2%' }
  ])
  const [newResultYear, setNewResultYear] = useState<number>(2026)
  const [newResultBoard, setNewResultBoard] = useState('CBSE')
  const [newResultLevel, setNewResultLevel] = useState('Class 12')
  const [newResultPass, setNewResultPass] = useState<number>(99)
  const [newResultDistinction, setNewResultDistinction] = useState<number>(85)
  const [newResultTopScore, setNewResultTopScore] = useState('')

  const [faqs, setFaqs] = useState<FaqRow[]>([
    {
      q: 'What makes this academy unique compared to conventional schools?',
      a: 'We combine rigorous CBSE/State academic education with disciplined military routine, physical conditioning, obstacle training, and specialized NDA/SSB guidance mentored by retired armed forces officers.'
    },
    {
      q: 'Is boarding accommodation mandatory for admitted cadets?',
      a: 'Yes, full residential boarding is required to maintain the regimented daily routine, morning physical drills, supervised evening study hours, and team building.'
    },
    {
      q: 'What is the admission and entrance test procedure?',
      a: 'Candidates undergo an online registration, followed by a written entrance examination evaluating Mathematics, General Science and English, followed by a physical fitness test and personal interview.'
    }
  ])
  const [newFaqQ, setNewFaqQ] = useState('')
  const [newFaqA, setNewFaqA] = useState('')

  // STEP 9: PUBLICATION, STATUS & REVIEW
  const [status, setStatus] = useState<SchoolStatus>('approved')
  const [isVerified, setIsVerified] = useState(true)
  const [isPartner, setIsPartner] = useState(false)
  const [isRecommended, setIsRecommended] = useState(false)

  const cleanSlug = (n: string, loc: string, c: string) => {
    return [n, loc, c]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  }

  const handleNameChange = (val: string) => {
    setName(val)
    if (!slug || slug === cleanSlug(name, locality, city)) {
      setSlug(cleanSlug(val, locality, city))
    }
  }

  const handleCategoryChange = (cat: SchoolCategory) => {
    setCategory(cat)
    if (cat === 'Play School') {
      setSelectedClasses(['Playgroup', 'Nursery', 'LKG', 'UKG'])
      setSelectedBoards(['Montessori', 'Play School Curriculum'])
      setHostel(false)
      setBoardingType('None')
      setFeeMin(30000)
      setFeeMax(90000)
      setFeeLabel('per month · indicative')
      setSchoolTiming('9:00 AM – 1:00 PM')
    } else if (cat === 'Boarding School') {
      setSelectedClasses(['Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'])
      setSelectedBoards(['CBSE', 'State Board'])
      setHostel(true)
      setBoardingType('Full Boarding')
      setFeeMin(225000)
      setFeeMax(240000)
      setFeeLabel('per year, incl. boarding (indicative)')
      setSchoolTiming('Residential Schedule (24×7 Pastoral Care)')
    } else {
      setSelectedClasses(['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'])
      setSelectedBoards(['CBSE'])
      setHostel(false)
      setBoardingType('None')
      setFeeMin(60000)
      setFeeMax(150000)
      setFeeLabel('per year (indicative)')
      setSchoolTiming('8:00 AM – 2:30 PM')
    }
  }

  const handleAddCustomClass = () => {
    if (!newCustomClass.trim()) return
    const cls = newCustomClass.trim()
    if (!customClasses.includes(cls)) {
      setCustomClasses((prev) => [...prev, cls])
    }
    if (!selectedClasses.includes(cls)) {
      setSelectedClasses((prev) => [...prev, cls])
    }
    setNewCustomClass('')
  }

  const updateClassFee = (index: number, patch: Partial<ClassFeeRow>) => {
    setClassFees((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)))
  }

  const handleManualAddClassFee = () => {
    const clsName = manualFeeClass.trim() || (selectedClasses[0] || 'Class 1')
    const annual = typeof manualFeeAnnual === 'number' ? manualFeeAnnual : 0
    const monthly = typeof manualFeeMonthly === 'number' && manualFeeMonthly > 0 ? manualFeeMonthly : Math.round(annual / 12)
    const oneTime = typeof manualFeeOneTime === 'number' ? manualFeeOneTime : 0
    const newRow: ClassFeeRow = {
      className: clsName,
      session: manualFeeSession.trim() || academicSession,
      annualFee: annual,
      monthlyFee: monthly,
      oneTimeFee: oneTime,
      applyBy: manualFeeApplyBy.trim() || deadlineDate,
      open: manualFeeOpen,
      minAge: manualFeeMinAge.trim() || 'Age Criteria'
    }
    setClassFees((prev) => [...prev, newRow])
    setManualFeeClass('')
  }

  const autoGenerateClassFees = () => {
    const rows: ClassFeeRow[] = selectedClasses.map((cls) => {
      const isBoarding = category === 'Boarding School'
      const baseFee = isBoarding ? Math.round(feeMin + (feeMax - feeMin) * 0.5) : feeMin
      return {
        className: cls,
        session: academicSession,
        annualFee: baseFee,
        monthlyFee: Math.round(baseFee / 12),
        oneTimeFee: 15000,
        applyBy: deadlineDate,
        open: true,
        minAge: cls.includes('Class') ? `${parseInt(cls.replace('Class', '').trim()) + 5} Years` : '3 Years'
      }
    })
    setClassFees(rows)
  }

  // Facilities Customization Handlers
  const addFacilityToCategory = (cat: string, item: string) => {
    const trimmed = item.trim()
    if (!trimmed) return
    setFacilityCatalog((prev) => {
      const existing = prev[cat] || []
      if (existing.includes(trimmed)) return prev
      return { ...prev, [cat]: [...existing, trimmed] }
    })
    if (!facilities.includes(trimmed)) {
      setFacilities((prev) => [...prev, trimmed])
    }
    setNewFacilityForCat((prev) => ({ ...prev, [cat]: '' }))
  }

  const removeFacilityFromCategory = (cat: string, item: string) => {
    setFacilityCatalog((prev) => ({
      ...prev,
      [cat]: (prev[cat] || []).filter((f) => f !== item)
    }))
    setFacilities((prev) => prev.filter((f) => f !== item))
  }

  const handleCreateFacilityCategory = () => {
    const catName = newCategoryName.trim()
    if (!catName) return
    if (!facilityCatalog[catName]) {
      setFacilityCatalog((prev) => ({ ...prev, [catName]: [] }))
    }
    setNewCategoryName('')
  }

  // Urgent Dates Handlers
  const handleAddUrgentDate = () => {
    if (!newUrgentTitle.trim() || !newUrgentDate.trim()) return
    const newRow: UrgentDateRow = {
      id: `urg-${Date.now()}`,
      title: newUrgentTitle.trim(),
      date: newUrgentDate.trim(),
      isUrgent: newUrgentIsUrgent,
      notifyStudents: newUrgentNotify,
      notes: newUrgentNotes.trim() || undefined
    }
    setUrgentDates((prev) => [...prev, newRow])
    setNewUrgentTitle('')
    setNewUrgentDate('')
    setNewUrgentNotes('')
  }

  const removeUrgentDate = (id: string) => {
    setUrgentDates((prev) => prev.filter((d) => d.id !== id))
  }

  const loadAbhyaasSample = () => {
    handleCategoryChange('Boarding School')
    setName('Abhyaas Defence Academy')
    setLocality('Kangar Morh')
    setArea('Kot Bhalwal')
    setCity('Jammu')
    setState('Jammu and Kashmir')
    setPincode('181122')
    setAddress('Kangar Morh, Kot Bhalwal, Jammu, Jammu and Kashmir - 181122')
    setSlug('abhyaas-defence-academy-kangar-morh-kot-bhalwal-jammu')
    setFounded('2014')
    setAffiliationNo('CBSE/JK/DEF/8401')
    setSelectedBoards(['CBSE', 'State Board'])
    setGender('Co-ed')
    setMedium('English')
    setSelectedLanguages(['English', 'Hindi', 'Sanskrit'])
    setFeeMin(225000)
    setFeeMax(240000)
    setFeeLabel('per year, incl. boarding (indicative)')
    setApplicationFee(1500)
    setHostel(true)
    setBoardingType('Full Boarding')
    setSchoolTiming('Residential 24×7 Military Schedule')
    setStudentCount(520)
    setTeacherCount(38)
    setStudentTeacherRatio('14:1')
    setCampusSize('25 Acres')
    setPhone('+91 94191 88234')
    setEmail('admissions@abhyaasdefenceacademy.com')
    setWebsite('https://abhyaasdefenceacademy.com')
    setSocialFb('https://facebook.com/abhyaasdefence')
    setSocialInsta('https://instagram.com/abhyaasdefence')
    setSocialYt('https://youtube.com/@abhyaasdefence')
    setDescription(
      'Abhyaas Defence Academy in Kot Bhalwal, Jammu is a premier residential defence preparatory boarding institution offering CBSE and State Board curriculum integrated with specialized NDA, SSB, and physical fitness coaching.'
    )
    setAbout(
      'Established in 2014, Abhyaas Defence Academy stands as Jammu & Kashmir\'s vanguard residential institution dedicated to nurturing the next generation of military officers, defence leaders, and nation builders.\n\nSet across a lush 25-acre foothill campus in Kot Bhalwal, the academy seamlessly bridges academic excellence under CBSE with disciplined paramilitary conditioning, obstacle training, leadership drills, and intensive SSB interview orientation guided by distinguished retired defence veterans.'
    )
    setCoverUrl('https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=1600&auto=format&fit=crop&q=80')
    setLogoUrl('https://images.unsplash.com/photo-1599305445671-ac291c95aaa9?w=300&auto=format&fit=crop&q=80')
    setSelectedClasses(['Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'])
    autoGenerateClassFees()
    setStatus('approved')
    setIsVerified(true)
    setIsPartner(true)
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY)
      if (saved) {
        const d = JSON.parse(saved)
        if (d.name) setName(d.name)
        if (d.slug) setSlug(d.slug)
        if (d.category) setCategory(d.category)
        if (d.city) setCity(d.city)
        if (d.state) setState(d.state)
        if (d.feeMin) setFeeMin(d.feeMin)
        if (d.feeMax) setFeeMax(d.feeMax)
        if (d.address) setAddress(d.address)
        if (d.phone) setPhone(d.phone)
        if (d.email) setEmail(d.email)
        if (d.website) setWebsite(d.website)
        if (d.about) setAbout(d.about)
        if (d.description) setDescription(d.description)
        if (d.classFees && Array.isArray(d.classFees)) setClassFees(d.classFees)
        setDraftSavedTime('Restored draft from browser storage')
      }
    } catch {}
  }, [])

  const saveDraft = () => {
    try {
      const draft = {
        name, slug, category, boardingType, gender, branchName, founded, affiliationNo,
        selectedBoards, medium, selectedLanguages, address, locality, area, city, state,
        pincode, lat, lng, phone, email, website, socialFb, socialInsta, socialYt, socialX,
        socialLinkedin, socialWhatsapp, selectedClasses, customClasses, academicSession, schoolTiming,
        studentCount, teacherCount, studentTeacherRatio, campusSize, description, about,
        highlights, feeMin, feeMax, feeLabel, applicationFee, feesNote, classFees, hostel,
        facilities, facilityCatalog, logoUrl, coverUrl, gallery, videos, admissionsOpen,
        deadlineDate, urgentDates, admissionSteps, docsRequired,
        docsOptional, results, faqs, status, isVerified, isPartner, isRecommended
      }
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(draft))
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      setDraftSavedTime(`✓ Auto-saved at ${timeStr}`)
    } catch {}
  }

  const clearDraft = () => {
    if (confirm('Are you sure you want to clear this draft and reset all fields?')) {
      localStorage.removeItem(LOCAL_STORAGE_KEY)
      window.location.reload()
    }
  }

  const goToStep = (step: number) => {
    saveDraft()
    setCurrentStep(step)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSaveSchool = async () => {
    if (!name.trim()) {
      setErrorMsg('School Name is required in Step 1.')
      goToStep(1)
      return
    }
    if (!city.trim() || !state.trim()) {
      setErrorMsg('City and State are required in Step 2.')
      goToStep(2)
      return
    }

    setSubmitting(true)
    setErrorMsg(null)

    const social: Record<string, string> = {}
    if (socialFb) social.facebook = socialFb.trim()
    if (socialInsta) social.instagram = socialInsta.trim()
    if (socialYt) social.youtube = socialYt.trim()
    if (socialX) social.x = socialX.trim()
    if (socialLinkedin) social.linkedin = socialLinkedin.trim()
    if (socialWhatsapp) social.whatsapp = socialWhatsapp.trim()

    const finalSlug = slug.trim() || cleanSlug(name, locality, city)

    const payload = {
      name: name.trim(),
      slug: finalSlug,
      type: category,
      boardingType: category === 'Boarding School' ? boardingType : 'None',
      branchName: branchName.trim() || undefined,
      founded: founded ? parseInt(founded, 10) : undefined,
      affiliationNo: affiliationNo.trim() || undefined,
      gender,
      boards: selectedBoards,
      medium,
      languages: selectedLanguages,

      address: address.trim() || undefined,
      locality: locality.trim() || undefined,
      area: area.trim() || undefined,
      city: city.trim(),
      state: state.trim(),
      pincode: pincode.trim() || undefined,
      lat: lat ? parseFloat(lat) : undefined,
      lng: lng ? parseFloat(lng) : undefined,
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      website: website.trim() || undefined,
      social: Object.keys(social).length > 0 ? social : undefined,

      classes: selectedClasses.length > 0 ? selectedClasses.join(', ') : (category === 'Play School' ? 'Playgroup to UKG' : 'Class 1 to 12'),
      academicSession,
      schoolTiming: schoolTiming.trim() || undefined,
      studentCount: typeof studentCount === 'number' ? studentCount : undefined,
      teacherCount: typeof teacherCount === 'number' ? teacherCount : undefined,
      studentTeacherRatio: studentTeacherRatio.trim() || undefined,
      campusSize: campusSize.trim() || undefined,
      description: description.trim() || undefined,
      about: about.trim() || undefined,
      highlights: highlights.filter(Boolean),

      feeMin: Number(feeMin) || 0,
      feeMax: Number(feeMax) || 0,
      feeLabel: feeLabel.trim() || undefined,
      applicationFee: Number(applicationFee) || 0,
      feesNote: feesNote.trim() || undefined,
      classFees: classFees.length > 0 ? classFees : undefined,

      hostel: category === 'Boarding School' ? hostel : false,
      facilities: facilities.filter(Boolean),

      logo: logoUrl.trim() || undefined,
      image: coverUrl.trim() || undefined,
      gallery: gallery.map((g) => g.url).filter(Boolean),
      videos: videos.filter((v) => v.title && v.youtubeId),

      admissionsOpen,
      admissionSteps: admissionSteps.filter(Boolean),
      documentsRequired: docsRequired.filter(Boolean),
      documentsOptional: docsOptional.filter(Boolean),

      results: results.filter((r) => r.year && r.board),
      faqs: faqs.filter((f) => f.q && f.a),

      status,
      verified: isVerified,
      partner: isPartner,
      pinRecommended: isRecommended
    }

    try {
      const res = await api<any>('/admin/schools', 'POST', payload)
      const createdId = res?.data?.id || res?.data?.pk || res?.id
      const schoolKey = createdId || finalSlug

      // Sync Admission Dates to School Profile & Admission Calendar
      const schoolDatesPayload = [
        {
          id: `dt-deadline`,
          title: `Application Deadline (${academicSession})`,
          date: deadlineDate,
          category: 'deadline',
          status: 'closing_soon',
          notes: 'Online application submission & registration window.'
        },
        ...urgentDates.map((u) => ({
          id: u.id,
          title: u.title,
          date: u.date,
          category: u.isUrgent ? 'deadline' : 'exam',
          status: u.isUrgent ? 'closing_soon' : 'upcoming',
          notes: u.notes
        }))
      ]

      try {
        localStorage.setItem(`school_dates_${schoolKey}`, JSON.stringify(schoolDatesPayload))
        localStorage.setItem(`school_dates_${finalSlug}`, JSON.stringify(schoolDatesPayload))

        // Sync into gg_admission_dates_v1 for public /admissions/dates
        const existingRecords = JSON.parse(localStorage.getItem('gg_admission_dates_v1') || '[]')
        const newRecord = {
          id: `rec-${schoolKey}`,
          schoolName: name.trim(),
          city: city.trim(),
          state: state.trim(),
          board: selectedBoards.join(', ') || 'CBSE',
          opensAt: 'Now Open',
          deadline: deadlineDate,
          testDate: urgentDates[0]?.date || 'Direct / Rolling Interaction',
          sessionStarts: academicSession,
          status: 'open',
          sourceType: 'school',
          note: `Verified dates for session ${academicSession}.`
        }
        localStorage.setItem(
          'gg_admission_dates_v1',
          JSON.stringify([newRecord, ...existingRecords.filter((x: any) => x.id !== newRecord.id)])
        )

        // Notify Students in Parent & Student Panel if notifyStudents is toggled
        const urgentNotifs = urgentDates
          .filter((u) => u.notifyStudents)
          .map((u) => ({
            id: `alert-${schoolKey}-${u.id}`,
            title: `📅 ${u.isUrgent ? 'URGENT: ' : ''}${name.trim()} - ${u.title}`,
            body: `Scheduled for ${u.date}. ${u.notes || 'Please check admission timelines and documents.'}`,
            link: `/schools/${finalSlug}`,
            createdAt: new Date().toISOString()
          }))

        if (urgentNotifs.length > 0) {
          const existingAlerts = JSON.parse(localStorage.getItem('gurukul_student_panel_alerts') || '[]')
          localStorage.setItem('gurukul_student_panel_alerts', JSON.stringify([...urgentNotifs, ...existingAlerts]))
        }

        window.dispatchEvent(new Event('gurukul_school_dates_changed'))
      } catch {}

      localStorage.removeItem(LOCAL_STORAGE_KEY)
      setSuccessMsg(`✓ Institution "${name}" successfully created with all profile tabs and fields active!`)
      setTimeout(() => {
        router.push(createdId ? `/super-admin/schools/${createdId}` : '/super-admin/schools')
      }, 1500)
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to create school. Please verify all fields.')
    } finally {
      setSubmitting(false)
    }
  }

  const stepsList = [
    { num: 1, label: 'Identity & Category', icon: '🏫' },
    { num: 2, label: 'Location & Contact', icon: '📍' },
    { num: 3, label: 'Academics & Stats', icon: '📊' },
    { num: 4, label: 'Fee Structure', icon: '₹' },
    { num: 5, label: 'Facilities & Campus', icon: '🛡️' },
    { num: 6, label: 'Media & Gallery', icon: '📸' },
    { num: 7, label: 'Admissions & Dates', icon: '📝' },
    { num: 8, label: 'Results & FAQs', icon: '🏆' },
    { num: 9, label: 'Review & Publish', icon: '🚀' },
  ]

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/super-admin/schools" className="text-xs font-semibold text-blue-600 hover:underline">
              ← Back to Schools Directory
            </Link>
            <span className="text-slate-300">•</span>
            <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              Complete Profile Form (100% 1:1 Coverage)
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 mt-1">
            Add New Institution
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Full-featured 9-step institutional setup wizard with automated class scaling, fee tables, gallery, admission dates, and live preview.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadAbhyaasSample}
            className="rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold px-3.5 py-2 transition shadow-2xs cursor-pointer flex items-center gap-1.5"
            title="Pre-fills all fields with data from Abhyaas Defence Academy live profile"
          >
            <span>⚡</span>
            <span>Load Abhyaas Academy Sample</span>
          </button>
          <button
            type="button"
            onClick={saveDraft}
            className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold px-3 py-2 transition cursor-pointer"
          >
            💾 Save Draft
          </button>
          <button
            type="button"
            onClick={clearDraft}
            className="rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold px-3 py-2 transition cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      {draftSavedTime && (
        <div className="text-[11px] font-semibold text-emerald-700 bg-emerald-50/70 border border-emerald-200 rounded-xl px-4 py-2 flex items-center justify-between">
          <span>{draftSavedTime}</span>
          <span className="text-slate-400">All changes persist locally across browser sessions</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-xs font-bold text-rose-800 shadow-xs">
          ⚠️ {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs font-bold text-emerald-800 shadow-xs">
          {successMsg}
        </div>
      )}

      {/* 9-Step Progress Header Bar */}
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-1.5 text-[11px] font-semibold">
        {stepsList.map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => goToStep(s.num)}
            className={`p-2 rounded-xl border text-center transition cursor-pointer flex flex-col items-center justify-center gap-1 ${
              currentStep === s.num
                ? 'border-blue-600 bg-blue-50 text-blue-700 font-bold shadow-xs ring-1 ring-blue-500/30'
                : currentStep > s.num
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
            }`}
          >
            <span className="text-sm">{s.icon}</span>
            <span className="leading-tight text-center">{s.num}. {s.label}</span>
          </button>
        ))}
      </div>

      {/* STEP 1: IDENTITY & CATEGORY */}
      {currentStep === 1 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Step 1: School Identity &amp; Classification</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select category, institutional name, affiliation, and academic foundation.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
              Select Institution Category *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {[
                { type: 'Boarding School', icon: '🏫', desc: 'Residential campus with full boarding, pastoral care, meals, and co-curriculars.' },
                { type: 'Day School', icon: '🎓', desc: 'Standard day-schooling with bus transport, sports coaching, and K-12 schooling.' },
                { type: 'Play School', icon: '🧸', desc: 'Early childhood, nursery, playgroup, and kindergarten foundation.' },
              ].map((c) => (
                <div
                  key={c.type}
                  onClick={() => handleCategoryChange(c.type as SchoolCategory)}
                  className={`rounded-2xl border-2 p-4 cursor-pointer transition flex flex-col justify-between ${
                    category === c.type
                      ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20 shadow-xs'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div>
                    <span className="text-2xl">{c.icon}</span>
                    <h3 className="font-bold text-slate-900 text-sm mt-1">{c.type}</h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{c.desc}</p>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-slate-200/60 flex items-center justify-between text-[11px] font-bold text-blue-700">
                    <span>{category === c.type ? 'Active Selection' : 'Click to Select'}</span>
                    <span className={`h-4 w-4 rounded-full border flex items-center justify-center ${category === c.type ? 'bg-blue-600 border-blue-600 text-white text-[10px]' : 'border-slate-300'}`}>
                      {category === c.type ? '✓' : ''}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {category === 'Boarding School' && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
              <label className="block text-xs font-bold text-blue-900 mb-1">Boarding Modality</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {['Full Boarding', 'Weekly Boarding', 'Day Cum Boarding', 'Flexible / Term Boarding'].map((mod) => (
                  <button
                    key={mod}
                    type="button"
                    onClick={() => setBoardingType(mod)}
                    className={`p-2 rounded-lg border font-bold text-center transition cursor-pointer ${
                      boardingType === mod ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {mod}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Official School Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Abhyaas Defence Academy"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Branch / Campus Name</label>
              <input
                type="text"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="e.g. Kot Bhalwal Campus"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-bold text-slate-700 mb-1">Custom URL Slug</label>
              <div className="flex items-center rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs text-slate-500">
                <span>/schools/</span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="abhyaas-defence-academy-kangar-morh-kot-bhalwal-jammu"
                  className="w-full bg-transparent p-2 text-xs font-semibold text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Established / Founded Year</label>
              <input
                type="number"
                value={founded}
                onChange={(e) => setFounded(e.target.value)}
                placeholder="2014"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Affiliation / Registration No.</label>
              <input
                type="text"
                value={affiliationNo}
                onChange={(e) => setAffiliationNo(e.target.value)}
                placeholder="e.g. CBSE/AFF/730045"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Gender Composition</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as any)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="Co-ed">Co-educational (Co-ed)</option>
                <option value="Boys">Boys Only</option>
                <option value="Girls">Girls Only</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Medium of Instruction</label>
              <select
                value={medium}
                onChange={(e) => setMedium(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {ALL_MEDIUMS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Affiliation Boards</label>
              <div className="flex flex-wrap gap-1.5">
                {ALL_BOARDS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() =>
                      setSelectedBoards((prev) =>
                        prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]
                      )
                    }
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold border transition cursor-pointer ${
                      selectedBoards.includes(b)
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {selectedBoards.includes(b) ? '✓ ' : '+ '} {b}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-bold text-slate-700 mb-1">Languages Taught</label>
              <div className="flex flex-wrap gap-1.5">
                {COMMON_LANGUAGES.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() =>
                      setSelectedLanguages((prev) =>
                        prev.includes(lang) ? prev.filter((x) => x !== lang) : [...prev, lang]
                      )
                    }
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold border transition cursor-pointer ${
                      selectedLanguages.includes(lang)
                        ? 'bg-purple-600 border-purple-600 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {selectedLanguages.includes(lang) ? '✓ ' : '+ '} {lang}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => goToStep(2)}
              className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer"
            >
              Continue to Location &amp; Contact →
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: LOCATION & CONTACT */}
      {currentStep === 2 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Step 2: Location, Campus Address &amp; Contact Channels</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Exact physical address, Google map coordinates, helpline numbers, and official social media handles.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-bold text-slate-700 mb-1">Complete Campus Address *</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Kangar Morh, Kot Bhalwal, Jammu, Jammu and Kashmir - 181122"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Locality / Landmark</label>
              <input
                type="text"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="e.g. Kangar Morh"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Area / Sector</label>
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. Kot Bhalwal"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">City *</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Jammu"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">State / UT *</label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="e.g. Jammu and Kashmir"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">PIN / Postal Code</label>
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="e.g. 181122"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Coordinates (Latitude, Longitude)</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  placeholder="32.8123"
                  className="rounded-xl border border-slate-300 p-2 text-xs"
                />
                <input
                  type="text"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  placeholder="74.8321"
                  className="rounded-xl border border-slate-300 p-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Admissions Phone / Helpline</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +91 94191 88234"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Official Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admissions@abhyaasdefence.com"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Official Website URL</label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://abhyaasdefence.com"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              🌐 Official Social Channels &amp; Messenger Links
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <span className="text-[11px] font-bold text-slate-600">Facebook URL</span>
                <input
                  type="text"
                  value={socialFb}
                  onChange={(e) => setSocialFb(e.target.value)}
                  placeholder="https://facebook.com/abhyaasdefence"
                  className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs mt-1"
                />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-600">Instagram URL</span>
                <input
                  type="text"
                  value={socialInsta}
                  onChange={(e) => setSocialInsta(e.target.value)}
                  placeholder="https://instagram.com/abhyaasdefence"
                  className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs mt-1"
                />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-600">YouTube Channel URL</span>
                <input
                  type="text"
                  value={socialYt}
                  onChange={(e) => setSocialYt(e.target.value)}
                  placeholder="https://youtube.com/@abhyaasdefence"
                  className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs mt-1"
                />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-600">X (Twitter) URL</span>
                <input
                  type="text"
                  value={socialX}
                  onChange={(e) => setSocialX(e.target.value)}
                  placeholder="https://x.com/abhyaasdefence"
                  className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs mt-1"
                />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-600">LinkedIn URL</span>
                <input
                  type="text"
                  value={socialLinkedin}
                  onChange={(e) => setSocialLinkedin(e.target.value)}
                  placeholder="https://linkedin.com/school/abhyaasdefence"
                  className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs mt-1"
                />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-600">WhatsApp Helpline Number</span>
                <input
                  type="text"
                  value={socialWhatsapp}
                  onChange={(e) => setSocialWhatsapp(e.target.value)}
                  placeholder="+919419188234"
                  className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs mt-1"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => goToStep(1)}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => goToStep(3)}
              className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer"
            >
              Continue to Academics &amp; Stats →
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: ACADEMICS & CAMPUS STATS */}
      {currentStep === 3 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Step 3: Academics, Campus Metrics &amp; Story</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Grade offerings, student/teacher strength, campus acreage, key highlights, and full narrative.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                Class Grades Offered ({selectedClasses.length} selected) *
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedClasses(category === 'Play School' ? PLAY_SCHOOL_CLASSES : [...STANDARD_CLASSES, ...customClasses])}
                  className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  Select All
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => setSelectedClasses([])}
                  className="text-[11px] font-bold text-slate-500 hover:underline cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {(category === 'Play School' ? PLAY_SCHOOL_CLASSES : [...STANDARD_CLASSES, ...customClasses]).map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() =>
                    setSelectedClasses((prev) =>
                      prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls]
                    )
                  }
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
                    selectedClasses.includes(cls)
                      ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {selectedClasses.includes(cls) ? '✓ ' : '+ '} {cls}
                </button>
              ))}
            </div>

            {/* Manual Custom Class Adder */}
            <div className="mt-3 flex items-center gap-2">
              <input
                type="text"
                value={newCustomClass}
                onChange={(e) => setNewCustomClass(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddCustomClass()
                  }
                }}
                placeholder="Add custom extra class (e.g. Pre-Nursery, Class 11 Science, Foundation Course)"
                className="w-full max-w-md rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-900 outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={handleAddCustomClass}
                className="rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-black transition cursor-pointer whitespace-nowrap"
              >
                + Add Extra Class
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Student Strength</label>
              <input
                type="number"
                value={studentCount}
                onChange={(e) => setStudentCount(e.target.value ? parseInt(e.target.value) : '')}
                placeholder="450"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Faculty Strength</label>
              <input
                type="number"
                value={teacherCount}
                onChange={(e) => setTeacherCount(e.target.value ? parseInt(e.target.value) : '')}
                placeholder="32"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Student : Teacher Ratio</label>
              <input
                type="text"
                value={studentTeacherRatio}
                onChange={(e) => setStudentTeacherRatio(e.target.value)}
                placeholder="14:1"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Campus Size</label>
              <input
                type="text"
                value={campusSize}
                onChange={(e) => setCampusSize(e.target.value)}
                placeholder="25 Acres"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Academic Session</label>
              <input
                type="text"
                value={academicSession}
                onChange={(e) => setAcademicSession(e.target.value)}
                placeholder="2027-28"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-bold text-slate-700 mb-1">School Timings / Daily Routine</label>
              <input
                type="text"
                value={schoolTiming}
                onChange={(e) => setSchoolTiming(e.target.value)}
                placeholder="e.g. Residential Schedule (24×7 Pastoral Care)"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Short Card Summary (Displayed on Directory Cards &amp; Search Snippets)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief 1-2 sentence overview for cards..."
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                In-Depth &quot;About Institution&quot; Narrative (Profile Page Overview Tab)
              </label>
              <textarea
                rows={5}
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                placeholder="Detailed history, ethos, military leadership training, achievements, and educational vision..."
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Key Campus Highlights ({highlights.length})
            </label>
            <div className="space-y-2">
              {highlights.map((h, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span className="flex-1 font-medium text-slate-800">{h}</span>
                  <button
                    type="button"
                    onClick={() => setHighlights((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-rose-600 hover:text-rose-800 text-xs font-bold px-1.5 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newHighlight}
                  onChange={(e) => setNewHighlight(e.target.value)}
                  placeholder="Add a new highlight (e.g. Olympic Size Obstacle Training Ground)"
                  className="flex-1 rounded-xl border border-slate-300 p-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newHighlight.trim()) {
                      setHighlights((prev) => [...prev, newHighlight.trim()])
                      setNewHighlight('')
                    }
                  }}
                  className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-white hover:bg-black transition cursor-pointer"
                >
                  + Add
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => goToStep(2)}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => goToStep(4)}
              className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer"
            >
              Continue to Fee Structure →
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: FEES & FEE STRUCTURE */}
      {currentStep === 4 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Step 4: Fee Structure &amp; Class-wise Cost Breakdown</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Annual fee ranges, indicative notes, application fees, and class-by-class fee schedule.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Minimum Annual Fee (₹) *</label>
              <input
                type="number"
                value={feeMin}
                onChange={(e) => setFeeMin(Number(e.target.value))}
                placeholder="225000"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Maximum Annual Fee (₹) *</label>
              <input
                type="number"
                value={feeMax}
                onChange={(e) => setFeeMax(Number(e.target.value))}
                placeholder="240000"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Application Fee (₹)</label>
              <input
                type="number"
                value={applicationFee}
                onChange={(e) => setApplicationFee(Number(e.target.value))}
                placeholder="1000"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Fee Label Subtitle</label>
              <input
                type="text"
                value={feeLabel}
                onChange={(e) => setFeeLabel(e.target.value)}
                placeholder="per year, incl. boarding (indicative)"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Fee Disclaimer Note</label>
            <input
              type="text"
              value={feesNote}
              onChange={(e) => setFeesNote(e.target.value)}
              placeholder="Fees shown are approximate for {session}..."
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900"
            />
          </div>

          {/* Manual Add Single Class Fee Row Builder */}
          <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-blue-900 uppercase tracking-wide flex items-center gap-1.5">
                <span>➕</span>
                <span>Manual Class &amp; Fee Row Entry</span>
              </h3>
              <span className="text-[11px] text-blue-700">Add custom class rows or manually override specific class fees</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Class / Grade Name *</label>
                <input
                  type="text"
                  value={manualFeeClass}
                  onChange={(e) => setManualFeeClass(e.target.value)}
                  placeholder="e.g. Class 11 Science or Nursery"
                  className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs font-bold text-slate-900 outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Session</label>
                <input
                  type="text"
                  value={manualFeeSession}
                  onChange={(e) => setManualFeeSession(e.target.value)}
                  placeholder="2027-28"
                  className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-900 outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Annual Fee (₹) *</label>
                <input
                  type="number"
                  value={manualFeeAnnual}
                  onChange={(e) => setManualFeeAnnual(e.target.value ? Number(e.target.value) : '')}
                  placeholder="235000"
                  className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs font-bold text-slate-900 outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Monthly Equiv (₹)</label>
                <input
                  type="number"
                  value={manualFeeMonthly}
                  onChange={(e) => setManualFeeMonthly(e.target.value ? Number(e.target.value) : '')}
                  placeholder={manualFeeAnnual ? String(Math.round(Number(manualFeeAnnual) / 12)) : '19583'}
                  className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-900 outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">One-Time Fee (₹)</label>
                <input
                  type="number"
                  value={manualFeeOneTime}
                  onChange={(e) => setManualFeeOneTime(e.target.value ? Number(e.target.value) : '')}
                  placeholder="15000"
                  className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-900 outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Apply By Date</label>
                <input
                  type="text"
                  value={manualFeeApplyBy}
                  onChange={(e) => setManualFeeApplyBy(e.target.value)}
                  placeholder="30 Nov 2026"
                  className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-900 outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Minimum Age Criteria</label>
                <input
                  type="text"
                  value={manualFeeMinAge}
                  onChange={(e) => setManualFeeMinAge(e.target.value)}
                  placeholder="e.g. 8+ Years"
                  className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-900 outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Admission Status</label>
                <select
                  value={manualFeeOpen ? 'open' : 'closed'}
                  onChange={(e) => setManualFeeOpen(e.target.value === 'open')}
                  className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs font-semibold text-slate-900 outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="open">Open for Admission</option>
                  <option value="closed">Closed / Waitlist</option>
                </select>
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleManualAddClassFee}
                  className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-3 text-xs shadow-xs transition cursor-pointer"
                >
                  + Add Class Fee Row
                </button>
              </div>
            </div>
          </div>

          <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="bg-slate-50 p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Class-by-Class Fee Breakdown Table ({classFees.length} rows)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Displays on the school profile &quot;Fee Structure&quot; tab with download CSV support.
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
                No class fee rows configured yet. Click &quot;Auto-Generate Rows From Selected Classes&quot; or manually enter rows above.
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
                        <td className="p-3 text-slate-600">₹{row.monthlyFee.toLocaleString()}</td>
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
                            onClick={() => setClassFees((prev) => prev.filter((_, i) => i !== idx))}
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

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => goToStep(3)}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => goToStep(5)}
              className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer"
            >
              Continue to Facilities &amp; Campus →
            </button>
          </div>
        </div>
      )}

      {/* STEP 5: FACILITIES & AMENITIES */}
      {currentStep === 5 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Step 5: Facilities, Sports, Safety &amp; Campus Life</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select categorized amenities to showcase in the profile &quot;Facilities, Activities &amp; Safety&quot; section.
            </p>
          </div>

          <div className="space-y-6">
            {Object.entries(facilityCatalog).map(([groupTitle, items]) => {
              return (
                <div key={groupTitle} className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 pb-2.5">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                      <span>🏷️ {groupTitle}</span>
                      <span className="text-[10px] text-blue-700 bg-blue-100 font-bold px-2 py-0.5 rounded-full">
                        {items.filter((i) => facilities.includes(i)).length} of {items.length} selected
                      </span>
                    </h3>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {items.map((item) => {
                      const active = facilities.includes(item)
                      return (
                        <div
                          key={item}
                          className={`inline-flex items-center rounded-xl border text-xs font-semibold transition shadow-2xs ${
                            active
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setFacilities((prev) =>
                                prev.includes(item) ? prev.filter((f) => f !== item) : [...prev, item]
                              )
                            }
                            className="px-3 py-1.5 cursor-pointer"
                          >
                            {active ? '✓ ' : '+ '} {item}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              removeFacilityFromCategory(groupTitle, item)
                            }}
                            title={`Delete "${item}" from ${groupTitle}`}
                            className={`pr-2.5 pl-1 py-1 text-xs opacity-70 hover:opacity-100 hover:text-rose-300 font-bold cursor-pointer ${
                              active ? 'text-white' : 'text-slate-400 hover:text-rose-600'
                            }`}
                          >
                            ×
                          </button>
                        </div>
                      )
                    })}
                  </div>

                  {/* Add facility to this specific category */}
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={newFacilityForCat[groupTitle] || ''}
                      onChange={(e) =>
                        setNewFacilityForCat((prev) => ({ ...prev, [groupTitle]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          addFacilityToCategory(groupTitle, newFacilityForCat[groupTitle] || '')
                        }
                      }}
                      placeholder={`Add new facility to ${groupTitle}...`}
                      className="flex-1 max-w-sm rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-800 outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => addFacilityToCategory(groupTitle, newFacilityForCat[groupTitle] || '')}
                      className="rounded-xl bg-slate-800 hover:bg-black text-white px-3 py-1.5 text-xs font-bold transition cursor-pointer"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              )
            })}

            {/* Create New Facility Category Card */}
            <div className="rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50/40 p-4 sm:p-5 space-y-2">
              <h3 className="text-xs font-bold text-blue-900 uppercase tracking-wide flex items-center gap-1.5">
                <span>➕</span>
                <span>Create New Custom Facility Category</span>
              </h3>
              <p className="text-[11px] text-blue-700">
                Add an entirely new category (e.g. &quot;Medical &amp; Health&quot;, &quot;Paramilitary &amp; Drill&quot;, &quot;Arts &amp; Culture&quot;)
              </p>
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleCreateFacilityCategory()
                    }
                  }}
                  placeholder="Enter new category name..."
                  className="flex-1 max-w-md rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-900 outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={handleCreateFacilityCategory}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 text-xs shadow-xs transition cursor-pointer"
                >
                  + Create Category
                </button>
              </div>
            </div>

            {/* General Custom Facility Fallback */}
            <div className="flex gap-2">
              <input
                type="text"
                value={customFacility}
                onChange={(e) => setCustomFacility(e.target.value)}
                placeholder="Add general custom facility (e.g. Astro-turf Hockey Pitch, 10m Air Rifle Range)"
                className="flex-1 rounded-xl border border-slate-300 p-2 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (customFacility.trim()) {
                    setFacilities((prev) => [...prev, customFacility.trim()])
                    setCustomFacility('')
                  }
                }}
                className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-white hover:bg-black transition cursor-pointer"
              >
                + Add Custom
              </button>
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => goToStep(4)}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => goToStep(6)}
              className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer"
            >
              Continue to Media &amp; Gallery →
            </button>
          </div>
        </div>
      )}

      {/* STEP 6: MEDIA, GALLERY & VIDEO TOURS */}
      {currentStep === 6 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Step 6: Photos, Cover Banner &amp; Video Virtual Tours</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              High-resolution campus imagery, logo emblem, gallery photos, and virtual YouTube tour links.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Official School Logo / Crest URL</label>
              <input
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://.../logo.png"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900"
              />
              {logoUrl && (
                <div className="mt-2 h-16 w-16 rounded-xl border border-slate-200 p-1 bg-white overflow-hidden">
                  <img src={logoUrl} alt="Logo preview" className="h-full w-full object-contain" />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Hero Cover Banner Image URL</label>
              <input
                type="url"
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                placeholder="https://.../cover.jpg"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900"
              />
              {coverUrl && (
                <div className="mt-2 h-16 w-full rounded-xl border border-slate-200 overflow-hidden">
                  <img src={coverUrl} alt="Cover preview" className="h-full w-full object-cover" />
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Campus Photo Gallery ({gallery.length} photos)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {gallery.map((photo, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50 shadow-2xs">
                  <div className="h-32 w-full bg-slate-200 overflow-hidden relative">
                    <img src={photo.url} alt={photo.label} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setGallery((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-2 right-2 rounded-full bg-black/70 text-white h-6 w-6 flex items-center justify-center text-xs font-bold hover:bg-rose-600 transition cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="p-2.5">
                    <input
                      type="text"
                      value={photo.label}
                      onChange={(e) => {
                        const val = e.target.value
                        setGallery((prev) => prev.map((p, i) => (i === idx ? { ...p, label: val } : p)))
                      }}
                      className="w-full rounded-lg border border-slate-200 p-1 text-xs font-semibold text-slate-800"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="url"
                value={newPhotoUrl}
                onChange={(e) => setNewPhotoUrl(e.target.value)}
                placeholder="Image URL (https://...)"
                className="sm:col-span-2 rounded-xl border border-slate-300 p-2 text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newPhotoLabel}
                  onChange={(e) => setNewPhotoLabel(e.target.value)}
                  placeholder="Caption label"
                  className="flex-1 rounded-xl border border-slate-300 p-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newPhotoUrl.trim()) {
                      setGallery((prev) => [
                        ...prev,
                        { url: newPhotoUrl.trim(), label: newPhotoLabel.trim() || `Campus Photo ${prev.length + 1}` }
                      ])
                      setNewPhotoUrl('')
                      setNewPhotoLabel('')
                    }
                  }}
                  className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-white hover:bg-black transition cursor-pointer"
                >
                  + Add
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              🎥 Virtual Campus Video Tours ({videos.length})
            </h3>
            {videos.map((vid, idx) => (
              <div key={idx} className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl p-2.5 text-xs">
                <span className="text-rose-600 font-bold text-base">▶</span>
                <span className="font-bold text-slate-900 flex-1">{vid.title}</span>
                <span className="text-slate-500 font-mono text-[11px]">ID: {vid.youtubeId}</span>
                <button
                  type="button"
                  onClick={() => setVideos((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-rose-600 hover:text-rose-800 font-bold px-2 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            ))}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={newVideoTitle}
                onChange={(e) => setNewVideoTitle(e.target.value)}
                placeholder="Video title (e.g. Cadet Drill & Campus Tour)"
                className="sm:col-span-2 rounded-xl border border-slate-300 p-2 text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newVideoId}
                  onChange={(e) => setNewVideoId(e.target.value)}
                  placeholder="YouTube Video ID or Link"
                  className="flex-1 rounded-xl border border-slate-300 p-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newVideoTitle.trim() && newVideoId.trim()) {
                      const cleanId = newVideoId.includes('v=')
                        ? newVideoId.split('v=')[1]?.split('&')[0] || newVideoId
                        : newVideoId.split('/').pop() || newVideoId
                      setVideos((prev) => [...prev, { title: newVideoTitle.trim(), youtubeId: cleanId }])
                      setNewVideoTitle('')
                      setNewVideoId('')
                    }
                  }}
                  className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-white hover:bg-black transition cursor-pointer"
                >
                  + Add
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => goToStep(5)}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => goToStep(7)}
              className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer"
            >
              Continue to Admissions &amp; Dates →
            </button>
          </div>
        </div>
      )}

      {/* STEP 7: ADMISSIONS, DATES & DOCUMENTS */}
      {currentStep === 7 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Step 7: Admissions Status, Key Deadlines &amp; Documents</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Live admission indicators, entrance assessment schedules, and required/optional verification paperwork.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50/70">
            <div>
              <span className="text-xs font-bold text-slate-900">Admissions Status</span>
              <p className="text-[11px] text-slate-500">Controls the &quot;Admissions Open&quot; badge in the profile header</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAdmissionsOpen(true)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                  admissionsOpen ? 'bg-emerald-600 text-white shadow-2xs' : 'bg-white border border-slate-300 text-slate-700'
                }`}
              >
                ✓ Admissions Open
              </button>
              <button
                type="button"
                onClick={() => setAdmissionsOpen(false)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                  !admissionsOpen ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white border border-slate-300 text-slate-700'
                }`}
              >
                Closed
              </button>
            </div>
          </div>

          {/* Primary Admission Deadline Card */}
          <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-amber-950 uppercase tracking-wide flex items-center gap-1.5">
                <span>📅</span>
                <span>Official Admission Deadline Date</span>
              </h3>
              <span className="text-[11px] text-amber-800">Primary application closing date displayed on school header</span>
            </div>
            <div className="max-w-xs">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Application Deadline *</label>
              <input
                type="text"
                value={deadlineDate}
                onChange={(e) => setDeadlineDate(e.target.value)}
                placeholder="30 Nov 2026"
                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-bold text-slate-900 outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Urgent Admission Dates & Milestones (Syncs & Notifies Student Panel) */}
          <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-blue-900 uppercase tracking-wide flex items-center gap-1.5">
                  <span>⚡</span>
                  <span>Urgent Admission Dates &amp; Milestone Alerts</span>
                </h3>
                <p className="text-[11px] text-blue-700 mt-0.5">
                  Create custom admission dates. Dates toggled to notify will instantly trigger alerts in the Student/Parent Panel.
                </p>
              </div>
              <span className="rounded-full bg-blue-200 text-blue-900 text-[10px] font-bold px-2.5 py-0.5 self-start">
                {urgentDates.length} Active Dates
              </span>
            </div>

            {/* Configured Dates List */}
            {urgentDates.length > 0 && (
              <div className="space-y-2">
                {urgentDates.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-blue-200/80 rounded-xl p-3 text-xs shadow-2xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{item.title}</span>
                        {item.isUrgent && (
                          <span className="rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold px-2 py-0.5">
                            🚨 Urgent
                          </span>
                        )}
                        {item.notifyStudents && (
                          <span className="rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold px-2 py-0.5">
                            🔔 Notifies Student Panel
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Date: <span className="font-semibold text-slate-800">{item.date}</span>
                        {item.notes ? ` • Note: ${item.notes}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeUrgentDate(item.id)}
                      className="self-end sm:self-center text-rose-600 hover:text-rose-800 font-bold text-xs px-2 py-1 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Add Urgent Date Builder Form */}
            <div className="rounded-xl border border-blue-200 bg-white p-3.5 space-y-3">
              <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wide">
                + Add Milestone Date or Urgent Alert
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Event / Milestone Title *
                  </label>
                  <input
                    type="text"
                    value={newUrgentTitle}
                    onChange={(e) => setNewUrgentTitle(e.target.value)}
                    placeholder="e.g. Seat Acceptance & Fee Submission Deadline"
                    className="w-full rounded-xl border border-slate-300 p-2 text-xs text-slate-900 outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Date &amp; Year *
                  </label>
                  <input
                    type="text"
                    value={newUrgentDate}
                    onChange={(e) => setNewUrgentDate(e.target.value)}
                    placeholder="e.g. 15 Dec 2026"
                    className="w-full rounded-xl border border-slate-300 p-2 text-xs text-slate-900 outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Notes / Circular
                  </label>
                  <input
                    type="text"
                    value={newUrgentNotes}
                    onChange={(e) => setNewUrgentNotes(e.target.value)}
                    placeholder="e.g. Online portal closes 11:59 PM"
                    className="w-full rounded-xl border border-slate-300 p-2 text-xs text-slate-900 outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={newUrgentIsUrgent}
                      onChange={(e) => setNewUrgentIsUrgent(e.target.checked)}
                      className="rounded-sm border-slate-300 text-rose-600"
                    />
                    <span>🚨 Mark as Urgent Priority</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={newUrgentNotify}
                      onChange={(e) => setNewUrgentNotify(e.target.checked)}
                      className="rounded-sm border-slate-300 text-blue-600"
                    />
                    <span>🔔 Notify Students in Student Panel</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleAddUrgentDate}
                  className="rounded-xl bg-slate-800 hover:bg-black text-white px-4 py-2 text-xs font-bold transition shadow-xs cursor-pointer"
                >
                  + Add Milestone Date
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Admission Process Steps ({admissionSteps.length})
            </label>
            <div className="space-y-2">
              {admissionSteps.map((step, idx) => (
                <div key={idx} className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs">
                  <span className="h-6 w-6 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[11px]">
                    {idx + 1}
                  </span>
                  <span className="flex-1 font-semibold text-slate-800">{step}</span>
                  <button
                    type="button"
                    onClick={() => setAdmissionSteps((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-rose-600 hover:text-rose-800 font-bold px-1.5 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newStepText}
                  onChange={(e) => setNewStepText(e.target.value)}
                  placeholder="Add next admission step (e.g. Medical Fitness Clearance)"
                  className="flex-1 rounded-xl border border-slate-300 p-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newStepText.trim()) {
                      setAdmissionSteps((prev) => [...prev, newStepText.trim()])
                      setNewStepText('')
                    }
                  }}
                  className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-white hover:bg-black transition cursor-pointer"
                >
                  + Add Step
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/30 p-4 space-y-2">
              <h3 className="text-xs font-bold text-emerald-950 uppercase tracking-wide">
                📄 Mandatory Required Documents ({docsRequired.length})
              </h3>
              {docsRequired.map((doc, idx) => (
                <div key={idx} className="flex items-center justify-between bg-white border border-emerald-200 rounded-lg px-2.5 py-1.5 text-xs">
                  <span className="text-emerald-800 font-medium">{doc}</span>
                  <button
                    type="button"
                    onClick={() => setDocsRequired((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-rose-600 font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <div className="flex gap-1.5 pt-2">
                <input
                  type="text"
                  value={newDocReq}
                  onChange={(e) => setNewDocReq(e.target.value)}
                  placeholder="Add required document"
                  className="flex-1 rounded-lg border border-slate-300 p-1.5 text-xs bg-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newDocReq.trim()) {
                      setDocsRequired((prev) => [...prev, newDocReq.trim()])
                      setNewDocReq('')
                    }
                  }}
                  className="rounded-lg bg-emerald-700 text-white font-bold px-3 py-1.5 text-xs cursor-pointer"
                >
                  + Add
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/30 p-4 space-y-2">
              <h3 className="text-xs font-bold text-amber-950 uppercase tracking-wide">
                📑 Optional / Supplementary Documents ({docsOptional.length})
              </h3>
              {docsOptional.map((doc, idx) => (
                <div key={idx} className="flex items-center justify-between bg-white border border-amber-200 rounded-lg px-2.5 py-1.5 text-xs">
                  <span className="text-amber-800 font-medium">{doc}</span>
                  <button
                    type="button"
                    onClick={() => setDocsOptional((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-rose-600 font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <div className="flex gap-1.5 pt-2">
                <input
                  type="text"
                  value={newDocOpt}
                  onChange={(e) => setNewDocOpt(e.target.value)}
                  placeholder="Add optional document"
                  className="flex-1 rounded-lg border border-slate-300 p-1.5 text-xs bg-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newDocOpt.trim()) {
                      setDocsOptional((prev) => [...prev, newDocOpt.trim()])
                      setNewDocOpt('')
                    }
                  }}
                  className="rounded-lg bg-amber-700 text-white font-bold px-3 py-1.5 text-xs cursor-pointer"
                >
                  + Add
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => goToStep(6)}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => goToStep(8)}
              className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer"
            >
              Continue to Results &amp; FAQs →
            </button>
          </div>
        </div>
      )}

      {/* STEP 8: RESULTS & FAQS */}
      {currentStep === 8 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Step 8: Academic Results, Achievers &amp; FAQs</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Highlight board exam statistics, defence entrance toppers, and answer common parent inquiries.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Academic &amp; Defence Exam Results ({results.length} entries)
            </h3>
            {results.map((r, idx) => (
              <div key={idx} className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
                <div>
                  <span className="font-bold text-slate-900 mr-2">{r.year} - {r.board}</span>
                  <span className="rounded-md bg-blue-100 text-blue-800 font-semibold px-2 py-0.5 text-[11px] mr-2">
                    {r.level}
                  </span>
                  <span className="text-slate-600 text-[11px]">Pass: {r.passPercent}% • Distinction: {r.distinction}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    Topper: {r.topScore}
                  </span>
                  <button
                    type="button"
                    onClick={() => setResults((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-rose-600 font-bold px-2 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-2">
              <input
                type="number"
                value={newResultYear}
                onChange={(e) => setNewResultYear(Number(e.target.value))}
                placeholder="Year"
                className="rounded-lg border border-slate-300 p-2 text-xs"
              />
              <input
                type="text"
                value={newResultBoard}
                onChange={(e) => setNewResultBoard(e.target.value)}
                placeholder="Board (CBSE)"
                className="rounded-lg border border-slate-300 p-2 text-xs"
              />
              <input
                type="text"
                value={newResultLevel}
                onChange={(e) => setNewResultLevel(e.target.value)}
                placeholder="Level (12th / NDA)"
                className="rounded-lg border border-slate-300 p-2 text-xs"
              />
              <input
                type="number"
                value={newResultPass}
                onChange={(e) => setNewResultPass(Number(e.target.value))}
                placeholder="Pass %"
                className="rounded-lg border border-slate-300 p-2 text-xs"
              />
              <input
                type="number"
                value={newResultDistinction}
                onChange={(e) => setNewResultDistinction(Number(e.target.value))}
                placeholder="Distinction %"
                className="rounded-lg border border-slate-300 p-2 text-xs"
              />
              <input
                type="text"
                value={newResultTopScore}
                onChange={(e) => setNewResultTopScore(e.target.value)}
                placeholder="Top score / rank"
                className="rounded-lg border border-slate-300 p-2 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (newResultYear && newResultBoard) {
                    setResults((prev) => [
                      ...prev,
                      {
                        year: newResultYear,
                        board: newResultBoard.trim(),
                        level: newResultLevel.trim() || 'Class 12',
                        passPercent: newResultPass || 100,
                        distinction: newResultDistinction || 80,
                        topScore: newResultTopScore.trim() || '95%+'
                      }
                    ])
                    setNewResultTopScore('')
                  }
                }}
                className="rounded-lg bg-slate-800 text-white font-bold px-3 py-2 text-xs cursor-pointer hover:bg-black"
              >
                + Add Result
              </button>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              School FAQs ({faqs.length} questions)
            </h3>
            {faqs.map((f, idx) => (
              <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">Q: {f.q}</span>
                  <button
                    type="button"
                    onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-rose-600 font-bold px-2 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                <p className="text-slate-600 whitespace-pre-line leading-relaxed">A: {f.a}</p>
              </div>
            ))}

            <div className="space-y-2 pt-2">
              <input
                type="text"
                value={newFaqQ}
                onChange={(e) => setNewFaqQ(e.target.value)}
                placeholder="Enter FAQ Question..."
                className="w-full rounded-xl border border-slate-300 p-2 text-xs"
              />
              <textarea
                rows={2}
                value={newFaqA}
                onChange={(e) => setNewFaqA(e.target.value)}
                placeholder="Enter FAQ Answer..."
                className="w-full rounded-xl border border-slate-300 p-2 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (newFaqQ.trim() && newFaqA.trim()) {
                    setFaqs((prev) => [...prev, { q: newFaqQ.trim(), a: newFaqA.trim() }])
                    setNewFaqQ('')
                    setNewFaqA('')
                  }
                }}
                className="rounded-xl bg-slate-800 text-white font-bold px-4 py-2 text-xs cursor-pointer hover:bg-black"
              >
                + Add FAQ
              </button>
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => goToStep(7)}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => goToStep(9)}
              className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer"
            >
              Review &amp; Finalize →
            </button>
          </div>
        </div>
      )}

      {/* STEP 9: REVIEW, STATUS & PUBLISH */}
      {currentStep === 9 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Step 9: Final Review, Publication Status &amp; Go-Live</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Set live status, verified badge, and inspect the profile summary preview before publishing.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-5 rounded-2xl border border-blue-200 bg-blue-50/40">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Publication Status</label>
              <select
                value={isVerified && status === 'approved' ? 'live_verified' : status}
                onChange={(e) => {
                  const val = e.target.value
                  if (val === 'live_verified') {
                    setStatus('approved')
                    setIsVerified(true)
                  } else if (val === 'approved') {
                    setStatus('approved')
                    setIsVerified(false)
                  } else if (val === 'draft') {
                    setStatus('draft')
                  } else if (val === 'pending') {
                    setStatus('pending')
                  } else if (val === 'suspended') {
                    setStatus('suspended')
                  } else if (val === 'archived') {
                    setStatus('suspended')
                  }
                }}
                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-bold text-slate-900 outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="approved">Live</option>
                <option value="live_verified">Live Verified</option>
                <option value="draft">Draft</option>
                <option value="pending">Pending Admin Review</option>
                <option value="suspended">Suspended</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                id="isVerified"
                checked={isVerified}
                onChange={(e) => setIsVerified(e.target.checked)}
                className="h-4 w-4 rounded-sm border-slate-300 text-blue-600"
              />
              <label htmlFor="isVerified" className="text-xs font-bold text-slate-800 cursor-pointer">
                ✓ Mark as Live &amp; Verified
              </label>
            </div>

            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                id="isPartner"
                checked={isPartner}
                onChange={(e) => setIsPartner(e.target.checked)}
                className="h-4 w-4 rounded-sm border-slate-300 text-blue-600"
              />
              <label htmlFor="isPartner" className="text-xs font-bold text-slate-800 cursor-pointer">
                ⭐ Gurukul Partner School
              </label>
            </div>

            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                id="isRecommended"
                checked={isRecommended}
                onChange={(e) => setIsRecommended(e.target.checked)}
                className="h-4 w-4 rounded-sm border-slate-300 text-blue-600"
              />
              <label htmlFor="isRecommended" className="text-xs font-bold text-slate-800 cursor-pointer">
                📌 Pin Recommended
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-slate-900 text-white p-5 sm:p-6 shadow-md space-y-4">
            <span className="text-[10px] uppercase font-bold tracking-wider text-blue-400">
              Live School Profile Hero Preview
            </span>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="h-16 w-16 rounded-2xl bg-white/10 border border-white/20 p-1 flex items-center justify-center shrink-0">
                  {logoUrl ? (
                    <img src={logoUrl} alt="Logo" className="h-full w-full object-contain rounded-xl" />
                  ) : (
                    <span className="text-2xl font-bold">{name.charAt(0) || '🏫'}</span>
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-black">{name || 'School Name Preview'}</h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {locality ? `${locality}, ` : ''}{city || 'City'}, {state || 'State'} {pincode ? `- ${pincode}` : ''}
                  </p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold">
                      {selectedBoards.join(', ') || 'CBSE'}
                    </span>
                    <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold">
                      {gender}
                    </span>
                    <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold">
                      {category}
                    </span>
                    {founded && (
                      <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold">
                        Since {founded}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-white/10 backdrop-blur-md border border-white/20 p-4 min-w-[240px]">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 font-bold block">Annual Fee</span>
                    <span className="text-base font-black text-white">
                      ₹{feeMin.toLocaleString()} – ₹{feeMax.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-300 block">{feeLabel}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase text-slate-400 font-bold block">Admissions</span>
                    <span className="text-xs font-black text-emerald-400">
                      {admissionsOpen ? 'Admissions Open' : 'Closed'}
                    </span>
                    <span className="text-[10px] text-slate-300 block">{academicSession}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
            <h4 className="font-bold text-slate-900 uppercase tracking-wide">Ready for Deployment Checklist</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-700">
              <div>✓ Category: <span className="font-bold">{category}</span></div>
              <div>✓ Location: <span className="font-bold">{city}, {state}</span></div>
              <div>✓ Classes: <span className="font-bold">{selectedClasses.length} selected</span></div>
              <div>✓ Class Fee Rows: <span className="font-bold">{classFees.length} rows</span></div>
              <div>✓ Facilities: <span className="font-bold">{facilities.length} amenities</span></div>
              <div>✓ Gallery Photos: <span className="font-bold">{gallery.length} photos</span></div>
              <div>✓ Video Tours: <span className="font-bold">{videos.length} videos</span></div>
              <div>✓ FAQs: <span className="font-bold">{faqs.length} Q&amp;As</span></div>
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => goToStep(8)}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              ← Back to Results &amp; FAQs
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSaveSchool}
              className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-3 text-sm font-black text-white hover:opacity-95 transition shadow-md disabled:opacity-50 cursor-pointer flex items-center gap-2"
            >
              {submitting ? 'Creating Institution & Deploying...' : '🚀 Create Institution & Publish Live'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

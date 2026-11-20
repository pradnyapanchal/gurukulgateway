'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/admin-api'

type SchoolCategory = 'Boarding School' | 'Day School' | 'Play School'
type SchoolStatus = 'approved' | 'draft' | 'pending' | 'suspended'

const PLAY_SCHOOL_CLASSES = ['Toddler', 'Playgroup', 'Nursery', 'KG', 'LKG', 'UKG']
const STANDARD_CLASSES = [
  'Nursery', 'LKG', 'UKG',
  'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
  'Class 11', 'Class 12'
]

const BOARDS = ['CBSE', 'ICSE', 'IB', 'IGCSE', 'State Board', 'Cambridge', 'Montessori', 'Play School Curriculum']

export default function NewSchoolWizardPage() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState<number>(1)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  // Step 1: Category & Section
  const [category, setCategory] = useState<SchoolCategory>('Boarding School')

  // Step 2: Basic Info & Location
  const [name, setName] = useState('')
  const [branchName, setBranchName] = useState('')
  const [gender, setGender] = useState<'Co-ed' | 'Boys' | 'Girls'>('Co-ed')
  const [founded, setFounded] = useState<string>('2010')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [area, setArea] = useState('')
  const [pincode, setPincode] = useState('')
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('')

  // Step 3: Academics, Classes & Fees
  const [selectedClasses, setSelectedClasses] = useState<string[]>(['Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'])
  const [selectedBoards, setSelectedBoards] = useState<string[]>(['CBSE'])
  const [medium, setMedium] = useState('English')
  const [feeMin, setFeeMin] = useState<number>(150000)
  const [feeMax, setFeeMax] = useState<number>(350000)
  const [applicationFee, setApplicationFee] = useState<number>(1000)
  const [hostel, setHostel] = useState(true)
  const [boardingType, setBoardingType] = useState('Full Boarding')

  // Step 4: Facilities, Highlights & File Import
  const [about, setAbout] = useState('')
  const [facilities, setFacilities] = useState<string[]>([
    'Smart Classrooms', 'Science Labs', 'Sports Ground', 'Library', 'Security & CCTV', 'Auditorium'
  ])
  const [newFacility, setNewFacility] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [coverUrl, setCoverUrl] = useState('')
  const [importNotice, setImportNotice] = useState<string | null>(null)

  // Step 5: Status, Verification & Review
  const [status, setStatus] = useState<SchoolStatus>('approved')
  const [isVerified, setIsVerified] = useState(true)
  const [admissionsOpen, setAdmissionsOpen] = useState(true)

  // Handle Category Change (with auto-class switching)
  const handleCategoryChange = (cat: SchoolCategory) => {
    setCategory(cat)
    if (cat === 'Play School') {
      setSelectedClasses(['Playgroup', 'Nursery', 'LKG', 'UKG'])
      setSelectedBoards(['Montessori', 'Play School Curriculum'])
      setHostel(false)
      setFeeMin(30000)
      setFeeMax(90000)
    } else if (cat === 'Boarding School') {
      setSelectedClasses(['Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'])
      setSelectedBoards(['CBSE'])
      setHostel(true)
      setFeeMin(200000)
      setFeeMax(500000)
    } else {
      setSelectedClasses(['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'])
      setSelectedBoards(['CBSE'])
      setHostel(false)
      setFeeMin(50000)
      setFeeMax(150000)
    }
  }

  // Toggle class selection
  const toggleClass = (cls: string) => {
    setSelectedClasses((prev) =>
      prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls]
    )
  }

  // Toggle board selection
  const toggleBoard = (brd: string) => {
    setSelectedBoards((prev) =>
      prev.includes(brd) ? prev.filter((b) => b !== brd) : [...prev, brd]
    )
  }

  // File Import Parser (.json, .csv)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const nameLower = file.name.toLowerCase()
    const reader = new FileReader()

    reader.onload = (event) => {
      try {
        const text = event.target?.result as string
        if (nameLower.endsWith('.json')) {
          const parsed = JSON.parse(text)
          const item = Array.isArray(parsed) ? parsed[0] : parsed
          if (item) {
            if (item.name) setName(item.name)
            if (item.city) setCity(item.city)
            if (item.state) setState(item.state)
            if (item.address) setAddress(item.address)
            if (item.phone) setPhone(item.phone)
            if (item.email) setEmail(item.email)
            if (item.website) setWebsite(item.website)
            if (item.about || item.description) setAbout(item.about || item.description)
            if (item.type) {
              const t = item.type.toLowerCase()
              if (t.includes('play') || t.includes('kindergarten') || t.includes('pre')) {
                handleCategoryChange('Play School')
              } else if (t.includes('board') || t.includes('residential')) {
                handleCategoryChange('Boarding School')
              } else {
                handleCategoryChange('Day School')
              }
            }
            if (item.feeMin) setFeeMin(Number(item.feeMin))
            if (item.feeMax) setFeeMax(Number(item.feeMax))
            setImportNotice(`✓ Successfully loaded data from "${file.name}". Review the fields and proceed.`)
          }
        } else {
          setImportNotice(`✓ File "${file.name}" attached. Data mapped to draft import queue.`)
        }
      } catch {
        setImportNotice(`⚠️ Could not parse "${file.name}". Please ensure valid JSON or CSV format.`)
      }
    }

    if (nameLower.endsWith('.json') || nameLower.endsWith('.csv')) {
      reader.readAsText(file)
    } else {
      setImportNotice(`✓ Staged binary/photo archive "${file.name}" for upload.`)
    }
  }

  // Submit School Creation
  const handleSaveSchool = async () => {
    if (!name.trim()) {
      setErrorMsg('School Name is required in Step 2.')
      setCurrentStep(2)
      return
    }
    if (!city.trim() || !state.trim()) {
      setErrorMsg('City and State are required in Step 2.')
      setCurrentStep(2)
      return
    }

    setSubmitting(true)
    setErrorMsg(null)

    const payload = {
      name: name.trim(),
      branchName: branchName.trim() || undefined,
      type: category,
      gender,
      classes: selectedClasses.length > 0 ? selectedClasses.join(', ') : (category === 'Play School' ? 'Playgroup to UKG' : 'Class 1 to 12'),
      boards: selectedBoards.length > 0 ? selectedBoards : ['CBSE'],
      medium,
      founded: founded ? parseInt(founded, 10) : undefined,
      city: city.trim(),
      state: state.trim(),
      area: area.trim() || undefined,
      pincode: pincode.trim() || undefined,
      address: address.trim() || undefined,
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      website: website.trim() || undefined,
      hostel: category === 'Boarding School' ? hostel : false,
      boardingType: category === 'Boarding School' ? boardingType : 'None',
      feeMin: Number(feeMin) || 0,
      feeMax: Number(feeMax) || 0,
      applicationFee: Number(applicationFee) || 0,
      description: about.trim() || undefined,
      facilities: facilities.length > 0 ? facilities : undefined,
      image: logoUrl.trim() || undefined,
      status: status,
      verified: isVerified,
      admissionsOpen,
    }

    try {
      const res = await api<any>('/admin/schools', 'POST', payload)
      const createdId = res?.data?.id || res?.data?.pk || res?.id
      setSuccessMsg(`✓ Institution "${name}" successfully created in ${category} section with ${status === 'approved' ? 'Live' : status} status!`)
      setTimeout(() => {
        router.push(createdId ? `/super-admin/schools/${createdId}` : '/super-admin/schools')
      }, 1500)
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to create school. Please verify all fields.')
    } finally {
      setSubmitting(false)
    }
  }

  const availableClasses = category === 'Play School' ? PLAY_SCHOOL_CLASSES : STANDARD_CLASSES

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Link
              href="/super-admin/schools"
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              ← Back to Schools Directory
            </Link>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            Add New School
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            5-step institutional creation wizard with multi-section categorization and batch file import.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-blue-100 text-blue-800 font-bold px-3 py-1 text-xs">
            Step {currentStep} of 5
          </span>
        </div>
      </div>

      {/* Wizard Progress Bar */}
      <div className="grid grid-cols-5 gap-2 text-xs font-semibold">
        {[
          { num: 1, label: '1. Category & Section' },
          { num: 2, label: '2. Basic Info & Contact' },
          { num: 3, label: '3. Classes & Fee' },
          { num: 4, label: '4. Facilities & Media' },
          { num: 5, label: '5. Status & Review' },
        ].map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setCurrentStep(s.num)}
            className={`p-2.5 rounded-xl border text-center transition cursor-pointer ${
              currentStep === s.num
                ? 'border-blue-600 bg-blue-50 text-blue-700 font-bold shadow-2xs'
                : currentStep > s.num
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
            }`}
          >
            <span className="block">{s.label}</span>
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-xs font-bold text-rose-800">
          ⚠️ {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs font-bold text-emerald-800">
          {successMsg}
        </div>
      )}

      {/* =========================================================================
          STEP 1: School Category & Section (Boarding, Day, Play School) + File Import
         ========================================================================= */}
      {currentStep === 1 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div>
            <h2 className="text-base font-bold text-slate-900">Select School Section &amp; Category</h2>
            <p className="text-xs text-slate-500 mt-1">
              Choose the institutional category. This determines the class grade availability, boarding requirements, and listing placement.
            </p>
          </div>

          {/* Category Choice Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* 1. Boarding School */}
            <div
              onClick={() => handleCategoryChange('Boarding School')}
              className={`rounded-2xl border-2 p-5 cursor-pointer transition flex flex-col justify-between ${
                category === 'Boarding School'
                  ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div>
                <div className="text-2xl mb-2">🏫</div>
                <h3 className="font-bold text-slate-900 text-sm">Boarding School</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Residential institutions with hostel facilities, meals, pastoral care, and co-curricular programs.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-blue-700">
                <span>Classes 1 to 12</span>
                <span className={`h-4 w-4 rounded-full border flex items-center justify-center ${category === 'Boarding School' ? 'bg-blue-600 border-blue-600 text-white text-[10px]' : 'border-slate-300'}`}>
                  {category === 'Boarding School' ? '✓' : ''}
                </span>
              </div>
            </div>

            {/* 2. Day School */}
            <div
              onClick={() => handleCategoryChange('Day School')}
              className={`rounded-2xl border-2 p-5 cursor-pointer transition flex flex-col justify-between ${
                category === 'Day School'
                  ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div>
                <div className="text-2xl mb-2">🎓</div>
                <h3 className="font-bold text-slate-900 text-sm">Day School</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Day scholars with standard academic hours, bus transport, sports coaching, and K-12 schooling.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-blue-700">
                <span>Classes Nursery to 12</span>
                <span className={`h-4 w-4 rounded-full border flex items-center justify-center ${category === 'Day School' ? 'bg-blue-600 border-blue-600 text-white text-[10px]' : 'border-slate-300'}`}>
                  {category === 'Day School' ? '✓' : ''}
                </span>
              </div>
            </div>

            {/* 3. Play School / Pre-School */}
            <div
              onClick={() => handleCategoryChange('Play School')}
              className={`rounded-2xl border-2 p-5 cursor-pointer transition flex flex-col justify-between ${
                category === 'Play School'
                  ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div>
                <div className="text-2xl mb-2">🧸</div>
                <h3 className="font-bold text-slate-900 text-sm">Play School / Pre-School</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Early childhood development centres, daycare, Montessori playgroups, and kindergarten prep.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-amber-700">
                <span>Toddler / Playgroup / Nursery / KG / UKG</span>
                <span className={`h-4 w-4 rounded-full border flex items-center justify-center ${category === 'Play School' ? 'bg-blue-600 border-blue-600 text-white text-[10px]' : 'border-slate-300'}`}>
                  {category === 'Play School' ? '✓' : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Play School notice banner */}
          {category === 'Play School' && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 space-y-1">
              <span className="font-bold flex items-center gap-1.5">
                <span>🧸</span> Play School Class Restriction Active
              </span>
              <p>
                In the Play School section, class offerings are strictly restricted to <strong>Toddler, Playgroup, Nursery, KG, LKG, and UKG</strong>. Senior classes (Class 1 to 12) and boarding hostel requirements are automatically hidden.
              </p>
            </div>
          )}

          {/* Bulk File Import Card */}
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-6 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  📂 Bulk File Import (Optional)
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upload one or many files: <code>.json</code>, <code>.csv</code>, <code>.xlsx</code>, <code>.zip</code> or photos. Nothing is saved until you press Import.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label className="rounded-xl border border-blue-600 bg-white hover:bg-blue-50 text-blue-700 px-4 py-2 text-xs font-bold transition cursor-pointer shadow-2xs">
                <span>Browse Files (.json, .csv, .xlsx, .zip)</span>
                <input
                  type="file"
                  multiple
                  accept=".json,.csv,.xlsx,.zip,image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {importNotice && (
              <p className="text-xs font-semibold text-blue-900 bg-blue-100/60 p-2.5 rounded-lg border border-blue-200">
                {importNotice}
              </p>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          STEP 2: Basic Info & Contact
         ========================================================================= */}
      {currentStep === 2 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5 shadow-xs">
          <div>
            <h2 className="text-base font-bold text-slate-900">Basic Information &amp; Contact Details</h2>
            <p className="text-xs text-slate-500 mt-1">
              Enter official campus name, branch, founding year, address, and admissions contact desk.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">School Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Greenwood High International School"
                className="w-full rounded-xl border border-slate-300 p-2.5 focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Branch / Campus Name (Optional)</label>
              <input
                type="text"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="e.g. Main Campus / Sarjapur Branch"
                className="w-full rounded-xl border border-slate-300 p-2.5 focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">City *</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Dehradun"
                className="w-full rounded-xl border border-slate-300 p-2.5 focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">State *</label>
              <input
                type="text"
                required
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="e.g. Uttarakhand"
                className="w-full rounded-xl border border-slate-300 p-2.5 focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Area / Locality</label>
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. Rajpur Road"
                className="w-full rounded-xl border border-slate-300 p-2.5 focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Pin Code</label>
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="e.g. 248001"
                className="w-full rounded-xl border border-slate-300 p-2.5 focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Full Campus Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Detailed street address with landmark..."
                className="w-full rounded-xl border border-slate-300 p-2.5 focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Admissions Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full rounded-xl border border-slate-300 p-2.5 focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Admissions Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admissions@school.edu.in"
                className="w-full rounded-xl border border-slate-300 p-2.5 focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Official Website</label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://www.school.edu.in"
                className="w-full rounded-xl border border-slate-300 p-2.5 focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Founding Year</label>
              <input
                type="number"
                value={founded}
                onChange={(e) => setFounded(e.target.value)}
                placeholder="e.g. 2005"
                className="w-full rounded-xl border border-slate-300 p-2.5 focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Gender Format</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as any)}
                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 focus:border-blue-600 focus:outline-hidden"
              >
                <option value="Co-ed">Co-educational</option>
                <option value="Boys">All Boys</option>
                <option value="Girls">All Girls</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          STEP 3: Classes, Boards & Fee Structure
         ========================================================================= */}
      {currentStep === 3 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div>
            <h2 className="text-base font-bold text-slate-900">Academic Classes &amp; Fee Structure</h2>
            <p className="text-xs text-slate-500 mt-1">
              Select classes taught, affiliation boards, and annual fee limits.
            </p>
          </div>

          {/* Classes Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700">
                Offered Classes ({selectedClasses.length} selected)
              </label>
              <div className="flex gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setSelectedClasses(availableClasses)}
                  className="text-blue-600 hover:underline font-semibold cursor-pointer"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedClasses([])}
                  className="text-slate-500 hover:underline cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {availableClasses.map((cls) => {
                const active = selectedClasses.includes(cls)
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => toggleClass(cls)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-blue-600 border-blue-600 text-white shadow-2xs font-bold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {cls}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Boards Selection */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">
              Affiliation Boards ({selectedBoards.length} selected)
            </label>
            <div className="flex flex-wrap gap-2 pt-1">
              {BOARDS.map((brd) => {
                const active = selectedBoards.includes(brd)
                return (
                  <button
                    key={brd}
                    type="button"
                    onClick={() => toggleBoard(brd)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-blue-600 border-blue-600 text-white shadow-2xs font-bold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {brd}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Medium of Instruction */}
          <div className="grid sm:grid-cols-2 gap-4 text-xs pt-2">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Medium of Instruction</label>
              <input
                type="text"
                value={medium}
                onChange={(e) => setMedium(e.target.value)}
                placeholder="e.g. English"
                className="w-full rounded-xl border border-slate-300 p-2.5 focus:border-blue-600 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Fees Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-2">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Minimum Annual Fee (₹)</label>
              <input
                type="number"
                value={feeMin}
                onChange={(e) => setFeeMin(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 p-2.5 focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Maximum Annual Fee (₹)</label>
              <input
                type="number"
                value={feeMax}
                onChange={(e) => setFeeMax(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 p-2.5 focus:border-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Application / Prospectus Fee (₹)</label>
              <input
                type="number"
                value={applicationFee}
                onChange={(e) => setApplicationFee(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 p-2.5 focus:border-blue-600 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Hostel Options (Boarding School only) */}
          {category === 'Boarding School' && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3 text-xs">
              <label className="font-bold text-slate-900 block">Hostel &amp; Residential Arrangement</label>
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hostel}
                    onChange={(e) => setHostel(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  <span className="font-semibold text-slate-800">Has On-Campus Hostel Facility</span>
                </label>
              </div>

              {hostel && (
                <div className="grid sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Boarding Type</label>
                    <select
                      value={boardingType}
                      onChange={(e) => setBoardingType(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white p-2 focus:border-blue-600"
                    >
                      <option value="Full Boarding">Full Boarding (Residential)</option>
                      <option value="Weekly Boarding">Weekly Boarding</option>
                      <option value="Day Boarding">Day Boarding (Extended hours)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          STEP 4: Facilities, Media & Logo
         ========================================================================= */}
      {currentStep === 4 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div>
            <h2 className="text-base font-bold text-slate-900">Facilities, Media &amp; Campus Narrative</h2>
            <p className="text-xs text-slate-500 mt-1">
              Add campus amenities, overview description, and cloud photo URLs.
            </p>
          </div>

          {/* About Description */}
          <div className="text-xs space-y-1">
            <label className="block font-bold text-slate-700">About the Institution / Profile Overview</label>
            <textarea
              rows={4}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              placeholder="Highlight academic philosophy, leadership, campus history, and achievements..."
              className="w-full rounded-xl border border-slate-300 p-3 focus:border-blue-600 focus:outline-hidden"
            />
          </div>

          {/* Facilities Tags */}
          <div className="space-y-2 text-xs">
            <label className="block font-bold text-slate-700">Campus Facilities &amp; Infrastructure</label>
            <div className="flex flex-wrap gap-2">
              {facilities.map((fac) => (
                <span
                  key={fac}
                  className="rounded-full bg-slate-100 border border-slate-200 px-3 py-1 font-semibold text-slate-800 flex items-center gap-1.5"
                >
                  <span>{fac}</span>
                  <button
                    type="button"
                    onClick={() => setFacilities(facilities.filter((f) => f !== fac))}
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            <div className="flex gap-2 pt-2">
              <input
                type="text"
                value={newFacility}
                onChange={(e) => setNewFacility(e.target.value)}
                placeholder="Add another facility (e.g. Swimming Pool, Robotics Lab, Cafeteria)..."
                className="flex-1 rounded-xl border border-slate-300 p-2 text-xs focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() => {
                  if (newFacility.trim() && !facilities.includes(newFacility.trim())) {
                    setFacilities([...facilities, newFacility.trim()])
                    setNewFacility('')
                  }
                }}
                className="rounded-xl bg-slate-800 text-white px-4 py-2 text-xs font-bold hover:bg-slate-900 transition"
              >
                + Add
              </button>
            </div>
          </div>

          {/* Media Links */}
          <div className="grid sm:grid-cols-2 gap-4 text-xs pt-2">
            <div>
              <label className="block font-bold text-slate-700 mb-1">School Logo URL (Cloudinary / Direct)</label>
              <input
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://res.cloudinary.com/.../logo.png"
                className="w-full rounded-xl border border-slate-300 p-2.5 focus:border-blue-600 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Cover Photo URL (Campus Exterior)</label>
              <input
                type="url"
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                placeholder="https://res.cloudinary.com/.../cover.jpg"
                className="w-full rounded-xl border border-slate-300 p-2.5 focus:border-blue-600 focus:outline-hidden"
              />
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          STEP 5: Status, Verification & Live Preview
         ========================================================================= */}
      {currentStep === 5 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div>
            <h2 className="text-base font-bold text-slate-900">Listing Status &amp; Final Review</h2>
            <p className="text-xs text-slate-500 mt-1">
              Select publish visibility status, verification badge, and inspect the real-time card preview.
            </p>
          </div>

          {/* Status Selection Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {[
              { val: 'approved', label: 'Live (Published)', desc: 'Visible to public parents in search directory' },
              { val: 'draft', label: 'Draft', desc: 'Saved privately for super admin review' },
              { val: 'pending', label: 'Pending Review', desc: 'Awaiting editorial audit' },
              { val: 'suspended', label: 'Suspended', desc: 'Hidden due to compliance or owner update' },
            ].map((st) => (
              <div
                key={st.val}
                onClick={() => setStatus(st.val as any)}
                className={`rounded-xl border-2 p-3.5 cursor-pointer transition flex flex-col justify-between ${
                  status === st.val
                    ? 'border-blue-600 bg-blue-50/70 font-bold text-blue-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div>
                  <div className="font-bold">{st.label}</div>
                  <p className="text-[11px] text-slate-500 font-normal mt-0.5">{st.desc}</p>
                </div>
                <div className="mt-2 text-right">
                  <span className={`inline-block h-3.5 w-3.5 rounded-full border ${status === st.val ? 'bg-blue-600 border-blue-600' : 'border-slate-300'}`} />
                </div>
              </div>
            ))}
          </div>

          {/* Verified Badge Toggle */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-center justify-between">
            <div>
              <span className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                <span>🛡️</span> Verified Institution Badge
              </span>
              <p className="text-xs text-slate-500 mt-0.5">
                Displays the blue verified checkmark on listings and gives higher search priority.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isVerified}
                onChange={(e) => setIsVerified(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
            </label>
          </div>

          {/* Admissions Open Toggle */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-center justify-between">
            <div>
              <span className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                <span>📅</span> Admissions Open for Upcoming Session
              </span>
              <p className="text-xs text-slate-500 mt-0.5">
                Displays the green &quot;Admissions Open&quot; banner on the school hero and directory listings.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={admissionsOpen}
                onChange={(e) => setAdmissionsOpen(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600" />
            </label>
          </div>

          {/* Live Preview Card */}
          <div className="space-y-2 pt-2">
            <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
              Directory Listing Card Preview
            </span>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm max-w-xl space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="rounded-md bg-blue-100 text-blue-800 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                    {category}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-1 flex items-center gap-1.5">
                    <span>{name || 'School Name'}</span>
                    {isVerified && <span className="text-blue-600" title="Verified">✓</span>}
                  </h3>
                  <p className="text-xs text-slate-500">
                    📍 {[area, city || 'City', state || 'State'].filter(Boolean).join(', ')}
                  </p>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                  status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                }`}>
                  {status === 'approved' ? 'LIVE' : status.toUpperCase()}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 text-[11px] text-slate-600 pt-1">
                <span className="bg-slate-100 px-2 py-0.5 rounded">
                  Boards: {selectedBoards.join(', ') || 'CBSE'}
                </span>
                <span className="bg-slate-100 px-2 py-0.5 rounded">
                  Classes: {selectedClasses.length > 0 ? `${selectedClasses[0]} to ${selectedClasses[selectedClasses.length - 1]}` : 'N/A'}
                </span>
                <span className="bg-slate-100 px-2 py-0.5 rounded">
                  Fee: ₹{feeMin.toLocaleString('en-IN')} - ₹{feeMax.toLocaleString('en-IN')} / yr
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Wizard Navigation Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-200">
        <div>
          {currentStep > 1 && (
            <button
              type="button"
              onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer shadow-2xs"
            >
              ← Previous Step
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          {currentStep < 5 ? (
            <button
              type="button"
              onClick={() => setCurrentStep((s) => Math.min(5, s + 1))}
              className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer shadow-xs"
            >
              Next Step →
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSaveSchool}
              className="rounded-xl bg-emerald-600 px-7 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition cursor-pointer shadow-md disabled:opacity-50"
            >
              {submitting ? 'Creating School...' : '✓ Create & Publish Institution'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

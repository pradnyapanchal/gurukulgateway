'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import {
  getCustomTopSchoolLists,
  saveCustomTopSchoolLists,
  fetchPublicTopSchoolLists,
  saveRemoteTopSchoolLists,
  type StoredCuratedList,
} from '@/app/top-schools/TopSchoolsListClient'
import { TOP_LISTS } from '@/lib/top-schools-data'
import { fetchAllSchools } from '@/lib/api'

interface DirectorySchool {
  id: string | number
  slug?: string
  name: string
  city: string
  state: string
  annualFee: number
  rating: number
  boardingType: string
  board?: string
  boards?: string[]
  gender?: string
  categories?: string[]
  views?: number
  reviews?: number
  admissionsOpen?: boolean
  hostel?: boolean
  recommended?: boolean
  partner?: boolean
  international?: boolean
}

const DEFAULT_DIRECTORY_SCHOOLS: DirectorySchool[] = [
  { id: 1, name: 'The Doon School', city: 'Dehradun', state: 'Uttarakhand', annualFee: 1150000, rating: 4.9, boardingType: 'Boarding School', board: 'IB / ICSE' },
  { id: 2, name: 'Welham Girls School', city: 'Dehradun', state: 'Uttarakhand', annualFee: 920000, rating: 4.8, boardingType: 'Boarding School', board: 'ICSE' },
  { id: 3, name: 'Scindia School', city: 'Gwalior', state: 'Madhya Pradesh', annualFee: 780000, rating: 4.7, boardingType: 'Boarding School', board: 'CBSE' },
  { id: 4, name: 'Mayo College', city: 'Ajmer', state: 'Rajasthan', annualFee: 850000, rating: 4.8, boardingType: 'Boarding School', board: 'CBSE' },
  { id: 5, name: 'Woodstock School', city: 'Mussoorie', state: 'Uttarakhand', annualFee: 1800000, rating: 4.9, boardingType: 'International Boarding', board: 'IB / Cambridge' },
  { id: 6, name: 'Jawahar Navodaya Vidyalaya', city: 'Pune', state: 'Maharashtra', annualFee: 15000, rating: 4.6, boardingType: 'Boarding School', board: 'CBSE' },
  { id: 7, name: 'Sainik School Ghorakhal', city: 'Nainital', state: 'Uttarakhand', annualFee: 145000, rating: 4.7, boardingType: 'Boarding School', board: 'CBSE' },
  { id: 8, name: 'Rashtriya Military School', city: 'Belgaum', state: 'Karnataka', annualFee: 120000, rating: 4.8, boardingType: 'Boarding School', board: 'CBSE' },
  { id: 9, name: 'Dhruv Global School', city: 'Pune', state: 'Maharashtra', annualFee: 220000, rating: 4.7, boardingType: 'Day & Boarding', board: 'CBSE' },
  { id: 10, name: 'Bishop Cotton School', city: 'Shimla', state: 'Himachal Pradesh', annualFee: 650000, rating: 4.7, boardingType: 'Boarding School', board: 'ICSE' },
  { id: 11, name: 'Lawrence School Sanawar', city: 'Kasauli', state: 'Himachal Pradesh', annualFee: 890000, rating: 4.8, boardingType: 'Boarding School', board: 'CBSE' },
  { id: 12, name: 'Delhi Public School R.K. Puram', city: 'New Delhi', state: 'Delhi', annualFee: 210000, rating: 4.8, boardingType: 'Day School', board: 'CBSE' },
  { id: 13, name: 'Bhartiya Vidya Bhavan', city: 'Mumbai', state: 'Maharashtra', annualFee: 180000, rating: 4.6, boardingType: 'Day School', board: 'CBSE' },
  { id: 14, name: 'Shri Ram School Aravali', city: 'Gurugram', state: 'Haryana', annualFee: 320000, rating: 4.9, boardingType: 'Day School', board: 'ICSE / IB' },
  { id: 15, name: 'Welham Boys School', city: 'Dehradun', state: 'Uttarakhand', annualFee: 890000, rating: 4.8, boardingType: 'Boarding School', board: 'CBSE' },
  { id: 16, name: 'Sainik School Kazhakootam', city: 'Thiruvananthapuram', state: 'Kerala', annualFee: 135000, rating: 4.7, boardingType: 'Boarding School', board: 'CBSE' },
  { id: 17, name: 'Rashtriya Military School Ajmer', city: 'Ajmer', state: 'Rajasthan', annualFee: 118000, rating: 4.8, boardingType: 'Boarding School', board: 'CBSE' },
  { id: 18, name: 'Don Bosco Academy', city: 'Ranchi', state: 'Jharkhand', annualFee: 110000, rating: 4.5, boardingType: 'Day & Boarding', board: 'ICSE' },
  { id: 19, name: 'Greenwood High International', city: 'Bengaluru', state: 'Karnataka', annualFee: 450000, rating: 4.8, boardingType: 'Day & Boarding', board: 'IB / IGCSE / ICSE' },
  { id: 20, name: 'St. Paul School', city: 'Darjeeling', state: 'West Bengal', annualFee: 520000, rating: 4.7, boardingType: 'Boarding School', board: 'ICSE' },
  { id: 21, name: 'Good Shepherd International School', city: 'Ooty', state: 'Tamil Nadu', annualFee: 1400000, rating: 4.9, boardingType: 'International Boarding', board: 'IB / Cambridge' },
  { id: 22, name: 'Miles Bronson Residential School', city: 'Guwahati', state: 'Assam', annualFee: 340000, rating: 4.6, boardingType: 'Boarding School', board: 'CBSE' },
  { id: 23, name: 'Sainik School Kunjpura', city: 'Karnal', state: 'Haryana', annualFee: 142000, rating: 4.7, boardingType: 'Boarding School', board: 'CBSE' },
  { id: 24, name: 'Unison World School', city: 'Dehradun', state: 'Uttarakhand', annualFee: 750000, rating: 4.8, boardingType: 'Boarding School', board: 'ICSE / CAIE' },
  { id: 25, name: 'Vidya Devi Jindal School', city: 'Hisar', state: 'Haryana', annualFee: 480000, rating: 4.7, boardingType: 'Boarding School', board: 'CBSE' },
  { id: 26, name: 'Genesis Global School', city: 'Noida', state: 'Uttar Pradesh', annualFee: 590000, rating: 4.7, boardingType: 'Day & Boarding', board: 'CBSE / IB' },
  { id: 27, name: 'UWC Mahindra College', city: 'Pune', state: 'Maharashtra', annualFee: 1950000, rating: 4.9, boardingType: 'International Boarding', board: 'IB Diploma' },
  { id: 28, name: 'Army Public School Dhaula Kuan', city: 'New Delhi', state: 'Delhi', annualFee: 85000, rating: 4.7, boardingType: 'Day School', board: 'CBSE' },
]

/** Multi-sort options grouped so only ONE option per group can be active (e.g. never Lowest + Highest Fee together). */
const SORT_OPTIONS: Array<{ id: string; label: string; group: string }> = [
  { id: 'lowest_fee', label: '💰 Lowest Fee', group: 'fee' },
  { id: 'highest_fee', label: '💎 Highest Fee', group: 'fee' },
  { id: 'rating', label: '⭐ Highest Rating', group: 'rating' },
  { id: 'rating_asc', label: '☆ Lowest Rating', group: 'rating' },
  { id: 'views', label: '👁 Most Viewed', group: 'views' },
  { id: 'views_asc', label: '👁 Least Viewed', group: 'views' },
  { id: 'reviews', label: '💬 Most Reviewed', group: 'reviews' },
  { id: 'reviews_asc', label: '💬 Least Reviewed', group: 'reviews' },
  { id: 'recommended_first', label: '🏅 Recommended First', group: 'recommended' },
  { id: 'partner_first', label: '✓ Partner / Verified First', group: 'partner' },
  { id: 'admissions_open', label: '🟢 Admissions Open First', group: 'admissions' },
  { id: 'name', label: '🔤 Name (A–Z)', group: 'name' },
  { id: 'name_desc', label: '🔤 Name (Z–A)', group: 'name' },
  { id: 'city_az', label: '📍 City (A–Z)', group: 'city' },
  { id: 'state_az', label: '🗺 State (A–Z)', group: 'state' },
]

const SORT_GROUP_LABELS: Record<string, string> = {
  fee: 'Fees', rating: 'Rating', views: 'Views', reviews: 'Reviews', recommended: 'Recommended',
  partner: 'Verified', admissions: 'Admissions', name: 'Name', city: 'City', state: 'State',
}

function compareBySort(a: DirectorySchool, b: DirectorySchool, key: string): number {
  switch (key) {
    case 'lowest_fee': return (a.annualFee || 99999999) - (b.annualFee || 99999999)
    case 'highest_fee': return (b.annualFee || 0) - (a.annualFee || 0)
    case 'rating': return (b.rating || 0) - (a.rating || 0)
    case 'rating_asc': return (a.rating || 0) - (b.rating || 0)
    case 'views': return (b.views || 0) - (a.views || 0)
    case 'views_asc': return (a.views || 0) - (b.views || 0)
    case 'reviews': return (b.reviews || 0) - (a.reviews || 0)
    case 'reviews_asc': return (a.reviews || 0) - (b.reviews || 0)
    case 'recommended_first': return Number(Boolean(b.recommended)) - Number(Boolean(a.recommended))
    case 'partner_first': return Number(Boolean(b.partner)) - Number(Boolean(a.partner))
    case 'admissions_open': return Number(Boolean(b.admissionsOpen)) - Number(Boolean(a.admissionsOpen))
    case 'name': return a.name.localeCompare(b.name)
    case 'name_desc': return b.name.localeCompare(a.name)
    case 'city_az': return (a.city || '').localeCompare(b.city || '')
    case 'state_az': return (a.state || '').localeCompare(b.state || '')
    default: return 0
  }
}

export default function SuperAdminTopSchoolsPage() {
  const [lists, setLists] = useState<StoredCuratedList[]>([])
  const [editingList, setEditingList] = useState<StoredCuratedList | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  // School selector & search state
  const [schoolSort, setSchoolSort] = useState<string>('lowest_fee')
  const [schoolSearch, setSchoolSearch] = useState('')
  const [selectedStateFilter, setSelectedStateFilter] = useState('All')
  const [selectedCityFilter, setSelectedCityFilter] = useState('All')
  const [selectedTypeFilter, setSelectedTypeFilter] = useState('All')
  const [selectedBoardFilter, setSelectedBoardFilter] = useState('All')
  const [selectedGenderFilter, setSelectedGenderFilter] = useState('All')
  const [selectedFeeRange, setSelectedFeeRange] = useState('All')
  const [onlyAdmissionsOpen, setOnlyAdmissionsOpen] = useState(false)
  const [onlyHostel, setOnlyHostel] = useState(false)
  const [onlyRecommended, setOnlyRecommended] = useState(false)
  const [onlyPartner, setOnlyPartner] = useState(false)
  const [onlyInternational, setOnlyInternational] = useState(false)
  const [selectedSchoolIds, setSelectedSchoolIds] = useState<(string | number)[]>([])
  const [loadingDirectory, setLoadingDirectory] = useState(false)

  // Dynamic school directory (loaded from full database + defaults fallback)
  const [allSchools, setAllSchools] = useState<DirectorySchool[]>(DEFAULT_DIRECTORY_SCHOOLS)

  useEffect(() => {
    let cancelled = false
    // 1. Load custom lists (PostgreSQL first, then localStorage, then TOP_LISTS defaults)
    const existing = getCustomTopSchoolLists()
    if (existing.length > 0) {
      setLists(existing)
    } else {
      const defaults: StoredCuratedList[] = TOP_LISTS.map((t, idx) => ({
        id: `list-${idx + 1}`,
        slug: t.slug,
        title: t.title,
        shortTitle: t.shortTitle,
        session: t.session,
        eyebrow: t.eyebrow,
        intro: t.intro,
        schoolCount: 10,
        sortCriteria: 'rating',
      }))
      setLists(defaults)
      saveCustomTopSchoolLists(defaults)
    }

    fetchPublicTopSchoolLists().then((remote) => {
      if (!cancelled && remote && remote.length > 0) {
        setLists(remote)
      }
    })

    // 2. Fetch ALL schools from the real PostgreSQL database
    setLoadingDirectory(true)
    fetchAllSchools()
      .then((apiSchools) => {
        if (cancelled || !Array.isArray(apiSchools) || apiSchools.length === 0) return
        const mapped: DirectorySchool[] = apiSchools.map((s) => {
          const boardsArr = Array.isArray(s.boards) ? s.boards.filter(Boolean) : []
          const catsArr = Array.isArray(s.categories) ? s.categories.filter(Boolean) : []
          return {
            id: s.id,
            slug: s.slug,
            name: s.name,
            city: s.city || '',
            state: s.state || '',
            annualFee: Number(s.feeMin || 0),
            rating: Number(s.rating || 0),
            boardingType: s.type || 'Boarding School',
            board: boardsArr.join(' / '),
            boards: boardsArr,
            gender: s.gender || '',
            categories: catsArr,
            views: Number(s.views || 0),
            reviews: Number(s.reviews || 0),
            admissionsOpen: Boolean(s.admissionsOpen),
            hostel: Boolean(s.hostel),
            recommended: Boolean(s.pinRecommended),
            partner: Boolean(s.partner),
            international: Boolean(s.international),
          }
        })
        setAllSchools(mapped)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingDirectory(false)
      })

    // 3. Load any extra registered schools from localStorage
    try {
      const regRaw = localStorage.getItem('school_registrations')
      if (regRaw) {
        const regs = JSON.parse(regRaw)
        if (Array.isArray(regs)) {
          const registeredDirectorySchools: DirectorySchool[] = regs.map((r, i) => ({
            id: `reg-${r.id || i + 100}`,
            name: r.schoolName || r.name || 'Registered School',
            city: r.city || 'Dehradun',
            state: r.state || 'Uttarakhand',
            annualFee: Number(r.annualFee) || 250000,
            rating: 4.7,
            boardingType: r.boardingType || 'Boarding School',
            board: r.board || 'CBSE',
          }))
          setAllSchools((prev) => {
            const existingNames = new Set(prev.map((s) => s.name.toLowerCase()))
            const fresh = registeredDirectorySchools.filter((r) => !existingNames.has(r.name.toLowerCase()))
            return [...prev, ...fresh]
          })
        }
      }
    } catch {}
    return () => {
      cancelled = true
    }
  }, [])

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3500)
  }

  // Dynamic filter options derived from the entire database
  const stateOptions = useMemo(() => {
    const set = new Set<string>()
    allSchools.forEach((s) => { if (s.state?.trim()) set.add(s.state.trim()) })
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [allSchools])

  const cityOptions = useMemo(() => {
    const set = new Set<string>()
    allSchools.forEach((s) => {
      if (selectedStateFilter !== 'All' && s.state?.trim().toLowerCase() !== selectedStateFilter.toLowerCase()) return
      if (s.city?.trim()) set.add(s.city.trim())
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [allSchools, selectedStateFilter])

  const typeOptions = useMemo(() => {
    const set = new Set<string>()
    allSchools.forEach((s) => {
      if (s.boardingType?.trim()) set.add(s.boardingType.trim())
      s.categories?.forEach((c) => { if (c?.trim()) set.add(c.trim()) })
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [allSchools])

  const boardOptions = useMemo(() => {
    const set = new Set<string>()
    allSchools.forEach((s) => {
      if (s.boards && s.boards.length > 0) {
        s.boards.forEach((b) => { if (b?.trim()) set.add(b.trim()) })
      } else if (s.board) {
        s.board.split('/').forEach((b) => { if (b.trim()) set.add(b.trim()) })
      }
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [allSchools])

  const genderOptions = useMemo(() => {
    const set = new Set<string>()
    allSchools.forEach((s) => { if (s.gender?.trim()) set.add(s.gender.trim()) })
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [allSchools])

  // Sorted and filtered schools for selector
  const availableSchools = useMemo(() => {
    let result = [...allSchools]

    if (schoolSearch.trim()) {
      const q = schoolSearch.toLowerCase()
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.state.toLowerCase().includes(q) ||
          (s.board && s.board.toLowerCase().includes(q)) ||
          (s.boardingType && s.boardingType.toLowerCase().includes(q))
      )
    }

    if (selectedStateFilter !== 'All') {
      result = result.filter((s) => s.state.trim().toLowerCase() === selectedStateFilter.toLowerCase())
    }

    if (selectedCityFilter !== 'All') {
      result = result.filter(
        (s) =>
          s.city.trim().toLowerCase() === selectedCityFilter.toLowerCase() ||
          s.state.trim().toLowerCase() === selectedCityFilter.toLowerCase()
      )
    }

    if (selectedTypeFilter !== 'All') {
      const tf = selectedTypeFilter.toLowerCase()
      result = result.filter(
        (s) =>
          s.boardingType.toLowerCase() === tf ||
          s.boardingType.toLowerCase().includes(tf) ||
          (s.categories && s.categories.some((c) => c.toLowerCase() === tf))
      )
    }

    if (selectedBoardFilter !== 'All') {
      const bf = selectedBoardFilter.toLowerCase()
      result = result.filter(
        (s) =>
          (s.boards && s.boards.some((b) => b.toLowerCase() === bf)) ||
          (s.board && s.board.toLowerCase().includes(bf))
      )
    }

    if (selectedGenderFilter !== 'All') {
      result = result.filter((s) => (s.gender || '').trim().toLowerCase() === selectedGenderFilter.toLowerCase())
    }

    if (selectedFeeRange !== 'All') {
      result = result.filter((s) => {
        const fee = s.annualFee || 0
        if (selectedFeeRange === 'under_1l') return fee > 0 && fee < 100000
        if (selectedFeeRange === '1l_3l') return fee >= 100000 && fee <= 300000
        if (selectedFeeRange === '3l_5l') return fee > 300000 && fee <= 500000
        if (selectedFeeRange === '5l_plus') return fee > 500000
        return true
      })
    }

    if (onlyAdmissionsOpen) result = result.filter((s) => s.admissionsOpen)
    if (onlyHostel) result = result.filter((s) => s.hostel)
    if (onlyRecommended) result = result.filter((s) => s.recommended)
    if (onlyPartner) result = result.filter((s) => s.partner)
    if (onlyInternational) result = result.filter((s) => s.international)

    // Multi-level sort: 1st selected option is the primary sort, 2nd breaks ties, and so on.
    const sortKeys = schoolSort.split(',').map((k) => k.trim()).filter(Boolean)
    if (sortKeys.length > 0) {
      result.sort((a, b) => {
        for (const key of sortKeys) {
          const diff = compareBySort(a, b, key)
          if (diff !== 0) return diff
        }
        return a.name.localeCompare(b.name)
      })
    }

    return result
  }, [allSchools, schoolSearch, selectedStateFilter, selectedCityFilter, selectedTypeFilter, selectedBoardFilter, selectedGenderFilter, selectedFeeRange, onlyAdmissionsOpen, onlyHostel, onlyRecommended, onlyPartner, onlyInternational, schoolSort])

  const openNewModal = (presetTitle = 'Low Fees Schools in India') => {
    const isLowFee = presetTitle.toLowerCase().includes('low') || presetTitle.toLowerCase().includes('fee')
    const initialSort = isLowFee ? 'lowest_fee' : 'rating'
    setSchoolSort(initialSort)
    setSchoolSearch('')
    setSelectedStateFilter('All')
    setSelectedCityFilter('All')
    setSelectedTypeFilter('All')
    setSelectedBoardFilter('All')
    setSelectedGenderFilter('All')
    setSelectedFeeRange('All')
    setOnlyAdmissionsOpen(false)
    setOnlyHostel(false)
    setOnlyRecommended(false)
    setOnlyPartner(false)
    setOnlyInternational(false)

    // Preselect top 6 schools matching criteria
    const preselected = isLowFee
      ? [...allSchools].sort((a, b) => a.annualFee - b.annualFee).slice(0, 6).map((s) => s.id)
      : [...allSchools].sort((a, b) => b.rating - a.rating).slice(0, 6).map((s) => s.id)

    setSelectedSchoolIds(preselected)

    setEditingList({
      id: `custom-${Date.now()}`,
      slug: presetTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      title: presetTitle,
      shortTitle: presetTitle,
      session: '2027-28',
      eyebrow: isLowFee ? 'Affordable Residential Education' : 'Curated Rankings',
      intro: isLowFee
        ? 'Verified boarding institutions in India offering complete residential education, quality teaching, and hostel facilities under affordable annual fee structures.'
        : 'Top ranked schools evaluated through verified academic pass rates, teacher-student ratios, and campus infrastructure audits.',
      schoolCount: preselected.length,
      sortCriteria: initialSort,
    })
    setIsNew(true)
  }

  const openEditModal = (list: StoredCuratedList) => {
    setEditingList({ ...list })
    setIsNew(false)
    setSchoolSearch('')
    setSelectedStateFilter('All')
    setSelectedCityFilter('All')
    setSelectedTypeFilter('All')
    setSelectedBoardFilter('All')
    setSelectedGenderFilter('All')
    setSelectedFeeRange('All')
    setOnlyAdmissionsOpen(false)
    setOnlyHostel(false)
    setOnlyRecommended(false)
    setOnlyPartner(false)
    setOnlyInternational(false)
    setSchoolSort(list.sortCriteria || 'lowest_fee')
    if (list.schools && list.schools.length > 0) {
      setSelectedSchoolIds(list.schools.map((s) => s.id))
    } else {
      setSelectedSchoolIds([])
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingList) return

    const selectedSchoolsData = selectedSchoolIds.map((id) => {
      const match = allSchools.find((s) => String(s.id) === String(id))
      const prevMatch = editingList.schools?.find((s) => String(s.id) === String(id))
      return {
        id,
        slug: match?.slug || prevMatch?.slug || '',
        name: match?.name || prevMatch?.name || `School #${id}`,
        city: match?.city || prevMatch?.city || 'India',
        state: match?.state || prevMatch?.state || '',
        fee: match?.annualFee ?? prevMatch?.fee ?? 250000,
        rating: match?.rating ?? prevMatch?.rating ?? 4.7,
        boardingType: match?.boardingType || prevMatch?.boardingType || '',
        board: match?.board || prevMatch?.board || '',
      }
    })

    const finalItem: StoredCuratedList = {
      ...editingList,
      schoolCount: selectedSchoolIds.length,
      schools: selectedSchoolsData,
      sortCriteria: schoolSort,
    }

    let next: StoredCuratedList[]
    if (isNew) {
      next = [finalItem, ...lists]
    } else {
      next = lists.map((l) => (l.id === finalItem.id ? finalItem : l))
    }

    setLists(next)
    const savedRemote = await saveRemoteTopSchoolLists(next)
    setEditingList(null)
    setIsNew(false)
    showToast(
      savedRemote
        ? isNew
          ? 'Curated ranking list created & published live!'
          : 'Ranking list updated & published live!'
        : 'Saved locally (please check Super Admin login to sync to database).'
    )
  }

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete the list "${title}"?`)) return
    const next = lists.filter((l) => l.id !== id)
    setLists(next)
    await saveRemoteTopSchoolLists(next)
    showToast('Ranking list removed & synced live.')
  }

  const toggleSchool = (id: string | number) => {
    setSelectedSchoolIds((prev) => {
      const exists = prev.some((item) => String(item) === String(id))
      if (exists) {
        return prev.filter((item) => String(item) !== String(id))
      } else {
        return [...prev, id]
      }
    })
  }

  const removeSchool = (id: string | number) => {
    setSelectedSchoolIds((prev) => prev.filter((item) => String(item) !== String(id)))
  }

  const moveSchool = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= selectedSchoolIds.length) return
    const copy = [...selectedSchoolIds]
    const itemA = copy[index]
    const itemB = copy[targetIndex]
    if (itemA !== undefined && itemB !== undefined) {
      copy[index] = itemB
      copy[targetIndex] = itemA
      setSelectedSchoolIds(copy)
    }
  }

  const autoSelectTopN = (n: number) => {
    const existingSet = new Set(selectedSchoolIds.map((id) => String(id)))
    const toAdd = availableSchools
      .filter((s) => !existingSet.has(String(s.id)))
      .slice(0, n)
      .map((s) => s.id)
    if (toAdd.length === 0) {
      showToast('All matching schools are already selected.')
      return
    }
    setSelectedSchoolIds((prev) => [...prev, ...toAdd])
    showToast(`Added ${toAdd.length} more schools to the list.`)
  }

  const selectAllFiltered = () => {
    const existingSet = new Set(selectedSchoolIds.map((id) => String(id)))
    const toAdd = availableSchools.filter((s) => !existingSet.has(String(s.id))).map((s) => s.id)
    if (toAdd.length === 0) {
      showToast('All filtered schools are already selected.')
      return
    }
    setSelectedSchoolIds((prev) => [...prev, ...toAdd])
    showToast(`Added ${toAdd.length} filtered schools to the list.`)
  }

  const deselectAllFiltered = () => {
    const filteredSet = new Set(availableSchools.map((s) => String(s.id)))
    setSelectedSchoolIds((prev) => prev.filter((id) => !filteredSet.has(String(id))))
    showToast('Deselected all filtered schools.')
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-20">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-2xl animate-in fade-in slide-in-from-top-4 flex items-center gap-2">
          <span>✓</span>
          <span>{toast}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-blue-100 text-blue-700 font-bold text-sm">
              🏆
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Top Schools &amp; Curated Lists Manager
            </h1>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 max-w-2xl">
            Create, search, customize, and edit curated school ranking lists (e.g. <strong>Low Fees School</strong>, <strong>Top 10 Boarding Schools</strong>). Full search system and live preview included.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/top-schools"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
          >
            <span>View Public /top-schools ↗</span>
          </Link>
          <button
            type="button"
            onClick={() => openNewModal('Low Fees Schools in India')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition shadow-sm cursor-pointer"
          >
            <span>+ Add Low Fees School List</span>
          </button>
          <button
            type="button"
            onClick={() => openNewModal('Top Ranked Schools')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#3441d6] px-4 py-2 text-xs font-bold text-white hover:bg-[#2835b0] transition shadow-sm cursor-pointer"
          >
            <span>+ Create Custom List</span>
          </button>
        </div>
      </div>

      {/* Curated Lists Grid (hidden when editing/creating so editor opens as full-page sections) */}
      {!editingList && (
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {lists.map((item, idx) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-[#3441d6] hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 border border-blue-200/60">
                  {item.eyebrow}
                </span>
                <span className="text-xs font-bold text-slate-400">#{idx + 1}</span>
              </div>

              <h3 className="mt-3 text-base font-bold text-slate-900 leading-snug">
                {item.title}
              </h3>
              <p className="mt-2 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                {item.intro}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                <span className="rounded bg-slate-100 px-2 py-0.5 font-medium">
                  Session: <strong>{item.session || '2027-28'}</strong>
                </span>
                <span className="rounded bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700">
                  {item.schoolCount || 6} Schools Selected
                </span>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
              <Link
                href={`/top-schools/${item.slug}`}
                target="_blank"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                View Live →
              </Link>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Edit List
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id, item.title)}
                  className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      )}

      {/* Full-Width Inline Sectioned Editor (Create & Edit) */}
      {editingList && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
            {/* Section Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-6 py-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEditingList(null)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  ← Back to All Lists
                </button>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {isNew ? 'Create New Curated Ranking List' : `Edit List: ${editingList.title}`}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Configure list title, session tag, search, filter, and sort schools across the full database.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingList(null)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>

            {/* Inline Sections Form */}
            <form onSubmit={handleSave} className="p-6 space-y-6">
              {/* SECTION A: LIST DETAILS & TITLES */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <span>📝</span>
                    <span>1. List Details &amp; Titles</span>
                  </h4>
                  <span className="text-[11px] text-slate-400">Customize card identity and text</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      List Title * (e.g. Low Fees Schools in India, Top 10 Dehradun Schools)
                    </label>
                    <input
                      type="text"
                      required
                      value={editingList.title}
                      onChange={(e) =>
                        setEditingList({
                          ...editingList,
                          title: e.target.value,
                          shortTitle: e.target.value,
                          slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
                        })
                      }
                      placeholder="e.g. Low Fees Schools in India"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Category Eyebrow Badge * (e.g. Curated Rankings, Affordable Residential)
                    </label>
                    <input
                      type="text"
                      required
                      value={editingList.eyebrow}
                      onChange={(e) => setEditingList({ ...editingList, eyebrow: e.target.value })}
                      placeholder="e.g. Curated Rankings"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Academic Session Tag *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingList.session || '2027-28'}
                      onChange={(e) => setEditingList({ ...editingList, session: e.target.value })}
                      placeholder="e.g. 2027-28"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      URL Slug (Auto-generated)
                    </label>
                    <input
                      type="text"
                      required
                      value={editingList.slug}
                      onChange={(e) => setEditingList({ ...editingList, slug: e.target.value })}
                      placeholder="e.g. low-fees-schools-india"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-mono text-slate-600 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Introductory Description *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={editingList.intro}
                      onChange={(e) => setEditingList({ ...editingList, intro: e.target.value })}
                      placeholder="Short summary displayed on the ranking card..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION B: LIVE CARD & UI PREVIEW */}
              <div>
                <label className="block text-xs font-bold text-indigo-700 mb-2 uppercase tracking-wider flex items-center gap-1.5">
                  <span>👁️</span>
                  <span>2. Live Card &amp; UI Preview (As displayed on /top-schools)</span>
                </label>
                <div className="rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 p-4">
                  <article className="max-w-md mx-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-md">
                    <div className="flex items-center justify-between">
                      <span className="inline-block rounded-md bg-blue-50 px-2.5 py-1 text-[0.7rem] font-bold text-[#3441d6] border border-blue-200/60">
                        {editingList.eyebrow || 'Curated Category'}
                      </span>
                      <span className="text-xs font-bold text-slate-400">#1</span>
                    </div>

                    <h3 className="mt-3.5 text-base sm:text-lg font-bold text-[#0e1f4d] leading-snug">
                      {editingList.title || 'Curated School List'}
                    </h3>

                    <p className="mt-2.5 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                      {editingList.intro || 'List description preview...'}
                    </p>

                    <div className="mt-6 border-t border-slate-100 pt-4 flex items-center justify-between">
                      <span className="text-[0.72rem] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200/60">
                        Session {editingList.session || '2027-28'}
                      </span>
                      <span className="text-xs font-bold text-[#3441d6]">
                        View Rankings ({selectedSchoolIds.length} Schools) →
                      </span>
                    </div>
                  </article>
                </div>
              </div>

              {/* SECTION C: CURRENTLY SELECTED SCHOOLS ROSTER */}
              <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-100 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="grid size-6 place-items-center rounded-md bg-blue-600 text-white text-xs font-bold">
                      {selectedSchoolIds.length}
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Currently Selected Schools in this List
                    </h4>
                  </div>
                  {selectedSchoolIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedSchoolIds([])}
                      className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Clear All ({selectedSchoolIds.length})
                    </button>
                  )}
                </div>

                {selectedSchoolIds.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3 text-center">
                    No schools selected yet. Use the search bar below or click &quot;Auto-Select Top 5&quot; to pick schools.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                    {selectedSchoolIds.map((id, index) => {
                      const match = allSchools.find((s) => String(s.id) === String(id))
                      return (
                        <div
                          key={id}
                          className="flex items-center justify-between rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs shadow-2xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="size-5 rounded bg-blue-100 text-blue-800 font-bold text-[10px] grid place-items-center shrink-0">
                              #{index + 1}
                            </span>
                            <div className="truncate">
                              <p className="font-bold text-slate-900 truncate">
                                {match?.name || `School #${id}`}
                              </p>
                              <p className="text-[10px] text-slate-500">
                                {match?.city} · ₹{match ? (match.annualFee / 100000).toFixed(2) : '2.5'}L · {Number(match?.rating) > 0 ? `★ ${Number(match?.rating).toFixed(1)}` : 'No reviews yet'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0 ml-2">
                            <button
                              type="button"
                              onClick={() => moveSchool(index, 'up')}
                              disabled={index === 0}
                              className="size-5 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-30 text-[10px] font-bold"
                              title="Move Up"
                            >
                              ▲
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSchool(index, 'down')}
                              disabled={index === selectedSchoolIds.length - 1}
                              className="size-5 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-30 text-[10px] font-bold"
                              title="Move Down"
                            >
                              ▼
                            </button>
                            <button
                              type="button"
                              onClick={() => removeSchool(id)}
                              className="size-5 rounded hover:bg-rose-100 text-rose-600 font-bold text-xs"
                              title="Remove"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* SECTION D: SEARCH SYSTEM & FULL SCHOOL DIRECTORY */}
              <div className="space-y-3 border-t border-slate-200 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <span>🔍</span>
                      <span>3. Search &amp; Add Schools to this List</span>
                    </h4>
                    <p className="text-xs text-slate-500">
                      Search any school across India by name, city, board, or type. Check the box to add or remove.
                    </p>
                  </div>

                  {/* MULTI-SELECT SORT BY (one option per group; order of clicks = sort priority) */}
                  {(() => {
                    const activeSorts = schoolSort.split(',').map((k) => k.trim()).filter(Boolean)
                    const toggleSort = (id: string) => {
                      const opt = SORT_OPTIONS.find((o) => o.id === id)
                      if (!opt) return
                      if (activeSorts.includes(id)) {
                        setSchoolSort(activeSorts.filter((k) => k !== id).join(','))
                        return
                      }
                      // Replace any option from the same group (e.g. Lowest Fee <-> Highest Fee), keep its priority slot
                      const sameGroupIdx = activeSorts.findIndex((k) => SORT_OPTIONS.find((o) => o.id === k)?.group === opt.group)
                      const next = [...activeSorts]
                      if (sameGroupIdx >= 0) next[sameGroupIdx] = id
                      else next.push(id)
                      setSchoolSort(next.join(','))
                    }
                    return (
                      <div className="w-full space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-500 mr-1">Sort By (select multiple):</span>
                          {SORT_OPTIONS.map((s) => {
                            const pos = activeSorts.indexOf(s.id)
                            const isActive = pos >= 0
                            const groupTaken = !isActive && activeSorts.some((k) => SORT_OPTIONS.find((o) => o.id === k)?.group === s.group)
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => toggleSort(s.id)}
                                title={groupTaken ? `Replaces the other ${SORT_GROUP_LABELS[s.group]} option` : undefined}
                                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                                  isActive
                                    ? 'bg-[#3441d6] text-white shadow-xs'
                                    : groupTaken
                                      ? 'border border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:bg-slate-100'
                                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                {isActive && (
                                  <span className="grid size-4 place-items-center rounded-full bg-white text-[10px] font-extrabold text-[#3441d6]">
                                    {pos + 1}
                                  </span>
                                )}
                                {s.label}
                              </button>
                            )
                          })}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          {activeSorts.length === 0 ? (
                            <span>No sort selected — schools shown in default order.</span>
                          ) : (
                            <span>
                              Sorting order:{' '}
                              <strong className="text-slate-700">
                                {activeSorts.map((k, i) => `${i + 1}. ${SORT_OPTIONS.find((o) => o.id === k)?.label.replace(/^\S+\s/, '') ?? k}`).join('  →  ')}
                              </strong>
                            </span>
                          )}
                          {activeSorts.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setSchoolSort('')}
                              className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              Clear Sort
                            </button>
                          )}
                          <span className="text-slate-400">Only one option per type (e.g. Lowest OR Highest Fee).</span>
                        </div>
                      </div>
                    )
                  })()}
                </div>

                {/* SEARCH INPUT & QUICK FILTERS */}
                <div className="space-y-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[200px]">
                      <span className="absolute left-3 top-2 text-slate-400 text-xs">🔍</span>
                      <input
                        type="text"
                        value={schoolSearch}
                        onChange={(e) => setSchoolSearch(e.target.value)}
                        placeholder="Search school name (e.g. Doon, Welham, Military, Sainik), city, or board..."
                        className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                      />
                      {schoolSearch && (
                        <button
                          type="button"
                          onClick={() => setSchoolSearch('')}
                          className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 text-xs"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => autoSelectTopN(5)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        + Top 5
                      </button>
                      <button
                        type="button"
                        onClick={() => autoSelectTopN(10)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        + Top 10
                      </button>
                      <button
                        type="button"
                        onClick={() => autoSelectTopN(20)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        + Top 20
                      </button>
                      <button
                        type="button"
                        onClick={selectAllFiltered}
                        className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100 cursor-pointer"
                      >
                        ✓ Select All Filtered ({availableSchools.length})
                      </button>
                      {selectedSchoolIds.length > 0 && (
                        <button
                          type="button"
                          onClick={deselectAllFiltered}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          ✕ Deselect Filtered
                        </button>
                      )}
                    </div>
                  </div>

                  {/* FULL DATABASE FILTERS: STATE, CITY, CATEGORY/TYPE, BOARD, GENDER */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 pt-2 border-t border-slate-200/70">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">State ({stateOptions.length})</label>
                      <select
                        value={selectedStateFilter}
                        onChange={(e) => {
                          setSelectedStateFilter(e.target.value)
                          setSelectedCityFilter('All')
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                      >
                        <option value="All">All States</option>
                        {stateOptions.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">City ({cityOptions.length})</label>
                      <select
                        value={selectedCityFilter}
                        onChange={(e) => setSelectedCityFilter(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                      >
                        <option value="All">All Cities</option>
                        {cityOptions.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Category / Type ({typeOptions.length})</label>
                      <select
                        value={selectedTypeFilter}
                        onChange={(e) => setSelectedTypeFilter(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                      >
                        <option value="All">All Categories</option>
                        {typeOptions.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Board ({boardOptions.length})</label>
                      <select
                        value={selectedBoardFilter}
                        onChange={(e) => setSelectedBoardFilter(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                      >
                        <option value="All">All Boards</option>
                        {boardOptions.map((b) => (
                          <option key={b} value={b}>{b}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Gender ({genderOptions.length})</label>
                      <select
                        value={selectedGenderFilter}
                        onChange={(e) => setSelectedGenderFilter(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                      >
                        <option value="All">All Genders</option>
                        {genderOptions.map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={() => {
                          setSchoolSearch('')
                          setSelectedStateFilter('All')
                          setSelectedCityFilter('All')
                          setSelectedTypeFilter('All')
                          setSelectedBoardFilter('All')
                          setSelectedGenderFilter('All')
    setSelectedFeeRange('All')
    setOnlyAdmissionsOpen(false)
    setOnlyHostel(false)
    setOnlyRecommended(false)
    setOnlyPartner(false)
    setOnlyInternational(false)
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        Reset Filters
                      </button>
                    </div>
                  </div>

                  {/* FEE RANGE & STATUS TOGGLES */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70 text-[11px]">
                    <select
                      value={selectedFeeRange}
                      onChange={(e) => setSelectedFeeRange(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800"
                    >
                      <option value="All">All Fee Ranges</option>
                      <option value="under_1l">Under ₹1 Lakh / yr</option>
                      <option value="1l_3l">₹1 – 3 Lakh / yr</option>
                      <option value="3l_5l">₹3 – 5 Lakh / yr</option>
                      <option value="5l_plus">₹5 Lakh+ / yr</option>
                    </select>
                    {[
                      { label: 'Admissions Open', active: onlyAdmissionsOpen, toggle: () => setOnlyAdmissionsOpen((v) => !v) },
                      { label: 'Hostel Available', active: onlyHostel, toggle: () => setOnlyHostel((v) => !v) },
                      { label: 'Recommended', active: onlyRecommended, toggle: () => setOnlyRecommended((v) => !v) },
                      { label: 'Verified Partner', active: onlyPartner, toggle: () => setOnlyPartner((v) => !v) },
                      { label: 'International', active: onlyInternational, toggle: () => setOnlyInternational((v) => !v) },
                    ].map((f) => (
                      <button
                        key={f.label}
                        type="button"
                        onClick={f.toggle}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold border transition cursor-pointer ${
                          f.active
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {f.active ? '✓ ' : ''}{f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* SCHOOL SELECTION LIST (SEARCH RESULTS) */}
                <div className="text-[11px] font-semibold text-slate-500 flex items-center justify-between px-1">
                  <span>
                    {loadingDirectory
                      ? 'Loading all schools from database...'
                      : `Showing ${availableSchools.length} of ${allSchools.length} schools matching search criteria:`}
                  </span>
                  <span>{selectedSchoolIds.length} currently selected</span>
                </div>

                <div className="max-h-[420px] overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {availableSchools.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      No schools found matching &quot;{schoolSearch}&quot;. Try clearing filters.
                    </div>
                  ) : (
                    availableSchools.map((s) => {
                      const isChecked = selectedSchoolIds.some((id) => String(id) === String(s.id))
                      return (
                        <div
                          key={s.id}
                          onClick={() => toggleSchool(s.id)}
                          className={`flex items-center justify-between p-3 text-xs cursor-pointer transition ${
                            isChecked ? 'bg-blue-50/70 hover:bg-blue-50' : 'bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onClick={(e) => e.stopPropagation()}
                              onChange={() => toggleSchool(s.id)}
                              className="size-4 rounded text-blue-600 cursor-pointer"
                            />
                            <div>
                              <span className="font-bold text-slate-900">{s.name}</span>
                              <span className="text-slate-500 ml-2">
                                {s.city}, {s.state} · {s.boardingType} {s.board ? `· ${s.board}` : ''}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="font-bold text-slate-800">
                              ₹{(s.annualFee / 100000).toFixed(2)} Lakh / yr
                            </span>
                            <span className="rounded bg-amber-50 px-2 py-0.5 font-bold text-amber-800 border border-amber-200/60">
                              ★ {s.rating}
                            </span>
                            <span
                              className={`rounded-md px-2 py-0.5 font-bold text-[10px] ${
                                isChecked
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : 'bg-slate-100 text-slate-500 border border-slate-200'
                              }`}
                            >
                              {isChecked ? '✓ Selected' : '+ Add'}
                            </span>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>

              {/* SECTION D: SEO TITLE, DESCRIPTION, RELATED TABLES & BOTTOM PARAGRAPH (READ MORE) */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <span>📊</span>
                    <span>4. SEO Title, Description, Related Tables &amp; Bottom Paragraph (Read More)</span>
                  </h4>
                  <span className="text-[11px] text-slate-400">Shown below the listing cards on /top-schools/{editingList.slug}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">SEO Title</label>
                    <input
                      value={editingList.seoTitle || ''}
                      onChange={(e) => setEditingList({ ...editingList, seoTitle: e.target.value })}
                      placeholder="e.g. Top 20 Boarding Schools in India 2027-28"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">SEO Meta Description</label>
                    <input
                      value={editingList.seoDescription || ''}
                      onChange={(e) => setEditingList({ ...editingList, seoDescription: e.target.value })}
                      placeholder="Concise SEO meta description..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                </div>
                <div className="text-xs">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Bottom SEO Content Paragraph (collapsed with Read More / Read Less on public page)
                  </label>
                  <textarea
                    rows={4}
                    value={editingList.bottomContent || ''}
                    onChange={(e) => setEditingList({ ...editingList, bottomContent: e.target.value })}
                    placeholder="Write detailed editorial content, admission guide, or fee breakdown..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div className="space-y-3 pt-2 border-t border-slate-200">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">
                      Related Tables ({(editingList.relatedTables || []).length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingList({
                          ...editingList,
                          relatedTables: [
                            ...(editingList.relatedTables || []),
                            { title: 'Fee & Ranking Comparison', columns: ['School', 'City', 'Annual Fee', 'Board'], rows: [['', '', '', '']] },
                          ],
                        })
                      }
                      className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100 cursor-pointer"
                    >
                      + Add Related Table
                    </button>
                  </div>
                  {(editingList.relatedTables || []).map((tbl, ti) => (
                    <div key={ti} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          value={tbl.title}
                          onChange={(e) => {
                            const next = [...(editingList.relatedTables || [])]
                            next[ti] = { ...tbl, title: e.target.value }
                            setEditingList({ ...editingList, relatedTables: next })
                          }}
                          placeholder="Table Title"
                          className="flex-1 min-w-[180px] rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold text-slate-900"
                        />
                        <input
                          value={(tbl.columns || []).join(', ')}
                          onChange={(e) => {
                            const cols = e.target.value.split(',').map((c) => c.trim())
                            const next = [...(editingList.relatedTables || [])]
                            next[ti] = { ...tbl, columns: cols }
                            setEditingList({ ...editingList, relatedTables: next })
                          }}
                          placeholder="Columns (comma separated)"
                          className="flex-1 min-w-[200px] rounded-lg border border-slate-300 px-2.5 py-1.5 text-slate-800"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditingList({
                              ...editingList,
                              relatedTables: (editingList.relatedTables || []).filter((_, k) => k !== ti),
                            })
                          }
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 font-bold text-rose-700 cursor-pointer"
                        >
                          Remove Table
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {(tbl.rows || []).map((row, ri) => (
                          <div key={ri} className="flex flex-wrap items-center gap-1.5">
                            {(tbl.columns || []).map((_, ci) => (
                              <input
                                key={ci}
                                value={row[ci] ?? ''}
                                onChange={(e) => {
                                  const next = [...(editingList.relatedTables || [])]
                                  const rowsCopy = [...(tbl.rows || [])]
                                  const rowCopy = [...(rowsCopy[ri] || [])]
                                  rowCopy[ci] = e.target.value
                                  rowsCopy[ri] = rowCopy
                                  next[ti] = { ...tbl, rows: rowsCopy }
                                  setEditingList({ ...editingList, relatedTables: next })
                                }}
                                placeholder={tbl.columns[ci] || `Col ${ci + 1}`}
                                className="flex-1 min-w-[100px] rounded border border-slate-200 px-2 py-1 text-xs text-slate-800"
                              />
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...(editingList.relatedTables || [])]
                                next[ti] = { ...tbl, rows: (tbl.rows || []).filter((_, k) => k !== ri) }
                                setEditingList({ ...editingList, relatedTables: next })
                              }}
                              className="px-2 py-1 rounded text-rose-600 hover:bg-rose-100 font-bold cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...(editingList.relatedTables || [])]
                            next[ti] = { ...tbl, rows: [...(tbl.rows || []), (tbl.columns || []).map(() => '')] }
                            setEditingList({ ...editingList, relatedTables: next })
                          }}
                          className="rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          + Add Row
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingList(null)}
                  className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition shadow-sm cursor-pointer"
                >
                  {isNew ? 'Create Ranking List' : 'Save Changes Live'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

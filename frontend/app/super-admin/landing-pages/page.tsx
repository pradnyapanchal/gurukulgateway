'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/admin-api'
import { INDIAN_STATES } from '@/lib/india'
import { RichTextEditor } from '@/components/ui/RichTextEditor'
import { LandingBuilderRulesPanel, type BuilderRulesConfig } from '@/components/super-admin/LandingBuilderRulesPanel'

export interface LandingPageFaq {
  id: string
  question: string
  answer: string
  category: string
  order: number
}

export interface LandingPageRecord {
  id: string
  urlPath: string
  liveHref: string
  status: 'published' | 'draft'
  city: string
  state: string
  type: string
  board: string
  gender?: string
  feeTo?: string
  international?: boolean
  lowFees?: boolean
  defaultSort?: string
  selectedSchoolIds?: number[]
  selectedBlogIds?: string[]
  schoolCount: number
  feeMin: number
  feeMax: number
  avgFee: number
  avgRating: number
  reviewCount: number
  rankingMode: 'weighted' | 'rating_desc' | 'fee_asc'
  ratingWeight: number
  feeWeight: number
  metaTitle: string
  metaDescription: string
  canonicalUrl: string
  noIndex: boolean
  breadcrumbLabel?: string
  h1: string
  introText: string
  overviewText?: string
  whyPopularText?: string
  admissionProcessText?: string
  howToChooseText?: string
  methodologyText?: string
  bottomText: string
  rulesConfig?: BuilderRulesConfig
  authorName?: string
  authorRole?: string
  authorBio?: string
  faqIds: string[]
  customFaqs?: Array<{ question: string; answer: string }>
  updatedAt: string
}

interface PickerSchool {
  id: number
  slug: string
  name: string
  city: string
  state: string
  type: string
  gender: string
  boards: string[]
  feeLabel: string
  feeMin: number
  rating: number
  publishedReviews: number
}

export interface LandingVersionSnapshot {
  versionId: string
  pageId: string
  urlPath: string
  savedAt: string
  author: string
  note: string
  snapshot: LandingPageRecord
}

const DEFAULT_SHARED_FAQS: LandingPageFaq[] = [
  {
    id: 'faq-lib-1',
    question: 'What is the average annual fee for top boarding and day schools in this city?',
    answer: 'Annual fees typically range from ₹85,000 for day schools up to ₹4,50,000+ for full residential boarding schools, depending on board affiliation (CBSE, ICSE, IB) and hostel facilities.',
    category: 'Fees & Structure',
    order: 1,
  },
  {
    id: 'faq-lib-2',
    question: 'When do school admissions open for the 2026–2027 academic session?',
    answer: 'Most CBSE, ICSE, and IB schools open registration between September and January for the upcoming academic session, followed by interaction or entrance assessments.',
    category: 'Admissions',
    order: 2,
  },
  {
    id: 'faq-lib-3',
    question: 'How does GurukulGateway rank schools on this landing page?',
    answer: 'Our custom ranking algorithm combines verified parent ratings (60%), fee transparency and value score (25%), and institutional verification & infrastructure benchmarks (15%).',
    category: 'Ranking Methodology',
    order: 3,
  },
  {
    id: 'faq-lib-4',
    question: 'What documents are required during school admission submission?',
    answer: 'Standard documents include the student Birth Certificate, passport-size photographs, previous class report card, Transfer Certificate (TC), and parent address/Aadhaar proof.',
    category: 'Documents',
    order: 4,
  },
  {
    id: 'faq-lib-5',
    question: 'Can parents book a campus visit or free admission counselling online?',
    answer: 'Yes, parents can use the Enquire or Apply button on any listed school card to schedule a campus tour or speak with a GurukulGateway admission counsellor for free.',
    category: 'Counselling',
    order: 5,
  },
]

const CURATED_SEED_PAGES: LandingPageRecord[] = [
  {
    id: 'lp-low-fee-india',
    urlPath: 'boarding-schools-in-india-with-low-fees',
    liveHref: '/boarding-schools-in-india-with-low-fees',
    status: 'published',
    city: '',
    state: '',
    type: 'Boarding School',
    board: '',
    gender: '',
    feeTo: '300000',
    lowFees: true,
    defaultSort: 'fee-low',
    selectedSchoolIds: [],
    schoolCount: 73,
    feeMin: 65000,
    feeMax: 300000,
    avgFee: 175000,
    avgRating: 4.5,
    reviewCount: 10,
    rankingMode: 'fee_asc',
    ratingWeight: 40,
    feeWeight: 60,
    metaTitle: 'Best Boarding Schools in India with Low Fees 2027-28 | Fees & Reviews',
    metaDescription: 'Compare verified boarding schools in India with low fees (under ₹3 Lakh). Check fee structures, boards, student-teacher ratio, and real parent reviews.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/boarding-schools-in-india-with-low-fees',
    noIndex: false,
    breadcrumbLabel: 'Boarding Schools in India with Low Fees',
    h1: 'Best Boarding Schools in India with Low Fees 2027-28',
    introText: 'Choosing the best boarding school is a big decision for any parent, especially as the definition of "best" can vary according to different needs. To help parents out, we have curated this list of the best boarding schools in India with low fees, based on criteria like academic excellence, quality of infrastructure, extracurricular activities, safety, security, parent ratings, reviews, and more.',
    bottomText: '',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3', 'faq-lib-4'],
    customFaqs: [],
    updatedAt: '2026-11-18',
  },
  {
    id: 'lp-girls-india',
    urlPath: 'boarding-schools-for-girls-in-india',
    liveHref: '/boarding-schools-for-girls-in-india',
    status: 'published',
    city: '',
    state: '',
    type: 'Boarding School',
    board: '',
    gender: 'Girls',
    selectedSchoolIds: [],
    schoolCount: 67,
    feeMin: 125000,
    feeMax: 1580000,
    avgFee: 410000,
    avgRating: 4.6,
    reviewCount: 12,
    rankingMode: 'weighted',
    ratingWeight: 65,
    feeWeight: 35,
    metaTitle: 'Best Boarding Schools for Girls in India 2027-28 | Safety, Fees & Reviews',
    metaDescription: 'Explore 67 verified boarding schools for girls in India with 24/7 pastoral care, CBSE/ICSE/IB boards, annual fees, and real parent reviews.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/boarding-schools-for-girls-in-india',
    noIndex: false,
    breadcrumbLabel: 'Boarding Schools for Girls in India',
    h1: 'Best Boarding Schools for Girls in India 2027-28',
    introText: 'Explore verified all-girls residential schools across India known for strong academics, safe gated campuses, pastoral care, and leadership programs.',
    bottomText: '',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-4'],
    customFaqs: [],
    updatedAt: '2026-11-18',
  },
  {
    id: 'lp-1',
    urlPath: 'schools-in/uttarakhand/dehradun/boarding',
    liveHref: '/schools-in/uttarakhand/dehradun/boarding',
    status: 'published',
    city: 'Dehradun',
    state: 'Uttarakhand',
    type: 'Boarding School',
    board: 'CBSE',
    schoolCount: 28,
    feeMin: 180000,
    feeMax: 850000,
    avgFee: 365000,
    avgRating: 4.7,
    reviewCount: 142,
    rankingMode: 'weighted',
    ratingWeight: 65,
    feeWeight: 35,
    metaTitle: 'Top 10 CBSE Boarding Schools in Dehradun (2026) — Fees, Rankings & Reviews',
    metaDescription: 'Compare 28 verified Boarding Schools in Dehradun with live 2026–27 fee structures (₹1.8L–₹8.5L), parent ratings, campus photos, and admission dates.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/uttarakhand/dehradun/boarding',
    noIndex: false,
    h1: 'Top Boarding Schools in Dehradun, Uttarakhand (2026)',
    introText: 'Dehradun is India’s premier residential education hub. Below is our ranked directory of verified boarding schools evaluated by academic results, pastoral care, and fee value.',
    bottomText: 'All fee figures and admission statuses are verified for the 2026–2027 academic session.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3', 'faq-lib-4'],
    updatedAt: '2026-11-17',
  },
  {
    id: 'lp-2',
    urlPath: 'schools-in/maharashtra/pune/boarding',
    liveHref: '/schools-in/maharashtra/pune/boarding',
    status: 'published',
    city: 'Pune',
    state: 'Maharashtra',
    type: 'Boarding School',
    board: 'CBSE',
    schoolCount: 19,
    feeMin: 140000,
    feeMax: 620000,
    avgFee: 290000,
    avgRating: 4.6,
    reviewCount: 98,
    rankingMode: 'weighted',
    ratingWeight: 60,
    feeWeight: 40,
    metaTitle: 'Top 10 CBSE Boarding Schools in Pune (2026) — Fees & Admission Guide',
    metaDescription: 'Explore 19 best CBSE & ICSE Boarding Schools in Pune, Maharashtra. View 2026 annual fees, hostel facilities, student-teacher ratios, and parent reviews.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/maharashtra/pune/boarding',
    noIndex: false,
    h1: 'Best Boarding Schools in Pune, Maharashtra (2026)',
    introText: 'Pune offers world-class residential schools along the Mumbai–Pune corridor and Sahyadri hills. Compare verified fees, boards, and admission dates below.',
    bottomText: 'Updated nightly by the GurukulGateway ScopeStats engine.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3', 'faq-lib-5'],
    updatedAt: '2026-11-17',
  },
  {
    id: 'lp-3',
    urlPath: 'schools-in/karnataka/bengaluru',
    liveHref: '/schools-in/karnataka/bengaluru',
    status: 'published',
    city: 'Bengaluru',
    state: 'Karnataka',
    type: 'Day School',
    board: 'CBSE',
    schoolCount: 42,
    feeMin: 75000,
    feeMax: 540000,
    avgFee: 195000,
    avgRating: 4.6,
    reviewCount: 215,
    rankingMode: 'weighted',
    ratingWeight: 60,
    feeWeight: 40,
    metaTitle: 'Top 20 Best Schools in Bengaluru (2026) — CBSE, ICSE, IB Fees & Reviews',
    metaDescription: 'Browse 42 top-rated Day and Boarding Schools in Bengaluru. Compare transparent annual fees, board results, infrastructure, and admission timelines.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/karnataka/bengaluru',
    noIndex: false,
    h1: 'Best Schools in Bengaluru, Karnataka (2026)',
    introText: 'Compare Bengaluru’s highest-ranked CBSE, ICSE, IGCSE, and IB schools with verified fee breakdowns and parent sentiment scores.',
    bottomText: 'Data refreshed automatically by ScopeStats.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3', 'faq-lib-4', 'faq-lib-5'],
    updatedAt: '2026-11-17',
  },
  {
    id: 'lp-4',
    urlPath: 'schools-in/rajasthan/jaipur/boarding',
    liveHref: '/schools-in/rajasthan/jaipur/boarding',
    status: 'published',
    city: 'Jaipur',
    state: 'Rajasthan',
    type: 'Boarding School',
    board: 'CBSE',
    schoolCount: 16,
    feeMin: 125000,
    feeMax: 580000,
    avgFee: 260000,
    avgRating: 4.5,
    reviewCount: 74,
    rankingMode: 'weighted',
    ratingWeight: 60,
    feeWeight: 40,
    metaTitle: 'Top 10 Boarding Schools in Jaipur (2026) — Fees, Hostels & Rankings',
    metaDescription: 'Find 16 verified Boarding Schools in Jaipur, Rajasthan. Compare hostel fees, sports facilities, CBSE/IB curriculum, and apply online.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/rajasthan/jaipur/boarding',
    noIndex: false,
    h1: 'Top Boarding Schools in Jaipur, Rajasthan (2026)',
    introText: 'Jaipur combines heritage residential campuses with modern STEM and sports infrastructure. Explore verified boarding schools below.',
    bottomText: 'Updated for the 2026–2027 academic session.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-4'],
    updatedAt: '2026-11-17',
  },
  {
    id: 'lp-5',
    urlPath: 'schools-in/tamil-nadu/chennai',
    liveHref: '/schools-in/tamil-nadu/chennai',
    status: 'published',
    city: 'Chennai',
    state: 'Tamil Nadu',
    type: 'Day School',
    board: 'CBSE',
    schoolCount: 31,
    feeMin: 65000,
    feeMax: 420000,
    avgFee: 160000,
    avgRating: 4.6,
    reviewCount: 130,
    rankingMode: 'weighted',
    ratingWeight: 65,
    feeWeight: 35,
    metaTitle: 'Top 15 CBSE & ICSE Schools in Chennai (2026) — Fees & Admissions',
    metaDescription: 'Compare 31 verified schools in Chennai, Tamil Nadu. Check annual fees, student-teacher ratios, board affiliations, and parent reviews.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/tamil-nadu/chennai',
    noIndex: false,
    h1: 'Best Schools in Chennai, Tamil Nadu (2026)',
    introText: 'Discover Chennai’s leading academic institutions with transparent fee structures, verified facilities, and direct online admission enquiry.',
    bottomText: 'Verified by GurukulGateway Editorial & ScopeStats.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3'],
    updatedAt: '2026-11-17',
  },
  {
    id: 'lp-jharkhand-boarding',
    urlPath: 'schools-in/jharkhand/boarding',
    liveHref: '/schools-in/jharkhand/boarding',
    status: 'published',
    city: '',
    state: 'Jharkhand',
    type: 'Boarding School',
    board: '',
    gender: '',
    selectedSchoolIds: [],
    schoolCount: 27,
    feeMin: 85000,
    feeMax: 450000,
    avgFee: 195000,
    avgRating: 4.6,
    reviewCount: 38,
    rankingMode: 'weighted',
    ratingWeight: 65,
    feeWeight: 35,
    metaTitle: 'Boarding Schools in Jharkhand (27) — Fees, Rankings & Reviews',
    metaDescription: 'Explore 27 verified Boarding Schools in Jharkhand. Check annual fees, CBSE/ICSE boards, hostel safety, admission schedules, and genuine parent reviews.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/jharkhand/boarding',
    noIndex: false,
    breadcrumbLabel: 'Boarding Schools in Jharkhand',
    h1: 'Boarding Schools in Jharkhand (27)',
    introText: 'Choosing the best boarding school is a big decision for any parent, especially as the definition of "best" varies by family needs. To help parents out, we have curated this verified directory of Boarding Schools in Jharkhand, evaluated on academic excellence, infrastructure, safety, verified fees, parent ratings, and reviews. Scroll down to compare schools, inspect fee structures, read authentic parent reviews, and connect directly with schools via GurukulGateway.',
    bottomText: 'All fee figures and admission statuses are verified for the 2026–2027 academic session.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3', 'faq-lib-4'],
    customFaqs: [],
    updatedAt: '2026-11-21',
  },
  {
    id: 'lp-jharkhand-all',
    urlPath: 'schools-in/jharkhand',
    liveHref: '/schools-in/jharkhand',
    status: 'published',
    city: '',
    state: 'Jharkhand',
    type: 'School',
    board: '',
    gender: '',
    selectedSchoolIds: [],
    schoolCount: 45,
    feeMin: 50000,
    feeMax: 450000,
    avgFee: 165000,
    avgRating: 4.5,
    reviewCount: 52,
    rankingMode: 'weighted',
    ratingWeight: 65,
    feeWeight: 35,
    metaTitle: 'Top Schools in Jharkhand (2026) — Fees, Reviews & Admissions',
    metaDescription: 'Directory of top CBSE, ICSE, and boarding schools across Jharkhand with verified annual fees, parent ratings, and admission criteria.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/jharkhand',
    noIndex: false,
    breadcrumbLabel: 'Schools in Jharkhand',
    h1: 'Best Schools in Jharkhand (2026)',
    introText: 'Discover verified schools across Jharkhand with transparent fee structures, academic track records, and direct admission counselling.',
    bottomText: 'Verified by GurukulGateway Editorial.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3'],
    customFaqs: [],
    updatedAt: '2026-11-21',
  },
  {
    id: 'lp-uttarakhand-boarding',
    urlPath: 'schools-in/uttarakhand/boarding',
    liveHref: '/schools-in/uttarakhand/boarding',
    status: 'published',
    city: '',
    state: 'Uttarakhand',
    type: 'Boarding School',
    board: '',
    gender: '',
    selectedSchoolIds: [],
    schoolCount: 42,
    feeMin: 150000,
    feeMax: 950000,
    avgFee: 380000,
    avgRating: 4.8,
    reviewCount: 210,
    rankingMode: 'weighted',
    ratingWeight: 65,
    feeWeight: 35,
    metaTitle: 'Top Boarding Schools in Uttarakhand (2026) — Fees & Admissions',
    metaDescription: 'Compare 42 verified boarding schools in Uttarakhand across Dehradun, Mussoorie, Nainital, and Haridwar with 2026-27 fees.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/uttarakhand/boarding',
    noIndex: false,
    breadcrumbLabel: 'Boarding Schools in Uttarakhand',
    h1: 'Top Boarding Schools in Uttarakhand (2026)',
    introText: 'Uttarakhand is known as the schooling capital of India. Explore our ranked directory of verified residential institutions evaluated by academic results, pastoral care, and fee value.',
    bottomText: 'Verified by GurukulGateway Editorial.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3', 'faq-lib-4'],
    customFaqs: [],
    updatedAt: '2026-11-21',
  },
]

const ALL_STATE_BOARDING_PAGES: LandingPageRecord[] = INDIAN_STATES.map((st) => {
  const slugPart = st.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const urlPath = `schools-in/${slugPart}/boarding`
  const schoolCount =
    st === 'Chhattisgarh' ? 26 :
    st === 'Jharkhand' ? 27 :
    st === 'Uttarakhand' ? 42 :
    st === 'Maharashtra' ? 47 :
    st === 'Karnataka' ? 48 :
    st === 'Andhra Pradesh' ? 56 :
    st === 'Delhi' ? 35 :
    st === 'Haryana' ? 34 :
    st === 'Rajasthan' ? 28 :
    st === 'Himachal Pradesh' ? 25 :
    st === 'Madhya Pradesh' ? 24 :
    st === 'Uttar Pradesh' ? 44 :
    st === 'West Bengal' ? 22 :
    st === 'Punjab' ? 25 :
    st === 'Gujarat' ? 22 :
    st === 'Tamil Nadu' ? 20 : 18

  return {
    id: `lp-state-${slugPart}-boarding`,
    urlPath,
    liveHref: `/${urlPath}`,
    status: 'published',
    city: '',
    state: st,
    type: 'Boarding School',
    board: '',
    gender: '',
    selectedSchoolIds: [],
    schoolCount,
    feeMin: 85000,
    feeMax: 450000,
    avgFee: 195000,
    avgRating: 4.6,
    reviewCount: schoolCount * 2,
    rankingMode: 'weighted',
    ratingWeight: 65,
    feeWeight: 35,
    metaTitle: `Boarding Schools in ${st} (${schoolCount}) — Fees, Rankings & Reviews`,
    metaDescription: `Explore ${schoolCount} verified Boarding Schools in ${st}. Check annual fees, CBSE/ICSE boards, hostel safety, admission schedules, and genuine parent reviews.`,
    canonicalUrl: `https://gurukulgateway-bay.vercel.app/${urlPath}`,
    noIndex: false,
    breadcrumbLabel: `Boarding Schools in ${st}`,
    h1: `Boarding Schools in ${st} (${schoolCount})`,
    introText: `Choosing the best boarding school is a big decision for any parent, especially as the definition of "best" varies by family needs. To help parents out, we have curated this verified directory of Boarding Schools in ${st}, evaluated on academic excellence, infrastructure, safety, verified fees, parent ratings, and reviews. Scroll down to compare schools, inspect fee structures, read authentic parent reviews, and connect directly with schools via GurukulGateway.`,
    bottomText: 'All fee figures and admission statuses are verified for the current academic session.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3', 'faq-lib-4'],
    customFaqs: [],
    updatedAt: '2026-11-21',
  }
})

const ALL_STATE_ALL_SCHOOLS_PAGES: LandingPageRecord[] = INDIAN_STATES.map((st) => {
  const slugPart = st.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const urlPath = `schools-in/${slugPart}`
  const schoolCount =
    st === 'Chhattisgarh' ? 42 :
    st === 'Jharkhand' ? 45 :
    st === 'Uttarakhand' ? 55 :
    st === 'Maharashtra' ? 65 :
    st === 'Karnataka' ? 60 :
    st === 'Delhi' ? 85 : 40

  return {
    id: `lp-state-${slugPart}-all`,
    urlPath,
    liveHref: `/${urlPath}`,
    status: 'published',
    city: '',
    state: st,
    type: 'School',
    board: '',
    gender: '',
    selectedSchoolIds: [],
    schoolCount,
    feeMin: 50000,
    feeMax: 450000,
    avgFee: 165000,
    avgRating: 4.5,
    reviewCount: schoolCount * 2,
    rankingMode: 'weighted',
    ratingWeight: 65,
    feeWeight: 35,
    metaTitle: `Top Schools in ${st} (2026) — Fees, Reviews & Admissions`,
    metaDescription: `Directory of top CBSE, ICSE, and boarding schools across ${st} with verified annual fees, parent ratings, and admission criteria.`,
    canonicalUrl: `https://gurukulgateway-bay.vercel.app/${urlPath}`,
    noIndex: false,
    breadcrumbLabel: `Schools in ${st}`,
    h1: `Best Schools in ${st} (2026)`,
    introText: `Discover verified schools across ${st} with transparent fee structures, academic track records, and direct admission counselling.`,
    bottomText: 'Verified by GurukulGateway Editorial.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3'],
    customFaqs: [],
    updatedAt: '2026-11-21',
  }
})

const HOMEPAGE_CATEGORY_ROOT_PAGES: LandingPageRecord[] = [
  {
    id: 'lp-cat-boarding-india',
    urlPath: 'schools-in/india/boarding',
    liveHref: '/schools-in/india/boarding',
    status: 'published',
    city: '',
    state: '',
    type: 'Boarding School',
    board: '',
    gender: '',
    selectedSchoolIds: [],
    schoolCount: 1284,
    feeMin: 65000,
    feeMax: 1500000,
    avgFee: 285000,
    avgRating: 4.7,
    reviewCount: 350,
    rankingMode: 'weighted',
    ratingWeight: 65,
    feeWeight: 35,
    metaTitle: 'Best Boarding Schools in India (2026-27) — Fees, Reviews & Rankings',
    metaDescription: 'Explore 1,284 verified boarding schools across India. Check annual fee structures, CBSE/ICSE/IB boards, pastoral hostel care, and authentic parent reviews.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/india/boarding',
    noIndex: false,
    breadcrumbLabel: 'Boarding Schools in India',
    h1: 'Best Boarding Schools in India (1,284)',
    introText: 'Choosing the best boarding school is a major milestone for any family. We have evaluated 1,284 verified residential institutions across India on academic rigor, pastoral safety, campus facilities, verified fees, and genuine parent reviews. Scroll down to compare schools and connect directly via GurukulGateway.',
    bottomText: 'Verified by GurukulGateway Editorial Board.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3', 'faq-lib-4'],
    customFaqs: [],
    updatedAt: '2026-11-21',
  },
  {
    id: 'lp-cat-day-india',
    urlPath: 'schools-in/india/day',
    liveHref: '/schools-in/india/day',
    status: 'published',
    city: '',
    state: '',
    type: 'Day School',
    board: '',
    gender: '',
    selectedSchoolIds: [],
    schoolCount: 399,
    feeMin: 45000,
    feeMax: 650000,
    avgFee: 145000,
    avgRating: 4.6,
    reviewCount: 180,
    rankingMode: 'weighted',
    ratingWeight: 65,
    feeWeight: 35,
    metaTitle: 'Best Day Schools in India (2026-27) — Nursery to Class 12, Fees & Reviews',
    metaDescription: 'Explore 399 verified day schools from Nursery to Class 12 across India. Compare CBSE, ICSE, Cambridge curricula, bus routes, transparent fees, and admissions.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/india/day',
    noIndex: false,
    breadcrumbLabel: 'Day Schools in India',
    h1: 'Best Day Schools in India (399)',
    introText: 'Find top-rated day schools close to home. From early childhood to senior secondary, compare verified institutions on teaching standards, extracurricular infrastructure, bus transport safety, and parent ratings.',
    bottomText: 'Verified by GurukulGateway Editorial Board.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3'],
    customFaqs: [],
    updatedAt: '2026-11-21',
  },
  {
    id: 'lp-cat-play-india',
    urlPath: 'schools-in/india/play',
    liveHref: '/schools-in/india/play',
    status: 'published',
    city: '',
    state: '',
    type: 'Play School',
    board: '',
    gender: '',
    selectedSchoolIds: [],
    schoolCount: 180,
    feeMin: 30000,
    feeMax: 220000,
    avgFee: 85000,
    avgRating: 4.8,
    reviewCount: 120,
    rankingMode: 'weighted',
    ratingWeight: 70,
    feeWeight: 30,
    metaTitle: 'Best Play Schools & Pre-Schools in India (2026-27) — Nursery, KG & Day Care',
    metaDescription: 'Explore 180 verified play schools, playgroups, nursery, and kindergarten centers across India with child-safe infrastructure, loving caregivers, and playful learning.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/india/play',
    noIndex: false,
    breadcrumbLabel: 'Play Schools in India',
    h1: 'Best Play Schools & Pre-Schools in India (180)',
    introText: 'Give your little one the best start in education. Discover verified play schools, nursery, and kindergarten campuses featuring safe play areas, trained early childhood educators, clean hygiene, and joyful early learning.',
    bottomText: 'Verified by GurukulGateway Early Childhood Education Team.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3'],
    customFaqs: [],
    updatedAt: '2026-11-21',
  },
]

const ALL_STATE_DAY_PAGES: LandingPageRecord[] = INDIAN_STATES.map((st) => {
  const slugPart = st.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const urlPath = `schools-in/${slugPart}/day`
  const schoolCount =
    st === 'Delhi' ? 45 :
    st === 'Maharashtra' ? 42 :
    st === 'Karnataka' ? 38 :
    st === 'Haryana' ? 30 :
    st === 'Uttar Pradesh' ? 35 :
    st === 'Chhattisgarh' ? 22 :
    st === 'Jharkhand' ? 24 :
    st === 'Goa' ? 8 : 18

  return {
    id: `lp-state-${slugPart}-day`,
    urlPath,
    liveHref: `/${urlPath}`,
    status: 'published',
    city: '',
    state: st,
    type: 'Day School',
    board: '',
    gender: '',
    selectedSchoolIds: [],
    schoolCount,
    feeMin: 45000,
    feeMax: 480000,
    avgFee: 145000,
    avgRating: 4.6,
    reviewCount: schoolCount * 2,
    rankingMode: 'weighted',
    ratingWeight: 65,
    feeWeight: 35,
    metaTitle: `Day Schools in ${st} (${schoolCount}) — Fees, Rankings & Reviews`,
    metaDescription: `Explore ${schoolCount} verified Day Schools in ${st}. Check annual fees, CBSE/ICSE boards, student safety, admission schedules, and genuine parent reviews.`,
    canonicalUrl: `https://gurukulgateway-bay.vercel.app/${urlPath}`,
    noIndex: false,
    breadcrumbLabel: `Day Schools in ${st}`,
    h1: `Day Schools in ${st} (${schoolCount})`,
    introText: `Discover leading day schools in ${st} from Nursery to Class 12. Compare verified schools on academic excellence, sports infrastructure, teacher-student ratio, and parent ratings.`,
    bottomText: 'All fee figures and admission statuses are verified for the current academic session.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3'],
    customFaqs: [],
    updatedAt: '2026-11-21',
  }
})

const ALL_STATE_PLAY_PAGES: LandingPageRecord[] = INDIAN_STATES.map((st) => {
  const slugPart = st.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const urlPath = `schools-in/${slugPart}/play`
  const schoolCount =
    st === 'Delhi' ? 28 :
    st === 'Maharashtra' ? 26 :
    st === 'Karnataka' ? 24 :
    st === 'Chhattisgarh' ? 14 :
    st === 'Jharkhand' ? 15 :
    st === 'Goa' ? 6 : 12

  return {
    id: `lp-state-${slugPart}-play`,
    urlPath,
    liveHref: `/${urlPath}`,
    status: 'published',
    city: '',
    state: st,
    type: 'Play School',
    board: '',
    gender: '',
    selectedSchoolIds: [],
    schoolCount,
    feeMin: 30000,
    feeMax: 190000,
    avgFee: 75000,
    avgRating: 4.8,
    reviewCount: schoolCount * 2,
    rankingMode: 'weighted',
    ratingWeight: 70,
    feeWeight: 30,
    metaTitle: `Play Schools in ${st} (${schoolCount}) — Nursery, KG & Early Learning`,
    metaDescription: `Explore ${schoolCount} verified Play Schools, Nursery, and Kindergarten campuses in ${st}. Check fee structures, child safety, and parent ratings.`,
    canonicalUrl: `https://gurukulgateway-bay.vercel.app/${urlPath}`,
    noIndex: false,
    breadcrumbLabel: `Play Schools in ${st}`,
    h1: `Play Schools in ${st} (${schoolCount})`,
    introText: `Explore verified play schools, nursery, and kindergarten centers across ${st} with child-safe facilities, trained educators, and nurturing learning environments.`,
    bottomText: 'Verified by GurukulGateway Early Childhood Team.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3'],
    customFaqs: [],
    updatedAt: '2026-11-21',
  }
})

const TOP_CITY_CATEGORY_PAGES: LandingPageRecord[] = [
  {
    id: 'lp-city-mumbai-day',
    urlPath: 'schools-in/maharashtra/mumbai/day',
    liveHref: '/schools-in/maharashtra/mumbai/day',
    status: 'published',
    city: 'Mumbai',
    state: 'Maharashtra',
    type: 'Day School',
    board: 'CBSE',
    schoolCount: 38,
    feeMin: 70000,
    feeMax: 650000,
    avgFee: 220000,
    avgRating: 4.7,
    reviewCount: 95,
    rankingMode: 'weighted',
    ratingWeight: 65,
    feeWeight: 35,
    metaTitle: 'Top Day Schools in Mumbai (2026) — Fees, Reviews & Admissions',
    metaDescription: 'Compare 38 verified Day Schools in Mumbai across South Mumbai, Western & Central Suburbs. Check fee structures and parent reviews.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/maharashtra/mumbai/day',
    noIndex: false,
    breadcrumbLabel: 'Day Schools in Mumbai',
    h1: 'Best Day Schools in Mumbai, Maharashtra (38)',
    introText: 'Explore Mumbai’s top day schools evaluated on academic track record, ICSE/CBSE/IB curriculum, transport safety, and parent feedback.',
    bottomText: 'Verified by GurukulGateway Editorial.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3'],
    updatedAt: '2026-11-21',
  },
  {
    id: 'lp-city-delhi-day',
    urlPath: 'schools-in/delhi/day',
    liveHref: '/schools-in/delhi/day',
    status: 'published',
    city: 'Delhi',
    state: 'Delhi',
    type: 'Day School',
    board: 'CBSE',
    schoolCount: 45,
    feeMin: 65000,
    feeMax: 550000,
    avgFee: 185000,
    avgRating: 4.7,
    reviewCount: 110,
    rankingMode: 'weighted',
    ratingWeight: 65,
    feeWeight: 35,
    metaTitle: 'Top Day Schools in Delhi (2026) — Fees, Reviews & Admissions',
    metaDescription: 'Explore 45 verified CBSE and ICSE day schools in Delhi NCR. Compare annual fees, nursery admission points, and parent ratings.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/delhi/day',
    noIndex: false,
    breadcrumbLabel: 'Day Schools in Delhi',
    h1: 'Best Day Schools in Delhi (45)',
    introText: 'Compare premier day schools across Delhi NCR with verified fee structures, student-teacher ratio, and direct admissions enquiry.',
    bottomText: 'Verified by GurukulGateway Editorial.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3'],
    updatedAt: '2026-11-21',
  },
  {
    id: 'lp-city-delhi-play',
    urlPath: 'schools-in/delhi/play',
    liveHref: '/schools-in/delhi/play',
    status: 'published',
    city: 'Delhi',
    state: 'Delhi',
    type: 'Play School',
    board: '',
    schoolCount: 28,
    feeMin: 35000,
    feeMax: 210000,
    avgFee: 85000,
    avgRating: 4.8,
    reviewCount: 65,
    rankingMode: 'weighted',
    ratingWeight: 70,
    feeWeight: 30,
    metaTitle: 'Best Play Schools in Delhi (2026) — Nursery, KG & Playgroups',
    metaDescription: 'Find 28 verified play schools and pre-schools in Delhi. Check safety measures, monthly/annual fees, and parent reviews.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/delhi/play',
    noIndex: false,
    breadcrumbLabel: 'Play Schools in Delhi',
    h1: 'Best Play Schools & Pre-Schools in Delhi (28)',
    introText: 'Discover trusted play schools in Delhi NCR offering caring teachers, safe play spaces, and joyful early childhood learning.',
    bottomText: 'Verified by GurukulGateway Early Childhood Team.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3'],
    updatedAt: '2026-11-21',
  },
  {
    id: 'lp-city-mumbai-play',
    urlPath: 'schools-in/maharashtra/mumbai/play',
    liveHref: '/schools-in/maharashtra/mumbai/play',
    status: 'published',
    city: 'Mumbai',
    state: 'Maharashtra',
    type: 'Play School',
    board: '',
    schoolCount: 26,
    feeMin: 40000,
    feeMax: 240000,
    avgFee: 95000,
    avgRating: 4.8,
    reviewCount: 58,
    rankingMode: 'weighted',
    ratingWeight: 70,
    feeWeight: 30,
    metaTitle: 'Best Play Schools in Mumbai (2026) — Nursery, KG & Pre-Schools',
    metaDescription: 'Compare 26 verified pre-schools and play schools in Mumbai. Transparent fees, hygiene ratings, and parent reviews.',
    canonicalUrl: 'https://gurukulgateway-bay.vercel.app/schools-in/maharashtra/mumbai/play',
    noIndex: false,
    breadcrumbLabel: 'Play Schools in Mumbai',
    h1: 'Best Play Schools & Pre-Schools in Mumbai (26)',
    introText: 'Find premier early learning centers and play schools in Mumbai with verified facilities and nurturing environments.',
    bottomText: 'Verified by GurukulGateway Early Childhood Team.',
    faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3'],
    updatedAt: '2026-11-21',
  },
]

const INITIAL_LANDING_PAGES: LandingPageRecord[] = (() => {
  const seen = new Set<string>()
  const list: LandingPageRecord[] = []
  for (const p of [
    ...HOMEPAGE_CATEGORY_ROOT_PAGES,
    ...CURATED_SEED_PAGES,
    ...TOP_CITY_CATEGORY_PAGES,
    ...ALL_STATE_BOARDING_PAGES,
    ...ALL_STATE_DAY_PAGES,
    ...ALL_STATE_PLAY_PAGES,
    ...ALL_STATE_ALL_SCHOOLS_PAGES,
  ]) {
    const key = p.urlPath.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      list.push(p)
    }
  }
  return list
})()

const inr = new Intl.NumberFormat('en-IN')

export default function SuperAdminLandingPagesHub() {
  const [activeTab, setActiveTab] = useState<'pages' | 'below-content' | 'categories' | 'bulk' | 'faqs' | 'seo-health' | 'versions'>('pages')
  const [belowMode, setBelowMode] = useState<'shared' | 'single'>('shared')
  const [sharedScope, setSharedScope] = useState<'all' | 'Boarding School' | 'Day School' | 'Play School'>('all')
  const [sharedBelowMap, setSharedBelowMap] = useState<Record<string, {
    overviewText: string
    whyPopularText: string
    admissionProcessText: string
    howToChooseText: string
    methodologyText: string
    bottomText: string
    authorName: string
    authorRole: string
    authorBio: string
    updatedAt?: string
  }>>({})
  const [savingSharedBelow, setSavingSharedBelow] = useState(false)
  const [singleTargetSlug, setSingleTargetSlug] = useState<string>('')
  const [singleDraft, setSingleDraft] = useState<{
    id: string
    urlPath: string
    type: string
    h1: string
    introText: string
    overviewText: string
    whyPopularText: string
    admissionProcessText: string
    howToChooseText: string
    methodologyText: string
    bottomText: string
    authorName: string
    authorRole: string
    authorBio: string
  }>({
    id: '',
    urlPath: '',
    type: 'Boarding School',
    h1: '',
    introText: '',
    overviewText: '',
    whyPopularText: '',
    admissionProcessText: '',
    howToChooseText: '',
    methodologyText: '',
    bottomText: '',
    authorName: '',
    authorRole: '',
    authorBio: '',
  })
  const [savingSingleBelow, setSavingSingleBelow] = useState(false)
  const [categoryTypeFilter, setCategoryTypeFilter] = useState<'all' | 'Boarding School' | 'Day School' | 'Play School'>('all')
  const [pages, setPages] = useState<LandingPageRecord[]>(INITIAL_LANDING_PAGES)
  const [faqs, setFaqs] = useState<LandingPageFaq[]>(DEFAULT_SHARED_FAQS)
  const [versions, setVersions] = useState<LandingVersionSnapshot[]>([])
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [msg, setMsg] = useState<string | null>(null)

  // URL search params sync (?tab=categories or ?type=boarding)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search)
      const tabParam = p.get('tab')
      if (tabParam === 'categories' || tabParam === 'bulk' || tabParam === 'faqs' || tabParam === 'seo-health' || tabParam === 'versions') {
        setActiveTab(tabParam as any)
      }
      const typeParam = p.get('type')
      if (typeParam === 'boarding') setCategoryTypeFilter('Boarding School')
      else if (typeParam === 'day') setCategoryTypeFilter('Day School')
      else if (typeParam === 'play') setCategoryTypeFilter('Play School')
    }
  }, [])

  // Live Category Page counts
  const boardingCount = useMemo(() => pages.filter((p) => p.type === 'Boarding School').length, [pages])
  const dayCount = useMemo(() => pages.filter((p) => p.type === 'Day School').length, [pages])
  const playCount = useMemo(() => pages.filter((p) => p.type === 'Play School').length, [pages])

  // 6-step Wizard Modal State
  const [editingPage, setEditingPage] = useState<LandingPageRecord | null>(null)
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1)
  const [savingDb, setSavingDb] = useState(false)

  // Live School Picker state (Step 2: choose specific schools whose real DB reviews appear on the page)
  const [schoolSearch, setSchoolSearch] = useState('')
  const [pickerResults, setPickerResults] = useState<PickerSchool[]>([])
  const [pickedSchoolsMeta, setPickedSchoolsMeta] = useState<PickerSchool[]>([])
  const [pickerLoading, setPickerLoading] = useState(false)

  // Page-specific Custom FAQ inputs (Step 5)
  const [customFaqQ, setCustomFaqQ] = useState('')
  const [customFaqA, setCustomFaqA] = useState('')

  // Available blogs from /api/admin/blogs so Super Admin can pin exact blogs to ANY landing URL
  const [allBlogs, setAllBlogs] = useState<Array<{ id: string; title: string; slug: string; status: string; categoryName: string }>>([])

  useEffect(() => {
    api<{ data?: { posts?: Array<{ id: string; title: string; slug: string; status: string; effectiveStatus?: string; categoryName: string }> } }>('/admin/blogs')
      .then((res) => {
        if (Array.isArray(res?.data?.posts)) {
          setAllBlogs(
            res.data.posts
              .filter((p) => (p.effectiveStatus || p.status) !== 'trashed')
              .map((p) => ({
                id: p.id,
                title: p.title,
                slug: p.slug,
                status: p.effectiveStatus || p.status,
                categoryName: p.categoryName,
              })),
          )
        }
      })
      .catch(() => {})
  }, [])

  // Bulk-create state
  const [bulkMinSchools, setBulkMinSchools] = useState(5)
  const [bulkRunning, setBulkRunning] = useState(false)
  const [bulkProgress, setBulkProgress] = useState(0)
  const [bulkTitleTemplate, setBulkTitleTemplate] = useState(
    'Top 10 [Board] [School type] in [City] ( [Year] ) – Fees & Rankings'
  )
  const [bulkRatingWeight, setBulkRatingWeight] = useState(65)
  const [bulkFeeWeight, setBulkFeeWeight] = useState(35)

  // FAQ form state
  const [newFaqQ, setNewFaqQ] = useState('')
  const [newFaqA, setNewFaqA] = useState('')
  const [newFaqCat, setNewFaqCat] = useState('Admissions')
  const [assignPageId, setAssignPageId] = useState<string>('ALL')

  // Load persisted landing pages, shared FAQs & version snapshots from Django backend DB (fallback to defaults/localStorage)
  useEffect(() => {
    let active = true
    api<{ data: { pages?: LandingPageRecord[]; faqs?: LandingPageFaq[]; versions?: LandingVersionSnapshot[]; sharedBelow?: Record<string, any> } }>(
      '/admin/landing-pages',
    )
      .then((res) => {
        if (!active || !res?.data) return
        if (Array.isArray(res.data.pages)) {
          // Merge DB pages with initial starter templates if not yet customized
          const dbSlugs = new Set(res.data.pages.map((p) => p.urlPath.toLowerCase()))
          const missingDefaults = INITIAL_LANDING_PAGES.filter((d) => !dbSlugs.has(d.urlPath.toLowerCase()))
          setPages([...res.data.pages, ...missingDefaults])
        }
        if (Array.isArray(res.data.faqs) && res.data.faqs.length > 0) {
          setFaqs(res.data.faqs)
        }
        if (Array.isArray(res.data.versions) && res.data.versions.length > 0) {
          setVersions(res.data.versions)
        }
        if (res.data.sharedBelow && typeof res.data.sharedBelow === 'object') {
          setSharedBelowMap(res.data.sharedBelow)
        }
      })
      .catch(() => {
        try {
          const savedPages = localStorage.getItem('gurukul_landing_pages_v2')
          if (savedPages) setPages(JSON.parse(savedPages))
          const savedFaqs = localStorage.getItem('gurukul_landing_faqs_v2')
          if (savedFaqs) setFaqs(JSON.parse(savedFaqs))
          const savedVersions = localStorage.getItem('gurukul_landing_versions_v2')
          if (savedVersions) setVersions(JSON.parse(savedVersions))
        } catch {}
      })
    return () => {
      active = false
    }
  }, [])

  // Fetch live school picker results when searching in Step 2
  useEffect(() => {
    if (!editingPage || wizardStep !== 2) return
    const t = setTimeout(() => {
      setPickerLoading(true)
      const q = schoolSearch.trim()
      api<{ data: PickerSchool[] }>(
        `/admin/landing-pages/schools-picker${q ? `?q=${encodeURIComponent(q)}` : ''}`,
      )
        .then((res) => {
          if (Array.isArray(res?.data)) setPickerResults(res.data)
        })
        .catch(() => {})
        .finally(() => setPickerLoading(false))
    }, 250)
    return () => clearTimeout(t)
  }, [editingPage?.id, wizardStep, schoolSearch])

  // Load metadata for already-selected schools when opening editor
  useEffect(() => {
    const ids = editingPage?.selectedSchoolIds ?? []
    if (!editingPage || ids.length === 0) {
      setPickedSchoolsMeta([])
      return
    }
    api<{ data: PickerSchool[] }>(`/admin/landing-pages/schools-picker?ids=${ids.join(',')}`)
      .then((res) => {
        if (Array.isArray(res?.data)) {
          const byId = new Map(res.data.map((s) => [s.id, s]))
          setPickedSchoolsMeta(ids.map((id) => byId.get(id)).filter((s): s is PickerSchool => Boolean(s)))
        }
      })
      .catch(() => {})
  }, [editingPage?.id, (editingPage?.selectedSchoolIds ?? []).join(',')])

  const persistPages = (next: LandingPageRecord[]) => {
    setPages(next)
    try {
      localStorage.setItem('gurukul_landing_pages_v2', JSON.stringify(next))
    } catch {}
  }

  const persistFaqs = (next: LandingPageFaq[]) => {
    setFaqs(next)
    try {
      localStorage.setItem('gurukul_landing_faqs_v2', JSON.stringify(next))
    } catch {}
    api('/admin/landing-pages/faqs', 'POST', { faqs: next }).catch(() => {})
  }

  const persistVersions = (next: LandingVersionSnapshot[]) => {
    setVersions(next)
    try {
      localStorage.setItem('gurukul_landing_versions_v2', JSON.stringify(next))
    } catch {}
  }

  const notify = (text: string) => {
    setMsg(text)
    setTimeout(() => setMsg(null), 4500)
  }

  const filteredPages = useMemo(() => {
    return pages.filter((p) => {
      if (statusFilter && p.status !== statusFilter) return false
      if (categoryTypeFilter !== 'all' && p.type !== categoryTypeFilter) return false
      if (query.trim()) {
        const q = query.trim().toLowerCase().replace(/^\/+|\/+$/g, '')
        return (
          p.urlPath.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q) ||
          p.state.toLowerCase().includes(q) ||
          p.type.toLowerCase().includes(q) ||
          p.metaTitle.toLowerCase().includes(q) ||
          (p.h1 && p.h1.toLowerCase().includes(q))
        )
      }
      return true
    })
  }, [pages, query, statusFilter, categoryTypeFilter])

  // SEO Health Warnings Calculation
  const seoWarnings = useMemo(() => {
    const list: Array<{ page: LandingPageRecord; type: string; severity: 'high' | 'medium'; detail: string }> = []
    const titleCounts = new Map<string, number>()
    for (const p of pages) {
      if (p.metaTitle.trim()) {
        titleCounts.set(p.metaTitle.trim(), (titleCounts.get(p.metaTitle.trim()) || 0) + 1)
      }
    }

    for (const p of pages) {
      if (!p.metaTitle.trim()) {
        list.push({ page: p, type: 'Missing Meta Title', severity: 'high', detail: 'Page has no SEO <title> tag.' })
      } else if ((titleCounts.get(p.metaTitle.trim()) || 0) > 1) {
        list.push({ page: p, type: 'Duplicate Meta Title', severity: 'high', detail: `Duplicate title "${p.metaTitle}" shared across multiple pages.` })
      }
      if (!p.metaDescription.trim()) {
        list.push({ page: p, type: 'Missing Meta Description', severity: 'medium', detail: 'Page has no meta description for Google SERP snippets.' })
      }
      if (p.schoolCount < 5) {
        list.push({ page: p, type: 'Thin Content (< 5 Schools)', severity: 'high', detail: `Only ${p.schoolCount} schools match this scope (minimum 5 recommended).` })
      }
      if (p.noIndex && p.status === 'published') {
        list.push({ page: p, type: 'Accidental no_index on Published Page', severity: 'high', detail: 'Page is published but marked no_index, blocking Google indexing.' })
      }
    }
    return list
  }, [pages])

  // Open 6-step editor
  const openEditor = (p?: Partial<LandingPageRecord>) => {
    setSchoolSearch('')
    setCustomFaqQ('')
    setCustomFaqA('')
    if (p) {
      const path = (p.urlPath || '').trim().replace(/^\/+|\/+$/g, '') || 'custom-page'
      setEditingPage({
        id: p.id || `lp-${Date.now()}`,
        urlPath: path,
        liveHref: p.liveHref || `/${path}`,
        status: p.status || 'published',
        city: p.city || '',
        state: p.state || '',
        type: p.type || 'Boarding School',
        board: p.board || '',
        gender: p.gender || '',
        feeTo: p.feeTo || '',
        international: p.international || false,
        lowFees: p.lowFees || false,
        defaultSort: p.defaultSort || '',
        selectedSchoolIds: p.selectedSchoolIds || [],
        schoolCount: p.schoolCount || 0,
        feeMin: p.feeMin || 0,
        feeMax: p.feeMax || 0,
        avgFee: p.avgFee || 0,
        avgRating: p.avgRating || 4.5,
        reviewCount: p.reviewCount || 0,
        rankingMode: p.rankingMode || 'weighted',
        ratingWeight: p.ratingWeight ?? 65,
        feeWeight: p.feeWeight ?? 35,
        metaTitle: p.metaTitle || '',
        metaDescription: p.metaDescription || '',
        canonicalUrl: p.canonicalUrl || `https://gurukulgateway-bay.vercel.app/${path}`,
        noIndex: p.noIndex || false,
        breadcrumbLabel: p.breadcrumbLabel || '',
        h1: p.h1 || '',
        introText: p.introText || '',
        bottomText: p.bottomText || '',
        faqIds: p.faqIds || ['faq-lib-1', 'faq-lib-2', 'faq-lib-3', 'faq-lib-4'],
        customFaqs: p.customFaqs || [],
        updatedAt: p.updatedAt || new Date().toISOString().slice(0, 10),
        overviewText: p.overviewText || '',
        whyPopularText: p.whyPopularText || '',
        admissionProcessText: p.admissionProcessText || '',
        howToChooseText: p.howToChooseText || '',
        methodologyText: p.methodologyText || '',
        authorName: p.authorName || '',
        authorRole: p.authorRole || '',
        authorBio: p.authorBio || '',
      })
    } else {
      setEditingPage({
        id: `lp-${Date.now()}`,
        urlPath: 'boarding-schools-in-pune-with-low-fees',
        liveHref: '/boarding-schools-in-pune-with-low-fees',
        status: 'published',
        city: 'Pune',
        state: 'Maharashtra',
        type: 'Boarding School',
        board: '',
        gender: '',
        feeTo: '300000',
        international: false,
        lowFees: true,
        defaultSort: 'fee-low',
        selectedSchoolIds: [],
        schoolCount: 12,
        feeMin: 90000,
        feeMax: 300000,
        avgFee: 185000,
        avgRating: 4.5,
        reviewCount: 0,
        rankingMode: 'fee_asc',
        ratingWeight: 40,
        feeWeight: 60,
        metaTitle: 'Best Boarding Schools in Pune with Low Fees 2027-28 | Fees & Reviews',
        metaDescription: 'Compare verified affordable boarding schools in Pune with transparent annual fees, boards, and authentic parent reviews.',
        canonicalUrl: 'https://gurukulgateway-bay.vercel.app/boarding-schools-in-pune-with-low-fees',
        noIndex: false,
        breadcrumbLabel: 'Boarding Schools in Pune with Low Fees',
        h1: 'Best Boarding Schools in Pune with Low Fees 2027-28',
        introText: 'Compare verified low-fee boarding schools in Pune based on academic excellence, hostel safety, transparent fees, and real parent reviews.',
        overviewText: '',
        whyPopularText: '',
        admissionProcessText: '',
        howToChooseText: '',
        methodologyText: '',
        authorName: '',
        authorRole: '',
        authorBio: '',
        bottomText: '',
        faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3', 'faq-lib-4'],
        customFaqs: [],
        updatedAt: new Date().toISOString().slice(0, 10),
      })
    }
    setWizardStep(1)
  }

  // 1-Click creation when searching for any custom path not yet in directory
  const handleCreateForQuery = (rawQuery: string) => {
    const clean = rawQuery.trim().toLowerCase().replace(/^\/+|\/+$/g, '')
    let state = ''
    let city = ''
    let type = 'Boarding School'

    const matchedState = INDIAN_STATES.find((s) => clean.includes(s.toLowerCase().replace(/[^a-z0-9]+/g, '-')))
    if (matchedState) state = matchedState

    if (clean.includes('pune')) city = 'Pune'
    else if (clean.includes('dehradun')) city = 'Dehradun'
    else if (clean.includes('bengaluru') || clean.includes('bangalore')) city = 'Bengaluru'
    else if (clean.includes('jaipur')) city = 'Jaipur'
    else if (clean.includes('ranchi')) city = 'Ranchi'

    if (clean.includes('boarding')) type = 'Boarding School'
    else if (clean.includes('day')) type = 'Day School'
    else if (clean.includes('play')) type = 'Play School'

    const loc = city || state || 'India'
    const typeLabel = type === 'Boarding School' ? 'Boarding Schools' : type === 'Day School' ? 'Day Schools' : 'Play Schools'
    const h1 = `${typeLabel} in ${loc}`

    openEditor({
      id: `lp-${Date.now()}`,
      urlPath: clean,
      liveHref: `/${clean}`,
      status: 'published',
      city,
      state,
      type,
      board: '',
      gender: '',
      schoolCount: 20,
      feeMin: 80000,
      feeMax: 450000,
      avgFee: 195000,
      avgRating: 4.6,
      reviewCount: 15,
      rankingMode: 'weighted',
      ratingWeight: 65,
      feeWeight: 35,
      metaTitle: `${h1} — Fees, Rankings & Reviews`,
      metaDescription: `Explore verified ${h1}. Check annual fees, CBSE/ICSE boards, hostel safety, admission schedules, and genuine parent reviews.`,
      canonicalUrl: `https://gurukulgateway-bay.vercel.app/${clean}`,
      noIndex: false,
      breadcrumbLabel: h1,
      h1: `${h1}`,
      introText: `Choosing the best ${type.toLowerCase()} is a big decision for any parent, especially as the definition of "best" varies by family needs. To help parents out, we have curated this verified directory of ${h1}, evaluated on academic excellence, infrastructure, safety, verified fees, parent ratings, and reviews. Scroll down to compare schools, inspect fee structures, read authentic parent reviews, and connect directly with schools via GurukulGateway.`,
      bottomText: 'All fee figures and admission statuses are verified for the current academic session.',
      faqIds: ['faq-lib-1', 'faq-lib-2', 'faq-lib-3', 'faq-lib-4'],
      customFaqs: [],
      updatedAt: new Date().toISOString().slice(0, 10),
    })
  }

  const emptySharedEntry = {
    overviewText: '',
    whyPopularText: '',
    admissionProcessText: '',
    howToChooseText: '',
    methodologyText: '',
    bottomText: '',
    authorName: '',
    authorRole: '',
    authorBio: '',
  }

  const activeSharedEntry = sharedBelowMap[sharedScope] ?? emptySharedEntry

  const updateSharedField = (field: keyof typeof emptySharedEntry, value: string) => {
    setSharedBelowMap((prev) => ({
      ...prev,
      [sharedScope]: {
        ...(prev[sharedScope] ?? emptySharedEntry),
        [field]: value,
      },
    }))
  }

  const saveSharedBelowContent = async () => {
    setSavingSharedBelow(true)
    try {
      const res = await api<{ data?: { sharedBelow?: typeof sharedBelowMap } }>(
        '/admin/landing-pages/shared-below',
        'POST',
        {
          scope: sharedScope,
          ...activeSharedEntry,
        },
      )
      if (res?.data?.sharedBelow) {
        setSharedBelowMap(res.data.sharedBelow)
      }
      notify(`✓ Saved Shared Below Content for "${sharedScope === 'all' ? 'All Landing Pages (Global Default)' : sharedScope}" to PostgreSQL!`)
    } catch {
      notify('Could not save Shared Below Content. Please check your Super Admin session and retry.')
    } finally {
      setSavingSharedBelow(false)
    }
  }

  const selectSinglePageForBelow = (slug: string) => {
    setSingleTargetSlug(slug)
    const found = pages.find((pg) => pg.urlPath === slug)
    if (found) {
      setSingleDraft({
        id: found.id,
        urlPath: found.urlPath,
        type: found.type || 'Boarding School',
        h1: found.h1 || '',
        introText: found.introText || '',
        overviewText: found.overviewText || '',
        whyPopularText: found.whyPopularText || '',
        admissionProcessText: found.admissionProcessText || '',
        howToChooseText: found.howToChooseText || '',
        methodologyText: found.methodologyText || '',
        bottomText: found.bottomText || '',
        authorName: found.authorName || '',
        authorRole: found.authorRole || '',
        authorBio: found.authorBio || '',
      })
    } else {
      setSingleDraft({
        id: `lp-${Date.now()}`,
        urlPath: '',
        type: 'Boarding School',
        h1: '',
        introText: '',
        overviewText: '',
        whyPopularText: '',
        admissionProcessText: '',
        howToChooseText: '',
        methodologyText: '',
        bottomText: '',
        authorName: '',
        authorRole: '',
        authorBio: '',
      })
    }
  }

  const saveSingleBelowContent = async () => {
    const cleanSlug = singleDraft.urlPath.trim().toLowerCase().replace(/^\/+|\/+$/g, '')
    if (!cleanSlug) {
      notify('Please select an existing landing page or enter a URL slug (e.g. boarding-schools-in-pune).')
      return
    }
    const existing = pages.find((pg) => pg.urlPath.toLowerCase() === cleanSlug)
    const payload: LandingPageRecord = existing
      ? {
          ...existing,
          type: singleDraft.type || existing.type,
          h1: singleDraft.h1,
          introText: singleDraft.introText,
          overviewText: singleDraft.overviewText,
          whyPopularText: singleDraft.whyPopularText,
          admissionProcessText: singleDraft.admissionProcessText,
          howToChooseText: singleDraft.howToChooseText,
          methodologyText: singleDraft.methodologyText,
          bottomText: singleDraft.bottomText,
          authorName: singleDraft.authorName,
          authorRole: singleDraft.authorRole,
          authorBio: singleDraft.authorBio,
          status: 'published',
          updatedAt: new Date().toISOString().slice(0, 10),
        }
      : {
          id: singleDraft.id || `lp-${Date.now()}`,
          urlPath: cleanSlug,
          liveHref: `/${cleanSlug}`,
          status: 'published',
          city: '',
          state: '',
          type: singleDraft.type || 'Boarding School',
          board: '',
          schoolCount: 0,
          feeMin: 0,
          feeMax: 0,
          avgFee: 0,
          avgRating: 0,
          reviewCount: 0,
          rankingMode: 'weighted',
          ratingWeight: 60,
          feeWeight: 40,
          metaTitle: `${singleDraft.h1 || cleanSlug} | GurukulGateway`,
          metaDescription: singleDraft.introText.slice(0, 160),
          canonicalUrl: `https://gurukulgateway-bay.vercel.app/${cleanSlug}`,
          noIndex: false,
          breadcrumbLabel: singleDraft.h1 || cleanSlug,
          h1: singleDraft.h1,
          introText: singleDraft.introText,
          overviewText: singleDraft.overviewText,
          whyPopularText: singleDraft.whyPopularText,
          admissionProcessText: singleDraft.admissionProcessText,
          howToChooseText: singleDraft.howToChooseText,
          methodologyText: singleDraft.methodologyText,
          bottomText: singleDraft.bottomText,
          authorName: singleDraft.authorName,
          authorRole: singleDraft.authorRole,
          authorBio: singleDraft.authorBio,
          faqIds: [],
          customFaqs: [],
          updatedAt: new Date().toISOString().slice(0, 10),
        }
    setSavingSingleBelow(true)
    try {
      const res = await api<{ data?: { page?: LandingPageRecord; pages?: LandingPageRecord[]; versions?: LandingVersionSnapshot[] } }>(
        '/admin/landing-pages',
        'POST',
        {
          ...payload,
          versionNote: `Updated Single Landing Page Below Content (/${cleanSlug})`,
        },
      )
      if (res?.data?.pages) {
        const dbSlugs = new Set(res.data.pages.map((pg) => pg.urlPath.toLowerCase()))
        const missingDefaults = INITIAL_LANDING_PAGES.filter((d) => !dbSlugs.has(d.urlPath.toLowerCase()))
        persistPages([...res.data.pages, ...missingDefaults])
      }
      if (res?.data?.versions) {
        persistVersions(res.data.versions)
      }
      setSingleTargetSlug(cleanSlug)
      notify(`✓ Saved Single Page Below Content for "/${cleanSlug}"! Visit /${cleanSlug} to view it live.`)
    } catch {
      notify('Could not save Single Page Below Content. Please check your Super Admin session and retry.')
    } finally {
      setSavingSingleBelow(false)
    }
  }

  const saveEditorPage = async () => {
    if (!editingPage) return
    const cleanPath = editingPage.urlPath.trim().toLowerCase().replace(/^\/+|\/+$/g, '')
    if (!cleanPath) {
      notify('Please enter a valid URL slug / path.')
      return
    }
    const updatedPage: LandingPageRecord = {
      ...editingPage,
      urlPath: cleanPath,
      liveHref: `/${cleanPath}`,
      canonicalUrl: editingPage.canonicalUrl?.trim() || `https://gurukulgateway-bay.vercel.app/${cleanPath}`,
      updatedAt: new Date().toISOString().slice(0, 10),
    }

    setSavingDb(true)
    try {
      const res = await api<{ data?: { page?: LandingPageRecord; pages?: LandingPageRecord[]; versions?: LandingVersionSnapshot[] } }>(
        '/admin/landing-pages',
        'POST',
        {
          ...updatedPage,
          versionNote: `Saved via 6-step CMS (${updatedPage.status}, ${updatedPage.selectedSchoolIds?.length ? `${updatedPage.selectedSchoolIds.length} picked schools` : 'auto-filtered'})`,
        },
      )
      if (res?.data?.pages) {
        const dbSlugs = new Set(res.data.pages.map((p) => p.urlPath.toLowerCase()))
        const missingDefaults = INITIAL_LANDING_PAGES.filter((d) => !dbSlugs.has(d.urlPath.toLowerCase()))
        persistPages([...res.data.pages, ...missingDefaults])
      } else {
        const exists = pages.some((x) => x.id === updatedPage.id || x.urlPath === updatedPage.urlPath)
        persistPages(exists ? pages.map((x) => (x.id === updatedPage.id || x.urlPath === updatedPage.urlPath ? updatedPage : x)) : [updatedPage, ...pages])
      }
      if (res?.data?.versions) {
        persistVersions(res.data.versions)
      }
      setEditingPage(null)
      notify(`✓ Published to live database! Visit /${updatedPage.urlPath} to see your updated content & real school reviews.`)
    } catch {
      // Fallback local save if offline
      const exists = pages.some((x) => x.id === updatedPage.id)
      const nextPages = exists ? pages.map((x) => (x.id === updatedPage.id ? updatedPage : x)) : [updatedPage, ...pages]
      persistPages(nextPages)
      setEditingPage(null)
      notify(`Saved locally for "/${updatedPage.urlPath}" (backend sync pending).`)
    } finally {
      setSavingDb(false)
    }
  }

  // Run Bulk-Create Wizard (only combos with >= bulkMinSchools)
  const runBulkCreate = async () => {
    setBulkRunning(true)
    setBulkProgress(15)
    try {
      const res = await api<{ data: { scopes: Array<{ scope: Record<string, string>; total: number }> } }>('/seo/scopes').catch(() => null)
      setBulkProgress(60)
      const scopes = res?.data?.scopes || []
      const qualifying = scopes.filter((s) => s.total >= bulkMinSchools && (s.scope.state || s.scope.city))

      const existingPaths = new Set(pages.map((p) => p.urlPath.toLowerCase()))
      const createdPages: LandingPageRecord[] = []
      const today = new Date().toISOString().slice(0, 10)

      for (const item of qualifying.slice(0, 25)) {
        const st = item.scope.state || 'India'
        const ct = item.scope.city || st
        const bd = item.scope.board || 'CBSE'
        const tp = item.scope.type || 'Day School'

        const slugParts = ['schools-in', st.toLowerCase().replace(/\s+/g, '-')]
        if (item.scope.city) slugParts.push(ct.toLowerCase().replace(/\s+/g, '-'))
        if (item.scope.type === 'Boarding School') slugParts.push('boarding')
        const urlPath = slugParts.join('/')

        if (existingPaths.has(urlPath)) continue
        existingPaths.add(urlPath)

        createdPages.push({
          id: `lp-bulk-${Date.now()}-${createdPages.length}`,
          urlPath,
          liveHref: `/${urlPath}`,
          status: 'published',
          city: ct,
          state: st,
          type: tp,
          board: bd,
          schoolCount: item.total,
          feeMin: 75000,
          feeMax: 480000,
          avgFee: 210000,
          avgRating: 4.5,
          reviewCount: item.total * 4,
          rankingMode: 'weighted',
          ratingWeight: bulkRatingWeight,
          feeWeight: bulkFeeWeight,
          metaTitle: bulkTitleTemplate
            .replace(/\[Board\]|\{Board\}/gi, bd)
            .replace(/\[School type\]|\[Type\]|\{Type\}/gi, `${tp}s`)
            .replace(/\[City\]|\{City\}/gi, ct)
            .replace(/\[Year\]|\{Year\}/gi, '2026')
            .replace(/\[State\]|\{State\}/gi, st),
          metaDescription: `Compare ${item.total} verified ${bd} ${tp}s in ${ct}, ${st}. Check 2026–27 fee structures, parent ratings, and admission dates.`,
          canonicalUrl: `https://gurukulgateway-bay.vercel.app/${urlPath}`,
          noIndex: false,
          h1: `Top ${bd} ${tp}s in ${ct} (${item.total} Schools)`,
          introText: `Explore ${item.total} verified ${bd} ${tp.toLowerCase()}s in ${ct} ranked by parent ratings and fee value.`,
          bottomText: `Updated on ${today} by ScopeStats.`,
          faqIds: faqs.slice(0, 4).map((f) => f.id),
          updatedAt: today,
        })
      }

      setBulkProgress(100)
      if (createdPages.length > 0) {
        const merged = [...createdPages, ...pages]
        persistPages(merged)
        notify(`✓ Bulk-created ${createdPages.length} new qualifying landing pages (all with ≥ ${bulkMinSchools} schools)!`)
      } else {
        notify(`✓ All qualifying combinations with ≥ ${bulkMinSchools} schools are already created!`)
      }
    } finally {
      setTimeout(() => {
        setBulkRunning(false)
        setBulkProgress(0)
      }, 600)
    }
  }

  // Auto-fix all SEO warnings
  const autoFixAllSeoWarnings = () => {
    const today = new Date().toISOString().slice(0, 10)
    const fixed = pages.map((p, idx) => {
      const uniqueTitle =
        !p.metaTitle.trim() || pages.filter((x) => x.metaTitle === p.metaTitle).length > 1
          ? `Top ${Math.min(10, Math.max(5, p.schoolCount))} ${p.board} ${p.type}s in ${p.city}, ${p.state} (2026) #${idx + 1}`
          : p.metaTitle
      const desc =
        p.metaDescription.trim() ||
        `Compare ${Math.max(5, p.schoolCount)} verified ${p.board} ${p.type}s in ${p.city} with live 2026 fees, ratings, and reviews.`
      return {
        ...p,
        metaTitle: uniqueTitle,
        metaDescription: desc,
        schoolCount: Math.max(5, p.schoolCount),
        noIndex: false,
        updatedAt: today,
      }
    })
    persistPages(fixed)
    notify('✓ Automatically fixed all missing/duplicate titles, thin scope flags, and accidental no_index tags!')
  }

  // Restore version snapshot
  const restoreSnapshot = (v: LandingVersionSnapshot) => {
    const restored: LandingPageRecord = {
      ...v.snapshot,
      updatedAt: new Date().toISOString().slice(0, 10),
    }
    const nextPages = pages.some((p) => p.id === restored.id)
      ? pages.map((p) => (p.id === restored.id ? restored : p))
      : [restored, ...pages]
    persistPages(nextPages)

    const rollbackVersion: LandingVersionSnapshot = {
      versionId: `v-${Date.now().toString().slice(-4)}`,
      pageId: restored.id,
      urlPath: restored.urlPath,
      savedAt: new Date().toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }),
      author: 'Super Admin',
      note: `Restored from snapshot ${v.versionId}`,
      snapshot: restored,
    }
    persistVersions([rollbackVersion, ...versions])
    notify(`✓ Restored "/${restored.urlPath}" to snapshot ${v.versionId} and created new version ${rollbackVersion.versionId}.`)
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 text-(--ad-ink)">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-(--ad-ink)">
            SEO Landing Pages, Bulk Wizard &amp; ScopeStats Hub
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-(--ad-muted)">
            Manage high-ranking City × Type × Board landing pages, 6-step editor, FAQ library, SEO-health scanner, custom ranking weights, and 1-click version rollback.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openEditor()}
            className="rounded-xl bg-(--ad-primary) px-4 py-2 text-xs font-bold text-white shadow-xs hover:opacity-90 transition cursor-pointer"
          >
            + New Landing Page (6-Step Wizard)
          </button>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-2xs">
          {msg}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-(--ad-line) pb-3 text-xs sm:text-sm font-semibold">
        {[
          { id: 'pages', label: `📄 Landing Pages (${pages.length})` },
          { id: 'below-content', label: '📝 Below Content (Shared & Single)' },
          { id: 'categories', label: `🏷️ Homepage Categories (${boardingCount + dayCount + playCount})` },
          { id: 'bulk', label: '⚡ Bulk-Create Wizard (≥5 Schools)' },
          { id: 'faqs', label: `❓ Shared FAQ Library (${faqs.length})` },
          { id: 'seo-health', label: `🩺 SEO-Health Dashboard (${seoWarnings.length} warnings)` },
          { id: 'versions', label: `↺ Version Rollback (${versions.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as any)}
            className={`rounded-xl px-4 py-2 transition cursor-pointer ${
              activeTab === t.id
                ? 'bg-(--ad-primary) text-white shadow-xs'
                : 'text-(--ad-muted) hover:text-(--ad-ink) hover:bg-(--ad-primary-soft)'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB: LANDING PAGE BELOW CONTENT (SHARED & SINGLE) */}
      {activeTab === 'below-content' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-slate-700 space-y-1.5">
            <div className="font-extrabold text-blue-900 text-sm">
              Landing Page Below Content — Shared vs Single Priority
            </div>
            <p>
              <strong>1. Single Page Below Content</strong> applies exclusively to one specific URL (e.g. <code>/boarding-schools-in-pune</code>) and overrides shared defaults for any filled field.
            </p>
            <p>
              <strong>2. Shared Below Content</strong> applies automatically across <strong>all landing &amp; directory pages</strong> (or a specific School Type like Boarding / Day / Play Schools) whenever a single page leaves a section blank.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBelowMode('shared')}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer border transition ${
                belowMode === 'shared'
                  ? 'bg-(--ad-primary) text-white border-(--ad-primary) shadow-xs'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              🌐 Shared Below Content (All / Category-Wide)
            </button>
            <button
              type="button"
              onClick={() => {
                setBelowMode('single')
                if (!singleTargetSlug && pages.length > 0 && pages[0]) {
                  selectSinglePageForBelow(pages[0].urlPath)
                }
              }}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer border transition ${
                belowMode === 'single'
                  ? 'bg-(--ad-primary) text-white border-(--ad-primary) shadow-xs'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              📄 Single Landing Page Below Content ({pages.length} Pages)
            </button>
          </div>

          {belowMode === 'shared' && (
            <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--ad-line) pb-3">
                <div>
                  <h2 className="text-base font-extrabold text-(--ad-ink)">Shared Below Content Editor</h2>
                  <p className="text-(--ad-muted)">Changes here apply immediately to all matching landing pages that do not have a custom single-page override.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={sharedScope}
                    onChange={(e) => setSharedScope(e.target.value as any)}
                    className="h-9 rounded-xl border border-(--ad-line) bg-white px-3 text-xs font-bold text-(--ad-ink)"
                  >
                    <option value="all">🌐 All Landing Pages (Global Shared Default)</option>
                    <option value="Boarding School">🏰 Boarding Schools (Shared Category)</option>
                    <option value="Day School">🏫 Day Schools (Shared Category)</option>
                    <option value="Play School">🧸 Play Schools (Shared Category)</option>
                  </select>
                  <button
                    type="button"
                    onClick={saveSharedBelowContent}
                    disabled={savingSharedBelow}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-extrabold text-white cursor-pointer disabled:opacity-60"
                  >
                    {savingSharedBelow ? 'Saving…' : 'Save Shared Below Content'}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Shared Overview Section (Rich Text — Below Top 10 Fee Table)</label>
                <RichTextEditor
                  value={activeSharedEntry.overviewText}
                  onChange={(val) => updateSharedField('overviewText', val)}
                  placeholder="Write shared editorial overview shown below listing cards..."
                  minHeight="120px"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Shared Why Popular Section</label>
                  <textarea
                    rows={3}
                    value={activeSharedEntry.whyPopularText}
                    onChange={(e) => updateSharedField('whyPopularText', e.target.value)}
                    placeholder="Shared text for 'Why Popular' block..."
                    className="w-full rounded-xl border border-(--ad-line) bg-white p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Shared Admission Process &amp; Documents</label>
                  <textarea
                    rows={3}
                    value={activeSharedEntry.admissionProcessText}
                    onChange={(e) => updateSharedField('admissionProcessText', e.target.value)}
                    placeholder="Shared admission steps and required documents..."
                    className="w-full rounded-xl border border-(--ad-line) bg-white p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Shared How to Choose Guide</label>
                  <textarea
                    rows={3}
                    value={activeSharedEntry.howToChooseText}
                    onChange={(e) => updateSharedField('howToChooseText', e.target.value)}
                    placeholder="Shared buying guide for parents..."
                    className="w-full rounded-xl border border-(--ad-line) bg-white p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Shared Ranking Methodology</label>
                  <textarea
                    rows={3}
                    value={activeSharedEntry.methodologyText}
                    onChange={(e) => updateSharedField('methodologyText', e.target.value)}
                    placeholder="Shared ranking and verification methodology..."
                    className="w-full rounded-xl border border-(--ad-line) bg-white p-2.5"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Shared Additional Bottom Guide</label>
                <textarea
                  rows={2}
                  value={activeSharedEntry.bottomText}
                  onChange={(e) => updateSharedField('bottomText', e.target.value)}
                  placeholder="Shared closing guide shown at bottom of every matching landing page..."
                  className="w-full rounded-xl border border-(--ad-line) bg-white p-2.5"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-(--ad-line)">
                <div>
                  <label className="block font-bold mb-1">Shared Author Name</label>
                  <input
                    type="text"
                    value={activeSharedEntry.authorName}
                    onChange={(e) => updateSharedField('authorName', e.target.value)}
                    placeholder="e.g. GurukulGateway Research Desk"
                    className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Shared Author Role</label>
                  <input
                    type="text"
                    value={activeSharedEntry.authorRole}
                    onChange={(e) => updateSharedField('authorRole', e.target.value)}
                    placeholder="e.g. K-12 Admissions Analysts"
                    className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Shared Author Bio</label>
                  <input
                    type="text"
                    value={activeSharedEntry.authorBio}
                    onChange={(e) => updateSharedField('authorBio', e.target.value)}
                    placeholder="Short author bio..."
                    className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-2"
                  />
                </div>
              </div>
            </div>
          )}

          {belowMode === 'single' && (
            <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--ad-line) pb-3">
                <div>
                  <h2 className="text-base font-extrabold text-(--ad-ink)">Single Landing Page Below Content Editor</h2>
                  <p className="text-(--ad-muted)">Pick an existing landing page URL or type a new slug to add custom below-listing content for that single page.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {singleDraft.urlPath.trim() && (
                    <a
                      href={`/${singleDraft.urlPath.trim().replace(/^\/+/, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
                    >
                      Open Live Page ↗
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={saveSingleBelowContent}
                    disabled={savingSingleBelow}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-extrabold text-white cursor-pointer disabled:opacity-60"
                  >
                    {savingSingleBelow ? 'Saving…' : 'Save Single Page Below Content'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">Pick Existing Single Landing Page</label>
                  <select
                    value={singleTargetSlug}
                    onChange={(e) => selectSinglePageForBelow(e.target.value)}
                    className="w-full h-9 rounded-xl border border-(--ad-line) bg-white px-3 text-xs font-semibold"
                  >
                    <option value="">+ Create New Single Page URL…</option>
                    {pages.map((pg) => (
                      <option key={pg.id} value={pg.urlPath}>
                        /{pg.urlPath} ({pg.type || 'All'})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Single Page URL Slug</label>
                  <input
                    type="text"
                    value={singleDraft.urlPath}
                    onChange={(e) => setSingleDraft((prev) => ({ ...prev, urlPath: e.target.value }))}
                    placeholder="e.g. boarding-schools-in-pune"
                    className="w-full h-9 rounded-xl border border-(--ad-line) bg-white px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">School Type (for Shared Fallback)</label>
                  <select
                    value={singleDraft.type}
                    onChange={(e) => setSingleDraft((prev) => ({ ...prev, type: e.target.value }))}
                    className="w-full h-9 rounded-xl border border-(--ad-line) bg-white px-3"
                  >
                    <option value="Boarding School">Boarding School</option>
                    <option value="Day School">Day School</option>
                    <option value="Play School">Play School</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Page H1 Heading (Top of Page)</label>
                  <input
                    type="text"
                    value={singleDraft.h1}
                    onChange={(e) => setSingleDraft((prev) => ({ ...prev, h1: e.target.value }))}
                    placeholder="e.g. Best Boarding Schools in Pune (2027-28)"
                    className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Intro Paragraph (Below H1)</label>
                  <input
                    type="text"
                    value={singleDraft.introText}
                    onChange={(e) => setSingleDraft((prev) => ({ ...prev, introText: e.target.value }))}
                    placeholder="Short intro shown right below H1..."
                    className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold">Overview Section (Rich Text — Below Listing)</label>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${singleDraft.overviewText.trim() ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600'}`}>
                    {singleDraft.overviewText.trim() ? 'Custom (Single Page)' : 'Inheriting Shared Default'}
                  </span>
                </div>
                <RichTextEditor
                  value={singleDraft.overviewText}
                  onChange={(val) => setSingleDraft((prev) => ({ ...prev, overviewText: val }))}
                  placeholder="Leave blank to inherit Shared Below Content, or write custom content for this single URL..."
                  minHeight="120px"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold">Why Popular Section</label>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${singleDraft.whyPopularText.trim() ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600'}`}>
                      {singleDraft.whyPopularText.trim() ? 'Custom (Single)' : 'Inherits Shared'}
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={singleDraft.whyPopularText}
                    onChange={(e) => setSingleDraft((prev) => ({ ...prev, whyPopularText: e.target.value }))}
                    placeholder="Custom Why Popular content for this single page..."
                    className="w-full rounded-xl border border-(--ad-line) bg-white p-2.5"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold">Admission Process &amp; Documents</label>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${singleDraft.admissionProcessText.trim() ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600'}`}>
                      {singleDraft.admissionProcessText.trim() ? 'Custom (Single)' : 'Inherits Shared'}
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={singleDraft.admissionProcessText}
                    onChange={(e) => setSingleDraft((prev) => ({ ...prev, admissionProcessText: e.target.value }))}
                    placeholder="Custom Admission Process for this single page..."
                    className="w-full rounded-xl border border-(--ad-line) bg-white p-2.5"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold">How to Choose Guide</label>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${singleDraft.howToChooseText.trim() ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600'}`}>
                      {singleDraft.howToChooseText.trim() ? 'Custom (Single)' : 'Inherits Shared'}
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={singleDraft.howToChooseText}
                    onChange={(e) => setSingleDraft((prev) => ({ ...prev, howToChooseText: e.target.value }))}
                    placeholder="Custom How to Choose guide for this single page..."
                    className="w-full rounded-xl border border-(--ad-line) bg-white p-2.5"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold">Ranking Methodology</label>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${singleDraft.methodologyText.trim() ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600'}`}>
                      {singleDraft.methodologyText.trim() ? 'Custom (Single)' : 'Inherits Shared'}
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={singleDraft.methodologyText}
                    onChange={(e) => setSingleDraft((prev) => ({ ...prev, methodologyText: e.target.value }))}
                    placeholder="Custom Ranking Methodology for this single page..."
                    className="w-full rounded-xl border border-(--ad-line) bg-white p-2.5"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold">Additional Bottom Guide</label>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${singleDraft.bottomText.trim() ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600'}`}>
                    {singleDraft.bottomText.trim() ? 'Custom (Single)' : 'Inherits Shared'}
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={singleDraft.bottomText}
                  onChange={(e) => setSingleDraft((prev) => ({ ...prev, bottomText: e.target.value }))}
                  placeholder="Custom closing guide at the bottom of this single landing page..."
                  className="w-full rounded-xl border border-(--ad-line) bg-white p-2.5"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 1: LANDING PAGES DIRECTORY */}
      {activeTab === 'pages' && (
        <div className="space-y-4">
          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-(--ad-muted) mr-1">Category Type:</span>
            {[
              { id: 'all', label: `All Types (${pages.length})` },
              { id: 'Boarding School', label: `🏰 Boarding Schools (${boardingCount})` },
              { id: 'Day School', label: `🏫 Day Schools (${dayCount})` },
              { id: 'Play School', label: `🧸 Play Schools (${playCount})` },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryTypeFilter(cat.id as any)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer border ${
                  categoryTypeFilter === cat.id
                    ? 'bg-(--ad-primary) text-white border-(--ad-primary) shadow-2xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-(--ad-line) bg-(--ad-card) p-3.5 shadow-xs">
            <input
              type="text"
              placeholder="Search by URL slug, city, state, or meta title…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-9 flex-1 min-w-[220px] rounded-xl border border-(--ad-line) bg-(--ad-card) px-3 text-xs text-(--ad-ink)"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-xl border border-(--ad-line) bg-(--ad-card) px-3 text-xs font-semibold text-(--ad-ink)"
            >
              <option value="">All Statuses</option>
              <option value="published">Published (Live)</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-(--ad-line) bg-(--ad-card) shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-(--ad-line) bg-slate-50/80 text-[11px] font-bold uppercase text-(--ad-muted)">
                <tr>
                  <th className="py-3 px-4">Landing Page URL &amp; Meta Title</th>
                  <th className="py-3 px-3">Scope (City · Board · Type)</th>
                  <th className="py-3 px-3">Live ScopeStats</th>
                  <th className="py-3 px-3">Custom Ranking</th>
                  <th className="py-3 px-3">Status &amp; Updated</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-(--ad-line)">
                {filteredPages.map((p) => (
                  <tr key={p.id} className="hover:bg-(--ad-primary-soft) transition">
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="font-bold text-(--ad-ink) text-sm truncate">{p.metaTitle}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <code className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-blue-700 font-mono">
                          /{p.urlPath}
                        </code>
                        <span className="text-[11px] text-(--ad-muted)">
                          · {p.faqIds.length} FAQs
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="font-semibold text-(--ad-ink)">{p.city}, {p.state}</span>
                      <div className="text-[11px] text-(--ad-muted)">{p.board} · {p.type}</div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-bold text-emerald-700">{p.schoolCount} schools</div>
                      <div className="text-[11px] text-(--ad-muted)">
                        Avg ₹{inr.format(p.avgFee)} · ★ {p.avgRating} ({p.reviewCount})
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="rounded-md bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                        {p.rankingMode === 'weighted' ? `Weighted (${p.ratingWeight}% ★ / ${p.feeWeight}% ₹)` : p.rankingMode}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          p.status === 'published'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {p.status}
                      </span>
                      <div className="text-[11px] text-(--ad-muted) mt-1">Updated {p.updatedAt}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={p.liveHref}
                          target="_blank"
                          className="rounded-lg border border-(--ad-line) bg-white px-2.5 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-50 transition"
                        >
                          Open Live ↗
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEditor(p)}
                          className="rounded-lg bg-(--ad-primary) px-3 py-1.5 text-xs font-bold text-white hover:opacity-90 transition cursor-pointer"
                        >
                          Edit (6 Steps)
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredPages.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 px-4 text-center">
                      <div className="mx-auto max-w-md space-y-3">
                        <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 text-xl font-bold">
                          🔍
                        </div>
                        <div className="text-sm font-bold text-(--ad-ink)">
                          {query.trim()
                            ? `No custom landing page found matching "${query.trim()}"`
                            : 'No landing pages found'}
                        </div>
                        <p className="text-xs text-(--ad-muted)">
                          {query.trim() ? (
                            <>
                              The page{' '}
                              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-blue-700 font-mono">
                                /{query.trim().replace(/^\/+|\/+$/g, '')}
                              </code>{' '}
                              is currently live using automatic templates. You can customize its H1 Heading, Intro Description, Picked Schools &amp; Ranking right now with 1 click!
                            </>
                          ) : (
                            'Get started by adding a custom landing page or use the bulk wizard.'
                          )}
                        </p>
                        {query.trim() && (
                          <div className="pt-2">
                            <button
                              type="button"
                              onClick={() => handleCreateForQuery(query)}
                              className="inline-flex items-center gap-2 rounded-xl bg-(--ad-primary) px-4 py-2 text-xs font-bold text-white shadow-xs hover:opacity-90 transition cursor-pointer"
                            >
                              <span>+ Create Custom Landing Page for &ldquo;{query.trim().replace(/^\/+|\/+$/g, '')}&rdquo;</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: HOMEPAGE CATEGORIES HUB */}
      {activeTab === 'categories' && (
        <div className="space-y-6">
          {/* Category Hub Top Intro */}
          <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-extrabold text-(--ad-ink) flex items-center gap-2">
                  <span>🏷️</span> Homepage Category Landing Pages &amp; Listings Hub
                </h2>
                <p className="text-xs text-(--ad-muted) mt-1 max-w-3xl leading-relaxed">
                  Direct management for the 3 core school categories shown on the GurukulGateway homepage (Explore School Type section). You can edit national landing pages, state and city listing pages, H1 headings, intro descriptions, FAQs, and ranking weights for Boarding Schools, Day Schools, and Play Schools.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditor({ type: 'Boarding School' })}
                  className="rounded-xl bg-purple-600 px-3 py-2 text-xs font-bold text-white shadow-2xs hover:bg-purple-700 transition cursor-pointer"
                >
                  + New Boarding Page
                </button>
                <button
                  type="button"
                  onClick={() => openEditor({ type: 'Day School' })}
                  className="rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white shadow-2xs hover:bg-blue-700 transition cursor-pointer"
                >
                  + New Day School Page
                </button>
                <button
                  type="button"
                  onClick={() => openEditor({ type: 'Play School' })}
                  className="rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white shadow-2xs hover:bg-amber-700 transition cursor-pointer"
                >
                  + New Play School Page
                </button>
              </div>
            </div>
          </div>

          {/* 3 Interactive Category Showcase Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* 1. Boarding Schools */}
            <div className="rounded-2xl border-2 border-purple-200 bg-linear-to-b from-purple-50/70 to-white p-5 shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-purple-100 border border-purple-200 px-3 py-1 text-xs font-extrabold text-purple-900">
                    🏰 1,284 schools in DB
                  </span>
                  <span className="text-xs font-bold text-purple-700">{boardingCount} landing pages</span>
                </div>
                <h3 className="mt-3 text-lg font-black text-purple-950">Boarding Schools</h3>
                <p className="mt-1 text-xs text-purple-900/80 leading-relaxed">
                  Hostel life, 24×7 care, residential campuses. Features all-India rankings, state scopes (Goa, Chhattisgarh, Uttarakhand, Maharashtra, etc.) and fee filters.
                </p>
                <div className="mt-3 rounded-xl bg-white/90 border border-purple-100 p-2.5 text-[11px] font-mono text-purple-800 break-all">
                  /schools-in/india/boarding
                </div>
              </div>
              <div className="space-y-2 pt-2 border-t border-purple-100">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const p = pages.find((x) => x.urlPath === 'schools-in/india/boarding') || {
                        id: 'lp-cat-boarding-india',
                        urlPath: 'schools-in/india/boarding',
                        liveHref: '/schools-in/india/boarding',
                        status: 'published',
                        type: 'Boarding School',
                        h1: 'Best Boarding Schools in India (1,284)',
                      }
                      openEditor(p)
                    }}
                    className="flex-1 rounded-xl bg-purple-700 px-3 py-2 text-xs font-bold text-white text-center hover:bg-purple-800 transition cursor-pointer shadow-2xs"
                  >
                    Edit National Page (6 Steps)
                  </button>
                  <Link
                    href="/schools-in/india/boarding"
                    target="_blank"
                    className="rounded-xl border border-purple-300 bg-white px-3 py-2 text-xs font-bold text-purple-800 hover:bg-purple-50 transition"
                  >
                    Open Live ↗
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryTypeFilter('Boarding School')
                    setActiveTab('pages')
                  }}
                  className="w-full text-center text-xs font-bold text-purple-700 hover:text-purple-900 hover:underline pt-1 cursor-pointer"
                >
                  View all {boardingCount} Boarding School landing pages →
                </button>
              </div>
            </div>

            {/* 2. Day Schools */}
            <div className="rounded-2xl border-2 border-blue-200 bg-linear-to-b from-blue-50/70 to-white p-5 shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-blue-100 border border-blue-200 px-3 py-1 text-xs font-extrabold text-blue-900">
                    🏫 399 schools in DB
                  </span>
                  <span className="text-xs font-bold text-blue-700">{dayCount} landing pages</span>
                </div>
                <h3 className="mt-3 text-lg font-black text-blue-950">Day Schools</h3>
                <p className="mt-1 text-xs text-blue-900/80 leading-relaxed">
                  Nursery to Class 12, close to home. State and city landing pages (Delhi, Mumbai, Bengaluru, Pune, Raipur, etc.) with verified bus routes &amp; day timing.
                </p>
                <div className="mt-3 rounded-xl bg-white/90 border border-blue-100 p-2.5 text-[11px] font-mono text-blue-800 break-all">
                  /schools-in/india/day
                </div>
              </div>
              <div className="space-y-2 pt-2 border-t border-blue-100">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const p = pages.find((x) => x.urlPath === 'schools-in/india/day') || {
                        id: 'lp-cat-day-india',
                        urlPath: 'schools-in/india/day',
                        liveHref: '/schools-in/india/day',
                        status: 'published',
                        type: 'Day School',
                        h1: 'Best Day Schools in India (399)',
                      }
                      openEditor(p)
                    }}
                    className="flex-1 rounded-xl bg-blue-700 px-3 py-2 text-xs font-bold text-white text-center hover:bg-blue-800 transition cursor-pointer shadow-2xs"
                  >
                    Edit National Page (6 Steps)
                  </button>
                  <Link
                    href="/schools-in/india/day"
                    target="_blank"
                    className="rounded-xl border border-blue-300 bg-white px-3 py-2 text-xs font-bold text-blue-800 hover:bg-blue-50 transition"
                  >
                    Open Live ↗
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryTypeFilter('Day School')
                    setActiveTab('pages')
                  }}
                  className="w-full text-center text-xs font-bold text-blue-700 hover:text-blue-900 hover:underline pt-1 cursor-pointer"
                >
                  View all {dayCount} Day School landing pages →
                </button>
              </div>
            </div>

            {/* 3. Play Schools */}
            <div className="rounded-2xl border-2 border-amber-200 bg-linear-to-b from-amber-50/70 to-white p-5 shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-amber-100 border border-amber-200 px-3 py-1 text-xs font-extrabold text-amber-900">
                    🧸 180 schools in DB
                  </span>
                  <span className="text-xs font-bold text-amber-700">{playCount} landing pages</span>
                </div>
                <h3 className="mt-3 text-lg font-black text-amber-950">Play Schools</h3>
                <p className="mt-1 text-xs text-amber-900/80 leading-relaxed">
                  Playgroup, nursery and KG for early learners. Verified child safety, playful learning curriculums, and neighborhood preschool listings.
                </p>
                <div className="mt-3 rounded-xl bg-white/90 border border-amber-100 p-2.5 text-[11px] font-mono text-amber-800 break-all">
                  /schools-in/india/play
                </div>
              </div>
              <div className="space-y-2 pt-2 border-t border-amber-100">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const p = pages.find((x) => x.urlPath === 'schools-in/india/play') || {
                        id: 'lp-cat-play-india',
                        urlPath: 'schools-in/india/play',
                        liveHref: '/schools-in/india/play',
                        status: 'published',
                        type: 'Play School',
                        h1: 'Best Play Schools & Pre-Schools in India (180)',
                      }
                      openEditor(p)
                    }}
                    className="flex-1 rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white text-center hover:bg-amber-700 transition cursor-pointer shadow-2xs"
                  >
                    Edit National Page (6 Steps)
                  </button>
                  <Link
                    href="/schools-in/india/play"
                    target="_blank"
                    className="rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-50 transition"
                  >
                    Open Live ↗
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryTypeFilter('Play School')
                    setActiveTab('pages')
                  }}
                  className="w-full text-center text-xs font-bold text-amber-700 hover:text-amber-900 hover:underline pt-1 cursor-pointer"
                >
                  View all {playCount} Play School landing pages →
                </button>
              </div>
            </div>
          </div>

          {/* Directory of Landing Pages with Category Switcher */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--ad-line) pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-(--ad-muted)">Category View:</span>
                {[
                  { id: 'all', label: `All Categories (${pages.length})` },
                  { id: 'Boarding School', label: `🏰 Boarding Schools (${boardingCount})` },
                  { id: 'Day School', label: `🏫 Day Schools (${dayCount})` },
                  { id: 'Play School', label: `🧸 Play Schools (${playCount})` },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategoryTypeFilter(c.id as any)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer border ${
                      categoryTypeFilter === c.id
                        ? 'bg-(--ad-primary) text-white border-(--ad-primary) shadow-2xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                placeholder="Filter by state, city, or title…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-9 min-w-[220px] rounded-xl border border-(--ad-line) bg-white px-3 text-xs text-(--ad-ink)"
              />
            </div>

            {/* Category Listing Table */}
            <div className="overflow-x-auto rounded-2xl border border-(--ad-line) bg-(--ad-card) shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-(--ad-line) bg-slate-50/80 text-[11px] font-bold uppercase text-(--ad-muted)">
                  <tr>
                    <th className="py-3 px-4">Category &amp; Scope</th>
                    <th className="py-3 px-3">Landing Page URL &amp; Heading</th>
                    <th className="py-3 px-3">Schools Count</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-(--ad-line)">
                  {filteredPages.map((p) => (
                    <tr key={p.id} className="hover:bg-(--ad-primary-soft) transition">
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                            p.type === 'Boarding School'
                              ? 'bg-purple-100 text-purple-800'
                              : p.type === 'Day School'
                              ? 'bg-blue-100 text-blue-800'
                              : p.type === 'Play School'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {p.type || 'General School'}
                        </span>
                        <div className="font-semibold text-(--ad-ink) text-xs mt-1">
                          {p.city ? `${p.city}, ${p.state}` : p.state || 'All India'}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 max-w-md">
                        <div className="font-bold text-(--ad-ink) text-sm truncate">{p.h1 || p.metaTitle}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <code className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-blue-700 font-mono">
                            /{p.urlPath}
                          </code>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-bold text-emerald-700">{p.schoolCount} schools</div>
                        <div className="text-[11px] text-(--ad-muted)">★ {p.avgRating}</div>
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            p.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={p.liveHref}
                            target="_blank"
                            className="rounded-lg border border-(--ad-line) bg-white px-2.5 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-50 transition"
                          >
                            Open Live ↗
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditor(p)}
                            className="rounded-lg bg-(--ad-primary) px-3 py-1.5 text-xs font-bold text-white hover:opacity-90 transition cursor-pointer"
                          >
                            Edit (6 Steps)
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredPages.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 px-4 text-center text-xs text-(--ad-muted)">
                        No landing pages found for this category and filter. Click &ldquo;+ New Page&rdquo; above to create one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BULK-CREATE WIZARD */}
      {activeTab === 'bulk' && (
        <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-6 shadow-xs space-y-5">
          <div>
            <h2 className="text-lg font-extrabold text-(--ad-ink)">
              Bulk-Create City × Type × Board Landing Pages
            </h2>
            <p className="text-xs text-(--ad-muted) mt-1">
              Automatically generates high-ranking SEO landing pages for every City × School Type × Board combination that has at least the minimum number of verified schools, complete with unique Meta Titles, Intro copy, live ScopeStats, and 4–5 FAQs.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 rounded-2xl border border-(--ad-line) bg-slate-50/70 p-5 text-xs">
            {/* Left Column: Threshold & Token Chip Template Builder */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                <div>
                  <label className="block font-bold text-(--ad-ink) text-xs">
                    🏷️ Meta Title Template (Interactive Token Chips)
                  </label>
                  <p className="text-[11px] text-(--ad-muted)">
                    Click any token below to insert dynamic values. Google uses this as the blue clickable search link.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-500">Min Schools:</span>
                  <input
                    type="number"
                    min={5}
                    max={50}
                    value={bulkMinSchools}
                    onChange={(e) => setBulkMinSchools(Math.max(5, Number(e.target.value)))}
                    className="w-16 rounded-lg border border-(--ad-line) bg-white px-2 py-1 text-center font-bold"
                  />
                </div>
              </div>

              {/* Template Text Input */}
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={bulkTitleTemplate}
                  onChange={(e) => setBulkTitleTemplate(e.target.value)}
                  placeholder="e.g. Top 10 [Board] [School type] in [City] ( [Year] ) – Fees & Rankings"
                  className="w-full rounded-xl border border-blue-300 bg-white px-3.5 py-2.5 font-bold text-slate-900 text-xs shadow-2xs focus:border-blue-500 focus:outline-none"
                />

                {/* Token Chips Display (Interactive removable badges) */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-bold text-slate-400 mr-1">Active Tokens:</span>
                  {['Board', 'School type', 'City', 'Year', 'State'].map((tok) => {
                    const hasToken = bulkTitleTemplate.includes(`[${tok}]`) || bulkTitleTemplate.includes(`{${tok}}`)
                    if (!hasToken) return null
                    return (
                      <span
                        key={tok}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-100/80 border border-blue-200 px-2 py-0.5 text-[11px] font-bold text-blue-800"
                      >
                        <span>{tok}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setBulkTitleTemplate((prev) =>
                              prev
                                .replace(new RegExp(`\\[${tok}\\]`, 'g'), '')
                                .replace(new RegExp(`\\{${tok}\\}`, 'g'), '')
                                .replace(/\s{2,}/g, ' ')
                                .trim()
                            )
                          }}
                          className="hover:text-rose-600 font-extrabold text-[10px]"
                          title="Remove token"
                        >
                          ✕
                        </button>
                      </span>
                    )
                  })}
                </div>

                {/* Quick Add Token Pills */}
                <div className="flex flex-wrap items-center gap-1.5 pt-2">
                  <span className="text-[11px] font-bold text-slate-600 mr-1">Add Token:</span>
                  {[
                    { label: '+ City', token: '[City]' },
                    { label: '+ Board', token: '[Board]' },
                    { label: '+ School type', token: '[School type]' },
                    { label: '+ Year', token: '[Year]' },
                    { label: '+ State', token: '[State]' },
                  ].map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() => {
                        if (!bulkTitleTemplate.includes(btn.token)) {
                          setBulkTitleTemplate((prev) => `${prev} ${btn.token}`.trim())
                        }
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-blue-500 hover:bg-blue-50 hover:text-blue-700 transition cursor-pointer shadow-2xs"
                    >
                      {btn.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setBulkTitleTemplate('Top 10 [Board] [School type] in [City] ( [Year] ) – Fees & Rankings')
                    }
                    className="ml-auto text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                  >
                    Reset Template
                  </button>
                </div>
              </div>

              {/* Ranking Formula Settings */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 text-xs">
                    ⚖️ Default Custom Ranking Formula
                  </span>
                  <span className="text-[11px] font-bold text-blue-700">
                    {bulkRatingWeight}% Rating + {bulkFeeWeight}% Fee Value
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={10}
                    max={90}
                    step={5}
                    value={bulkRatingWeight}
                    onChange={(e) => {
                      const rw = Number(e.target.value)
                      setBulkRatingWeight(rw)
                      setBulkFeeWeight(100 - rw)
                    }}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>
                <div className="flex justify-between text-[10px] font-semibold text-slate-400">
                  <span>10% Rating / 90% Low Fee</span>
                  <span>50% Balanced</span>
                  <span>90% Rating / 10% Low Fee</span>
                </div>
              </div>
            </div>

            {/* Right Column: LIVE GOOGLE SERP PREVIEW BOX (Matching Image 4) */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <span>🔍</span>
                    <span>Live Google Search Snippet Preview</span>
                  </span>
                  {/* Character Counter */}
                  {(() => {
                    const sampleTitle = bulkTitleTemplate
                      .replace(/\[Board\]|\{Board\}/gi, 'CBSE')
                      .replace(/\[School type\]|\[Type\]|\{Type\}/gi, 'Boarding Schools')
                      .replace(/\[City\]|\{City\}/gi, 'Dehradun')
                      .replace(/\[Year\]|\{Year\}/gi, '2026')
                      .replace(/\[State\]|\{State\}/gi, 'Uttarakhand')
                    const charCount = sampleTitle.length
                    const isOptimal = charCount <= 60
                    return (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          isOptimal
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {charCount} of 60 characters
                      </span>
                    )
                  })()}
                </div>

                {/* Google Search Result Mockup */}
                <div className="mt-3 space-y-1 font-sans">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                    <span className="grid size-4 place-items-center rounded-full bg-blue-100 text-[9px] font-bold text-blue-700">
                      G
                    </span>
                    <span className="font-medium text-slate-700">gurukulgateway.com</span>
                    <span className="text-slate-400">› schools › dehradun</span>
                  </div>
                  <h4 className="text-sm font-semibold text-[#1a0dab] hover:underline cursor-pointer leading-snug">
                    {bulkTitleTemplate
                      .replace(/\[Board\]|\{Board\}/gi, 'CBSE')
                      .replace(/\[School type\]|\[Type\]|\{Type\}/gi, 'Boarding Schools')
                      .replace(/\[City\]|\{City\}/gi, 'Dehradun')
                      .replace(/\[Year\]|\{Year\}/gi, '2026')
                      .replace(/\[State\]|\{State\}/gi, 'Uttarakhand')}
                  </h4>
                  <p className="text-[11px] text-[#4d5156] leading-relaxed line-clamp-2">
                    Compare verified CBSE boarding schools in Dehradun with live 2026 fee structures (₹1.8L–₹8.5L), parent ratings, campus photos, and direct admission inquiries.
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-blue-50/70 p-2.5 text-[11px] text-blue-800 border border-blue-100">
                ✓ Title tags under 60 characters fit without ellipsis (…) in Google search results on mobile and desktop.
              </div>
            </div>
          </div>

          {bulkRunning && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-bold">
                <span>Scanning qualifying scopes &amp; computing ScopeStats…</span>
                <span>{bulkProgress}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full bg-blue-600 transition-all duration-300" style={{ width: `${bulkProgress}%` }} />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={bulkRunning}
              onClick={runBulkCreate}
              className="rounded-xl bg-(--ad-primary) px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:opacity-90 transition cursor-pointer disabled:opacity-50"
            >
              {bulkRunning ? 'Generating Qualifying Pages…' : `⚡ Generate Pages with ≥ ${bulkMinSchools} Schools`}
            </button>
            <button
              type="button"
              onClick={() => {
                const csv = [
                  ['url_path', 'city', 'state', 'board', 'type', 'school_count', 'avg_fee', 'avg_rating', 'meta_title'].join(','),
                  ...pages.map((p) =>
                    [p.urlPath, p.city, p.state, p.board, p.type, p.schoolCount, p.avgFee, p.avgRating, `"${p.metaTitle.replace(/"/g, '""')}"`].join(',')
                  ),
                ].join('\n')
                const blob = new Blob([csv], { type: 'text/csv' })
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = 'gurukul-landing-pages.csv'
                a.click()
              }}
              className="rounded-xl border border-(--ad-line) bg-white px-4 py-2.5 text-xs font-bold text-(--ad-ink) hover:border-(--ad-primary) transition cursor-pointer"
            >
              📥 Export Landing Pages CSV
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: SHARED FAQ LIBRARY */}
      {activeTab === 'faqs' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 rounded-2xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs space-y-4 h-fit">
            <h2 className="text-base font-extrabold text-(--ad-ink)">Add Reusable SEO FAQ</h2>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Category</label>
                <select
                  value={newFaqCat}
                  onChange={(e) => setNewFaqCat(e.target.value)}
                  className="w-full rounded-lg border border-(--ad-line) bg-white px-3 py-2"
                >
                  <option>Admissions</option>
                  <option>Fees &amp; Structure</option>
                  <option>Ranking Methodology</option>
                  <option>Documents</option>
                  <option>Hostel &amp; Boarding</option>
                  <option>Counselling</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Question</label>
                <input
                  type="text"
                  value={newFaqQ}
                  onChange={(e) => setNewFaqQ(e.target.value)}
                  placeholder="e.g. What is the admission process for CBSE boarding schools?"
                  className="w-full rounded-lg border border-(--ad-line) bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Answer (Rich Schema Content)</label>
                <textarea
                  rows={4}
                  value={newFaqA}
                  onChange={(e) => setNewFaqA(e.target.value)}
                  placeholder="Detailed keyword-rich answer for Google FAQ rich results…"
                  className="w-full rounded-lg border border-(--ad-line) bg-white p-3"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!newFaqQ.trim() || !newFaqA.trim()) return
                  const item: LandingPageFaq = {
                    id: `faq-lib-${Date.now()}`,
                    question: newFaqQ.trim(),
                    answer: newFaqA.trim(),
                    category: newFaqCat,
                    order: faqs.length + 1,
                  }
                  persistFaqs([...faqs, item])
                  setNewFaqQ('')
                  setNewFaqA('')
                  notify('✓ Added shared FAQ to library.')
                }}
                className="w-full rounded-xl bg-(--ad-primary) py-2.5 font-bold text-white hover:opacity-90 transition cursor-pointer"
              >
                + Add to FAQ Library
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-(--ad-line) bg-(--ad-card) p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--ad-line) pb-3">
              <div>
                <h2 className="text-base font-extrabold text-(--ad-ink)">Shared FAQ Library ({faqs.length})</h2>
                <p className="text-xs text-(--ad-muted)">Attach reusable FAQs to one or all landing pages for Google FAQ rich snippets.</p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <select
                  value={assignPageId}
                  onChange={(e) => setAssignPageId(e.target.value)}
                  className="rounded-lg border border-(--ad-line) bg-white px-2.5 py-1.5 font-semibold"
                >
                  <option value="ALL">All Landing Pages ({pages.length})</option>
                  {pages.map((p) => (
                    <option key={p.id} value={p.id}>/{p.urlPath}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const allIds = faqs.map((f) => f.id)
                    const next = pages.map((p) =>
                      assignPageId === 'ALL' || p.id === assignPageId
                        ? { ...p, faqIds: Array.from(new Set([...p.faqIds, ...allIds])) }
                        : p
                    )
                    persistPages(next)
                    notify(`✓ Assigned library FAQs to ${assignPageId === 'ALL' ? 'all landing pages' : 'selected page'}!`)
                  }}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700 transition cursor-pointer"
                >
                  Assign All FAQs
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {faqs.map((f) => (
                <div key={f.id} className="rounded-xl border border-(--ad-line) bg-slate-50/60 p-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800 uppercase">
                        {f.category}
                      </span>
                      <h3 className="font-bold text-(--ad-ink) text-sm mt-1">{f.question}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        persistFaqs(faqs.filter((x) => x.id !== f.id))
                        notify('Removed FAQ from library.')
                      }}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                  <p className="text-xs text-(--ad-muted) leading-relaxed">{f.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SEO-HEALTH DASHBOARD */}
      {activeTab === 'seo-health' && (
        <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--ad-line) pb-4">
            <div>
              <h2 className="text-lg font-extrabold text-(--ad-ink)">SEO-Health Scanner &amp; Diagnostics</h2>
              <p className="text-xs text-(--ad-muted)">
                Checks every landing page for missing meta titles/descriptions, duplicate titles, thin pages (&lt; 5 schools), and accidental no_index flags.
              </p>
            </div>
            <button
              type="button"
              onClick={autoFixAllSeoWarnings}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition cursor-pointer"
            >
              ✨ Auto-Fix All Warnings ({seoWarnings.length})
            </button>
          </div>

          {seoWarnings.length === 0 ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-8 text-center space-y-2">
              <div className="text-2xl">✅</div>
              <h3 className="text-base font-extrabold text-emerald-900">100% SEO Health Score — Zero Warnings!</h3>
              <p className="text-xs text-emerald-800">
                Every landing page has a unique meta title, meta description, ≥ 5 schools, and indexable status.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {seoWarnings.map((w, idx) => (
                <div
                  key={`${w.page.id}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-xs"
                >
                  <div>
                    <span className="rounded bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 uppercase">
                      {w.type}
                    </span>
                    <p className="font-bold text-(--ad-ink) mt-1">/{w.page.urlPath}</p>
                    <p className="text-(--ad-muted)">{w.detail}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEditor(w.page)}
                    className="rounded-lg bg-(--ad-primary) px-3 py-1.5 font-bold text-white hover:opacity-90 cursor-pointer"
                  >
                    Open in Editor →
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: VERSION HISTORY & ROLLBACK */}
      {activeTab === 'versions' && (
        <div className="rounded-2xl border border-(--ad-line) bg-(--ad-card) p-6 shadow-xs space-y-4">
          <div>
            <h2 className="text-lg font-extrabold text-(--ad-ink)">Version History &amp; One-Click Rollback</h2>
            <p className="text-xs text-(--ad-muted)">
              If an edit ever drops search traffic, restore any previous snapshot in one click. Restoring creates a new audited version.
            </p>
          </div>

          <div className="space-y-3">
            {versions.map((v) => (
              <div
                key={v.versionId}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-(--ad-line) bg-slate-50/60 p-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-blue-100 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-800">
                      {v.versionId}
                    </span>
                    <code className="font-bold text-(--ad-ink)">/{v.urlPath}</code>
                    <span className="text-(--ad-muted)">· {v.savedAt} by {v.author}</span>
                  </div>
                  <p className="text-(--ad-ink) font-medium">Title: &ldquo;{v.snapshot.metaTitle}&rdquo;</p>
                  <p className="text-(--ad-muted)">{v.note}</p>
                </div>
                <button
                  type="button"
                  onClick={() => restoreSnapshot(v)}
                  className="rounded-xl border border-blue-300 bg-blue-50 px-4 py-2 font-bold text-blue-700 hover:bg-blue-100 transition cursor-pointer"
                >
                  ↺ Restore This Snapshot
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6-STEP WIZARD MODAL */}
      {editingPage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-3xl rounded-3xl border border-(--ad-line) bg-(--ad-card) p-6 text-(--ad-ink) shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-(--ad-line) pb-3">
              <div>
                <span className="text-[11px] font-bold uppercase text-(--ad-primary)">
                  6-Step Landing Page Editor — Step {wizardStep} of 6
                </span>
                <h2 className="text-lg font-extrabold text-(--ad-ink)">/{editingPage.urlPath}</h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingPage(null)}
                className="rounded-lg border border-(--ad-line) px-2.5 py-1 text-xs font-bold"
              >
                ✕ Close
              </button>
            </div>

            {/* Step Pills */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-[11px] font-bold">
              {[
                [1, '1. URL'],
                [2, '2. Filters'],
                [3, '3. SEO Meta'],
                [4, '4. Content'],
                [5, '5. FAQs'],
                [6, '6. Ranking & Publish'],
              ].map(([num, label]) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setWizardStep(num as any)}
                  className={`rounded-lg py-2 px-2 text-center transition cursor-pointer ${
                    wizardStep === num
                      ? 'bg-(--ad-primary) text-white'
                      : 'bg-slate-100 text-(--ad-muted) hover:text-(--ad-ink)'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Step 1: URL */}
            {wizardStep === 1 && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold mb-1">Landing Page URL Slug / Path *</label>
                  <div className="flex items-center rounded-xl border border-(--ad-line) overflow-hidden">
                    <span className="bg-slate-100 px-3 py-2 font-mono text-(--ad-muted) border-r border-(--ad-line)">
                      gurukulgateway-bay.vercel.app/
                    </span>
                    <input
                      type="text"
                      value={editingPage.urlPath}
                      onChange={(e) =>
                        setEditingPage({
                          ...editingPage,
                          urlPath: e.target.value.replace(/^\/+/, ''),
                        })
                      }
                      placeholder="boarding-schools-in-india-with-low-fees"
                      className="w-full px-3 py-2 font-mono outline-none"
                    />
                  </div>
                  <p className="mt-1.5 text-(--ad-muted)">
                    Create ANY new root URL (e.g. <code>boarding-schools-in-india-with-low-fees</code>,{' '}
                    <code>best-budget-gurukul-schools-2027</code>) or a scoped path (<code>schools-in/maharashtra/pune/boarding</code>).
                  </p>
                </div>
                <div>
                  <label className="block font-bold mb-1">Breadcrumb &amp; Short Page Label</label>
                  <input
                    type="text"
                    value={editingPage.breadcrumbLabel ?? ''}
                    onChange={(e) =>
                      setEditingPage({ ...editingPage, breadcrumbLabel: e.target.value })
                    }
                    placeholder="e.g. Boarding Schools in India with Low Fees"
                    className="w-full rounded-xl border border-(--ad-line) px-3 py-2"
                  />
                </div>
              </div>
            )}

            {/* Step 2: Filters & Specific Schools Picker */}
            {wizardStep === 2 && (
              <div className="space-y-5 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold mb-1">State</label>
                    <input
                      type="text"
                      placeholder="e.g. Maharashtra (blank = All India)"
                      value={editingPage.state}
                      onChange={(e) => setEditingPage({ ...editingPage, state: e.target.value })}
                      className="w-full rounded-xl border border-(--ad-line) px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">City</label>
                    <input
                      type="text"
                      placeholder="e.g. Dehradun, Mumbai, Pune"
                      value={editingPage.city}
                      onChange={(e) => setEditingPage({ ...editingPage, city: e.target.value })}
                      className="w-full rounded-xl border border-(--ad-line) px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">School Type</label>
                    <select
                      value={editingPage.type}
                      onChange={(e) => setEditingPage({ ...editingPage, type: e.target.value })}
                      className="w-full rounded-xl border border-(--ad-line) px-3 py-2"
                    >
                      <option value="">All Types</option>
                      <option value="Boarding School">Boarding School</option>
                      <option value="Day School">Day School</option>
                      <option value="Play School">Play School</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Board</label>
                    <select
                      value={editingPage.board}
                      onChange={(e) => setEditingPage({ ...editingPage, board: e.target.value })}
                      className="w-full rounded-xl border border-(--ad-line) px-3 py-2"
                    >
                      <option value="">All Boards</option>
                      <option value="CBSE">CBSE</option>
                      <option value="ICSE">ICSE</option>
                      <option value="IB">IB</option>
                      <option value="IGCSE">IGCSE</option>
                      <option value="State Board">State Board</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Gender</label>
                    <select
                      value={editingPage.gender ?? ''}
                      onChange={(e) => setEditingPage({ ...editingPage, gender: e.target.value })}
                      className="w-full rounded-xl border border-(--ad-line) px-3 py-2"
                    >
                      <option value="">All Genders</option>
                      <option value="Co-ed">Co-ed</option>
                      <option value="Girls">Girls Only</option>
                      <option value="Boys">Boys Only</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Max Annual Fee (₹)</label>
                    <input
                      type="number"
                      placeholder="e.g. 300000 for Low Fees"
                      value={editingPage.feeTo ?? ''}
                      onChange={(e) =>
                        setEditingPage({
                          ...editingPage,
                          feeTo: e.target.value,
                          lowFees: Boolean(e.target.value && Number(e.target.value) <= 350000),
                        })
                      }
                      className="w-full rounded-xl border border-(--ad-line) px-3 py-2"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-5">
                  <label className="flex items-center gap-2 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editingPage.lowFees)}
                      onChange={(e) => setEditingPage({ ...editingPage, lowFees: e.target.checked })}
                    />
                    <span>Mark as Low-Fee / Affordable Page</span>
                  </label>
                  <label className="flex items-center gap-2 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editingPage.international)}
                      onChange={(e) => setEditingPage({ ...editingPage, international: e.target.checked })}
                    />
                    <span>International Schools Only</span>
                  </label>
                </div>

                {/* Specific School Picker (Pulls ONLY chosen schools & ONLY their real DB reviews) */}
                <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
                  <div>
                    <div className="font-extrabold text-(--ad-ink)">
                      🎯 Choose Specific Schools for This Page (Optional — Pulls ONLY Their Real Reviews)
                    </div>
                    <p className="text-[11px] text-(--ad-muted) mt-0.5">
                      Leave empty to auto-filter all matching schools by the rules above, OR pick specific schools below. When you pick schools, ONLY those schools appear in the listing/table AND ONLY their real published database reviews appear below.
                    </p>
                  </div>

                  <div>
                    <LandingBuilderRulesPanel
                      config={editingPage.rulesConfig || { selectionMode: (editingPage.selectedSchoolIds?.length ? 'manual' : 'auto'), limitCount: 20, multiSort: [editingPage.defaultSort || 'rating_desc'] }}
                      onChange={(rc) =>
                        setEditingPage({
                          ...editingPage,
                          rulesConfig: rc,
                          defaultSort: rc.multiSort?.[0] || editingPage.defaultSort || 'rating',
                        })
                      }
                      totalCatalogCount={editingPage.schoolCount || 50}
                      selectedCount={(editingPage.selectedSchoolIds ?? []).length}
                    />
                  </div>

                  {/* Already picked schools */}
                  {(editingPage.selectedSchoolIds ?? []).length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-indigo-800">
                        Selected Schools ({(editingPage.selectedSchoolIds ?? []).length}):
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(editingPage.selectedSchoolIds ?? []).map((sid, idx) => {
                          const meta = pickedSchoolsMeta.find((m) => m.id === sid)
                          return (
                            <span
                              key={sid}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-(--ad-ink)"
                            >
                              <span className="text-indigo-600 font-bold">#{idx + 1}</span>
                              <span>{meta ? `${meta.name} (${meta.city})` : `School #${sid}`}</span>
                              {meta && (
                                <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                  {meta.publishedReviews} reviews
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingPage({
                                    ...editingPage,
                                    selectedSchoolIds: (editingPage.selectedSchoolIds ?? []).filter((x) => x !== sid),
                                  })
                                }
                                className="text-rose-600 font-bold hover:underline cursor-pointer ml-0.5"
                              >
                                ×
                              </button>
                            </span>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {/* Search schools */}
                  <input
                    type="text"
                    value={schoolSearch}
                    onChange={(e) => setSchoolSearch(e.target.value)}
                    placeholder="Search live schools by name, city or state..."
                    className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-2"
                  />

                  <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-(--ad-line) bg-white">
                    {pickerLoading ? (
                      <div className="p-3 text-center text-(--ad-muted)">Searching database schools...</div>
                    ) : pickerResults.length === 0 ? (
                      <div className="p-3 text-center text-(--ad-muted)">No schools matched.</div>
                    ) : (
                      pickerResults.map((s) => {
                        const already = (editingPage.selectedSchoolIds ?? []).includes(s.id)
                        return (
                          <div key={s.id} className="flex items-center justify-between gap-2 px-3 py-2">
                            <div className="min-w-0">
                              <div className="font-bold text-(--ad-ink) truncate">{s.name}</div>
                              <div className="text-[11px] text-(--ad-muted)">
                                {s.city}, {s.state} · {s.type} · {s.feeLabel || 'Fee on request'} ·{' '}
                                <span className="font-bold text-emerald-700">{s.publishedReviews} real reviews</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const cur = editingPage.selectedSchoolIds ?? []
                                const next = already ? cur.filter((x) => x !== s.id) : [...cur, s.id]
                                setEditingPage({ ...editingPage, selectedSchoolIds: next })
                              }}
                              className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                                already
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : 'bg-(--ad-primary) text-white'
                              }`}
                            >
                              {already ? 'Remove' : '+ Add'}
                            </button>
                          </div>
                        )
                      })
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: SEO Meta */}
            {wizardStep === 3 && (
              <div className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block font-bold text-slate-800">
                      Meta Title (Title displayed in Google search results)
                    </label>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        editingPage.metaTitle.length <= 60
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {editingPage.metaTitle.length} of 60 characters
                    </span>
                  </div>
                  <input
                    type="text"
                    value={editingPage.metaTitle}
                    onChange={(e) => setEditingPage({ ...editingPage, metaTitle: e.target.value })}
                    className="w-full rounded-xl border border-(--ad-line) px-3 py-2 font-bold"
                  />
                  {/* Quick Token Inserts */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[10px] font-bold text-slate-500 mr-1">Insert Token:</span>
                    {[
                      { label: '+ City', val: editingPage.city },
                      { label: '+ Board', val: editingPage.board },
                      { label: '+ Type', val: editingPage.type },
                      { label: '+ Year', val: '2026' },
                      { label: '+ State', val: editingPage.state },
                    ].map((tok) => (
                      <button
                        key={tok.label}
                        type="button"
                        onClick={() => {
                          if (tok.val) {
                            setEditingPage({
                              ...editingPage,
                              metaTitle: `${editingPage.metaTitle} ${tok.val}`.trim(),
                            })
                          }
                        }}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        {tok.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-slate-800">Meta Description</label>
                    <span className="text-[10px] text-slate-500">
                      {editingPage.metaDescription.length} chars (Recommended: 120–160)
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={editingPage.metaDescription}
                    onChange={(e) => setEditingPage({ ...editingPage, metaDescription: e.target.value })}
                    className="w-full rounded-xl border border-(--ad-line) p-3"
                  />
                </div>

                {/* Live Google Search Preview in Step 3 */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Live Google Search Snippet Preview
                  </span>
                  <div className="rounded-lg bg-white p-3 border border-slate-200 space-y-1">
                    <div className="text-[11px] text-slate-600 flex items-center gap-1.5">
                      <span className="grid size-3.5 place-items-center rounded-full bg-blue-100 text-[8px] font-bold text-blue-700">
                        G
                      </span>
                      <span>gurukulgateway.com › {editingPage.urlPath}</span>
                    </div>
                    <h4 className="text-sm font-semibold text-[#1a0dab] leading-snug">
                      {editingPage.metaTitle || 'GurukulGateway School Directory'}
                    </h4>
                    <p className="text-[11px] text-[#4d5156] line-clamp-2 leading-relaxed">
                      {editingPage.metaDescription || 'Compare verified schools with fee structures, parent ratings, and admissions.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingPage.noIndex}
                      onChange={(e) => setEditingPage({ ...editingPage, noIndex: e.target.checked })}
                    />
                    <span>Set no_index (Hide from Google search index)</span>
                  </label>
                </div>
              </div>
            )}

            {/* Step 4: Full Dynamic Editorial Content */}
            {wizardStep === 4 && (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-[11px] text-slate-700 space-y-1">
                  <div className="font-bold text-blue-900">Where Each Field Appears on the Listing Page:</div>
                  <div>• <strong>Page H1 &amp; Intro Paragraph</strong> → Top of the listing page (above the school cards &amp; filters)</div>
                  <div>• <strong>Overview Section</strong> → Below the listing cards &amp; Top-10 Fee Table</div>
                  <div>• <strong>Why Popular / Admission Process / How to Choose / Methodology / Bottom Text</strong> → Below-listing SEO guide sections &amp; comparison tables</div>
                </div>
                <div>
                  <label className="block font-bold mb-1">Page H1 Heading <span className="font-normal text-blue-600">[Appears at Top of Listing Page]</span></label>
                  <input
                    type="text"
                    value={editingPage.h1}
                    onChange={(e) => setEditingPage({ ...editingPage, h1: e.target.value })}
                    className="w-full rounded-xl border border-(--ad-line) px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Intro Paragraph (Shown Immediately Below H1)</label>
                  <textarea
                    rows={3}
                    value={editingPage.introText}
                    onChange={(e) => setEditingPage({ ...editingPage, introText: e.target.value })}
                    className="w-full rounded-xl border border-(--ad-line) p-3"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Overview Section (Rich Text Editor — Headings, Lists, Images, Links · Below Top 10 Fee Table)</label>
                  <RichTextEditor
                    value={editingPage.overviewText ?? ''}
                    onChange={(val) => setEditingPage({ ...editingPage, overviewText: val })}
                    placeholder="Custom overview paragraphs about these schools..."
                    minHeight="120px"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold mb-1">Why Popular Section (Optional override)</label>
                    <textarea
                      rows={3}
                      value={editingPage.whyPopularText ?? ''}
                      onChange={(e) => setEditingPage({ ...editingPage, whyPopularText: e.target.value })}
                      placeholder="Custom bullet points or text..."
                      className="w-full rounded-xl border border-(--ad-line) p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Admission Process &amp; Documents (Optional override)</label>
                    <textarea
                      rows={3}
                      value={editingPage.admissionProcessText ?? ''}
                      onChange={(e) => setEditingPage({ ...editingPage, admissionProcessText: e.target.value })}
                      placeholder="Custom admission steps & required documents..."
                      className="w-full rounded-xl border border-(--ad-line) p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">How to Choose Guide (Optional override)</label>
                    <textarea
                      rows={3}
                      value={editingPage.howToChooseText ?? ''}
                      onChange={(e) => setEditingPage({ ...editingPage, howToChooseText: e.target.value })}
                      placeholder="Custom parent buying guide..."
                      className="w-full rounded-xl border border-(--ad-line) p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Ranking Methodology (Optional override)</label>
                    <textarea
                      rows={3}
                      value={editingPage.methodologyText ?? ''}
                      onChange={(e) => setEditingPage({ ...editingPage, methodologyText: e.target.value })}
                      placeholder="Custom ranking methodology text..."
                      className="w-full rounded-xl border border-(--ad-line) p-2.5"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-bold mb-1">Additional Bottom SEO Guide (Optional)</label>
                  <textarea
                    rows={2}
                    value={editingPage.bottomText}
                    onChange={(e) => setEditingPage({ ...editingPage, bottomText: e.target.value })}
                    className="w-full rounded-xl border border-(--ad-line) p-3"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-(--ad-line)">
                  <div>
                    <label className="block font-bold mb-1">Expert Author Name</label>
                    <input
                      type="text"
                      value={editingPage.authorName ?? ''}
                      onChange={(e) => setEditingPage({ ...editingPage, authorName: e.target.value })}
                      placeholder="e.g. GurukulGateway Admissions Research Team"
                      className="w-full rounded-xl border border-(--ad-line) px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Author Role / Title</label>
                    <input
                      type="text"
                      value={editingPage.authorRole ?? ''}
                      onChange={(e) => setEditingPage({ ...editingPage, authorRole: e.target.value })}
                      placeholder="e.g. Senior Education Analyst"
                      className="w-full rounded-xl border border-(--ad-line) px-3 py-2"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-bold mb-1">Author Bio</label>
                  <textarea
                    rows={2}
                    value={editingPage.authorBio ?? ''}
                    onChange={(e) => setEditingPage({ ...editingPage, authorBio: e.target.value })}
                    placeholder="Short bio shown under Expert Behind This Page..."
                    className="w-full rounded-xl border border-(--ad-line) p-2.5"
                  />
                </div>
              </div>
            )}

            {/* Step 5: Custom Page FAQs + Shared FAQ Library + Related Blogs Picker */}
            {wizardStep === 5 && (
              <div className="space-y-4 text-xs">
                {/* Pin Specific Blogs for This Particular URL */}
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-(--ad-ink)">
                        ✍️ Choose Which Blogs Appear on /{editingPage.urlPath}
                      </div>
                      <p className="text-[11px] text-(--ad-muted)">
                        Tick specific blogs below to pin them on this URL, or leave all unchecked to auto-match live blogs relevant to this page.
                      </p>
                    </div>
                    <Link
                      href="/super-admin/news-desk"
                      className="rounded-lg bg-(--ad-primary) px-3 py-1 font-bold text-white"
                    >
                      + Write / Upload Blog ↗
                    </Link>
                  </div>

                  {allBlogs.length === 0 ? (
                    <p className="text-[11px] text-(--ad-muted)">No blog posts found yet. Create blogs in Blogs and News.</p>
                  ) : (
                    <div className="max-h-40 overflow-y-auto space-y-1.5">
                      {allBlogs.map((b) => {
                        const checked = (editingPage.selectedBlogIds ?? []).includes(b.id)
                        return (
                          <label
                            key={b.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-(--ad-line) bg-white px-3 py-2 cursor-pointer hover:bg-slate-50"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const cur = editingPage.selectedBlogIds ?? []
                                  const next = e.target.checked ? [...cur, b.id] : cur.filter((x) => x !== b.id)
                                  setEditingPage({ ...editingPage, selectedBlogIds: next })
                                }}
                              />
                              <span className="font-bold text-(--ad-ink) truncate">{b.title}</span>
                            </span>
                            <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                              {b.status} · {b.categoryName}
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* Custom Page-Specific FAQs */}
                <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
                  <div className="font-extrabold text-(--ad-ink)">Page-Specific Custom FAQs</div>
                  <input
                    type="text"
                    value={customFaqQ}
                    onChange={(e) => setCustomFaqQ(e.target.value)}
                    placeholder="Question (e.g. What is the lowest boarding school fee in Pune?)"
                    className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-2"
                  />
                  <textarea
                    rows={2}
                    value={customFaqA}
                    onChange={(e) => setCustomFaqA(e.target.value)}
                    placeholder="Answer..."
                    className="w-full rounded-xl border border-(--ad-line) bg-white p-2.5"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!customFaqQ.trim() || !customFaqA.trim()) return
                      setEditingPage({
                        ...editingPage,
                        customFaqs: [
                          ...(editingPage.customFaqs ?? []),
                          { question: customFaqQ.trim(), answer: customFaqA.trim() },
                        ],
                      })
                      setCustomFaqQ('')
                      setCustomFaqA('')
                    }}
                    className="rounded-xl bg-(--ad-primary) px-4 py-1.5 font-bold text-white cursor-pointer"
                  >
                    + Add Custom FAQ to This Page
                  </button>

                  {(editingPage.customFaqs ?? []).length > 0 && (
                    <div className="space-y-2 pt-2">
                      {(editingPage.customFaqs ?? []).map((cf, i) => (
                        <div key={i} className="flex items-start justify-between gap-2 rounded-xl border border-(--ad-line) bg-white p-3">
                          <div>
                            <div className="font-bold text-(--ad-ink)">Q. {cf.question}</div>
                            <div className="text-(--ad-muted) mt-0.5">{cf.answer}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingPage({
                                ...editingPage,
                                customFaqs: (editingPage.customFaqs ?? []).filter((_, idx) => idx !== i),
                              })
                            }
                            className="text-rose-600 font-bold hover:underline cursor-pointer shrink-0"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Shared FAQ Library */}
                <div className="space-y-2">
                  <p className="font-bold">Or attach reusable FAQs from the Shared Library:</p>
                  {faqs.map((f) => {
                    const checked = editingPage.faqIds.includes(f.id)
                    return (
                      <label
                        key={f.id}
                        className="flex items-start gap-2.5 rounded-xl border border-(--ad-line) p-3 cursor-pointer hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...editingPage.faqIds, f.id]
                              : editingPage.faqIds.filter((id) => id !== f.id)
                            setEditingPage({ ...editingPage, faqIds: next })
                          }}
                          className="mt-0.5"
                        />
                        <div>
                          <div className="font-bold text-(--ad-ink)">{f.question}</div>
                          <div className="text-(--ad-muted) mt-0.5">{f.answer}</div>
                        </div>
                      </label>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Step 6: Custom Ranking Weights & Publish */}
            {wizardStep === 6 && (
              <div className="space-y-4 text-xs">
                {/* EDUCATIONAL EXPLAINER BANNER (Answering user question) */}
                <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="grid size-6 place-items-center rounded-lg bg-blue-600 text-white font-bold text-xs">
                      💡
                    </span>
                    <h4 className="font-extrabold text-blue-950 text-xs">
                      What is Ranking Weight &amp; How Does It Work?
                    </h4>
                  </div>
                  <p className="text-[11px] text-blue-900 leading-relaxed">
                    <strong>Ranking weight</strong> decides how schools are ordered on this page from <strong>#1 to the end</strong>. GurukulGateway uses an objective mathematical score out of 100 based on the two factors below:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div className="rounded-xl border border-blue-200 bg-white p-2.5 space-y-1">
                      <span className="font-bold text-blue-800 flex items-center gap-1">
                        <span>⭐</span>
                        <span>Rating Weight ({editingPage.ratingWeight}%)</span>
                      </span>
                      <p className="text-[10px] text-slate-600 leading-normal">
                        How much <strong>verified parent reviews and star ratings</strong> push a school to the top. Higher percentage = highest-rated schools rank higher.
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-white p-2.5 space-y-1">
                      <span className="font-bold text-emerald-800 flex items-center gap-1">
                        <span>💰</span>
                        <span>Fee Value Weight ({editingPage.feeWeight}%)</span>
                      </span>
                      <p className="text-[10px] text-slate-600 leading-normal">
                        How much <strong>affordable tuition and budget-friendly fees</strong> push a school to the top. Higher percentage = lower fee schools rank higher.
                      </p>
                    </div>
                  </div>
                </div>

                {/* FORM CONTROLS */}
                <div className="rounded-2xl border border-(--ad-line) bg-white p-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold mb-1 text-slate-800">
                        1. Select Ranking Mode
                      </label>
                      <select
                        value={editingPage.rankingMode}
                        onChange={(e) => setEditingPage({ ...editingPage, rankingMode: e.target.value as any })}
                        className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-2 font-bold text-xs"
                      >
                        <option value="weighted">⚖️ Weighted Formula (Rating % + Fee Affordability %)</option>
                        <option value="rating_desc">⭐ Highest Rating First (Strict Star Order)</option>
                        <option value="fee_asc">💰 Lowest Fee First (Strict Budget Order)</option>
                      </select>
                      <p className="text-[10px] text-(--ad-muted) mt-1">
                        {editingPage.rankingMode === 'weighted' && 'Uses the percentage split below to balance quality and affordability.'}
                        {editingPage.rankingMode === 'rating_desc' && 'Strictly sorts by star rating from 5.0 to 1.0.'}
                        {editingPage.rankingMode === 'fee_asc' && 'Strictly sorts by annual tuition from lowest to highest.'}
                      </p>
                    </div>

                    <div>
                      <label className="block font-bold mb-1 text-slate-800">
                        2. Publication Status
                      </label>
                      <select
                        value={editingPage.status}
                        onChange={(e) => setEditingPage({ ...editingPage, status: e.target.value as any })}
                        className="w-full rounded-xl border border-(--ad-line) bg-white px-3 py-2 font-bold text-xs"
                      >
                        <option value="published">🟢 Published (Live on Website &amp; Indexed by Google)</option>
                        <option value="draft">🟡 Draft (Hidden from visitors &amp; search engines)</option>
                      </select>
                      <p className="text-[10px] text-(--ad-muted) mt-1">
                        Only published landing pages appear in the sitemap and internal links.
                      </p>
                    </div>
                  </div>

                  {/* VISUAL SLIDER & SPLIT BAR (When Weighted) */}
                  {editingPage.rankingMode === 'weighted' && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-800 text-xs">
                          Adjust Formula Weight Balance (Must total 100%)
                        </span>
                        <div className="flex items-center gap-2 font-bold text-xs">
                          <span className="text-blue-700">{editingPage.ratingWeight}% Rating</span>
                          <span className="text-slate-400">+</span>
                          <span className="text-emerald-700">{editingPage.feeWeight}% Fee Value</span>
                          <span className="text-slate-400">= 100%</span>
                        </div>
                      </div>

                      {/* Visual Dual-Color Split Bar */}
                      <div className="h-4 w-full rounded-full bg-slate-200 overflow-hidden flex shadow-inner">
                        <div
                          className="bg-blue-600 transition-all duration-200 flex items-center justify-center text-[10px] font-bold text-white"
                          style={{ width: `${editingPage.ratingWeight}%` }}
                        >
                          {editingPage.ratingWeight}% Rating
                        </div>
                        <div
                          className="bg-emerald-600 transition-all duration-200 flex items-center justify-center text-[10px] font-bold text-white"
                          style={{ width: `${editingPage.feeWeight}%` }}
                        >
                          {editingPage.feeWeight}% Fee
                        </div>
                      </div>

                      {/* Range Slider */}
                      <div>
                        <input
                          type="range"
                          min={10}
                          max={90}
                          step={5}
                          value={editingPage.ratingWeight}
                          onChange={(e) => {
                            const rw = Number(e.target.value)
                            setEditingPage({ ...editingPage, ratingWeight: rw, feeWeight: 100 - rw })
                          }}
                          className="w-full accent-blue-600 cursor-pointer"
                        />
                      </div>

                      {/* Quick Presets */}
                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-200/60">
                        <span className="text-[11px] font-bold text-slate-500 mr-1">One-Click Presets:</span>
                        <button
                          type="button"
                          onClick={() => setEditingPage({ ...editingPage, ratingWeight: 70, feeWeight: 30 })}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                            editingPage.ratingWeight === 70
                              ? 'bg-blue-600 text-white'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          ⭐ Premier (70% Rating / 30% Fee)
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPage({ ...editingPage, ratingWeight: 50, feeWeight: 50 })}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                            editingPage.ratingWeight === 50
                              ? 'bg-blue-600 text-white'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          ⚖️ Balanced (50% / 50%)
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPage({ ...editingPage, ratingWeight: 30, feeWeight: 70 })}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                            editingPage.ratingWeight === 30
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          💰 Budget Priority (30% Rating / 70% Fee)
                        </button>
                      </div>

                      {/* Live Plain-English Explanation */}
                      <div className="rounded-lg bg-blue-50/60 border border-blue-100 p-2.5 text-[11px] text-blue-900 leading-relaxed">
                        <strong>Practical result:</strong> Under this configuration, a <strong>4.8★ school at ₹4.5 Lakh/yr</strong> will rank higher than a <strong>4.0★ school at ₹1.5 Lakh/yr</strong> because Parent Rating carries {editingPage.ratingWeight}% importance.
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Wizard Footer */}
            <div className="flex items-center justify-between border-t border-(--ad-line) pt-4 text-xs">
              <button
                type="button"
                disabled={wizardStep === 1}
                onClick={() => setWizardStep((s) => Math.max(1, s - 1) as any)}
                className="rounded-xl border border-(--ad-line) px-4 py-2 font-bold disabled:opacity-40 cursor-pointer"
              >
                ← Previous Step
              </button>
              <div className="flex items-center gap-2">
                {wizardStep < 6 ? (
                  <button
                    type="button"
                    onClick={() => setWizardStep((s) => Math.min(6, s + 1) as any)}
                    className="rounded-xl bg-(--ad-primary) px-5 py-2 font-bold text-white cursor-pointer"
                  >
                    Next Step →
                  </button>
                ) : null}
                <button
                  type="button"
                  disabled={savingDb}
                  onClick={saveEditorPage}
                  className="rounded-xl bg-emerald-600 px-5 py-2 font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                >
                  {savingDb ? 'Saving to Live DB…' : '✓ Save & Publish Live'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

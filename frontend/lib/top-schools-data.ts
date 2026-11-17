import { rankSchools } from './ranking'
import type { School } from '@/components/home/types'

export interface TopListConfig {
  slug: string
  title: string
  shortTitle: string
  session: string // e.g. "2027-28"
  eyebrow: string
  metaTitle: string
  metaDescription: string
  intro: string
  readMoreIntro: string
  filterType?: ('Boarding School' | 'Day School' | 'Play School') | undefined
  filterState?: string | undefined
  filterCity?: string | undefined
  filterBoard?: string | undefined
  filterGender?: string | undefined
  filterMaxFee?: number | undefined
  faqs: Array<{ question: string; answer: string }>
  relatedSlugs: string[]
}

export const TOP_LISTS: TopListConfig[] = [
  {
    slug: 'boarding-schools-in-india',
    title: 'Top 20 Boarding Schools in India 2027-28: Fees, Admissions & Rankings',
    shortTitle: 'Top 20 Boarding Schools in India',
    session: '2027-28',
    eyebrow: 'All India Residential Rankings',
    metaTitle: 'Top 20 Boarding Schools in India 2027-28: Fees, Admissions, Rankings & Reviews',
    metaDescription: 'Discover the Top 20 Boarding Schools in India for 2027-28. Compare annual fees, CBSE/ICSE/IB boards, admissions deadlines, ratings, and campus facilities.',
    intro: 'India is home to world-renowned boarding institutions recognized for academic rigor, character building, sports excellence, and lifelong alumni networks. Selecting the right residential campus requires transparent fee breakdowns, certified faculty ratios, and campus safety audits.',
    readMoreIntro: 'Our ranking method evaluates profile completeness, academic pass percentages, faculty-to-student ratios, boarding infrastructure, and verified parent reviews. We never accept sponsored payments to alter rankings.',
    filterType: 'Boarding School',
    faqs: [
      {
        question: 'What is the average annual fee for top boarding schools in India?',
        answer: 'Annual fees for top boarding schools in India typically range from ₹1.5 Lakh to ₹9 Lakh, covering tuition, boarding, meals, laundry, sports coaching, and medical supervision.',
      },
      {
        question: 'When do boarding school admissions open for 2027-28?',
        answer: 'Most premier residential schools commence admissions registrations between September and December for the subsequent academic session starting in April/July.',
      },
      {
        question: 'Which board is preferred for boarding schools: CBSE, ICSE, or IB?',
        answer: 'CBSE offers optimal alignment for Indian national entrances (NEET/JEE). ICSE excels in language arts and foundational science, while IB/Cambridge provides an international inquiry-driven curriculum ideal for global university admissions.',
      },
    ],
    relatedSlugs: ['boarding-schools-in-dehradun', 'girls-boarding-schools-in-india', 'boys-boarding-schools-in-india', 'boarding-schools-under-3-lakh'],
  },
  {
    slug: 'boarding-schools-in-dehradun',
    title: 'Top 10 Boarding Schools in Dehradun 2027-28: Fees & Admissions',
    shortTitle: 'Top 10 Boarding Schools in Dehradun',
    session: '2027-28',
    eyebrow: 'Uttarakhand Educational Hub',
    metaTitle: 'Top 10 Boarding Schools in Dehradun 2027-28: Fees, Reviews & Rankings',
    metaDescription: 'Compare the Top 10 Boarding Schools in Dehradun for 2027-28. Detailed fee structures, CBSE/ICSE boards, admissions dates, and verified alumni results.',
    intro: 'Known as the School Capital of India, Dehradun boasts picturesque foothill campuses, heritage academic cultures, and elite pastoral boarding care for students from over 40 countries.',
    readMoreIntro: 'Dehradun boarding schools emphasize holistic development: equestrian sports, adventure mountaineering, debate societies, and disciplined preparation for competitive national entrance exams.',
    filterType: 'Boarding School',
    filterCity: 'Dehradun',
    faqs: [
      {
        question: 'Why is Dehradun the most popular destination for boarding schools in India?',
        answer: 'Dehradun offers a healthy climate in the Doon valley, proximity to Delhi NCR, a century of established residential traditions, and institutions with pristine safety records.',
      },
      {
        question: 'What are the admission requirements for Dehradun boarding schools?',
        answer: 'Admissions generally require previous year school transcripts, an aptitude assessment in English and Mathematics, and a child interaction interview.',
      },
    ],
    relatedSlugs: ['boarding-schools-in-india', 'boys-boarding-schools-in-india', 'girls-boarding-schools-in-india'],
  },
  {
    slug: 'day-schools-in-mumbai',
    title: 'Top 10 Day Schools in Mumbai 2027-28: Fees, Admissions & Reviews',
    shortTitle: 'Top 10 Day Schools in Mumbai',
    session: '2027-28',
    eyebrow: 'Mumbai Metropolitan Rankings',
    metaTitle: 'Top 10 Day Schools in Mumbai 2027-28: Fees, Ratings & Admissions',
    metaDescription: 'Find the Top 10 Day Schools in Mumbai for 2027-28. Compare monthly fees, Cambridge/ICSE/CBSE curriculum, bus routes, and admission criteria.',
    intro: 'Mumbai features premier day schools offering rigorous global curricula, STEM innovation labs, and modern co-curricular programs tailored for metropolitan day scholars.',
    readMoreIntro: 'From South Mumbai heritage schools to Bandra and Powai international academies, Mumbai schools emphasize bilingual fluency, design thinking, and high university placement rates.',
    filterType: 'Day School',
    filterCity: 'Mumbai',
    faqs: [
      {
        question: 'What is the average monthly fee for premier day schools in Mumbai?',
        answer: 'Monthly fees for top Mumbai day schools range from ₹8,000 to ₹35,000 depending on board affiliation (CBSE vs IB/Cambridge) and campus facilities.',
      },
      {
        question: 'Do Mumbai day schools provide bus transportation across suburbs?',
        answer: 'Yes, most verified Mumbai schools operate GPS-tracked, CCTV-enabled bus routes covering major residential corridors with trained female attendants.',
      },
    ],
    relatedSlugs: ['cbse-schools-in-delhi', 'international-schools-in-bangalore', 'boarding-schools-in-india'],
  },
  {
    slug: 'cbse-schools-in-delhi',
    title: 'Top 10 CBSE Schools in Delhi NCR 2027-28: Fees & Admissions',
    shortTitle: 'Top 10 CBSE Schools in Delhi NCR',
    session: '2027-28',
    eyebrow: 'Delhi NCR Academic Rankings',
    metaTitle: 'Top 10 CBSE Schools in Delhi NCR 2027-28: Admissions, Fees & Results',
    metaDescription: 'Compare Top 10 CBSE Schools in Delhi NCR for 2027-28. Verified fee structures, DoE nursery point systems, board pass rates, and teacher ratios.',
    intro: 'Delhi NCR hosts top-tier CBSE institutions known for consistent 95%+ Class 10 and 12 board averages, Olympic-standard sports grounds, and rigorous academic mentorship.',
    readMoreIntro: 'Evaluated under Directorate of Education standards, our top-ranked Delhi NCR campuses offer modern science complexes, robotics labs, and comprehensive pastoral counselling.',
    filterBoard: 'CBSE',
    filterCity: 'Delhi',
    faqs: [
      {
        question: 'How do Delhi nursery admissions points work?',
        answer: 'Delhi schools follow a 100-point metric prioritizing neighborhood distance (0-3 km, 3-6 km), sibling enrollment, and alumni criteria under DoE guidelines.',
      },
    ],
    relatedSlugs: ['day-schools-in-mumbai', 'boarding-schools-in-india'],
  },
  {
    slug: 'girls-boarding-schools-in-india',
    title: 'Top 10 Girls Boarding Schools in India 2027-28: Fees & Safety',
    shortTitle: 'Top 10 Girls Boarding Schools',
    session: '2027-28',
    eyebrow: 'All India Girls Residential',
    metaTitle: 'Top 10 Girls Boarding Schools in India 2027-28: Fees, Rankings & Safety',
    metaDescription: 'Find the Top 10 Girls Boarding Schools in India for 2027-28. 24/7 security protocols, pastoral care, fees, CBSE/ICSE boards, and leadership programs.',
    intro: 'All-girls residential schools in India are celebrated for cultivating independent leadership, high self-esteem, athletic achievement, and secure, nurturing pastoral environments.',
    readMoreIntro: 'With 24/7 gated security, round-the-clock female wardens, in-house pediatric medical staff, and diverse arts and sports, these campuses empower young women to excel globally.',
    filterType: 'Boarding School',
    filterGender: 'Girls',
    faqs: [
      {
        question: 'What safety measures are implemented at premier girls boarding schools?',
        answer: 'Protocols include biometric perimeter security, all-female residential dorm wardens, CCTV surveillance in public spaces, and dedicated medical infirmaries.',
      },
    ],
    relatedSlugs: ['boys-boarding-schools-in-india', 'boarding-schools-in-india', 'boarding-schools-in-dehradun'],
  },
  {
    slug: 'boys-boarding-schools-in-india',
    title: 'Top 10 Boys Boarding Schools in India 2027-28: Fees & Heritage',
    shortTitle: 'Top 10 Boys Boarding Schools',
    session: '2027-28',
    eyebrow: 'All India Boys Residential',
    metaTitle: 'Top 10 Boys Boarding Schools in India 2027-28: Heritage, Fees & Sports',
    metaDescription: 'Explore the Top 10 Boys Boarding Schools in India for 2027-28. Heritage campuses, military & civil service traditions, equestrian sports, and annual fees.',
    intro: 'Boys boarding institutions in India combine rigorous academics with competitive sports, mountaineering, leadership responsibility, and strong fraternity brotherhood.',
    readMoreIntro: 'Campuses emphasize physical stamina, moral discipline, public speaking, and strategic preparation for NDA, civil services, and top engineering institutions.',
    filterType: 'Boarding School',
    filterGender: 'Boys',
    faqs: [
      {
        question: 'What sports programs are standard at top boys residential schools?',
        answer: 'Programs typically feature equestrian riding, swimming, football, cricket, lawn tennis, rifle shooting, squash, and mountaineering expeditions.',
      },
    ],
    relatedSlugs: ['girls-boarding-schools-in-india', 'boarding-schools-in-india', 'boarding-schools-in-dehradun'],
  },
  {
    slug: 'boarding-schools-under-3-lakh',
    title: 'Top Boarding Schools in India Under ₹3 Lakh Annual Fee 2027-28',
    shortTitle: 'Boarding Schools Under ₹3 Lakh',
    session: '2027-28',
    eyebrow: 'Affordable Residential Education',
    metaTitle: 'Top Boarding Schools in India Under ₹3 Lakh Annual Fee 2027-28',
    metaDescription: 'Find affordable, high-quality boarding schools in India with total annual fees under ₹3 Lakh. Complete breakdowns for tuition, lodging, and meals.',
    intro: 'Quality residential education does not have to break the family budget. India has exceptional residential institutions offering pristine boarding, quality CBSE teaching, and organic meals under ₹3 Lakh per annum.',
    readMoreIntro: 'These schools are backed by educational trusts and philanthropic foundations committed to accessible excellence, featuring full science labs, sports grounds, and dedicated faculty.',
    filterType: 'Boarding School',
    filterMaxFee: 300000,
    faqs: [
      {
        question: 'Does the ₹3 Lakh fee cover food and boarding accommodations?',
        answer: 'Yes, in verified budget-friendly residential schools, the annual fee typically covers hostel lodging, three daily meals plus evening snacks, and regular classroom tuition.',
      },
    ],
    relatedSlugs: ['boarding-schools-in-india', 'boarding-schools-in-dehradun'],
  },
]

import { DEFAULT_RANKING_PAGES, getRankingPageBySlug } from './ranking-system'
import type { ListedSchool } from '@/components/schools/types'

/** Normalize gender strings so "Girls" matches "Only Girls", "Boys" matches "Only Boys", etc. */
export function matchesGender(schoolGender?: string, filterGender?: string): boolean {
  if (!filterGender) return true
  const norm = (v?: string) => {
    const s = (v || '').toLowerCase().trim()
    if (s.includes('girl')) return 'girls'
    if (s.includes('boy')) return 'boys'
    if (s.includes('co-ed') || s.includes('coed')) return 'coed'
    return s
  }
  return norm(schoolGender) === norm(filterGender)
}

export function getTopList(slug: string): TopListConfig | undefined {
  const customOrDefault = getRankingPageBySlug(slug)
  if (customOrDefault) {
    return {
      slug: customOrDefault.slug,
      title: customOrDefault.title,
      shortTitle: customOrDefault.shortTitle,
      session: customOrDefault.session,
      eyebrow: customOrDefault.eyebrow,
      metaTitle: customOrDefault.seo.metaTitle,
      metaDescription: customOrDefault.seo.metaDescription,
      intro: customOrDefault.introText,
      readMoreIntro: customOrDefault.readMoreIntro,
      filterType: customOrDefault.schoolType as 'Boarding School' | 'Day School' | 'Play School',
      filterCity: customOrDefault.placeType === 'city' ? customOrDefault.place : undefined,
      filterState: customOrDefault.placeType === 'state' ? customOrDefault.place : undefined,
      filterBoard: customOrDefault.filters.board,
      filterGender: customOrDefault.filters.gender,
      filterMaxFee: customOrDefault.filters.feeMax,
      faqs: customOrDefault.faqs,
      relatedSlugs: ['boarding-schools-in-india', 'boarding-schools-in-dehradun', 'girls-boarding-schools-in-india', 'boys-boarding-schools-in-india'],
    }
  }

  const existing = TOP_LISTS.find((l) => l.slug === slug)
  if (existing) return existing

  const page = DEFAULT_RANKING_PAGES.find((p) => p.slug === slug)
  if (page) {
    return {
      slug: page.slug,
      title: page.title,
      shortTitle: page.shortTitle,
      session: page.session,
      eyebrow: page.eyebrow,
      metaTitle: page.seo.metaTitle,
      metaDescription: page.seo.metaDescription,
      intro: page.introText,
      readMoreIntro: page.readMoreIntro,
      filterType: page.schoolType as 'Boarding School' | 'Day School' | 'Play School',
      filterCity: page.placeType === 'city' ? page.place : undefined,
      filterState: page.placeType === 'state' ? page.place : undefined,
      filterBoard: page.filters.board,
      filterGender: page.filters.gender,
      filterMaxFee: page.filters.feeMax,
      faqs: page.faqs,
      relatedSlugs: ['boarding-schools-in-india', 'boarding-schools-in-dehradun', 'day-schools-in-mumbai'],
    }
  }

  return undefined
}

function parseLeadingFee(feeText?: string): number {
  if (!feeText) return 0
  const firstPart = feeText.split(/[–-]/)[0] || feeText
  const num = Number(firstPart.replace(/[^0-9]/g, ''))
  return Number.isFinite(num) ? num : 0
}

/** Rank and filter matching schools for a specific top list */
export function getSchoolsForTopList(
  config: TopListConfig,
  allSchools: readonly School[],
  opts?: {
    listedById?: ReadonlyMap<number, ListedSchool>
    limit?: number
    pinnedIds?: readonly number[]
    excludedIds?: readonly number[]
  },
): School[] {
  const listedById = opts?.listedById
  const excluded = new Set(opts?.excludedIds ?? [])

  let matched = allSchools.filter((s) => !excluded.has(s.id))

  if (config.filterType) {
    matched = matched.filter((s) => s.type === config.filterType)
  }
  if (config.filterState) {
    const targetState = config.filterState.toLowerCase()
    matched = matched.filter((s) => {
      const listed = listedById?.get(s.id)
      return (
        (listed?.state && listed.state.toLowerCase().includes(targetState)) ||
        s.place.toLowerCase().includes(targetState)
      )
    })
  }
  if (config.filterCity) {
    const targetCity = config.filterCity.toLowerCase()
    matched = matched.filter((s) => {
      const listed = listedById?.get(s.id)
      return (
        (listed?.city && listed.city.toLowerCase().includes(targetCity)) ||
        s.place.toLowerCase().includes(targetCity)
      )
    })
  }
  if (config.filterBoard) {
    const targetBoard = config.filterBoard.toLowerCase()
    matched = matched.filter((s) => {
      const listed = listedById?.get(s.id)
      return (
        (listed?.boards && listed.boards.some((b) => b.toLowerCase().includes(targetBoard))) ||
        s.board.toLowerCase().includes(targetBoard)
      )
    })
  }
  if (config.filterGender) {
    matched = matched.filter((s) => {
      const listed = listedById?.get(s.id)
      return matchesGender(listed?.gender ?? s.gender, config.filterGender)
    })
  }
  if (config.filterMaxFee) {
    const maxFee = config.filterMaxFee
    matched = matched.filter((s) => {
      const listed = listedById?.get(s.id)
      const fee = listed?.feeMin && listed.feeMin > 0 ? listed.feeMin : parseLeadingFee(s.feeText)
      return fee > 0 && fee <= maxFee
    })
  }

  const ranked = rankSchools(matched)
  const pinnedIds = opts?.pinnedIds ?? []
  const ordered =
    pinnedIds.length > 0
      ? [
          ...pinnedIds.map((id) => ranked.find((s) => s.id === id)).filter((s): s is School => Boolean(s)),
          ...ranked.filter((s) => !pinnedIds.includes(s.id)),
        ]
      : ranked

  const defaultLimit = config.slug.includes('top-20') || config.slug === 'boarding-schools-in-india' ? 20 : 10
  const limit = opts?.limit !== undefined ? opts.limit : defaultLimit
  if (limit === 0) return ordered
  return ordered.slice(0, Math.max(limit, 5))
}

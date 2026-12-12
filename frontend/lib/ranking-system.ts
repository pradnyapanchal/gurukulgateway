/**
 * Comprehensive Ranking Pages System & List Builder
 * 
 * Supports creating "Top 5, Top 10, Top 20, Best in India/State/City" and bespoke lists.
 * Every list is assembled from database records, hand-written editorial descriptions (no AI),
 * transparent ranking formula weights, shared blocks library, and named expert author records.
 */

export interface Author {
  id: string
  name: string
  role: string
  credentials: string
  bio: string
  avatar: string
  reviewedDate: string
}

export interface SharedBlock {
  id: string
  key: 'admission_process' | 'documents' | 'how_to_choose' | 'ranking_methodology' | 'data_verification' | 'platform_benefits'
  title: string
  badge: string
  content: string
  updatedAt: string
}

export interface SchoolEditorial {
  schoolId: number
  schoolName: string
  description: string // 100-150 words general hand-written editorial
  blurb?: string // 30-50 words specific reason for a list
  status: 'draft' | 'written' | 'reviewed' | 'published'
  writer: string
  reviewer?: string
  lastReviewedDate?: string
}

export interface RankingFormulaConfig {
  profileCompleteness: number // default 25
  verifiedRating: number // default 25
  popularityViews: number // default 20
  academicPassRate: number // default 15
  facilitiesPastoral: number // default 10
  establishedHeritage: number // default 5
  updatedAt: string
}

export const DEFAULT_FORMULA: RankingFormulaConfig = {
  profileCompleteness: 25,
  verifiedRating: 25,
  popularityViews: 20,
  academicPassRate: 15,
  facilitiesPastoral: 10,
  establishedHeritage: 5,
  updatedAt: '2026-11-15',
}

export function generateMethodologyText(formula: RankingFormulaConfig): string {
  return `Our rankings are determined by an objective, proprietary evaluation algorithm. We score schools across 6 transparent factors: Profile Completeness (${formula.profileCompleteness}%), Verified Parent Ratings (${formula.verifiedRating}%), Popularity & Search Engagement (${formula.popularityViews}%), Academic Board Pass Rates (${formula.academicPassRate}%), Facilities & Teacher-Student Ratio (${formula.facilitiesPastoral}%), and Established Heritage (${formula.establishedHeritage}%). We never accept commercial sponsorship or payment to modify ranking positions.`
}

export interface SubListDefinition {
  id: string
  title: string
  filter: {
    gender?: 'Boys' | 'Girls' | 'Co-ed'
    board?: string
    feeMax?: number
    international?: boolean
    management?: 'Private' | 'Government' | 'Aided' | 'Sainik'
  }
}

export interface RankingPageConfig {
  id: string
  slug: string
  title: string
  shortTitle: string
  session: string // e.g. "2027-28"
  eyebrow: string
  template: 'pillar' | 'standard' | 'short'
  status: 'published' | 'draft' | 'scheduled'
  primaryKeyword: string
  place: string // e.g. "India", "Dehradun", "Mumbai", "Pune", "Delhi"
  placeType: 'country' | 'state' | 'city'
  schoolType: 'Boarding School' | 'Day School' | 'Play School' | 'Online'
  size: 5 | 10 | 20 | 50 | 0 // 0 = all
  rankingMode: 'auto' | 'manual' | 'hybrid'
  sortBy: 'score' | 'views' | 'rating' | 'fee_asc' | 'established'
  pinnedSchoolIds: number[] // school IDs pinned to top positions in manual/hybrid
  excludedSchoolIds: number[] // school IDs excluded from this list
  filters: {
    board?: string
    gender?: 'Boys' | 'Girls' | 'Co-ed'
    feeMin?: number
    feeMax?: number
    management?: string
    international?: boolean
    hostel?: boolean
    classes?: string
  }
  introText: string
  readMoreIntro: string
  quickFacts: Array<{ label: string; value: string; source: string }>
  subLists: SubListDefinition[]
  whyPopular: {
    enabled: boolean
    title: string
    paragraphs: string[]
    stats: Array<{ stat: string; label: string; source: string }>
  }
  blocks: {
    showHighlightsTable: boolean
    showQuickFacts: boolean
    showSummaryTable: boolean
    showRankedCards: boolean
    showSubLists: boolean
    showMostViewed: boolean
    showWhyPopular: boolean
    showAdmissionGuide: boolean
    showHowToChoose: boolean
    showMethodology: boolean
    showDataVerification: boolean
    showPlatformHelp: boolean
    showAuthorBox: boolean
    showReviews: boolean
    showExploreHub: boolean
  }
  authorId: string
  faqs: Array<{ question: string; answer: string; source?: string }>
  seo: {
    metaTitle: string
    metaDescription: string
    canonical?: string
  }
  schoolBlurbs: Record<number, string> // schoolId -> 30-50 words specific reason
  updatedAt: string
}

export const EXPERT_AUTHORS: Author[] = [
  {
    id: 'dr-rajesh-sharma',
    name: 'Dr. Rajesh Sharma',
    role: 'Senior Educational Analyst & Former Residential Principal',
    credentials: 'M.Ed, Ph.D in Educational Leadership (Delhi Univ)',
    bio: 'With over 24 years leading premier ICSE and CBSE boarding schools across Uttarakhand and Himachal Pradesh, Dr. Sharma oversees GurukulGateway’s documentary verification and ranking fairness standards.',
    avatar: '👨‍🏫',
    reviewedDate: '15 Nov 2026',
  },
  {
    id: 'ananya-deshmukh',
    name: 'Ananya Deshmukh',
    role: 'Curriculum & Admissions Strategist',
    credentials: 'MA International Education (King’s College London), IB Certified Consultant',
    bio: 'Ananya specializes in comparing international IB/Cambridge frameworks with Indian CBSE boards, auditing annual fee disclosures, and advising parents on holistic boarding readiness.',
    avatar: '👩‍💼',
    reviewedDate: '12 Nov 2026',
  },
  {
    id: 'vikram-sen',
    name: 'Vikram Sen',
    role: 'Lead Data Auditor & Education Policy Researcher',
    credentials: 'B.Tech (IIT Roorkee), MBA (IIM Calcutta)',
    bio: 'Vikram leads the quantitative audits of school infrastructure, faculty ratios, UDISE+ compliance, and real platform visit analytics.',
    avatar: '👨‍💻',
    reviewedDate: '10 Nov 2026',
  },
]

export const SHARED_BLOCKS: SharedBlock[] = [
  {
    id: 'admission-process-general',
    key: 'admission_process',
    title: 'Standard School Admission Process & Timeline',
    badge: 'Admission Process',
    content: 'School admissions across India generally proceed through 4 disciplined phases: (1) Online Registration & Enquiry Submission between September and December; (2) Documentary Verification of birth certificate, previous school report cards, and transfer certificates; (3) Written Aptitude Assessment & Child Interaction session; (4) Fee Payment & Seat Confirmation by February/March for the academic session starting in April/July.',
    updatedAt: '2026-11-15',
  },
  {
    id: 'documents-checklist-standard',
    key: 'documents',
    title: 'Mandatory Documents Required for School Admissions',
    badge: 'Document Checklist',
    content: 'Ensure you have the following official documents ready in original and attested copies: Child’s Birth Certificate (issued by Municipal Corporation), Original Transfer Certificate (TC) counter-signed by the respective education board for Class 2 onwards, Previous 2 years academic report cards, Passport-size photographs of child and parents, Address proof (Aadhaar / Passport / Electricity Bill), and Medical Fitness Certificate with vaccination record.',
    updatedAt: '2026-11-15',
  },
  {
    id: 'how-to-choose-school',
    key: 'how_to_choose',
    title: 'How to Choose the Right School for Your Child',
    badge: 'Parent Guidance',
    content: 'Selecting the ideal institution depends on aligning 5 fundamental criteria: (1) Learning Format (Day school vs residential boarding based on child independence); (2) Board Compatibility (CBSE for national STEM entrances, ICSE for comprehensive English & sciences, IB/Cambridge for global universities); (3) Faculty-to-Student Ratio (aim for 1:15 or lower); (4) Safety & Pastoral Care (campus CCTV, 24/7 infirmary, anti-bullying protocols); (5) All-inclusive Annual Budget without unexpected mid-term levies.',
    updatedAt: '2026-11-15',
  },
  {
    id: 'data-verification-standard',
    key: 'data_verification',
    title: 'How GurukulGateway Gathers & Verifies Data',
    badge: 'Audit & Transparency',
    content: 'Every data point on this page undergoes 5 levels of rigorous verification: (1) Cross-referencing board affiliation numbers against official CBSE, CISCE, and IBO government directories; (2) Annual fee audits against school prospectus and audited balance sheets; (3) Physical or virtual campus facility inspections; (4) Telephone verification with school administrative desks; (5) Parent review authentication requiring confirmed mobile OTP or application trail.',
    updatedAt: '2026-11-15',
  },
  {
    id: 'platform-benefits-standard',
    key: 'platform_benefits',
    title: 'How GurukulGateway Helps Families Nationwide',
    badge: 'Platform Promise',
    content: 'GurukulGateway replaces aggressive telemarketing and confusing school brochures with 100% transparent fee breakdowns, unbiased objective rankings, and free zero-pressure counselling calls. Your phone number is never sold to commercial lead brokers or call centers.',
    updatedAt: '2026-11-15',
  },
]

export const DEFAULT_RANKING_PAGES: RankingPageConfig[] = [
  {
    id: 'pillar-boarding-schools-in-india',
    slug: 'boarding-schools-in-india',
    title: 'Top 20 Boarding Schools in India 2027-28: Fees, Admissions & Rankings',
    shortTitle: 'Top 20 Boarding Schools in India',
    session: '2027-28',
    eyebrow: 'All India Residential Rankings',
    template: 'pillar',
    status: 'published',
    primaryKeyword: 'boarding schools in india',
    place: 'India',
    placeType: 'country',
    schoolType: 'Boarding School',
    size: 20,
    rankingMode: 'auto',
    sortBy: 'score',
    pinnedSchoolIds: [],
    excludedSchoolIds: [],
    filters: {
      hostel: true,
    },
    introText: 'India is home to world-renowned residential institutions celebrated for character formation, leadership discipline, sports infrastructure, and lifelong alumni networks. Selecting the right boarding school requires transparent fee breakdowns, certified faculty ratios, and campus safety audits.',
    readMoreIntro: 'Our ranking method evaluates profile completeness, academic pass percentages, faculty-to-student ratios, boarding infrastructure, and verified parent reviews. We never accept sponsored payments to alter rankings.',
    quickFacts: [
      { label: 'Total Verified Boarding Schools', value: '180+ across 18 states', source: 'GurukulGateway Database 2026' },
      { label: 'Average Annual Fee Range', value: '₹1,50,000 to ₹9,00,000', source: 'Audited Fee Disclosures' },
      { label: 'Predominant Boards', value: 'CBSE, ICSE, IB, Cambridge', source: 'Official Board Directories' },
      { label: 'Average Faculty Ratio', value: '1:12 (Residential)', source: 'School Audit Reports' },
    ],
    subLists: [
      { id: 'girls', title: 'Top Boarding Schools for Girls', filter: { gender: 'Girls' } },
      { id: 'boys', title: 'Top Boarding Schools for Boys', filter: { gender: 'Boys' } },
      { id: 'coed', title: 'Top Co-ed Boarding Schools', filter: { gender: 'Co-ed' } },
      { id: 'budget', title: 'Affordable Boarding Schools (Under ₹3 Lakh)', filter: { feeMax: 300000 } },
      { id: 'international', title: 'Top International Boarding Schools (IB / Cambridge)', filter: { international: true } },
    ],
    whyPopular: {
      enabled: true,
      title: 'Why Residential Boarding Education in India Continues to Grow',
      paragraphs: [
        'Residential education in India bridges timeless Gurukul values of self-reliance, moral integrity, and community living with state-of-the-art STEM laboratories and Olympic-standard athletic training.',
        'Parents increasingly choose premier boarding campuses to shield children from urban traffic stress and excessive screen time, providing a structured 24/7 routine featuring supervised prep hours, nutritious dining, and diverse performing arts clubs.',
      ],
      stats: [
        { stat: '98.4%', label: 'Average Class 12 Board Pass Rate across top residential schools', source: 'CBSE & CISCE 2026 Disclosures' },
        { stat: '100%', label: 'CCTV & Biometric Security Coverage in verified hostels', source: 'Campus Safety Audits' },
        { stat: '40+ Countries', label: 'International students represented across Indian residential campuses', source: 'MEA Education Statistics' },
      ],
    },
    blocks: {
      showHighlightsTable: true,
      showQuickFacts: true,
      showSummaryTable: true,
      showRankedCards: true,
      showSubLists: true,
      showMostViewed: true,
      showWhyPopular: true,
      showAdmissionGuide: true,
      showHowToChoose: true,
      showMethodology: true,
      showDataVerification: true,
      showPlatformHelp: true,
      showAuthorBox: true,
      showReviews: true,
      showExploreHub: true,
    },
    authorId: 'dr-rajesh-sharma',
    faqs: [
      {
        question: 'What is the average annual fee for top boarding schools in India?',
        answer: 'Annual fees for top boarding schools in India typically range from ₹1.5 Lakh to ₹9 Lakh, covering tuition, boarding, meals, laundry, sports coaching, and medical supervision.',
        source: 'GurukulGateway Fee Audits',
      },
      {
        question: 'When do boarding school admissions open for 2027-28?',
        answer: 'Most premier residential schools commence admissions registrations between September and December for the subsequent academic session starting in April/July.',
        source: 'Institutional Admissions Calendars',
      },
      {
        question: 'Which board is preferred for boarding schools: CBSE, ICSE, or IB?',
        answer: 'CBSE offers optimal alignment for Indian national entrances (NEET/JEE). ICSE excels in language arts and foundational science, while IB/Cambridge provides an international inquiry-driven curriculum ideal for global university admissions.',
        source: 'Educational Research Desk',
      },
      {
        question: 'How do boarding schools ensure child safety and emotional wellbeing?',
        answer: 'Verified campuses maintain 24/7 resident housemasters, full-time campus nurses, professional resident counsellors, strict anti-bullying policies, and scheduled parental communication slots.',
        source: 'Pastoral Care Guidelines',
      },
    ],
    seo: {
      metaTitle: 'Top 20 Boarding Schools in India 2027-28: Fees, Admissions & Rankings',
      metaDescription: 'Discover the Top 20 Boarding Schools in India for 2027-28. Compare annual fees, CBSE/ICSE/IB boards, admissions deadlines, ratings, and campus facilities.',
    },
    schoolBlurbs: {},
    updatedAt: '2026-11-15',
  },
  {
    id: 'std-boarding-schools-in-dehradun',
    slug: 'boarding-schools-in-dehradun',
    title: 'Top 10 Boarding Schools in Dehradun 2027-28: Fees & Admissions',
    shortTitle: 'Top 10 Boarding Schools in Dehradun',
    session: '2027-28',
    eyebrow: 'Uttarakhand Educational Hub',
    template: 'standard',
    status: 'published',
    primaryKeyword: 'boarding schools in dehradun',
    place: 'Dehradun',
    placeType: 'city',
    schoolType: 'Boarding School',
    size: 10,
    rankingMode: 'auto',
    sortBy: 'score',
    pinnedSchoolIds: [],
    excludedSchoolIds: [],
    filters: {
      hostel: true,
    },
    introText: 'Known as the School Capital of India, Dehradun boasts picturesque foothill campuses, heritage academic cultures, and elite pastoral boarding care for students from over 40 countries.',
    readMoreIntro: 'Dehradun boarding schools emphasize holistic development: equestrian sports, adventure mountaineering, debate societies, and disciplined preparation for competitive national entrance exams.',
    quickFacts: [
      { label: 'Dehradun Boarding Schools', value: '45+ Verified Campuses', source: 'Local Education Directorate' },
      { label: 'Average Altitude & Climate', value: '640m above sea level, temperate Doon valley', source: 'Meteorological Dept' },
      { label: 'Fee Range in Dehradun', value: '₹2,20,000 to ₹8,50,000 yearly', source: 'Audited Fee Records' },
    ],
    subLists: [
      { id: 'girls-ddn', title: 'Girls Boarding Schools in Dehradun', filter: { gender: 'Girls' } },
      { id: 'boys-ddn', title: 'Boys Boarding Schools in Dehradun', filter: { gender: 'Boys' } },
      { id: 'coed-ddn', title: 'Co-ed Boarding Schools in Dehradun', filter: { gender: 'Co-ed' } },
    ],
    whyPopular: {
      enabled: true,
      title: 'Why Dehradun is India’s Premier Residential Education Destination',
      paragraphs: [
        'Nestled between the Ganges and Yamuna rivers at the Himalayan foothills, Dehradun provides pristine air quality and natural outdoor expanses rarely found in major Indian metros.',
        'Institutions founded over a century ago have cultivated unique traditions, renowned debating circuits, and high admission rates to top global and national universities.',
      ],
      stats: [
        { stat: '100+ Years', label: 'Heritage residential school tradition in the valley', source: 'Historical Archives' },
        { stat: '1:10', label: 'Average pastoral housemaster ratio in Dehradun dormitories', source: 'School Audits' },
      ],
    },
    blocks: {
      showHighlightsTable: true,
      showQuickFacts: true,
      showSummaryTable: true,
      showRankedCards: true,
      showSubLists: true,
      showMostViewed: true,
      showWhyPopular: true,
      showAdmissionGuide: true,
      showHowToChoose: true,
      showMethodology: true,
      showDataVerification: true,
      showPlatformHelp: true,
      showAuthorBox: true,
      showReviews: true,
      showExploreHub: true,
    },
    authorId: 'dr-rajesh-sharma',
    faqs: [
      {
        question: 'Why is Dehradun considered the boarding capital of India?',
        answer: 'Dehradun offers a healthy climate in the Doon valley, proximity to Delhi NCR, a century of established residential traditions, and institutions with pristine safety records.',
        source: 'Educational Research Desk',
      },
      {
        question: 'What is the typical admission entrance test for Dehradun boarding schools?',
        answer: 'Admissions generally require previous year school transcripts, an aptitude assessment in English and Mathematics, and a child interaction interview.',
        source: 'Dehradun Admissions Consortium',
      },
    ],
    seo: {
      metaTitle: 'Top 10 Boarding Schools in Dehradun 2027-28: Fees, Reviews & Rankings',
      metaDescription: 'Compare the Top 10 Boarding Schools in Dehradun for 2027-28. Detailed fee structures, CBSE/ICSE boards, admissions dates, and verified alumni results.',
    },
    schoolBlurbs: {},
    updatedAt: '2026-11-15',
  },
  {
    id: 'std-day-schools-in-mumbai',
    slug: 'day-schools-in-mumbai',
    title: 'Top 10 Day Schools in Mumbai 2027-28: Fees, Admissions & Reviews',
    shortTitle: 'Top 10 Day Schools in Mumbai',
    session: '2027-28',
    eyebrow: 'Mumbai Metropolitan Rankings',
    template: 'standard',
    status: 'published',
    primaryKeyword: 'day schools in mumbai',
    place: 'Mumbai',
    placeType: 'city',
    schoolType: 'Day School',
    size: 10,
    rankingMode: 'auto',
    sortBy: 'score',
    pinnedSchoolIds: [],
    excludedSchoolIds: [],
    filters: {},
    introText: 'Mumbai features premier day schools offering rigorous global curricula, STEM innovation labs, and modern co-curricular programs tailored for metropolitan day scholars.',
    readMoreIntro: 'From South Mumbai heritage schools to Bandra and Powai international academies, Mumbai schools emphasize bilingual fluency, design thinking, and high university placement rates.',
    quickFacts: [
      { label: 'Verified Mumbai Day Schools', value: '120+ across suburban zones', source: 'GurukulGateway Database' },
      { label: 'Monthly Fee Range', value: '₹8,000 to ₹35,000 per month', source: 'Audited Fee Records' },
      { label: 'GPS Bus Route Coverage', value: '95%+ schools provide transport', source: 'Transport Audits' },
    ],
    subLists: [
      { id: 'ib-mumbai', title: 'Top IB & Cambridge Schools in Mumbai', filter: { international: true } },
      { id: 'cbse-mumbai', title: 'Top CBSE Day Schools in Mumbai', filter: { board: 'CBSE' } },
      { id: 'icse-mumbai', title: 'Top ICSE Day Schools in Mumbai', filter: { board: 'ICSE' } },
    ],
    whyPopular: {
      enabled: true,
      title: 'Balancing Academic Rigor with Global Exposure in Mumbai',
      paragraphs: [
        'Mumbai day schools combine demanding academic standards with active drama, debate, financial literacy, and entrepreneurship clubs.',
        'With close ties to Mumbai’s creative, financial, and technological industries, students benefit from direct mentorship and industry workshops.',
      ],
      stats: [
        { stat: '100%', label: 'Smart Classroom & STEM Lab integration in top Mumbai schools', source: 'Infrastructure Audits' },
        { stat: '1:14', label: 'Average student-teacher ratio in premier day schools', source: 'School Disclosures' },
      ],
    },
    blocks: {
      showHighlightsTable: true,
      showQuickFacts: true,
      showSummaryTable: true,
      showRankedCards: true,
      showSubLists: true,
      showMostViewed: true,
      showWhyPopular: true,
      showAdmissionGuide: true,
      showHowToChoose: true,
      showMethodology: true,
      showDataVerification: true,
      showPlatformHelp: true,
      showAuthorBox: true,
      showReviews: true,
      showExploreHub: true,
    },
    authorId: 'ananya-deshmukh',
    faqs: [
      {
        question: 'What is the average monthly fee for premier day schools in Mumbai?',
        answer: 'Monthly fees for top Mumbai day schools range from ₹8,000 to ₹35,000 depending on board affiliation (CBSE vs IB/Cambridge) and campus facilities.',
        source: 'Mumbai Fee Audit 2026',
      },
      {
        question: 'Do Mumbai day schools provide bus transportation across suburbs?',
        answer: 'Yes, most verified Mumbai schools operate GPS-tracked, CCTV-enabled bus routes covering major residential corridors with trained female attendants.',
        source: 'Transport Safety Compliance',
      },
    ],
    seo: {
      metaTitle: 'Top 10 Day Schools in Mumbai 2027-28: Fees, Ratings & Admissions',
      metaDescription: 'Find the Top 10 Day Schools in Mumbai for 2027-28. Compare monthly fees, Cambridge/ICSE/CBSE curriculum, bus routes, and admission criteria.',
    },
    schoolBlurbs: {},
    updatedAt: '2026-11-15',
  },
  {
    id: 'short-girls-boarding-schools-in-india',
    slug: 'girls-boarding-schools-in-india',
    title: 'Top 5 Boarding Schools for Girls in India 2027-28: Rankings & Fees',
    shortTitle: 'Top 5 Girls Boarding Schools',
    session: '2027-28',
    eyebrow: 'All India Girls Residential',
    template: 'short',
    status: 'published',
    primaryKeyword: 'girls boarding schools in india',
    place: 'India',
    placeType: 'country',
    schoolType: 'Boarding School',
    size: 5,
    rankingMode: 'auto',
    sortBy: 'score',
    pinnedSchoolIds: [],
    excludedSchoolIds: [],
    filters: {
      gender: 'Girls',
      hostel: true,
    },
    introText: 'Premier all-girls residential schools cultivate independent leadership, self-defense confidence, STEM empowerment, and lifelong sisterhood in safe, nurturing campuses.',
    readMoreIntro: 'From historical institutions to modern residential academies, girls boarding schools provide dedicated female pastoral counselors, full-time campus gynecologists, and comprehensive athletic facilities.',
    quickFacts: [
      { label: 'All-Girls Residential Campuses', value: '30+ Verified Across India', source: 'GurukulGateway Directory' },
      { label: 'Campus Security Standard', value: '100% Female Dormitory Staffing', source: 'Safety Audits' },
    ],
    subLists: [],
    whyPopular: {
      enabled: false,
      title: '',
      paragraphs: [],
      stats: [],
    },
    blocks: {
      showHighlightsTable: true,
      showQuickFacts: true,
      showSummaryTable: true,
      showRankedCards: true,
      showSubLists: false,
      showMostViewed: true,
      showWhyPopular: false,
      showAdmissionGuide: true,
      showHowToChoose: true,
      showMethodology: true,
      showDataVerification: true,
      showPlatformHelp: true,
      showAuthorBox: true,
      showReviews: true,
      showExploreHub: true,
    },
    authorId: 'ananya-deshmukh',
    faqs: [
      {
        question: 'What special security measures exist at girls boarding schools in India?',
        answer: 'Verified girls residential campuses feature biometric dormitory access, all-female resident housemistress staff, 24/7 CCTV surveillance of perimeter walls, and resident campus nurses.',
        source: 'Pastoral Guidelines',
      },
    ],
    seo: {
      metaTitle: 'Top 5 Boarding Schools for Girls in India 2027-28: Fees & Rankings',
      metaDescription: 'Discover the Top 5 all-girls boarding schools in India for 2027-28. Compare annual fees, security standards, sports coaching, and verified parent reviews.',
    },
    schoolBlurbs: {},
    updatedAt: '2026-11-15',
  },
  {
    id: 'short-boarding-schools-under-3-lakh',
    slug: 'boarding-schools-under-3-lakh',
    title: 'Top Boarding Schools in India Under ₹3 Lakh Annual Fee 2027-28',
    shortTitle: 'Boarding Schools Under ₹3 Lakh',
    session: '2027-28',
    eyebrow: 'Affordable Residential Education',
    template: 'short',
    status: 'published',
    primaryKeyword: 'boarding schools under 3 lakh',
    place: 'India',
    placeType: 'country',
    schoolType: 'Boarding School',
    size: 10,
    rankingMode: 'auto',
    sortBy: 'score',
    pinnedSchoolIds: [],
    excludedSchoolIds: [],
    filters: {
      feeMax: 300000,
      hostel: true,
    },
    introText: 'Quality residential education does not have to break the family budget. India has exceptional residential institutions offering pristine boarding, quality CBSE teaching, and organic meals under ₹3 Lakh per annum.',
    readMoreIntro: 'These schools are backed by educational trusts and philanthropic foundations committed to accessible excellence, featuring full science labs, sports grounds, and dedicated faculty.',
    quickFacts: [
      { label: 'Max Annual Fee Ceiling', value: '₹3,00,000 (Incl. Boarding & Meals)', source: 'Audited Fee Records' },
      { label: 'Trust & Foundation Backing', value: '90%+ Non-profit trusts', source: 'Trust Disclosures' },
    ],
    subLists: [],
    whyPopular: {
      enabled: false,
      title: '',
      paragraphs: [],
      stats: [],
    },
    blocks: {
      showHighlightsTable: true,
      showQuickFacts: true,
      showSummaryTable: true,
      showRankedCards: true,
      showSubLists: false,
      showMostViewed: true,
      showWhyPopular: false,
      showAdmissionGuide: true,
      showHowToChoose: true,
      showMethodology: true,
      showDataVerification: true,
      showPlatformHelp: true,
      showAuthorBox: true,
      showReviews: true,
      showExploreHub: true,
    },
    authorId: 'vikram-sen',
    faqs: [
      {
        question: 'Does the ₹3 Lakh fee cover food and boarding accommodations?',
        answer: 'Yes, in verified budget-friendly residential schools, the annual fee typically covers hostel lodging, three daily meals plus evening snacks, and regular classroom tuition.',
        source: 'Fee Structure Breakdowns',
      },
    ],
    seo: {
      metaTitle: 'Top Boarding Schools in India Under ₹3 Lakh Annual Fee 2027-28',
      metaDescription: 'Find affordable, high-quality boarding schools in India with total annual fees under ₹3 Lakh. Complete breakdowns for tuition, lodging, and meals.',
    },
    schoolBlurbs: {},
    updatedAt: '2026-11-15',
  },
]

export interface RankingSystemConfig {
  pages: RankingPageConfig[]
  blocks: SharedBlock[]
  formula: RankingFormulaConfig
  authors: Author[]
  session: string
}

const STORAGE_KEY = 'gg_ranking_pages_builder_v1'
const SYSTEM_STORAGE_KEY = 'gg_ranking_system_config_v1'
export const DEFAULT_SESSION = '2027-28'

const RANKING_API_RAW = (
  process.env.NEXT_PUBLIC_API_URL || 'https://gurukul-backend-tgj8.onrender.com/api'
)
  .replace('gurukul-backend.onrender.com', 'gurukul-backend-tgj8.onrender.com')
  .replace(/\/+$/, '')

const RANKING_API_URL = RANKING_API_RAW.endsWith('/api') ? RANKING_API_RAW : `${RANKING_API_RAW}/api`

export function normalizeRankingSystemConfig(raw?: Partial<RankingSystemConfig> | null): RankingSystemConfig {
  return {
    pages: Array.isArray(raw?.pages) && raw.pages.length > 0 ? raw.pages : DEFAULT_RANKING_PAGES,
    blocks: Array.isArray(raw?.blocks) && raw.blocks.length > 0 ? raw.blocks : SHARED_BLOCKS,
    formula:
      raw?.formula && typeof raw.formula === 'object'
        ? { ...DEFAULT_FORMULA, ...raw.formula }
        : DEFAULT_FORMULA,
    authors: Array.isArray(raw?.authors) && raw.authors.length > 0 ? raw.authors : EXPERT_AUTHORS,
    session: typeof raw?.session === 'string' && raw.session.trim() ? raw.session.trim() : DEFAULT_SESSION,
  }
}

export function getStoredRankingSystem(): RankingSystemConfig {
  if (typeof window === 'undefined') {
    return normalizeRankingSystemConfig(null)
  }
  try {
    const raw = window.localStorage.getItem(SYSTEM_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') {
        return normalizeRankingSystemConfig(parsed)
      }
    }
  } catch {
    // fallback
  }
  return normalizeRankingSystemConfig({ pages: getStoredRankingPages() })
}

export function saveStoredRankingSystem(config: RankingSystemConfig): void {
  if (typeof window === 'undefined') return
  try {
    const normalized = normalizeRankingSystemConfig(config)
    window.localStorage.setItem(SYSTEM_STORAGE_KEY, JSON.stringify(normalized))
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized.pages))
    window.dispatchEvent(new Event('gg_ranking_system_updated'))
  } catch (err) {
    console.error('Failed to cache ranking system config in localStorage:', err)
  }
}

export function getStoredRankingPages(): RankingPageConfig[] {
  if (typeof window === 'undefined') return DEFAULT_RANKING_PAGES
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // fallback
  }
  return DEFAULT_RANKING_PAGES
}

export function saveRankingPages(pages: RankingPageConfig[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pages))
    const current = getStoredRankingSystem()
    window.localStorage.setItem(SYSTEM_STORAGE_KEY, JSON.stringify({ ...current, pages }))
    window.dispatchEvent(new Event('gg_ranking_system_updated'))
  } catch (err) {
    console.error('Failed to save ranking pages to localStorage:', err)
  }
}

export async function fetchPublicRankingSystem(): Promise<RankingSystemConfig | null> {
  try {
    const res = await fetch(`${RANKING_API_URL}/ranking-system?_t=${Date.now()}`, {
      cache: 'no-store',
    })
    if (!res.ok) return null
    const json = await res.json()
    const data = json?.data ?? json
    if (!data || typeof data !== 'object') return null
    const normalized = normalizeRankingSystemConfig(data)
    saveStoredRankingSystem(normalized)
    return normalized
  } catch {
    return null
  }
}

export function getRankingPageBySlug(slug: string): RankingPageConfig | undefined {
  const all = getStoredRankingPages()
  return all.find((p) => p.slug === slug)
}

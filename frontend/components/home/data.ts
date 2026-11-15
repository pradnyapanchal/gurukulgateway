import type {
  Article, ParentStory, FaqItem, NavItemData, NavLink, PressItem, SchoolType,
  SchoolTypeFilter, TypeFilter, VideoItem,
} from './types'

export const CITIES = ['Mumbai', 'Thane', 'Pune', 'Delhi', 'Bengaluru', 'Hyderabad', 'Chennai'] as const
export type City = (typeof CITIES)[number]

/** School types in the search drop-down. The locations for each type come from the database (see live.ts). */
export const SCHOOL_TYPES: readonly SchoolType[] = ['Boarding School', 'Day School', 'Play School']

export const JUMP: readonly (readonly [label: string, id: string])[] = [
  // Same order as the sections on the page, top to bottom.
  ['Search', 'search'], ['Categories', 'categories'], ['Boards', 'boards'],
  ['Featured', 'featured'], ['Recommended', 'recommended'], ['Why us', 'why-us'],
  ['Budget', 'budget'], ['Rankings', 'rankings'], ['Counselling', 'counselling'],
  ['News & Blogs', 'news'], ['FAQ', 'faq'],
]

export const NAV: readonly NavItemData[] = [
  { label: 'Home', href: '/home' },
  {
    label: 'About Us',
    href: '/about',
    menu: [
      { label: 'Our Story', href: '/about', description: 'Who we are and our mission' },
      { label: 'How We Verify', href: '/about/verification', description: '5-step institutional audit' },
      { label: 'How Rankings Work', href: '/about/rankings', description: 'Transparent rubric' },
      { label: 'Top 20 Rankings', href: '/top-schools', description: 'Curated school lists' },
    ],
  },
  { label: 'Compare Schools', href: '/compare' },
  {
    label: 'Admissions Guide',
    href: '/admissions',
    menu: [
      { label: 'Process', href: '/admissions/process', description: 'Step-by-step roadmap' },
      { label: 'Documents', href: '/admissions/documents', description: 'Required checklist' },
      { label: 'Dates & Deadlines', href: '/admissions/dates', description: 'Session 2027-28' },
      { label: 'Scholarships', href: '/admissions/scholarships', description: 'Grants & fee relief' },
    ],
  },
  {
    label: 'Resources',
    href: '/news',
    menu: [
      { label: 'Education News', href: '/news', description: 'Latest news & updates' },
      { label: 'Parenting Blogs', href: '/blogs', description: 'Guides & insights' },
      { label: 'Campus Videos', href: '/videos', description: 'Walkthroughs & tours' },
      { label: 'Parent Stories', href: '/stories', description: 'Verified experiences' },
      { label: 'Press Coverage', href: '/press', description: 'Media reports & features' },
      { label: 'FAQs', href: '/faq', description: 'Quick answers' },
    ],
  },
  {
    label: 'For Schools',
    href: '/school/register',
    menu: [
      { label: 'List Your School', href: '/school/register', description: 'Claim or register your campus' },
      { label: 'Owner Sign In', href: '/owner/login', description: 'Access leads & school portal' },
    ],
  },
]

export const TYPE_FILTERS: readonly TypeFilter[] = ['Boarding School', 'Day School', 'Play School']

export const ALL_TYPE_FILTERS: readonly SchoolTypeFilter[] = ['Boarding School', 'Day School', 'Play School']

// Photos go in /public/videos/. Set `youtubeId` (11 chars) so a tile plays on the page.
export const VIDEOS: readonly VideoItem[] = [
  // Boarding Schools
  { name: 'Delhi Public School', place: 'Yamuna Nagar, Haryana', big: true, image: '/videos/dps-yamuna-nagar.jpg', fallbackColor: '#c9b79a', schoolType: 'Boarding School', views: 42300, isPopular: true },
  { name: 'Mayo College', place: 'Ajmer, Rajasthan', mark: 'MC', schoolType: 'Boarding School', views: 38900, isPopular: true },
  { name: 'GD Goenka International School', place: 'Rohtak, Haryana', image: '/videos/gd-goenka-rohtak.jpg', fallbackColor: '#b8b0a8', schoolType: 'Boarding School', views: 24500 },
  { name: 'Aspireon International Finishing...', place: 'Lonavala, Maharashtra', image: '/videos/aspireon.jpg', fallbackColor: '#e6dfcf', schoolType: 'Boarding School', views: 18200 },
  { name: 'Delhi Public School, Durgapur', place: 'Durgapur, West Bengal', mark: 'DP', schoolType: 'Boarding School', views: 15600 },

  // Day Schools
  { name: 'The Shri Ram School', place: 'Gurugram, Haryana', big: true, mark: 'TS', fallbackColor: '#1d3fb0', schoolType: 'Day School', views: 51200, isPopular: true },
  { name: 'Bombay Scottish School', place: 'Mahim, Mumbai', mark: 'BS', fallbackColor: '#0f766e', schoolType: 'Day School', views: 36400, isPopular: true },
  { name: 'National Public School', place: 'Indiranagar, Bengaluru', mark: 'NPS', fallbackColor: '#9b2c45', schoolType: 'Day School', views: 29800 },
  { name: "The Mother's International School", place: 'New Delhi', mark: 'MIS', fallbackColor: '#b8943f', schoolType: 'Day School', views: 21500 },

  // Play Schools
  { name: 'Kangaroo Kids Early Learning', place: 'Bandra, Mumbai', big: true, mark: 'KK', fallbackColor: '#d9780b', schoolType: 'Play School', views: 34100, isPopular: true },
  { name: 'EuroKids Pre-School', place: 'Whitefield, Bengaluru', mark: 'EK', fallbackColor: '#6d3fc7', schoolType: 'Play School', views: 27800, isPopular: true },
  { name: 'Podar Jumbo Kids', place: 'Kothrud, Pune', mark: 'PJK', fallbackColor: '#2f45c9', schoolType: 'Play School', views: 19400 },
]

// Parent stories.
export const PARENT_STORIES: readonly ParentStory[] = [
  { id: 1, parentName: 'Col. Vikram Rathore', city: 'Pune', school: 'Bishop Cotton School', quote: 'Finding a disciplined and caring residential campus for our son seemed daunting until we compared fees and verified facts on GurukulGateway.', duration: '2:15', from: '#3b5bdb', to: '#1c2f7a', schoolType: 'Boarding School', rating: 5 },
  { id: 2, parentName: 'Priya & Rahul Sharma', city: 'Bengaluru', school: 'National Public School', quote: 'We compared CBSE curriculum and student-teacher ratios across 8 day schools in Bengaluru within minutes. Truly transparent!', duration: '1:48', from: '#0f766e', to: '#134e4a', schoolType: 'Day School', rating: 5 },
  { id: 3, parentName: 'Dr. Ananya Sen', city: 'Kolkata', school: 'Kangaroo Kids Pre-School', quote: 'The interactive campus virtual tours and verified reviews helped us pick the safest, most nurturing early-learning center for our daughter.', duration: '2:04', from: '#9b2c45', to: '#4a1226', schoolType: 'Play School', rating: 5 },
  { id: 4, parentName: 'Sanjay Deshmukh', city: 'Mumbai', school: 'Cathedral & John Connon', quote: 'Counselor guidance made admissions smooth and clear. We knew exact document deadlines weeks in advance.', duration: '2:40', from: '#6d3fc7', to: '#31107d', schoolType: 'Day School', rating: 5 },
]

export const PRESS: readonly PressItem[] = [
  { tag: 'Education & Society', outlet: 'The New York Times', text: 'How Indian families weigh boarding, competitive admissions and parental expectations.', url: 'https://www.nytimes.com' },
  { tag: 'Features & Analysis', outlet: 'The Guardian', text: 'Long-form features on school culture, student wellbeing and the legacy of colonial-era boarding institutions.', url: 'https://www.theguardian.com' },
  { tag: 'Opinion', outlet: 'The Spectator', text: 'Commentary on the boarding model, from tradition and discipline to cost and who gets access.', url: 'https://www.spectator.co.uk' },
  { tag: 'Schools Coverage', outlet: 'The Daily Telegraph', text: 'Covers international boarding and how Indian schools compare with schools abroad.', url: 'https://www.telegraph.co.uk' },
]

// Category cards. Change the text, counts and colours here; the pictures are in CategoryArt.tsx.
export const CATEGORY_CARDS = [
  {
    art: 'boarding', type: 'Boarding School', title: 'Boarding School', description: 'Hostel life, 24×7 care, residential campuses', cta: 'Browse boarding schools',
    skyTop: '#f1ecfd', skyBottom: '#ddd3f8', accent: '#6d3fc7', tint: '#ebe4fb',
  },
  {
    art: 'day', type: 'Day School', title: 'Day School', description: 'Nursery to Class 12, close to home', cta: 'Browse day schools',
    skyTop: '#eaefff', skyBottom: '#dbe3fb', accent: '#2f45c9', tint: '#e1e7fb',
  },
  {
    art: 'play', type: 'Play School', title: 'Play School', description: 'Playgroup, nursery and KG for early learners', cta: 'Browse play schools',
    skyTop: '#fff4de', skyBottom: '#fde4b4', accent: '#d9780b', tint: '#fde8c4',
  },
] as const

export const ADMISSION_STEPS: readonly (readonly [title: string, text: string])[] = [
  ['Shortlist', 'Use search and compare to pick schools that fit.'],
  ['Apply', 'Fill the school application form with required documents.'],
  ['Interact', 'Attend the interaction or entrance assessment.'],
  ['Confirm', 'Receive the offer and pay fees to confirm the seat.'],
]

// ---- Counselling form ----
export const CLASS_OPTIONS = [
  'Nursery', 'LKG', 'UKG',
  ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`),
] as const

// ---- News & blogs. Photos go in /public/blog/. ----
export const ARTICLES: readonly Article[] = [
  { id: 1, tag: 'Admissions', tone: 'blue', title: 'School admissions 2027–28: what changes this year', excerpt: 'Key dates, age cut-offs and documents parents should keep ready.', href: '/news', image: '/blog/admissions-2027.jpg', fallbackColor: '#b08a3e', schoolType: 'Boarding School', isPopular: true, views: 24900 },
  { id: 2, tag: 'Guides', tone: 'green', title: 'How to read a school fee structure', excerpt: 'Break down tuition, development and transport charges.', href: '/news', image: '/blog/fee-structure.jpg', fallbackColor: '#e9e2d0', schoolType: 'Day School', isPopular: true, views: 18400 },
  { id: 3, tag: 'Guides', tone: 'green', title: 'CBSE vs ICSE vs IB: choosing a board', excerpt: 'A plain-language comparison for primary and secondary years.', href: '/news', image: '/schools/svis.jpg', fallbackColor: '#6f7f8f', schoolType: 'Boarding School', views: 15300 },
  { id: 4, tag: 'Early Childhood', tone: 'blue', title: 'Choosing the right play school & nursery environment', excerpt: 'Safety standards, learning through play, and emotional readiness.', href: '/news', fallbackColor: '#d9780b', schoolType: 'Play School', isPopular: true, views: 12100 },
  { id: 5, tag: 'Day Schools', tone: 'green', title: 'Top 10 criteria parents look for in local day schools', excerpt: 'Commute times, extracurricular balance, and teacher retention.', href: '/news', fallbackColor: '#0f766e', schoolType: 'Day School', views: 9800 },
]

// ---- FAQ ----
export const FAQS: readonly FaqItem[] = [
  { question: 'What are typical annual fees for boarding schools?', answer: 'Boarding fees vary widely by school, board and facilities. Use the yearly fee bands in the budget filters to compare schools side by side.' },
  { question: 'How can parents apply through GuruKulGateway?', answer: 'Shortlist schools, send an enquiry from the school card, and a counsellor will guide you through forms, documents and deadlines.' },
  { question: 'Does the platform help with shortlisting?', answer: 'Yes. Filter by city, board, school type, gender and fees, compare options, and talk to a free counsellor for a personalised shortlist.' },
  { question: 'Are school details verified?', answer: 'Profiles on the platform are checked before they go live. Always confirm fees and dates directly with the school before applying.' },
]

// ---- Footer ----
export const CONTACT = {
  address: ['Level 4, Gateway Towers, Shivaji Nagar, Pune – 411005', 'Maharashtra, India'],
  email: 'support@gurukulgateway.com',
  phone: '+91 8828912891',
} as const

const PARTNER_MAIL = 'mailto:partner@gurukulgateway.com'

export const FOOTER_COLUMNS: readonly { title: string; links: readonly NavLink[] }[] = [
  {
    title: 'Explore schools',
    links: [
      { label: 'Top 20 Rankings', href: '/top-schools' },
      { label: 'Day schools', href: '/schools-in/india/day' },
      { label: 'Boarding schools', href: '/schools-in/india/boarding' },
      { label: 'Compare schools', href: '/compare' },
      { label: 'How Rankings Work', href: '/about/rankings' },
    ],
  },
  {
    title: 'For parents',
    links: [
      { label: 'Admission guide', href: '/admissions/process' },
      { label: 'Important dates', href: '/admissions/dates' },
      { label: 'Scholarships', href: '/admissions/scholarships' },
      { label: 'News and blogs', href: '/news' },
      { label: 'FAQs', href: '/faq' },
    ],
  },
  {
    title: 'For schools',
    links: [
      { label: 'List your school', href: '/list-your-school' },
      { label: 'Claim your profile', href: `${PARTNER_MAIL}?subject=Claim%20my%20profile` },
      { label: 'Manage enquiries', href: `${PARTNER_MAIL}?subject=Manage%20enquiries` },
      { label: 'Advertise', href: `${PARTNER_MAIL}?subject=Advertise` },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About us', href: '/about' },
      { label: 'How rankings work', href: '/rankings' },
      { label: 'Careers', href: '/about' },
      { label: 'Contact us', href: '/counselling' },
    ],
  },
]

export const SOCIALS = [
  { key: 'facebook', label: 'Facebook', href: 'https://www.facebook.com' },
  { key: 'instagram', label: 'Instagram', href: 'https://www.instagram.com' },
  { key: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com' },
  { key: 'youtube', label: 'YouTube', href: 'https://www.youtube.com' },
  { key: 'x', label: 'X', href: 'https://x.com' },
] as const
export type SocialKey = (typeof SOCIALS)[number]['key']

export const POPULAR_CITIES = [
  'Mumbai', 'Delhi', 'Bengaluru', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad',
  'Jaipur', 'Lucknow', 'Chandigarh', 'Indore', 'Nagpur', 'Thane', 'Navi Mumbai', 'Gurugram',
] as const

/** Shown after "View all cities" is clicked. */
export const MORE_CITIES = [
  'Noida', 'Ghaziabad', 'Faridabad', 'Bhopal', 'Visakhapatnam', 'Kochi', 'Coimbatore', 'Thiruvananthapuram',
  'Mysuru', 'Mangaluru', 'Vadodara', 'Surat', 'Rajkot', 'Nashik', 'Aurangabad', 'Dehradun',
  'Patna', 'Ranchi', 'Bhubaneswar', 'Guwahati', 'Amritsar', 'Ludhiana', 'Kanpur', 'Varanasi',
  'Agra', 'Jodhpur', 'Udaipur', 'Mohali', 'Panchkula', 'Vijayawada', 'Madurai', 'Goa',
] as const

export const CITY_TABS = [
  { key: 'day', label: 'Day Schools', heading: 'Day schools in popular cities', sub: 'Compare day schools close to home in top cities.', color: '#2f63e8' },
  { key: 'play', label: 'Play Schools', heading: 'Play schools in popular cities', sub: 'Find play schools near you in top cities.', color: '#3b82f6' },
  { key: 'boarding', label: 'Boarding Schools', heading: 'Boarding schools in popular cities', sub: 'Explore boarding schools across top cities.', color: '#9b2c45' },
] as const
export type CityTabKey = (typeof CITY_TABS)[number]['key']

export const SEARCH_TABS = [
  { board: 'CBSE', label: 'Popular CBSE School Searches', color: '#1d4ed8' },
  { board: 'ICSE', label: 'Popular ICSE School Searches', color: '#1f9d7a' },
  { board: 'IGCSE', label: 'Popular IGCSE School Searches', color: '#7048c8' },
  { board: 'IB', label: 'Popular IB School Searches', color: '#e0a93a' },
] as const
export type SearchBoard = (typeof SEARCH_TABS)[number]['board']

const SEARCH_CITIES = ['Mumbai', 'Pune', 'Delhi', 'Bengaluru', 'Hyderabad', 'Chennai'] as const

export function popularSearches(board: SearchBoard): string[] {
  return [
    ...SEARCH_CITIES.map((c) => `${board} Schools in ${c}`),
    `Affordable ${board} Schools`,
    `${board} Boarding Schools`,
  ]
}

const MORE_SEARCH_CITIES = ['Kolkata', 'Ahmedabad', 'Jaipur', 'Lucknow', 'Chandigarh', 'Indore', 'Nagpur', 'Gurugram', 'Noida', 'Navi Mumbai', 'Thane', 'Kochi'] as const

/** Shown after "View all searches" is clicked. */
export function moreSearches(board: SearchBoard): string[] {
  return [
    ...MORE_SEARCH_CITIES.map((c) => `${board} Schools in ${c}`),
    `${board} Day Schools`,
    `${board} Co-ed Schools`,
    `${board} Girls Schools`,
    `${board} Boys Schools`,
    `Top ${board} Schools`,
    `Low Fee ${board} Schools`,
    `${board} Schools with Hostel`,
    `${board} Play Schools`,
  ]
}

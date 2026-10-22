import type { Article } from './types'

export interface CityInfo {
  readonly name: string
  readonly state: string
  /** Three-letter badge code, like an airport code. */
  readonly code: string
  /** Badge gradient colours. */
  readonly from: string
  readonly to: string
}

export const POPULAR_CITY_LIST: readonly CityInfo[] = [
  { name: 'Mumbai', state: 'Maharashtra', code: 'MUM', from: '#1d4ed8', to: '#0b1f4d' },
  { name: 'Delhi', state: 'Delhi NCR', code: 'DEL', from: '#c2410c', to: '#7c2d12' },
  { name: 'Bengaluru', state: 'Karnataka', code: 'BLR', from: '#0f766e', to: '#134e4a' },
  { name: 'Hyderabad', state: 'Telangana', code: 'HYD', from: '#7e22ce', to: '#4c1d95' },
  { name: 'Chennai', state: 'Tamil Nadu', code: 'CHE', from: '#0369a1', to: '#0c4a6e' },
  { name: 'Kolkata', state: 'West Bengal', code: 'KOL', from: '#be123c', to: '#881337' },
  { name: 'Pune', state: 'Maharashtra', code: 'PNQ', from: '#4d7c0f', to: '#365314' },
  { name: 'Ahmedabad', state: 'Gujarat', code: 'AMD', from: '#b45309', to: '#78350f' },
  { name: 'Jaipur', state: 'Rajasthan', code: 'JAI', from: '#db2777', to: '#9d174d' },
  { name: 'Lucknow', state: 'Uttar Pradesh', code: 'LKO', from: '#0e7490', to: '#164e63' },
  { name: 'Chandigarh', state: 'Chandigarh', code: 'CHD', from: '#4338ca', to: '#312e81' },
  { name: 'Gurugram', state: 'Haryana', code: 'GGN', from: '#475569', to: '#1e293b' },
]

export const OTHER_CITY_LIST: readonly { readonly name: string; readonly state: string }[] = [
  { name: 'Thane', state: 'Maharashtra' }, { name: 'Navi Mumbai', state: 'Maharashtra' },
  { name: 'Nashik', state: 'Maharashtra' }, { name: 'Nagpur', state: 'Maharashtra' },
  { name: 'Noida', state: 'Uttar Pradesh' }, { name: 'Ghaziabad', state: 'Uttar Pradesh' },
  { name: 'Kanpur', state: 'Uttar Pradesh' }, { name: 'Varanasi', state: 'Uttar Pradesh' },
  { name: 'Indore', state: 'Madhya Pradesh' }, { name: 'Bhopal', state: 'Madhya Pradesh' },
  { name: 'Surat', state: 'Gujarat' }, { name: 'Vadodara', state: 'Gujarat' },
  { name: 'Kochi', state: 'Kerala' }, { name: 'Thiruvananthapuram', state: 'Kerala' },
  { name: 'Coimbatore', state: 'Tamil Nadu' }, { name: 'Madurai', state: 'Tamil Nadu' },
  { name: 'Mysuru', state: 'Karnataka' }, { name: 'Visakhapatnam', state: 'Andhra Pradesh' },
  { name: 'Patna', state: 'Bihar' }, { name: 'Bhubaneswar', state: 'Odisha' },
  { name: 'Guwahati', state: 'Assam' }, { name: 'Dehradun', state: 'Uttarakhand' },
  { name: 'Amritsar', state: 'Punjab' }, { name: 'Ludhiana', state: 'Punjab' },
  { name: 'Faridabad', state: 'Haryana' }, { name: 'Jodhpur', state: 'Rajasthan' },
  { name: 'Udaipur', state: 'Rajasthan' }, { name: 'Ranchi', state: 'Jharkhand' },
]

export const ALL_CITY_NAMES: readonly string[] = [
  ...POPULAR_CITY_LIST.map((c) => c.name),
  ...OTHER_CITY_LIST.map((c) => c.name),
]

/** Sample local stories for a city. Replace with real content from your CMS. */
export function cityArticles(city: string): Article[] {
  return [
    {
      id: `${city}-admissions`, tag: 'Admissions', tone: 'blue', city,
      title: `${city} school admissions: dates, forms and cut-offs`,
      excerpt: `What parents in ${city} should keep ready before applications open.`,
      href: '/news', image: '/blog/admissions-2027.jpg', fallbackColor: '#1d3a8a',
    },
    {
      id: `${city}-fees`, tag: 'Fees', tone: 'green', city,
      title: `What schools in ${city} charge: a fee guide`,
      excerpt: `Typical tuition and annual charges across day and boarding options near ${city}.`,
      href: '/news', image: '/blog/fee-structure.jpg', fallbackColor: '#0f5c57',
    },
  ]
}

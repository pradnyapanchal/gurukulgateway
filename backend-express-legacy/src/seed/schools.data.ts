/**
 * Seed data collected from ezyschooling.com listing pages:
 *   - /admissions/school-admission-in-boarding-schools  (fees are per YEAR)
 *   - /admissions/school-admission-in-delhi             (fees are per MONTH -> x12)
 *   - /admissions/school-admission-in-pune-dist         (fees are per MONTH -> x12)
 * Cards that were cut off on those pages (St. Andrews Scots, The Universal School, Podar Wagholi) are not included.
 *
 * To add a school: add one row to the right list. To edit: change the row and run `npm run seed`
 * (seeding updates by slug, it never creates duplicates).
 *
 * `rating` is the raw number shown on the site: the first decimal is the star rating and the digits after
 * it are the number of reviews (4.772 -> 4.7 stars, 72 reviews). See parseRating() in seed.ts.
 * `fee` is [min, max] in rupees for the period named in each list. [0, 0] = not disclosed.
 */
export type Row = {
  name: string
  area: string
  city: string
  state: string
  boards: string[]
  classes: string
  rating: number | null
  fee: [min: number, max: number]
  url: string
  gender?: 'Co-ed' | 'Boys' | 'Girls'
}

const S = 'https://ezyschooling.com/school/'

// ---------- Delhi (monthly fees) ----------
const D = (name: string, area: string, boards: string[], classes: string, rating: number | null, fee: [number, number], slug: string, gender?: Row['gender']): Row =>
  ({ name, area, city: 'Delhi', state: 'Delhi', boards, classes, rating, fee, url: S + slug, gender })

export const DELHI_DAY: Row[] = [
  D('Sri Venkateshwar International School', 'Dwarka', ['CBSE'], 'Nursery - 12', 4.04, [6960, 8740], 'sri-venkateshwar-international-school-sector-18-dwarka-delhi'),
  D('Vandana International School', 'Dwarka', ['CBSE'], 'Nursery - 12', 4.772, [6270, 9230], 'vandana-international-school-sector-10-dwarka-delhi'),
  D('The Indian Heights School', 'Dwarka', ['CBSE', 'Cambridge'], 'Nursery - 12', 5.01, [7000, 7000], 'the-indian-heights-school-sector-23-dwarka-delhi'),
  D('Queen Global International School', 'Dilshad Garden', ['CBSE'], 'Pre Nursery - 12', 4.25, [8950, 12670], 'queen-global-international-school-qgis-dilshad-garden-east-delhi'),
  D('Bosco Public School', 'Paschim Vihar', ['CBSE'], 'Nursery - 12', 5.014, [5750, 7140], 'bosco-public-school-paschim-vihar-west-delhi'),
  D('Prudence School (Meera Bagh)', 'Paschim Vihar', ['CBSE'], 'Toddler - 5', 4.52, [7500, 10000], 'prudence-school-meera-bagh-paschim-vihar-west-delhi'),
  D("St. Peter's Convent", 'Vikas Puri', ['CBSE'], 'Nursery - 10', null, [3530, 4550], 'st-peters-convent-vikas-puri-west-delhi'),
  D('Mayur Public School', 'Patparganj', ['CBSE'], 'Nursery - 12', 4.65, [8480, 8480], 'mayur-public-school-mps-ipextension-patparganj-east-delhi'),
  D('Delhi International School', 'Dwarka', ['CBSE'], 'Nursery - 12', 5.01, [8130, 10290], 'delhi-international-school-dis-sector-23-dwarka-delhi'),
  D('Delhi International School Edge', 'Dwarka', ['CBSE', 'Cambridge'], 'Pre Nursery - 12', 4.832, [9340, 12030], 'delhi-international-school-edge-dis-edge-sector-18-dwarka-delhi'),
  D('PP International School', 'Pitampura', ['CBSE'], 'Pre Nursery - 12', 5.02, [11670, 11680], 'pp-international-school-ppis-pitampura-north-west-delhi'),
  D('Laurel High The School', 'Pitampura', ['CBSE'], 'Nursery - 12', 5.03, [6830, 8480], 'laurel-high-the-school-lhs-pitampura-north-west-delhi'),
  D('DAV Public School', 'Rohini', ['CBSE'], 'Toddler - 12', 4.73, [6920, 7670], 'dav-public-school-dav-rohini-north-west-delhi'),
  D('Abhinav Global School', 'Dwarka', ['CBSE'], 'Nursery - 12', 5.02, [6170, 9470], 'abhinav-global-school-ags-sector-13-dwarka-delhi'),
  D('Saai Memorial Girls School', 'Geeta Colony', ['CBSE'], 'Nursery - 12', 5.04, [3040, 4320], 'saai-memorial-girls-school-smgs-geeta-colony-east-delhi', 'Girls'),
  D('Kamal Public Sr. Sec. School', 'Vikas Puri', ['CBSE'], 'Nursery - 12', 5.02, [0, 0], 'kamal-public-sr-sec-school-vikas-puri-west-delhi'),
  D('OPG World School', 'Dwarka', ['CBSE'], 'Nursery - 12', 4.729, [8470, 10630], 'opg-world-school-sector-19b-dwarka-delhi'),
  D('Lovely Public English School', 'Anand Vihar', ['CBSE'], 'Pre Nursery - 8', 5.03, [4000, 4000], 'lovely-public-english-school-yojana-vihar-anand-vihar-colony-east-delhi'),
  D('Maxfort International School (Shalimar Bagh)', 'Pitampura', ['CBSE'], 'Pre Nursery - UKG', 4.52, [12660, 12660], 'maxfort-international-school-pitampura-north-west-delhi'),
  D('Orleans - The School', 'Rohini', ['CBSE'], 'Nursery - 12', 5.02, [5110, 6340], 'orleans-the-school-ots-rohini-north-west-delhi'),
]

// ---------- Pune (monthly fees) ----------
const P = (name: string, area: string, boards: string[], classes: string, rating: number | null, fee: [number, number], slug: string): Row =>
  ({ name, area, city: 'Pune', state: 'Maharashtra', boards, classes, rating, fee, url: S + slug })

export const PUNE_DAY: Row[] = [
  P('Symbiosis International School', 'Viman Nagar', ['IB', 'IGCSE'], 'Nursery - 12', 4.02, [11220, 55000], 'symbiosis-international-school-viman-nagar-pune'),
  P("The Bishop's School", 'Camp', ['ICSE'], 'Nursery - 12', 4.01, [5000, 5000], 'the-bishops-school-camp-pune'),
  P('Indus International School', 'Bhukum', ['IB'], 'Nursery - 12', 5.01, [15830, 15830], 'indus-international-school-bhukum-pune'),
  P('Delhi Public School', 'Mohamad Wadi', ['CBSE'], 'Pre Nursery - 12', null, [10880, 12750], 'delhi-public-school-mohamad-wadi-pune'),
  P('The Lexicon School Hadapsar', 'Hadapsar', ['CBSE'], 'Nursery - 12', null, [4920, 6610], 'the-lexicon-school-hadapsar-pune'),
  P("St. Mary's School", 'Camp', ['ICSE', 'IB'], 'Nursery - 12', 4.03, [2500, 2500], 'st-marys-school-camp-pune'),
  P('DAV Public School', 'Aundh', ['CBSE'], 'Nursery - 12', 4.01, [3090, 6310], 'dav-public-school-aundh-pune'),
  P('Mahindra International School', 'Hinjewadi', ['IB'], 'Nursery - 12', 4.01, [38920, 165000], 'mahindra-international-school-hinjawadi-pune'),
  P('The Kalyani School', 'Manjari', ['CBSE'], 'Pre Nursery - 12', null, [8330, 16780], 'the-kalyani-school-manjari-pune'),
  P('CP Goenka International School', 'Wagholi', ['CBSE', 'ICSE', 'IGCSE'], 'Nursery - 12', 2.01, [9580, 19580], 'cp-goenka-international-school-wagholi-pune'),
  P('The Lexicon International School', 'Wagholi', ['CBSE'], 'Pre Nursery - 12', 5.01, [956, 7060], 'the-lexicon-international-school-wagholi-pune'),
  P('Eureka International School', 'Dhayari', ['CBSE'], 'Pre Nursery - 10', 4.02, [2920, 4170], 'eureka-international-school-dhayari-pune'),
  P('Billabong High International School', 'Hadapsar', ['CBSE', 'ICSE'], 'Pre Nursery - 10', null, [10740, 19020], 'billabong-high-international-school-hadapsar-pune'),
  P('VIBGYOR High School', 'Magarpatta City', ['CBSE', 'ICSE'], '1 - 10', null, [22030, 25560], 'vibgyor-high-school-magarpatta-city-pune'),
  P('Pawar Public School', 'Hadapsar', ['ICSE'], 'Pre Nursery - 10', 4.02, [5380, 5630], 'pawar-public-school-amanora-hadapsar-pune'),
  P("St. Vincent's High School", 'Camp', ['CBSE', 'State Board'], 'Pre Nursery - 12', 4.01, [2500, 2500], 'st-vincents-high-school-camp-pune'),
  P('Wonderland E-Learning School', 'Handewadi', ['State Board'], '1 - 12', 5.03, [3400, 4700], 'wonderland-e-learning-school-handewadi-pune'),
  P('Global Indian International School', 'Balewadi', ['CBSE'], 'Nursery - 12', null, [13200, 13200], 'global-indian-international-school-balewadi-pune'),
  P('Universal Wisdom School', 'Balewadi', ['IB'], 'Nursery - 12', null, [20830, 20830], 'universal-wisdom-school-balewadi-pune'),
  P('St. Joseph High School', 'Pashan', ['State Board'], 'Nursery - 12', 5.01, [2920, 2920], 'st-joseph-high-school-pashan-pune'),
  P('Army Public School', 'Ghorpadi', ['CBSE'], '1 - 12', null, [2550, 3140], 'army-public-school-ghorpadi-pune'),
]

// ---------- Boarding (yearly fees; lakh = 100000) ----------
const B = (name: string, city: string, state: string, boards: string[], classes: string, rating: number | null, fee: [number, number], slug: string, gender?: Row['gender']): Row =>
  ({ name, area: city, city, state, boards, classes, rating, fee, url: S + slug, gender })

export const BOARDING: Row[] = [
  B('The Doon School', 'Dehradun', 'Uttarakhand', ['ICSE', 'IB'], '7 - 12', 4.45, [1504000, 1704000], 'the-doon-school-dehradun', 'Boys'),
  B('The Scindia School', 'Gwalior', 'Madhya Pradesh', ['CBSE'], '6 - 12', 5.01, [1196000, 1196000], 'the-scindia-school-gwalior-madhya-pradesh'),
  B('Woodstock School', 'Mussoorie', 'Uttarakhand', ['IB'], '6 - 12', 4.84, [1986000, 2206000], 'woodstock-school-mussoorie-uttarakhand'),
  B('JAIN International Residential School', 'Bangalore', 'Karnataka', ['CBSE', 'IB'], '5 - 12', 4.99, [500000, 500000], 'jain-international-residential-school-kanakapura-bangalore'),
  B('Aspireon International Finishing School', 'Lonavala', 'Maharashtra', ['IB'], '6 - 8', 4.01, [0, 0], 'aspireon-international-finishing-school-lonavala-maharashtra'),
  B('Mussoorie International School', 'Mussoorie', 'Uttarakhand', ['ICSE', 'IB'], '1 - 12', 4.65, [700000, 1000000], 'mussoorie-international-school-mussoorie'),
  B("Welham Boys' School", 'Dehradun', 'Uttarakhand', ['CBSE'], '4 - 12', 5.02, [1100000, 1100000], 'welham-boys-school-dehradun', 'Boys'),
  B('GD Goenka International School', 'Rohtak', 'Haryana', ['CBSE'], 'Nursery - 12', 4.02, [180000, 180000], 'gd-goenka-international-school-rohtak'),
  B("Welham Girls' School", 'Dehradun', 'Uttarakhand', ['ICSE', 'Cambridge'], '6 - 12', 4.85, [1110000, 1110000], 'welham-girls-school-dehradun', 'Girls'),
  B('Doon International School Riverside Campus', 'Dehradun', 'Uttarakhand', ['CBSE'], '1 - 12', 4.01, [630000, 730000], 'doon-international-school-riverside-campus-dehradun'),
  B("Ashok Hall Girls' Residential School", 'Almora', 'Uttarakhand', ['CBSE'], '4 - 12', 4.54, [484000, 517000], 'ashok-hall-girls-residential-school-almora', 'Girls'),
  B('Bishop Cotton School', 'Shimla', 'Himachal Pradesh', ['ICSE', 'Cambridge'], '4 - 12', 3.73, [780000, 920000], 'bishop-cotton-school-shimla-himachal-pradesh'),
  B('The Lawrence School, Sanawar', 'Solan', 'Himachal Pradesh', ['CBSE'], '5 - 12', 5.01, [1034000, 1071000], 'the-lawrence-school-sanawar-solan-himachal-pradesh'),
  B('Mayo College', 'Ajmer', 'Rajasthan', ['CBSE', 'Cambridge'], '4 - 12', 4.76, [1152000, 1152000], 'mayo-college-ajmer'),
  B('Guru Nanak Fifth Centenary School Shangri La - Girls', 'Mussoorie', 'Uttarakhand', ['ICSE'], 'Nursery - 12', 4.36, [275000, 437000], 'guru-nanak-fifth-centenary-school-shangri-la-girls-mussoorie-uttarakhand', 'Girls'),
  B('Pathways World School', 'Gurgaon', 'Haryana', ['IB'], '3 - 12', 5.05, [1580000, 2192000], 'pathways-world-school-aravali-sohna-gurgaon'),
  B('Swarnprastha Public School', 'Sonipat', 'Haryana', ['CBSE'], '3 - 12', 4.01, [424000, 560000], 'swarnprastha-public-school-sonipat-haryana'),
  B('Sweet Memories High School & Junior College', 'Panchgani', 'Maharashtra', ['CBSE'], 'UKG - 12', 5.01, [225000, 355000], 'sweet-memories-high-school-junior-college-panchgani'),
  B("Hopetown Girls' School", 'Dehradun', 'Uttarakhand', ['ICSE'], '6 - 12', 5.01, [50000, 1030000], 'hopetown-girls-school-dehradun', 'Girls'),
  B('Rishi Valley School', 'Madanapalle', 'Andhra Pradesh', ['ICSE'], '4 - 12', 4.01, [875000, 900000], 'rishi-valley-school-madanapalle-chittoor'),
  B('The International School Bangalore', 'Bangalore', 'Karnataka', ['IB', 'IGCSE'], '5 - 12', 4.73, [1090000, 1090000], 'the-international-school-bangalore-bangalore'),
  B('La Martiniere College', 'Lucknow', 'Uttar Pradesh', ['ICSE'], 'Nursery - 12', 5.05, [97790, 254000], 'la-martiniere-college-lucknow'),
  B('Sherwood College', 'Nainital', 'Uttarakhand', ['ICSE'], '3 - 12', 4.73, [650000, 650000], 'sherwood-college-nainital'),
  B('The TonsBridge School', 'Dehradun', 'Uttarakhand', ['CBSE'], '3 - 12', 4.33, [550000, 650000], 'tonsbridge-school-dehradun-uttarakhand'),
  B("Tula's International School", 'Dehradun', 'Uttarakhand', ['CBSE'], '4 - 12', 4.01, [580000, 720000], 'tulas-international-school-dehradun'),
]

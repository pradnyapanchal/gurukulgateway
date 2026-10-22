/**
 * Reviews, facilities and photos collected from the Ezyschooling school pages (read October 2026).
 * Review texts are short paraphrases, not copies. Names, ratings and dates are as shown on the page.
 *
 * Complete (read from the page):   JAIN International Residential School, Aadya Academy.
 * Other schools in your list:      see PENDING at the bottom of this file (their page data is not loaded yet).
 */
import type { FACILITY_GROUPS } from '../models/Facility'
import type { PHOTO_CATEGORIES } from '../models/Photo'

type Group = (typeof FACILITY_GROUPS)[number]
type PhotoCat = (typeof PHOTO_CATEGORIES)[number]

export interface RelatedReview { author: string; rating: number; on: string; text?: string; helpful?: number }
export interface RelatedPhoto { url: string; caption?: string; category?: PhotoCat; isCover?: boolean }

export interface SchoolExtras {
  name: string; city: string
  /** Extra School fields (quick facts, contact, awards...). */
  school: Record<string, unknown>
  facilities: Partial<Record<Group, string[]>>
  /** Facilities the school says it does NOT have (stored with available:false). */
  missing?: Partial<Record<Group, string[]>>
  facilityNotes?: Record<string, string>
  reviews: RelatedReview[]
  photos: RelatedPhoto[]
}

const CF = 'https://d3bat55ebwjhsf.cloudfront.net/schools/'

export const EXTRAS: SchoolExtras[] = [
  {
    name: 'JAIN International Residential School', city: 'Bangalore',
    school: {
      address: 'NH 948, Bangalore-Kanakapura main Road, Jakkasandra Post, Kanakapura Taluk, Ramanagara, Karnataka - 562112',
      lat: 12.6390412, lng: 77.4423360, founded: 1999, views: 30860,
      classes: '5 - 12', gender: 'Co-ed', hostel: true, international: true,
      boards: ['CBSE', 'IB', 'Cambridge', 'IGCSE'],
      studentTeacherRatio: '7:1', campusSize: '350 Acres', boardingType: 'Full Boarding', medium: 'English',
      academicSession: 'June to April', languages: ['English', 'Hindi', 'French', 'Sanskrit', 'Spanish'],
      email: 'admission@jirs.ac.in', website: 'https://www.jirs.ac.in/', applicationFee: 0,
      rating: 4.9, parentRating: 4.9, reviews: 9,
      ratingParameters: { sports: 5.0, extracurriculars: 4.9, valueForMoney: 4.2 },
      description: 'JAIN International Residential School (JIRS) is a fully residential, co-educational school on a 350-acre campus in Kanakapura, Bangalore. Founded in 1999, it offers CBSE, Cambridge, IGCSE and IB pathways to students from over 25 countries, with a focus on academics, leadership, sports and the performing arts.',
      highlights: ['350-acre fully residential campus', 'CBSE, IB, Cambridge and IGCSE under one roof', 'Students from over 25 countries', 'Student-teacher ratio of 7:1', 'Separate boys\' and girls\' dormitories with 24x7 house parents'],
      awards: [
        'Ranked No.1 International Residential School in India, Education World 2025-26',
        'Ranked No.1 among India\'s top boarding schools, Education Today 2024-25',
        'Ranked No.1 among top residential schools in Bengaluru, Times Schools Survey 2024-25',
        'Rashtriya Khel Protsahan Puruskar, Ministry of Youth Affairs, 2023',
        'Forbes India Marquee "Badge of Honor" as a great place to study',
      ],
      image: CF + 'cover/7016/user_admission96/BG_expanded.jpeg',
      gallery: [
        CF + '2026-09-09_21-10-30/zhyl/infra/images/Copy_of_Copy_of_Images-22.jpg',
        CF + '2026-09-09_21-24-23/pxxq/infra/images/Copy_of_Images_2-02.jpg',
        CF + '2026-06-26_15-04-41/ujs5/infra/images/204.jpg',
        CF + '2026-09-09_21-14-53/wpad/infra/images/Copy_of_Copy_of_Images-12.jpg',
        CF + '2025-10-27_20-06-02/vst5/infra/images/Auditorium_6.jpg',
      ],
      facilities: ['Hostel', 'Sports', 'Library', 'Labs', 'Swimming pool', 'Horse riding', 'Robotics', 'Auditorium'],
    },
    facilities: {
      'Advanced Facilities': ['Meals', 'Transportation', 'Alumni Association'],
      Boarding: ['Boys Hostel', 'Girls Hostel'],
      Class: ['Wifi', 'Smart Classes', 'AC Classes'],
      'Disabled Friendly': ['Ramps', 'Washrooms'],
      'Extra Curricular': ['Debate', 'Picnics and excursion', 'Music', 'Drama', 'Art and Craft', 'Dance', 'Gardening'],
      Infrastructure: ['Cafeteria/Canteen', 'Library/Reading Room', 'Playground', 'Auditorium/Media Room'],
      Lab: ['Robotics Lab', 'Science Lab', 'Computer Lab', 'Language Lab'],
      'Safety and Security': ['CCTV', 'GPS Bus Tracking App', 'Medical Room', 'Student Tracking App'],
      'Sports and Fitness': ['Horse Riding', 'Swimming Pool', 'Gym', 'Yoga', 'Karate', 'Outdoor Sports', 'Indoor Sports', 'Taekwondo', 'Skating'],
    },
    missing: { 'Advanced Facilities': ['Day care'] },
    facilityNotes: {
      'Boys Hostel': 'Occupancy 450. Chalukya (Grades 5-10) and Hoysala (Grades 11-12) dorms: air-conditioned rooms for three students, TV rooms, pantry, indoor games, parents\' lounge, 24x7 guards, CCTV and two house parents per floor.',
      'Girls Hostel': 'Occupancy 250. Suvidhi dorm: four storeys, air-conditioned rooms for three students with attached restrooms and balcony, study desks, recreation area and TV room, lady patrol officers and CCTV.',
    },
    reviews: [
      { author: 'Happy Verma', rating: 5, on: '2026-08-17', text: 'The campus looks impressive from the inside, though it is quite expensive.', helpful: 1 },
      { author: 'Ravi Sharma', rating: 5, on: '2023-12-29' },
      { author: 'Abhilasha Rai', rating: 5, on: '2024-01-29', text: 'Teachers give each child one-on-one attention. When my son showed an interest in art, his teacher encouraged it beyond the set curriculum.' },
      { author: 'Sakshi', rating: 5, on: '2024-01-29', text: 'Top facilities and committed teachers. The syllabus can be tough, but teachers give enough time and attention for students to succeed.' },
      { author: 'Abhay', rating: 5, on: '2024-01-30', text: 'My son has studied here for three years and has grown a lot as a person. The residential facilities, teaching and infrastructure are all excellent.' },
      { author: 'Riaz', rating: 5, on: '2024-11-25' },
      { author: 'Lucky Pandit', rating: 4, on: '2026-07-31', text: 'Plenty of sports facilities. My son especially enjoyed the cricket academy.' },
      { author: 'Riya Sree Kaishyap', rating: 5, on: '2024-01-30', text: 'My niece is very happy here and often praises her teachers and the school administration.' },
      { author: 'Haseena Bibi', rating: 5, on: '2026-08-04', text: 'Fees are on the higher side but the facilities are premium. Academic progress is monitored regularly and parents get regular updates.' },
    ],
    photos: [
      { url: CF + 'cover/7016/user_admission96/BG_expanded.jpeg', caption: 'Campus', category: 'Cover', isCover: true },
      { url: CF + '2026-09-09_21-10-30/zhyl/infra/images/Copy_of_Copy_of_Images-22.jpg', category: 'Campus' },
      { url: CF + '2026-09-09_21-24-23/pxxq/infra/images/Copy_of_Images_2-02.jpg', category: 'Campus' },
      { url: CF + '2026-06-26_15-04-41/ujs5/infra/images/204.jpg', category: 'Campus' },
      { url: CF + '2026-09-09_21-14-53/wpad/infra/images/Copy_of_Copy_of_Images-12.jpg', category: 'Campus' },
      { url: CF + '2025-10-27_20-06-02/vst5/infra/images/Auditorium_6.jpg', caption: 'Auditorium', category: 'Auditorium' },
    ],
  },
]

/** A school that is not in the older seed files, with everything read from its Ezyschooling page. */
export interface NewSchool {
  name: string; area: string; city: string; state: string
  type: 'Boarding School' | 'Day School' | 'Play School'
  boards: string[]; classes: string; gender: 'Co-ed' | 'Boys' | 'Girls'
  feeMin: number; feeMax: number; url: string
  extras: SchoolExtras
}

export const NEW_SCHOOLS: NewSchool[] = [
  {
    name: 'Aadya Academy - The Residential School', area: 'Budigere', city: 'Bangalore', state: 'Karnataka',
    type: 'Boarding School', boards: ['CISCE'], classes: 'LKG - 10', gender: 'Co-ed',
    feeMin: 200000, feeMax: 270000,
    url: 'https://ezyschooling.com/school/aadya-academy-the-residential-school-bangalore-karnataka',
    extras: {
      name: 'Aadya Academy - The Residential School', city: 'Bangalore',
      school: {
        address: '#309, Near Dinne Anjaneya Swamy Temple, Budigere, Devanahalli Taluk, Bangalore, Karnataka - 562165',
        lat: 13.1315174, lng: 77.7349662, founded: 2026, views: 1600, hostel: true,
        studentTeacherRatio: '15:1', campusSize: '1.6 Acres', boardingType: 'Day Cum Boarding', medium: 'English',
        academicSession: 'April to March', languages: ['English', 'Hindi', 'Kannada'],
        email: 'aadyaacademybudigere@gmail.com', website: 'https://aadyaacademy.com/', applicationFee: 600,
        rating: 5.0, parentRating: 5.0, reviews: 21,
        ratingParameters: { sports: 4.3, extracurriculars: 4.3, valueForMoney: 4.3 },
        description: 'Aadya Academy is a CISCE day-cum-boarding school at Budigere, near Devanahalli in Bangalore, for LKG to Class 10. The name means "excellent and first" in Sanskrit, and the school aims to build openness, honesty and integrity in an internationally minded, inclusive setting.',
        highlights: ['CISCE day-cum-boarding school, LKG to Class 10', 'Student-teacher ratio of 15:1', 'Olympic-standard ground, turf, swimming pool and amphitheatre (per parents)', 'Robotics, science, computer and language labs', 'Merit scholarships offered'],
        admissionsOpen: true,
        image: CF + 'cover/14022/user_aadyaacademybudigere/IMG_6471_Edited.jpg.jpeg',
        gallery: [
          CF + '2026-03-05_18-22-03/22nm/infra/images/WhatsApp_Image_2026-03-05_at_6.15.08_PM.jpeg',
          CF + '2026-02-07_14-11-38/l2jx/infra/images/Labs-Robotics-and-AI-1-930x620.jpg',
          CF + '2026-02-07_14-26-52/ogk8/infra/images/Sports-4-scaled.jpg',
          CF + '2026-03-05_18-22-20/tcw7/infra/images/WhatsApp_Image_2026-03-05_at_6.15.10_PM.jpeg',
          CF + '2026-02-07_14-19-48/ulak/infra/images/Safety-Security-2-1024x679.jpg',
          CF + '2026-02-07_14-26-03/gjc6/infra/images/KG-PLay-Area-scaled.jpg',
        ],
        facilities: ['Hostel', 'Sports', 'Library', 'Labs', 'Swimming pool', 'Horse riding', 'Robotics', 'Auditorium', 'Transport'],
      },
      facilities: {
        'Advanced Facilities': ['Alumni Association', 'Day care', 'Meals', 'Transportation'],
        Boarding: ['Boys Hostel', 'Girls Hostel'],
        Class: ['Wifi', 'Smart Classes'],
        'Disabled Friendly': ['Elevators', 'Washrooms', 'Ramps'],
        'Extra Curricular': ['Debate', 'Picnics and excursion', 'Music', 'Drama', 'Art and Craft', 'Dance', 'Gardening'],
        Infrastructure: ['Cafeteria/Canteen', 'Library/Reading Room', 'Playground', 'Auditorium/Media Room'],
        Lab: ['Language Lab', 'Robotics Lab', 'Science Lab', 'Computer Lab'],
        'Safety and Security': ['CCTV', 'GPS Bus Tracking App', 'Medical Room', 'Student Tracking App'],
        'Sports and Fitness': ['Horse Riding', 'Skating', 'Swimming Pool', 'Yoga', 'Taekwondo', 'Karate', 'Outdoor Sports', 'Indoor Sports'],
      },
      missing: { Class: ['AC Classes'], 'Sports and Fitness': ['Gym'] },
      reviews: [
        { author: 'Anil Kumar', rating: 5, on: '2026-02-10' },
        { author: 'Nawaz Ahmed', rating: 5, on: '2026-02-10', text: 'Excellent in every aspect.' },
        { author: 'Saanvi Hub', rating: 5, on: '2026-02-10' },
        { author: 'Arshiya', rating: 5, on: '2026-02-10', text: 'A day-cum-boarding school I would recommend: good teaching practice, international-standard infrastructure (ground, turf, pool, amphitheatre), solid academic planning, qualified teachers, many sports and activities, and public speaking programmes.' },
        { author: 'Aswathi Pradeep', rating: 5, on: '2026-02-10', text: 'A calm, peaceful location and a good fit for parents who want all-round development in academics, sports and activities.' },
        { author: 'Smitha', rating: 5, on: '2026-02-10', text: 'Proud to be associated with the school. Management is supportive and students are nurtured academically and morally.' },
        { author: 'Suma Sivan A S', rating: 5, on: '2026-02-10' },
        { author: 'Seema John', rating: 5, on: '2026-02-10' },
        { author: 'Shilpa Chinnannavar', rating: 5, on: '2026-02-10', text: 'Reviewing as a teacher: supportive management, a positive workplace and a strong focus on learning, discipline and values.' },
        { author: 'Shaifali Jain', rating: 5, on: '2026-02-10', text: 'A nurturing, well-structured environment where children feel safe, motivated and happy to learn.' },
      ],
      photos: [
        { url: CF + 'cover/14022/user_aadyaacademybudigere/IMG_6471_Edited.jpg.jpeg', caption: 'Campus', category: 'Cover', isCover: true },
        { url: CF + '2026-03-05_18-22-03/22nm/infra/images/WhatsApp_Image_2026-03-05_at_6.15.08_PM.jpeg', category: 'Campus' },
        { url: CF + '2026-02-07_14-11-38/l2jx/infra/images/Labs-Robotics-and-AI-1-930x620.jpg', caption: 'Robotics and AI lab', category: 'Lab' },
        { url: CF + '2026-02-07_14-26-52/ogk8/infra/images/Sports-4-scaled.jpg', caption: 'Sports', category: 'Sports' },
        { url: CF + '2026-03-05_18-22-20/tcw7/infra/images/WhatsApp_Image_2026-03-05_at_6.15.10_PM.jpeg', category: 'Campus' },
        { url: CF + '2026-02-07_14-19-48/ulak/infra/images/Safety-Security-2-1024x679.jpg', caption: 'Safety and security', category: 'Safety' },
        { url: CF + '2026-02-07_14-26-03/gjc6/infra/images/KG-PLay-Area-scaled.jpg', caption: 'KG play area', category: 'Activities' },
      ],
    },
  },
]

/** Schools from your list that still need their page data. `npm run import:ezy` reads these URLs. */
export const PENDING: Array<{ name: string; url: string }> = [
  { name: 'The International School Bangalore', url: 'https://ezyschooling.com/school/the-international-school-bangalore-bangalore' },
  { name: 'Canadian International School', url: 'https://ezyschooling.com/school/canadian-international-school-yelahanka-bangalore' },
  { name: 'Redbridge International Academy', url: 'https://ezyschooling.com/school/redbridge-international-academy-bangalore' },
  { name: 'Harrow International School', url: 'https://ezyschooling.com/school/harrow-international-school-bangalore-karnataka' },
  { name: "Baldwin Boys' High School", url: 'https://ezyschooling.com/school/baldwin-boys-high-school-richmond-town-bangalore' },
  { name: 'Stonehill International School', url: 'https://ezyschooling.com/school/stonehill-international-school-bangalore' },
  { name: 'Eureka International School', url: 'https://ezyschooling.com/school/eureka-international-school-dhayari-pune' },
  { name: 'Priceless Pearl Scholars Academy', url: 'https://ezyschooling.com/school/priceless-pearl-scholars-academy-nashik-mumbai' },
  { name: 'Shree V.S. Gurukul Technical High School', url: 'https://ezyschooling.com/school/shree-vs-gurukul-technical-high-school-ghatkopar-east-mumbai' },
  { name: 'GEIS Blossom International School', url: 'https://ezyschooling.com/school/geis-blossom-international-school-dombivli-east-mumbai' },
]

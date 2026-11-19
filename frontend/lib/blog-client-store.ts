import type { BlogPost } from './blog-types'

export const DEFAULT_SEED_BLOGS: BlogPost[] = [
  {
    id: 'blog-seed-2',
    postType: 'blog',
    title: 'Affordable Boarding Schools in India Under ₹3 Lakh: Complete Fee Guide (2027-28)',
    slug: 'affordable-boarding-schools-in-india-under-3-lakh-fee-guide',
    excerpt:
      'Understand what is included in low-fee boarding school packages—tuition, hostel, meals, and hidden costs to check before applying.',
    body: `
      <h2>What Does a Low-Fee Boarding School Package Cover?</h2>
      <p>Quality residential education does not require a ₹15 lakh annual budget. Across India, trusted educational trusts, heritage institutions, and CBSE residential campuses offer full boarding under ₹3 lakh per year.</p>
      
      <h2>Typical Annual Fee Breakdown</h2>
      <table>
        <thead>
          <tr>
            <th>Fee Head</th>
            <th>Typical Range (₹/Year)</th>
            <th>Inclusions &amp; Notes</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Tuition &amp; Academics</strong></td>
            <td>₹65,000 – ₹1,20,000</td>
            <td>Full classroom instruction, laboratory sessions, library access, and internal assessments.</td>
          </tr>
          <tr>
            <td><strong>Hostel &amp; Nutritious Meals</strong></td>
            <td>₹75,000 – ₹1,40,000</td>
            <td>Boarding dormitories, 4 daily nutritious meals (breakfast, lunch, evening snacks, dinner), laundry, and 24/7 hot water.</td>
          </tr>
          <tr>
            <td><strong>Sports, Labs &amp; Activities</strong></td>
            <td>₹15,000 – ₹35,000</td>
            <td>Swimming pool, football turf, basketball, athletics coaching, science kits, and robotics workshops.</td>
          </tr>
          <tr>
            <td><strong>Medical Infirmary &amp; Care</strong></td>
            <td>₹5,000 – ₹15,000</td>
            <td>Resident nurse on campus, regular physician check-ups, and emergency ambulance access.</td>
          </tr>
        </tbody>
      </table>

      <h2>Important Questions Parents Must Ask Before Enrolling</h2>
      <p>When shortlisting low-cost boarding schools, verify these critical areas during campus tours:</p>
      <ul>
        <li><strong>One-Time Admission Fee:</strong> Is there a non-refundable admission or registration fee charged in the first year?</li>
        <li><strong>Refundable Caution Deposit:</strong> How much security deposit is collected, and what is the official timeline for refund upon graduation?</li>
        <li><strong>Uniform &amp; Books Kit:</strong> Are textbooks, stationery, school uniforms, and sports gear bundled or billed separately?</li>
        <li><strong>Weekend Excursions:</strong> Are educational field trips and weekend sports tournaments included or pay-per-event?</li>
      </ul>

      <blockquote>
        <strong>💡 Pro Tip for Parents:</strong> Always request an official itemized fee circular on the school's letterhead before making any seat booking deposit. GurukulGateway independently audits these fees to ensure 100% transparency.
      </blockquote>
    `,
    faqs: [
      {
        question: 'Are meals included in boarding school fees under ₹3 lakh?',
        answer:
          'Yes, authentic residential packages include 3 daily nutritious meals plus evening tea/snacks, hostel dormitory lodging, electricity, and academic tuition.',
      },
      {
        question: 'Which states have the best low-fee boarding schools in India?',
        answer:
          'Uttarakhand (Dehradun, Nainital), Maharashtra (Pune, Panchgani), Rajasthan (Jaipur, Ajmer), Karnataka, and Tamil Nadu have high densities of top-rated, budget-friendly residential schools.',
      },
      {
        question: 'Do low-fee boarding schools offer scholarships or fee concessions?',
        answer:
          'Yes, many institutions offer merit scholarships (up to 50% tuition waiver) for students with 90%+ in entrance evaluations, as well as defense personnel and sibling concessions.',
      },
    ],
    coverImage: {
      url: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=2000&q=80',
      alt: 'Boarding school fee structure and campus budget guide',
      imageId: 'img-seed-fee',
    },
    socialImage: {
      url: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1200&q=80',
      alt: 'Low fee boarding schools guide',
    },
    categoryId: 'cat-fees',
    categoryName: 'Fees & Budgeting',
    tags: ['low fees', 'boarding', 'cbse', 'budgeting', 'admissions 2027-28'],
    authorName: 'GurukulGateway Editorial Team',
    linkedSchoolIds: [1, 2, 9],
    linkedCities: ['Dehradun', 'Pune', 'Jaipur', 'Bengaluru'],
    linkedLandingUrls: [
      'boarding-schools-in-india-with-low-fees',
      'boarding-schools-in-india-under-3-lakh',
      'schools-in/india/boarding',
    ],
    seo: {
      metaTitle: 'Affordable Boarding Schools in India Under ₹3 Lakh: Complete Fee Guide (2027-28)',
      metaDescription:
        'Detailed breakdown of low-fee boarding schools in India under ₹3 lakh per year—tuition, hostel, meals, scholarships, and hidden charges to check.',
      canonicalUrl: '',
      noIndex: false,
    },
    status: 'published',
    goLiveAt: '2026-11-12T04:30:00+00:00',
    displayDate: null,
    createdAt: '2026-11-12T04:30:00+00:00',
    updatedAt: '2026-11-16T05:30:00+00:00',
    version: 1,
    wordCount: 320,
    readingMinutes: 3,
    relatedSchools: [
      {
        id: 9,
        slug: 'dhruv-global-school-pune',
        name: 'Dhruv Global School',
        city: 'Pune',
        state: 'Maharashtra',
        type: 'Day & Boarding',
        boards: ['CBSE'],
        feeLabel: '₹2,20,000/yr',
        image: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=600&q=75',
        logo: '/schools/dhruv-logo.png',
      },
      {
        id: 7,
        slug: 'sainik-school-ghorakhal',
        name: 'Sainik School Ghorakhal',
        city: 'Nainital',
        state: 'Uttarakhand',
        type: 'Boarding School',
        boards: ['CBSE'],
        feeLabel: '₹1,45,000/yr',
        image: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=600&q=75',
        logo: '/schools/sainik-logo.png',
      },
      {
        id: 8,
        slug: 'rashtriya-military-school-belgaum',
        name: 'Rashtriya Military School',
        city: 'Belgaum',
        state: 'Karnataka',
        type: 'Boarding School',
        boards: ['CBSE'],
        feeLabel: '₹1,20,000/yr',
        image: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=600&q=75',
        logo: '/schools/military-logo.png',
      },
    ],
    relatedPosts: [
      {
        id: 'blog-seed-1',
        title: 'How to Choose the Right Boarding School in India for Class 6',
        slug: 'how-to-choose-the-right-boarding-school-for-class-6',
        excerpt: 'A step-by-step parent checklist evaluating hostel safety, academics, and daily routines.',
        body: '',
        faqs: [],
        coverImage: { url: '', alt: '' },
        socialImage: { url: '', alt: '' },
        categoryId: 'cat-boarding',
        categoryName: 'Boarding Schools',
        tags: ['boarding'],
        authorName: 'GurukulGateway Team',
        linkedSchoolIds: [],
        linkedCities: [],
        linkedLandingUrls: [],
        seo: { metaTitle: '', metaDescription: '', canonicalUrl: '', noIndex: false },
        status: 'published',
        goLiveAt: '2026-11-10T04:30:00+00:00',
        displayDate: null,
        createdAt: '2026-11-10T04:30:00+00:00',
        updatedAt: '2026-11-15T06:00:00+00:00',
        version: 1,
        wordCount: 165,
        readingMinutes: 2,
      },
    ],
  },
  {
    id: 'blog-seed-1',
    postType: 'blog',
    title: 'How to Choose the Right Boarding School in India for Class 6',
    slug: 'how-to-choose-the-right-boarding-school-for-class-6',
    excerpt:
      'A step-by-step guide for parents comparing academics, hostel safety, annual fees, and daily routines before enrolling in Class 6.',
    body: `
      <h2>Why Class 6 Is the Ideal Entry Point for Boarding School</h2>
      <p>Choosing a residential boarding school is one of the most foundational decisions a family makes. Around Class 6 (ages 10–11), children transition into independent study habits, develop emotional resilience, and benefit immensely from a structured campus routine with fixed academic and sports periods.</p>

      <h2>5 Crucial Factors Every Parent Should Audit</h2>
      <ul>
        <li><strong>Board Affiliation &amp; Long-Term Vision:</strong> Evaluate CBSE (ideal for JEE/NEET competitive exams), ICSE (rich in literature &amp; sciences), or IB/Cambridge (best for international universities).</li>
        <li><strong>Total Annual Fee Breakdown:</strong> Check itemized tuition, hostel, mess dining, laundry, books, and one-time deposits without surprises.</li>
        <li><strong>Pastoral Care, Warden Ratios &amp; Safety:</strong> Inquire about housemaster-to-student ratios, 24/7 CCTV security, resident nurses, and weekly parent video call windows.</li>
        <li><strong>Sports Infrastructure &amp; Extracurriculars:</strong> Certified Olympic sports coaching, horse riding, swimming, music, and debate societies.</li>
        <li><strong>Campus Culture &amp; Pastoral Environment:</strong> Tour the dining halls, dorms, and washrooms in person before confirming seat admission.</li>
      </ul>

      <blockquote>
        <strong>🎯 Admissions Guidance:</strong> Shortlist at least 3 to 4 institutions matching your child's personality and schedule admissions visits 6 to 9 months ahead of the upcoming academic session.
      </blockquote>
    `,
    faqs: [
      {
        question: 'What is the best age to send a child to boarding school in India?',
        answer:
          'Most educators and child psychologists agree that Class 5 or Class 6 (ages 10–11) is the sweet spot when children have foundational self-care skills and embrace social independence.',
      },
      {
        question: 'How early should parents apply for boarding admissions in India?',
        answer:
          'Registrations for top boarding schools usually open in September and conclude between December and February for the following academic session starting April or July.',
      },
    ],
    coverImage: {
      url: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=2000&q=80',
      alt: 'Students walking through boarding campus quadrangle',
      imageId: 'img-seed-class6',
    },
    socialImage: {
      url: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1200&q=80',
      alt: 'Class 6 boarding guide',
    },
    categoryId: 'cat-boarding',
    categoryName: 'Boarding Schools',
    tags: ['boarding', 'class 6', 'admissions', 'pastoral care'],
    authorName: 'GurukulGateway Editorial Team',
    linkedSchoolIds: [1, 2],
    linkedCities: ['Dehradun', 'Mussoorie', 'Shimla', 'Ooty'],
    linkedLandingUrls: ['schools-in/india/boarding', 'schools-in/uttarakhand/dehradun/boarding'],
    seo: {
      metaTitle: 'How to Choose the Right Boarding School in India for Class 6 (2027-28)',
      metaDescription:
        'Compare academics, hostel safety, annual fees, and campus life with our complete parent guide to choosing a Class 6 boarding school in India.',
      canonicalUrl: '',
      noIndex: false,
    },
    status: 'published',
    goLiveAt: '2026-11-10T04:30:00+00:00',
    displayDate: null,
    createdAt: '2026-11-10T04:30:00+00:00',
    updatedAt: '2026-11-15T06:00:00+00:00',
    version: 1,
    wordCount: 280,
    readingMinutes: 3,
  },
]

export const STORAGE_KEY_CUSTOM_BLOGS = 'gg_blogs_custom_v1'

export function getStoredBlogPosts(): BlogPost[] {
  if (typeof window === 'undefined') return DEFAULT_SEED_BLOGS
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CUSTOM_BLOGS)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Merge custom with seed defaults if not already present
        const customIds = new Set(parsed.map((p) => p.id || p.slug))
        const missingSeeds = DEFAULT_SEED_BLOGS.filter(
          (s) => !customIds.has(s.id) && !customIds.has(s.slug)
        )
        return [...parsed, ...missingSeeds]
      }
    }
  } catch {}
  return DEFAULT_SEED_BLOGS
}

export function getStoredBlogPostBySlug(slug: string): BlogPost | null {
  const all = getStoredBlogPosts()
  const clean = (slug || '').toLowerCase().trim()
  return (
    all.find((p) => (p.slug || '').toLowerCase().trim() === clean || (p.id || '').toLowerCase() === clean) ||
    DEFAULT_SEED_BLOGS.find(
      (s) => (s.slug || '').toLowerCase().trim() === clean || (s.id || '').toLowerCase() === clean
    ) ||
    null
  )
}

export function saveStoredBlogPost(post: BlogPost) {
  if (typeof window === 'undefined') return
  try {
    const current = getStoredBlogPosts()
    const index = current.findIndex((p) => p.id === post.id || p.slug === post.slug)
    let updated: BlogPost[]
    if (index >= 0) {
      updated = [...current]
      updated[index] = { ...post, updatedAt: new Date().toISOString() }
    } else {
      updated = [{ ...post, updatedAt: new Date().toISOString() }, ...current]
    }
    localStorage.setItem(STORAGE_KEY_CUSTOM_BLOGS, JSON.stringify(updated))
    window.dispatchEvent(new CustomEvent('gg-blogs-updated', { detail: post }))
  } catch {}
}

export function deleteStoredBlogPost(id: string) {
  if (typeof window === 'undefined') return
  try {
    const current = getStoredBlogPosts()
    const updated = current.filter((p) => p.id !== id && p.slug !== id)
    localStorage.setItem(STORAGE_KEY_CUSTOM_BLOGS, JSON.stringify(updated))
    window.dispatchEvent(new Event('gg-blogs-updated'))
  } catch {}
}

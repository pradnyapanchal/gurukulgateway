export interface HomepageEditorialPillar {
  badge: string;
  title: string;
  paragraphs: string[];
  highlights: string[];
}

export interface HomepageEditorialConfig {
  enabled: boolean;
  themeMode: 'light' | 'navy';
  eyebrow: string;
  heading: string;
  heroParagraphs: string[];
  taglineBullets: string[];
  ctaText: string;
  ctaHref: string;
  secondaryCtaText: string;
  secondaryCtaHref: string;
  pillars: HomepageEditorialPillar[];
}

export const DEFAULT_HOMEPAGE_EDITORIAL: HomepageEditorialConfig = {
  enabled: true,
  themeMode: 'light',
  eyebrow: 'Honest Guidance · Zero Noise',
  heading: 'Gurukul Gateway',
  heroParagraphs: [
    'Let’s be honest.',
    'Searching for the right school or college in India drains you. One site says one thing. Another says something else. Deadlines change. Eligibility rules confuse. Everyone claims they’re “the best.”',
    'And suddenly you’re sitting there… overwhelmed.',
    'That frustration? That’s exactly why Gurukul Gateway exists.',
    'Not to impress you with fancy words. Not to flood you with unnecessary data. But to give you straight answers.',
    'When you visit GurukulGateway.com, you walk into a space that actually makes sense — organized, dependable, and designed with one clear goal: to make admissions simple, practical, and easy to handle.',
  ],
  taglineBullets: ['No noise.', 'No chaos.', 'Just direction.'],
  ctaText: 'Explore Boarding Schools',
  ctaHref: '/schools-in/india/boarding',
  secondaryCtaText: 'Book Free Counselling',
  secondaryCtaHref: '/counselling',
  pillars: [
    {
      badge: 'Guided Approach',
      title: 'Why Gurukul Gateway Feels Different',
      paragraphs: [
        'Most platforms dump information on you and expect you to figure it out.',
        'Gurukul Gateway doesn’t work like that. We guide you. Step by step. With intention.',
        'When parents and students come to GurukulGateway.com, they don’t scroll endlessly. They understand what to do next. They see verified details. They compare options without confusion.',
        'You won’t find exaggerated promises here. You’ll find clarity. And clarity reduces stress instantly.',
      ],
      highlights: [
        'Step-by-step admissions clarity',
        'Verified fee, board & campus details',
        'Side-by-side school comparison without clutter',
      ],
    },
    {
      badge: 'Boarding Schools in India',
      title: 'Boarding Schools in India - Make a Confident Choice',
      paragraphs: [
        'Deciding on boarding school isn’t casual. It nurtures independence. Builds discipline. Defines identity. You can’t afford guesswork.',
        'That’s where Gurukul Gateway becomes your advantage. Through GurukulGateway.com, you explore boarding schools across India in an organized way. You understand curriculum options. You review facilities. You check admission timelines. You see fee structures clearly.',
        'No bouncing between random websites. With Gurukul Gateway, you compare thoughtfully. You ask smarter questions. You move forward with confidence instead of anxiety. That shift changes everything.',
      ],
      highlights: [
        'CBSE, ICSE, IB & Cambridge options explained',
        'Transparent residential fees & hostel details',
        'Admission timelines & seat readiness tracked clearly',
      ],
    },
  ],
};

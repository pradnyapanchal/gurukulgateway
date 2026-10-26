import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PROFILE_SECTION_IDS } from '@/lib/profileNav'
import SchoolProfileRoute, { generateMetadata as baseMetadata } from '../page'

/**
 * /schools/<slug>/photos, /schools/<slug>/fee-structure ... : the same profile page, opened at that section (ProfileTabs scrolls to it).
 * Title, description and canonical come from the base page, so the canonical stays /schools/<slug> and Google sees no duplicate pages.
 */
type Params = Promise<{ slug: string; section: string }>

export async function generateMetadata({ params }: Readonly<{ params: Params }>): Promise<Metadata> {
  const { slug } = await params
  return baseMetadata({ params: Promise.resolve({ slug }) })
}

export default async function SchoolProfileSectionRoute({ params }: Readonly<{ params: Params }>) {
  const { slug, section } = await params
  if (!PROFILE_SECTION_IDS.includes(section)) notFound()
  return SchoolProfileRoute({ params: Promise.resolve({ slug }) })
}

import type { Metadata } from 'next'
import { getTopList, TOP_LISTS, type TopListConfig } from '@/lib/top-schools-data'
import TopSchoolDetailClient from './TopSchoolDetailClient'

type Params = Promise<{ slug: string }>

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function generateMetadata({ params }: Readonly<{ params: Params }>): Promise<Metadata> {
  const { slug } = await params
  const config: TopListConfig = getTopList(slug) ?? TOP_LISTS[0]!

  return {
    title: config.metaTitle,
    description: config.metaDescription,
    alternates: {
      canonical: `https://gurukulgateway.com/top-schools/${encodeURIComponent(slug)}`,
    },
    openGraph: {
      title: config.metaTitle,
      description: config.metaDescription,
      url: `https://gurukulgateway.com/top-schools/${encodeURIComponent(slug)}`,
      siteName: 'GurukulGateway',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: config.metaTitle,
      description: config.metaDescription,
    },
  }
}

export default async function TopSchoolDetailPage({ params }: Readonly<{ params: Params }>) {
  const { slug } = await params
  return <TopSchoolDetailClient slug={slug} />
}

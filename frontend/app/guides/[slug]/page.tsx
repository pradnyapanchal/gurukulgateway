import { redirect } from 'next/navigation'

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  redirect(slug ? `/blogs/${slug}` : '/blogs')
}

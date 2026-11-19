import { redirect } from 'next/navigation'

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  redirect(slug ? `/blogs/${slug}` : '/blogs')
}

import { redirect } from 'next/navigation';

export default async function AffiliatedBoardIndexPage({
  params,
}: {
  params: Promise<{ board: string }>;
}) {
  const { board } = await params;
  redirect(`/affiliated/${encodeURIComponent(board.toLowerCase())}/state`);
}

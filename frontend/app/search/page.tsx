import { redirect } from "next/navigation";
import HomePage from "@/components/home/page";
import ScrollToSection from "@/components/home/ScrollToSection";

type Query = Promise<Record<string, string | string[] | undefined>>;

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function SearchRedirectPage({
  searchParams,
}: Readonly<{ searchParams: Query }>) {
  const sp = await searchParams;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (Array.isArray(v)) v.forEach((x) => params.append(k, x));
    else if (v !== undefined) params.append(k, v);
  }
  const qs = params.toString();
  if (qs) {
    redirect(`/explore-schools?${qs}`);
  }
  return (
    <>
      <HomePage />
      <ScrollToSection id="search" />
    </>
  );
}

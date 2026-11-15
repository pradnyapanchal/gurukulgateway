import { redirect } from "next/navigation";

type Query = Promise<Record<string, string | string[] | undefined>>;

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
  redirect(qs ? `/explore-schools?${qs}` : "/explore-schools");
}

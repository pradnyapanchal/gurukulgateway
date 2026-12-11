// Low / Average / Elite fee tiers. Defaults below; admin can override via /api/page-config/schools/.
const RAW_API = (
  process.env.NEXT_PUBLIC_API_URL || 'https://gurukul-backend-tgj8.onrender.com/api'
)
  .replace('gurukul-backend.onrender.com', 'gurukul-backend-tgj8.onrender.com')
  .replace(/\/+$/, '')

const API = RAW_API.endsWith('/api') ? RAW_API : `${RAW_API}/api`

export type FeeRange = { id: string; label: string; min: number; max: number }

export const DEFAULT_FEE_RANGES: FeeRange[] = [
  { id: 'low', label: 'Low (₹0 – ₹2 Lakh)', min: 0, max: 200000 },
  { id: 'average', label: 'Average (₹2 – ₹5 Lakh)', min: 200001, max: 500000 },
  { id: 'elite', label: 'Elite (₹5 Lakh & above)', min: 500001, max: Number.POSITIVE_INFINITY },
]

type ApiTier = { slug: string; label: string; min_lakh: string; max_lakh: string | null }

export async function fetchFeeRanges(): Promise<FeeRange[]> {
  try {
    const res = await fetch(`${API}/page-config/schools/?_t=${Date.now()}`, { cache: 'no-store' })
    if (!res.ok) return DEFAULT_FEE_RANGES
    const data = (await res.json()) as { fee_tiers?: ApiTier[] }
    if (!data.fee_tiers?.length) return DEFAULT_FEE_RANGES
    return data.fee_tiers.map((t, i) => {
      const min = Math.round(Number(t.min_lakh) * 100000)
      return {
        id: t.slug,
        label: t.label,
        min: i === 0 ? min : min + 1,
        max: t.max_lakh === null ? Number.POSITIVE_INFINITY : Math.round(Number(t.max_lakh) * 100000),
      }
    })
  } catch {
    return DEFAULT_FEE_RANGES
  }
}

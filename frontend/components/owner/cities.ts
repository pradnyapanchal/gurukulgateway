import { OTHER_CITY_LIST, POPULAR_CITY_LIST } from '@/components/home/cities'

const ALL: readonly { readonly name: string; readonly state: string }[] = [...POPULAR_CITY_LIST, ...OTHER_CITY_LIST]

/** City names the site already knows for the chosen state. Only suggestions: the field still accepts any city. */
export function citySuggestions(state: string): string[] {
  const s = state.trim().toLowerCase()
  if (s === '') return []
  return ALL.filter((c) => c.state.toLowerCase().startsWith(s)).map((c) => c.name)
}

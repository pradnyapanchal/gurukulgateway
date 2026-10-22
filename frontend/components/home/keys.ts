export const keyOf = (
  s: { id?: number | string | null; name: string },
  i: number,
): string =>
  s.id !== undefined && s.id !== null && s.id !== "" ?
    String(s.id)
  : `${s.name}-${i}`;

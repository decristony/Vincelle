/** Favoritos ficam só neste navegador (cookie com os endereços dos produtos), sem exigir conta. */
export const FAVORITES_COOKIE = "sf_fav"
const MAX = 50

export function parseFavorites(value?: string | null): string[] {
  if (!value) return []
  const list = value.split(".").filter((h) => /^[a-z0-9_-]{1,120}$/i.test(h))
  return [...new Set(list)].slice(0, MAX)
}

export function toggleFavorite(list: string[], handle: string): string[] {
  return list.includes(handle) ? list.filter((h) => h !== handle) : [handle, ...list].slice(0, MAX)
}

export const serializeFavorites = (list: string[]) => list.join(".")

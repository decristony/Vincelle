const SIZES = ["RN", "PP", "P", "M", "G", "GG", "XG", "XGG", "EG", "EGG", "G1", "G2", "G3", "G4", "XS", "S", "L", "XL", "XXL", "U", "ÚNICO", "UNICO"]

/** Ordena valores de opção: tamanhos na ordem de vestir, números em ordem crescente, o resto como veio. */
export function sortOptionValues(values: string[]): string[] {
  const rank = (v: string) => {
    const up = v.trim().toUpperCase()
    const i = SIZES.indexOf(up)
    if (i >= 0) return i
    const n = Number(up.replace(",", "."))
    return Number.isFinite(n) ? 1000 + n : null
  }
  if (!values.every((v) => rank(v) !== null)) return values
  return [...values].sort((a, b) => rank(a)! - rank(b)!)
}

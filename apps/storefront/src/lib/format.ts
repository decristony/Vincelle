/** Valores em reais. O Medusa v2 guarda o valor na unidade da moeda (59.9 = R$ 59,90). */
export function formatMoney(amount: number | string | null | undefined, currency = "brl") {
  const n = Number(amount ?? 0)
  return n.toLocaleString("pt-BR", { style: "currency", currency: currency.toUpperCase() })
}

/** Desconto em % entre preço original e atual (0 se não houver). */
export function discountPercent(original?: number | null, current?: number | null) {
  if (!original || !current || current >= original) return 0
  return Math.round(((original - current) / original) * 100)
}

/** CEP no formato 00000-000. */
export function formatCep(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 8)
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d
}

export function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`
}

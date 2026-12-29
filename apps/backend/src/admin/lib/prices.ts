/** Contas da tela "Preços rápidos". Valores em reais, com centavos. */
export type Rounding = "none" | "90" | "00"

const cents = (n: number) => Math.round(n * 100) / 100

/** Aceita "1.234,50", "1234.5" e "R$ 99". Devolve null quando não é um preço. */
export function parsePrice(text: string): number | null {
  const s = text.replace(/R\$|\s/g, "")
  const plain = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "") : s
  if (!/^\d+(\.\d{1,2})?$/.test(plain)) return null
  const n = Number(plain)
  return n > 0 && n < 10_000_000 ? n : null
}

export const showPrice = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Aplica o percentual e arredonda para o final escolhido mais próximo (,90 ou ,00). */
export function adjustPrice(price: number, percent: number, rounding: Rounding): number {
  const raw = cents(price * (1 + percent / 100))
  if (rounding === "none") return Math.max(0.01, raw)
  const end = rounding === "90" ? 0.9 : 0
  return Math.max(rounding === "90" ? 0.9 : 1, cents(Math.round(raw - end) + end))
}

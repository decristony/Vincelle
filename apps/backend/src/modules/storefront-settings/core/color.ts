/** Cores: validação, contraste WCAG e escolha automática da cor do texto sobre uma cor. */

export const HEX = /^#[0-9a-f]{6}$/

export function normalizeHex(v: unknown): string | null {
  if (typeof v !== "string") return null
  let s = v.trim().toLowerCase()
  if (!s.startsWith("#")) s = `#${s}`
  if (/^#[0-9a-f]{3}$/.test(s)) s = `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`
  return HEX.test(s) ? s : null
}

function channel(c: number) {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

export function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
}

export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100
}

/** Texto legível sobre a cor: branco ou quase preto, o que der mais contraste. */
export function onColor(bg: string, dark = "#111111", light = "#ffffff") {
  return contrast(bg, light) >= contrast(bg, dark) ? light : dark
}

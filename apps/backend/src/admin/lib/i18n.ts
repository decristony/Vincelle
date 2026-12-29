import { getI18n } from "react-i18next"
import { en } from "../i18n/en"

/**
 * Textos das telas próprias do painel. O português é a própria chave; o inglês fica em i18n/en.ts.
 * Em qualquer idioma que não seja português, usa o inglês. Marcadores: t("Linha {0} corrigida", 3).
 * Chamar durante a renderização (não em constantes de módulo), para acompanhar o idioma escolhido.
 */
export const isPortuguese = () => (getI18n()?.resolvedLanguage ?? getI18n()?.language ?? "en").startsWith("pt")

export const locale = () => (isPortuguese() ? "pt-BR" : "en-US")

export function t(pt: string, ...args: unknown[]): string {
  const text = isPortuguese() ? pt : (en[pt] ?? pt)
  return text.replace(/\{(\d)\}/g, (_, i) => String(args[Number(i)] ?? ""))
}

import { aurora } from "./aurora/config"
import { geada } from "./geada/config"
import { vincelle } from "./vincelle/config"
import { terra } from "./terra/config"
import type { ThemeDefinition } from "./types"

/** Temas disponíveis. Novo tema de cliente: criar a pasta e registrar aqui. */
const THEMES: Record<string, ThemeDefinition> = { aurora, geada, terra, vincelle }

export function getTheme(key: string): ThemeDefinition {
  return THEMES[key] ?? aurora
}
export type { ThemeDefinition }

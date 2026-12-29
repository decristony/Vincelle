import { cormorant, golos } from "../fonts"
import type { ThemeDefinition } from "../types"
import { LapelMark, LogoVincelle } from "./logo"

/** Vincelle: alfaiataria feminina. Página de revista de moda, com parede de fotos na capa e looks completos. */
export const vincelle: ThemeDefinition = {
  key: "vincelle",
  fontClass: `${cormorant.variable} ${golos.variable}`,
  shell: "app",
  boutique: true,
  editorial: true,
  Logo: LogoVincelle,
  Mark: LapelMark,
  appIcon: "lapel",
  favorites: true,
  header: "center",
  hero: "full-bleed",
  productImage: "portrait",
  grid: { base: 2, md: 3, lg: 4 },
  home: ["wall", "collection", "shift", "looks", "craft"],
  newCount: 48,
}

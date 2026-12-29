import { archivo } from "../fonts"
import type { ThemeDefinition } from "../types"

/** Aurora — moda urbana: branco, azul-marinho e coral; tipografia larga; fotos quadradas, sem arredondamento. */
export const aurora: ThemeDefinition = {
  key: "aurora",
  fontClass: archivo.variable,
  header: "left",
  hero: "full-bleed",
  productImage: "portrait",
  grid: { base: 2, md: 3, lg: 4 },
  home: ["hero", "new", "middle", "categories", "intro", "collections"],
  newCount: 8,
}

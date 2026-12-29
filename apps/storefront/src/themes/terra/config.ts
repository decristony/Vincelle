import { bricolage, figtree } from "../fonts"
import type { ThemeDefinition } from "../types"

/** Terra — produtos naturais/artesanais: papel sálvia, verde-musgo e ocre; cantos orgânicos; logo centralizado. */
export const terra: ThemeDefinition = {
  key: "terra",
  fontClass: `${bricolage.variable} ${figtree.variable}`,
  header: "center",
  hero: "split",
  productImage: "square",
  grid: { base: 2, md: 2, lg: 3 },
  home: ["hero", "intro", "categories", "new", "middle", "collections"],
  newCount: 6,
}

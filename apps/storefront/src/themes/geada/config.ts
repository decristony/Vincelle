import { cabin } from "../fonts"
import type { ThemeDefinition } from "../types"

/** Geada — roupa e acessórios de frio: a loja se comporta como um app (barra inferior no celular, vidro, vitrine por produto). */
export const geada: ThemeDefinition = {
  key: "geada",
  fontClass: cabin.variable,
  shell: "app",
  favorites: true,
  header: "left",
  hero: "showcase",
  productImage: "portrait",
  grid: { base: 2, md: 2, lg: 4 },
  home: ["hero", "explore", "new", "intro"],
  newCount: 8,
}

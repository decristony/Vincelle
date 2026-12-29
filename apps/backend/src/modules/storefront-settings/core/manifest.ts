/**
 * Manifesto do tema: escrito pela agência (clients/<cliente>/theme.json) e diz
 * o que o dono da loja pode alterar no painel — e nada além disso.
 */
import { z } from "@medusajs/framework/zod"
import { normalizeHex } from "./color"

const key = z.string().regex(/^[a-z][a-z0-9_-]{0,39}$/, "use letras minúsculas, números, - ou _")
const hex = z.string().refine((v) => !!normalizeHex(v), "cor inválida (use #rrggbb)").transform((v) => normalizeHex(v)!)

export const manifestSchema = z
  .object({
    theme: key,
    name: z.string().min(1).max(80),
    colors: z
      .array(
        z.object({
          key,
          label: z.string().min(1).max(60),
          help: z.string().max(200).optional(),
          default: hex,
          /** Se a cor é usada como texto/ícone sobre outra cor: chave de outra cor ou um hex fixo. */
          against: z.string().max(40).optional(),
          /** Contraste mínimo exigido contra `against` (WCAG: 4,5 texto; 3 elementos grandes). */
          min_contrast: z.number().min(1).max(21).default(4.5),
        })
      )
      .max(12)
      .default([]),
    banners: z
      .array(
        z.object({
          slot: key,
          label: z.string().min(1).max(60),
          help: z.string().max(200).optional(),
          width: z.number().int().min(100).max(6000),
          height: z.number().int().min(100).max(6000),
          mobile: z.object({ width: z.number().int().min(100).max(4000), height: z.number().int().min(100).max(4000) }).optional(),
          max: z.number().int().min(1).max(10).default(1),
          fields: z.array(z.enum(["title", "subtitle", "button"])).default([]),
        })
      )
      .max(10)
      .default([]),
    texts: z
      .array(
        z.object({
          key,
          label: z.string().min(1).max(60),
          help: z.string().max(200).optional(),
          group: z.string().max(40).default("Geral"),
          type: z.enum(["line", "rich"]),
          max: z.number().int().min(1).max(50000).optional(),
          default: z.string().max(50000).default(""),
        })
      )
      .max(40)
      .default([]),
    pages: z
      .array(
        z.object({
          handle: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
          label: z.string().min(1).max(60),
          title: z.string().min(1).max(120),
          /** Texto padrão (parágrafos separados por linha em branco). */
          default: z.string().max(50000).default(""),
          /** Página jurídica: o texto padrão é só modelo e deve ser revisado. */
          legal: z.boolean().default(false),
        })
      )
      .max(20)
      .default([]),
  })
  .superRefine((m, ctx) => {
    const dup = (list: string[], path: string) => {
      const seen = new Set<string>()
      list.forEach((k, i) => {
        if (seen.has(k)) ctx.addIssue({ code: "custom", path: [path, i], message: `repetido: ${k}` })
        seen.add(k)
      })
    }
    dup(m.colors.map((c) => c.key), "colors")
    dup(m.banners.map((b) => b.slot), "banners")
    dup(m.texts.map((t) => t.key), "texts")
    dup(m.pages.map((p) => p.handle), "pages")
    m.colors.forEach((c, i) => {
      if (c.against && !normalizeHex(c.against) && !m.colors.some((o) => o.key === c.against)) {
        ctx.addIssue({ code: "custom", path: ["colors", i, "against"], message: `cor de referência inexistente: ${c.against}` })
      }
    })
  })

export type ThemeManifest = z.infer<typeof manifestSchema>

export function parseManifest(input: unknown): ThemeManifest {
  return manifestSchema.parse(input)
}

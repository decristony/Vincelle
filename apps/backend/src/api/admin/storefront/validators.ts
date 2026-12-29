import { z } from "@medusajs/framework/zod"

/** Estrutura geral; a validação fina (por campo, contra o tema) fica em validateAppearance. */
export const appearanceBodySchema = z.object({
  colors: z.record(z.string().max(40), z.string().max(20)).optional(),
  banners: z.array(z.record(z.string(), z.unknown())).max(60).optional(),
  texts: z.record(z.string().max(40), z.unknown()).optional(),
  pages: z.record(z.string().max(80), z.object({ title: z.string().max(500).optional(), body: z.unknown().optional() })).optional(),
})

export const restoreBodySchema = z.object({ version: z.number().int().min(1) })

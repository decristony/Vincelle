import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { getOrdersListWorkflow } from "@medusajs/medusa/core-flows"

const body = z.object({
  number: z.union([z.number(), z.string()]).transform((v) => Number(String(v).replace(/\D/g, ""))).pipe(z.number().int().min(1).max(1e9)),
  email: z.string().trim().toLowerCase().email().max(200),
})

/**
 * Acompanhamento de pedido sem login: número + e-mail do pedido.
 * Só devolve o necessário (status, itens, valores, rastreio); nunca endereço completo ou dados de pagamento.
 * Resposta igual (404) para número inexistente e e-mail errado, para não confirmar a existência do pedido.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const parsed = body.safeParse(req.body)
  if (!parsed.success) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Informe o número do pedido e o e-mail usado na compra.")
  const { result } = await getOrdersListWorkflow(req.scope).run({
    input: {
      fields: [
        "id", "display_id", "email", "status", "created_at", "currency_code", "total", "subtotal", "shipping_total", "discount_total",
        "items.title", "items.product_title", "items.variant_title", "items.quantity", "items.total", "items.thumbnail",
        "fulfillments.labels.tracking_number", "fulfillments.labels.tracking_url", "fulfillments.shipped_at", "fulfillments.delivered_at",
        "shipping_address.city", "shipping_address.province",
      ],
      variables: { filters: { display_id: parsed.data.number }, take: 1 },
    },
  })
  const rows = (Array.isArray(result) ? result : result.rows) as unknown as Record<string, unknown>[]
  const order = rows[0]
  if (!order || String(order.email ?? "").toLowerCase() !== parsed.data.email) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Pedido não encontrado. Confira o número e o e-mail.")
  }
  const { email: _email, id: _id, ...safe } = order
  const tracking = ((order.fulfillments as { labels?: { tracking_number?: string; tracking_url?: string }[] }[]) ?? [])
    .flatMap((f) => f.labels ?? [])
    .filter((l) => l.tracking_number)
    .map((l) => ({ code: l.tracking_number, url: /^https:\/\//.test(l.tracking_url ?? "") ? l.tracking_url : null }))
  delete (safe as Record<string, unknown>).fulfillments
  res.json({ order: { ...safe, tracking } })
}

import { formatMoney } from "@/lib/format"

const STATUS: Record<string, string> = {
  pending: "Recebido", completed: "Concluído", canceled: "Cancelado", archived: "Arquivado", requires_action: "Aguardando ação", draft: "Rascunho",
}
const PAYMENT: Record<string, string> = {
  not_paid: "Aguardando pagamento", awaiting: "Aguardando pagamento", authorized: "Pagamento autorizado", captured: "Pago",
  partially_captured: "Parcialmente pago", refunded: "Reembolsado", partially_refunded: "Parcialmente reembolsado", canceled: "Pagamento cancelado", requires_action: "Pagamento requer ação",
}
const FULFILLMENT: Record<string, string> = {
  not_fulfilled: "Em preparação", partially_fulfilled: "Em separação", fulfilled: "Separado", partially_shipped: "Parcialmente enviado",
  shipped: "Enviado", partially_delivered: "Parcialmente entregue", delivered: "Entregue", canceled: "Envio cancelado",
}

export type OrderLike = {
  display_id?: number
  created_at?: string | Date
  status?: string
  payment_status?: string
  fulfillment_status?: string
  currency_code?: string
  total?: number
  subtotal?: number
  shipping_total?: number
  discount_total?: number
  items?: { title?: string; product_title?: string | null; variant_title?: string | null; quantity?: number; total?: number }[] | null
  tracking?: { code: string; url: string | null }[]
}

export function OrderView({ order }: { order: OrderLike }) {
  const c = order.currency_code ?? "brl"
  const steps = [
    PAYMENT[order.payment_status ?? ""] ?? null,
    FULFILLMENT[order.fulfillment_status ?? ""] ?? null,
  ].filter(Boolean)
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <p className="sf-heading text-2xl">Pedido #{order.display_id}</p>
        {order.created_at && <p className="text-muted text-sm">{new Date(order.created_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p>}
      </div>
      <p className="flex flex-wrap gap-2 text-sm">
        <span className="bg-surface rounded-btn px-3 py-1">{order.status === "canceled" ? "Cancelado" : STATUS[order.status ?? ""] ?? order.status}</span>
        {order.status !== "canceled" && steps.map((s) => <span key={s} className="bg-surface rounded-btn px-3 py-1">{s}</span>)}
      </p>
      {!!order.tracking?.length && (
        <div className="text-sm">
          <p className="font-semibold">Rastreio</p>
          {order.tracking.map((t) => (
            <p key={t.code}>{t.url ? <a href={t.url} className="sf-link" target="_blank" rel="noopener noreferrer">{t.code}</a> : t.code}</p>
          ))}
        </div>
      )}
      <ul className="border-line divide-line divide-y border-y text-sm">
        {(order.items ?? []).map((i, k) => (
          <li key={k} className="flex justify-between gap-4 py-3">
            <span>{i.quantity}× {i.product_title ?? i.title} <span className="text-muted">{i.variant_title}</span></span>
            <span>{formatMoney(i.total, c)}</span>
          </li>
        ))}
      </ul>
      <dl className="flex flex-col gap-1 text-sm">
        <div className="flex justify-between"><dt>Produtos</dt><dd>{formatMoney(order.subtotal, c)}</dd></div>
        {!!order.discount_total && <div className="flex justify-between"><dt>Descontos</dt><dd>− {formatMoney(order.discount_total, c)}</dd></div>}
        <div className="flex justify-between"><dt>Frete</dt><dd>{formatMoney(order.shipping_total, c)}</dd></div>
        <div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd>{formatMoney(order.total, c)}</dd></div>
      </dl>
    </div>
  )
}

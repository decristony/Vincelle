import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { AddressAddForm, ProfileForm } from "@/components/account/forms"
import { formatMoney } from "@/lib/format"
import { deleteAddress, getCustomer, listOrders, logout } from "@/lib/medusa/customer"

export const metadata: Metadata = { title: "Minha conta", robots: { index: false } }

const PAY: Record<string, string> = { captured: "Pago", authorized: "Pagamento autorizado", not_paid: "Aguardando pagamento", awaiting: "Aguardando pagamento", refunded: "Reembolsado", canceled: "Cancelado" }

export default async function AccountPage() {
  const customer = await getCustomer()
  if (!customer) redirect("/conta/entrar")
  const orders = await listOrders()
  return (
    <div className="sf-container py-12">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="sf-display text-4xl">Olá, {customer.first_name}</h1>
          <p className="text-muted">{customer.email}</p>
        </div>
        <form action={logout}><button className="sf-link text-sm">Sair</button></form>
      </div>
      <section className="mb-12" aria-labelledby="pedidos">
        <h2 id="pedidos" className="sf-heading mb-4 text-2xl">Pedidos</h2>
        {orders.length ? (
          <ul className="border-line divide-line divide-y border-y">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/pedido/confirmado/${o.id}`} className="flex flex-wrap justify-between gap-2 py-4 hover:underline">
                  <span>Pedido #{o.display_id} — {new Date(o.created_at as string).toLocaleDateString("pt-BR")}</span>
                  <span className="text-muted">{o.status === "canceled" ? "Cancelado" : PAY[o.payment_status as string] ?? o.payment_status}</span>
                  <span className="font-semibold">{formatMoney(o.total, o.currency_code)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="text-muted">Você ainda não fez pedidos.</p>}
      </section>
      <section className="mb-12" aria-labelledby="dados">
        <h2 id="dados" className="sf-heading mb-4 text-2xl">Dados pessoais</h2>
        <ProfileForm defaults={customer} />
      </section>
      <section aria-labelledby="enderecos">
        <h2 id="enderecos" className="sf-heading mb-4 text-2xl">Endereços</h2>
        {!!customer.addresses?.length && (
          <ul className="mb-6 grid gap-3 md:grid-cols-2">
            {customer.addresses.map((a) => (
              <li key={a.id} className="bg-surface sf-card flex justify-between gap-4 p-4 text-sm">
                <span>{a.first_name} {a.last_name}<br />{a.address_1}{a.address_2 ? ` — ${a.address_2}` : ""}<br />{a.city}/{a.province} — {a.postal_code}</span>
                <form action={deleteAddress.bind(null, a.id)}><button className="text-muted underline">Remover</button></form>
              </li>
            ))}
          </ul>
        )}
        <AddressAddForm />
      </section>
    </div>
  )
}
